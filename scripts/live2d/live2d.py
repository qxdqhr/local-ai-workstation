"""Live2D 图层后处理。

Anima 只出 RGB。这里做两件事：
  matte  把纯色底抠成透明 PNG。不另加载抠图模型，所以不会和 ComfyUI 抢 8GB 显存。
  pack   按 PSD2Live 的图层名写成 PSD。数组顺序就是从底到顶的叠放顺序。

夹具图只给界面和测试用，不是模型。
"""

from __future__ import annotations

import argparse
import json
import math
import struct
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def _dist(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)


def _corner_bg(rgb: Image.Image) -> tuple[int, int, int]:
    w, h = rgb.size
    samples: list[tuple[int, int, int]] = []
    px = rgb.load()
    span = max(1, min(8, w, h))
    corners = [(0, 0), (w - span, 0), (0, h - span), (w - span, h - span)]
    for x0, y0 in corners:
        for y in range(y0, y0 + span):
            for x in range(x0, x0 + span):
                samples.append(px[x, y])
    samples.sort()
    return samples[len(samples) // 2]


def needs_matte(im: Image.Image) -> bool:
    """已经带透明像素的图是用户换上的成品，不再按绿底重抠。"""
    if im.mode != "RGBA":
        return True
    lo, _hi = im.getchannel("A").getextrema()
    return lo > 250


def matte_image(src: Path, dest: Path) -> None:
    im = Image.open(src)
    if not needs_matte(im):
        im.convert("RGBA").save(dest)
        return
    rgb = im.convert("RGB")
    bg = _corner_bg(rgb)
    out = Image.new("RGBA", rgb.size)
    src_px = rgb.load()
    dst_px = out.load()
    w, h = rgb.size
    green = (0, 255, 0)
    for y in range(h):
        for x in range(w):
            color = src_px[x, y]
            d = min(_dist(color, bg), _dist(color, green))
            if d <= 36:
                alpha = 0
            elif d >= 78:
                alpha = 255
            else:
                alpha = int((d - 36) / 42 * 255)
            dst_px[x, y] = (color[0], color[1], color[2], alpha)
    dest.parent.mkdir(parents=True, exist_ok=True)
    out.save(dest)


def _pascal(name: str) -> bytes:
    raw = name.encode("ascii")
    if len(raw) > 255:
        raise ValueError(f"图层名太长: {name}")
    body = bytes([len(raw)]) + raw
    pad = (4 - (len(body) % 4)) % 4
    return body + b"\x00" * pad


def _pack_row(row: bytes) -> bytes:
    """只写字面量的 PackBits。合法，也避免重复行程的边界算错。"""
    out = bytearray()
    i = 0
    while i < len(row):
        n = min(128, len(row) - i)
        out.append(n - 1)
        out.extend(row[i : i + n])
        i += n
    return bytes(out)


def _rle_channel(plane: bytes, width: int, height: int) -> bytes:
    rows: list[bytes] = []
    counts: list[int] = []
    for y in range(height):
        packed = _pack_row(plane[y * width : (y + 1) * width])
        rows.append(packed)
        counts.append(len(packed))
        if len(packed) > 65535:
            raise ValueError("单行压缩后超过 PSD 的行长度上限")
    header = b"".join(struct.pack(">H", count) for count in counts)
    return struct.pack(">H", 1) + header + b"".join(rows)


def _extra(name: str) -> bytes:
    uni = name.encode("utf-16-be")
    luni_data = struct.pack(">I", len(name)) + uni
    luni = b"8BIMluni" + struct.pack(">I", len(luni_data)) + luni_data
    payload = struct.pack(">II", 0, 0) + _pascal(name) + luni
    return struct.pack(">I", len(payload)) + payload


def _layer_record(name: str, width: int, height: int, lengths: list[int]) -> bytes:
    rec = struct.pack(">iiiiH", 0, 0, height, width, 4)
    for cid, length in ((-1, lengths[0]), (0, lengths[1]), (1, lengths[2]), (2, lengths[3])):
        rec += struct.pack(">hI", cid, length)
    rec += b"8BIMnorm"
    rec += struct.pack(">BBBB", 255, 0, 0, 0)
    rec += _extra(name)
    return rec


def pack_psd(manifest_path: Path, dest: Path) -> None:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest["layers"]
    if not entries:
        raise ValueError("没有图层可写")
    images: list[tuple[str, Image.Image]] = []
    for entry in entries:
        im = Image.open(entry["file"]).convert("RGBA")
        images.append((entry["name"], im))
    width, height = images[0][1].size
    for name, im in images:
        if im.size != (width, height):
            raise ValueError(f"{name} 的尺寸是 {im.size[0]}×{im.size[1]}，与第一层的 {width}×{height} 不一致")

    records = bytearray()
    channels = bytearray()
    for name, im in images:
        r, g, b, a = (ch.tobytes() for ch in im.split())
        blobs = [_rle_channel(plane, width, height) for plane in (a, r, g, b)]
        records += _layer_record(name, width, height, [len(blob) for blob in blobs])
        for blob in blobs:
            channels += blob

    body = struct.pack(">h", len(images)) + bytes(records) + bytes(channels)
    if len(body) % 2:
        body += b"\x00"
    layer_info = struct.pack(">I", len(body)) + body
    section = layer_info + struct.pack(">I", 0)
    wrapped = struct.pack(">I", len(section)) + section

    base = Image.new("RGBA", (width, height), (255, 255, 255, 255))
    for _name, im in images:
        base.alpha_composite(im)
    merged = base.convert("RGB")
    planes = b"".join(ch.tobytes() for ch in merged.split())
    composite = struct.pack(">H", 0) + planes

    header = b"8BPS" + struct.pack(">H", 1) + b"\x00" * 6
    header += struct.pack(">HIIHH", 3, height, width, 8, 3)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(header + struct.pack(">II", 0, 0) + wrapped + composite)


def _canvas(width: int, height: int) -> Image.Image:
    return Image.new("RGBA", (width, height), (0, 0, 0, 0))


def _box(x0: int, y0: int, x1: int, y1: int) -> tuple[int, int, int, int]:
    left, right = sorted((int(x0), int(x1)))
    top, bottom = sorted((int(y0), int(y1)))
    if right == left:
        right = left + 1
    if bottom == top:
        bottom = top + 1
    return left, top, right, bottom


def _draw_layer(layer_id: str, width: int, height: int) -> Image.Image:
    im = _canvas(width, height)
    draw = ImageDraw.Draw(im)
    cx = width // 2
    head = max(8, int(min(width, height) * 0.22))
    cy = max(head + 4, int(height * 0.32))

    def ellipse(x0: int, y0: int, x1: int, y1: int, fill: tuple[int, int, int, int]) -> None:
        draw.ellipse(_box(x0, y0, x1, y1), fill=fill)

    def round_rect(x0: int, y0: int, x1: int, y1: int, fill: tuple[int, int, int, int]) -> None:
        left, top, right, bottom = _box(x0, y0, x1, y1)
        radius = max(1, min(12, (right - left) // 2, (bottom - top) // 2))
        draw.rounded_rectangle((left, top, right, bottom), radius, fill=fill)

    if layer_id == "back_hair":
        ellipse(cx - head - 8, cy - head - 10, cx + head + 8, cy + int(head * 0.8), (140, 42, 48, 255))
    elif layer_id == "legwear":
        round_rect(cx - int(width * 0.12), int(height * 0.62), cx + int(width * 0.12), int(height * 0.9), (64, 96, 168, 255))
    elif layer_id == "neck":
        round_rect(cx - 10, cy + head - 6, cx + 10, cy + head + 18, (244, 206, 176, 255))
    elif layer_id == "topwear":
        top = cy + head
        bottom = int(height * 0.66)
        round_rect(cx - int(width * 0.2), top, cx + int(width * 0.2), bottom, (232, 176, 72, 255))
        round_rect(cx - int(width * 0.38), top + 4, cx - int(width * 0.16), top + max(16, int(height * 0.1)), (232, 176, 72, 255))
        round_rect(cx + int(width * 0.16), top + 4, cx + int(width * 0.38), top + max(16, int(height * 0.1)), (232, 176, 72, 255))
    elif layer_id == "face":
        ellipse(cx - head, cy - head, cx + head, cy + head, (255, 214, 186, 255))
    elif layer_id == "mouth":
        ellipse(cx - 12, cy + 8, cx + 12, cy + 24, (186, 72, 78, 255))
    elif layer_id == "eyewhite":
        ellipse(cx - 22, cy - 8, cx - 6, cy + 6, (255, 255, 255, 255))
        ellipse(cx + 6, cy - 8, cx + 22, cy + 6, (255, 255, 255, 255))
    elif layer_id == "irides":
        ellipse(cx - 16, cy - 4, cx - 8, cy + 4, (48, 96, 176, 255))
        ellipse(cx + 8, cy - 4, cx + 16, cy + 4, (48, 96, 176, 255))
    elif layer_id == "eyelash":
        draw.arc(_box(cx - 24, cy - 12, cx - 4, cy + 4), 200, 340, fill=(40, 28, 24, 255), width=2)
        draw.arc(_box(cx + 4, cy - 12, cx + 24, cy + 4), 200, 340, fill=(40, 28, 24, 255), width=2)
    elif layer_id == "eyebrow":
        draw.arc(_box(cx - 26, cy - 22, cx - 4, cy - 8), 200, 340, fill=(90, 48, 36, 255), width=2)
        draw.arc(_box(cx + 4, cy - 22, cx + 26, cy - 8), 200, 340, fill=(90, 48, 36, 255), width=2)
    elif layer_id == "front_hair":
        draw.polygon(
            [(cx - head, cy - 4), (cx, cy - head - 4), (cx + head, cy - 4)],
            fill=(186, 64, 72, 255),
        )
    else:
        draw.rectangle(_box(4, 4, width - 4, height - 4), outline=(255, 0, 255, 255))
    return im


def _fg_mask(im: Image.Image) -> tuple[bytearray, bytes, tuple[int, int, int]]:
    """前景掩码。已经带透明的图按 alpha；否则按角落的底色和纯绿抠掉。"""
    rgba = im.convert("RGBA")
    w, h = rgba.size
    raw = rgba.tobytes()
    alpha = rgba.getchannel("A")
    mask = bytearray(w * h)
    lo, _hi = alpha.getextrema()
    if lo < 250:
        plane = alpha.tobytes()
        for i, value in enumerate(plane):
            if value > 16:
                mask[i] = 1
        return mask, raw, (0, 255, 0)
    rgb = rgba.convert("RGB")
    bg = _corner_bg(rgb)
    for i in range(w * h):
        pixel = raw[i * 4 : i * 4 + 3]
        color = (pixel[0], pixel[1], pixel[2])
        if min(_dist(color, bg), _dist(color, (0, 255, 0))) > 36:
            mask[i] = 1
    return mask, raw, bg


def _median_color(raw: bytes, indexes: list[int]) -> tuple[int, int, int]:
    if not indexes:
        return (0, 0, 0)
    sample = indexes
    if len(sample) > 4000:
        step = max(1, len(sample) // 4000)
        sample = sample[::step]
    packed = sorted(raw[i * 4] << 16 | raw[i * 4 + 1] << 8 | raw[i * 4 + 2] for i in sample)
    pick = packed[len(packed) // 2]
    return ((pick >> 16) & 255, (pick >> 8) & 255, pick & 255)


def _lum(color: tuple[int, int, int]) -> float:
    return 0.3 * color[0] + 0.59 * color[1] + 0.11 * color[2]


def _bbox(indexes: list[int], width: int) -> tuple[int, int, int, int] | None:
    if not indexes:
        return None
    xs = [i % width for i in indexes]
    ys = [i // width for i in indexes]
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


def _core_box(indexes: list[int], width: int) -> tuple[int, int, int, int] | None:
    """丢掉头顶发丝和描边，只留皮肤像素最密的那一块。"""
    if len(indexes) < 8:
        return _bbox(indexes, width)
    xs = sorted(i % width for i in indexes)
    ys = sorted(i // width for i in indexes)

    def pick(values: list[int], ratio: float) -> int:
        return values[min(len(values) - 1, max(0, int((len(values) - 1) * ratio)))]

    return pick(xs, 0.12), pick(ys, 0.18), pick(xs, 0.88) + 1, pick(ys, 0.96) + 1


def _largest_blob(indexes: list[int], width: int) -> list[int]:
    if not indexes:
        return []
    pending = set(indexes)
    best: list[int] = []
    while pending:
        start = pending.pop()
        blob = [start]
        queue = [start]
        while queue:
            current = queue.pop()
            x = current % width
            y = current // width
            for ny in (y - 1, y, y + 1):
                for nx in (x - 1, x, x + 1):
                    neighbor = ny * width + nx
                    if neighbor in pending:
                        pending.remove(neighbor)
                        blob.append(neighbor)
                        queue.append(neighbor)
        if len(blob) > len(best):
            best = blob
    return best


def _smooth(values: list[int], radius: int = 4) -> list[int]:
    out = []
    for i in range(len(values)):
        lo = max(0, i - radius)
        hi = min(len(values), i + radius + 1)
        out.append(sum(values[lo:hi]) // (hi - lo))
    return out


def split_reference(src: Path, out_dir: Path, ids: list[str]) -> None:
    """从一张参考图上切出 PSD2Live 部件。

    对应 illust2psd 的启发式路径：先取前景，再按身体带宽和五官位置把像素分走。
    不重新画人。See-through 那种扩散分层要另下一套大模型，8GB 显存放不下。
    """
    im = Image.open(src)
    width, height = im.size
    mask, raw, _bg = _fg_mask(im)
    foreground = [i for i, bit in enumerate(mask) if bit]
    if len(foreground) < 32:
        raise ValueError("参考图里几乎没有角色，无法分件")
    box = _bbox(foreground, width)
    if box is None:
        raise ValueError("参考图里几乎没有角色，无法分件")
    left, top, right, bottom = box
    span = max(1, bottom - top)
    counts = [0] * height
    for index in foreground:
        counts[index // width] += 1
    smooth = _smooth(counts)

    def narrowest(y0: int, y1: int) -> int:
        y0 = max(top + 1, min(bottom - 2, y0))
        y1 = max(y0 + 1, min(bottom - 1, y1))
        return min(range(y0, y1), key=lambda y: smooth[y])

    neck = narrowest(top + int(span * 0.34), top + int(span * 0.62))
    hip = narrowest(neck + int(span * 0.18), top + int(span * 0.86))
    if hip <= neck + 4:
        hip = min(bottom - 2, top + int(span * 0.72))
    head = [i for i in foreground if top <= i // width < neck]
    if len(head) < 16:
        head = [i for i in foreground if i // width < top + span // 2]
    head_box = _bbox(head, width) or (left, top, right, neck)
    hx0, hy0, hx1, hy1 = head_box
    cx = (hx0 + hx1) // 2

    def window(x0: float, y0: float, x1: float, y1: float, pool: list[int]) -> list[int]:
        ax0 = int(hx0 + (hx1 - hx0) * x0)
        ax1 = int(hx0 + (hx1 - hx0) * x1)
        ay0 = int(hy0 + (hy1 - hy0) * y0)
        ay1 = int(hy0 + (hy1 - hy0) * y1)
        return [i for i in pool if ax0 <= i % width < ax1 and ay0 <= i // width < ay1]

    def color_at(index: int) -> tuple[int, int, int]:
        return (raw[index * 4], raw[index * 4 + 1], raw[index * 4 + 2])

    def lum_at(index: int) -> float:
        return _lum(color_at(index))

    inner = window(0.3, 0.28, 0.7, 0.82, head)
    inner_light = sorted(inner, key=lum_at, reverse=True)
    top_band = window(0.08, 0.0, 0.92, 0.2, head)
    top_dark = sorted(top_band, key=lum_at)
    skin = _median_color(raw, inner_light[: max(8, len(inner_light) // 5)])
    hair = _median_color(raw, top_dark[: max(8, len(top_dark) // 3)])
    body = [i for i in foreground if neck <= i // width < hip]
    cloth = _median_color(raw, [i for i in body if abs(i % width - cx) < max(4, (hx1 - hx0) // 5)])
    skin_l = _lum(skin)
    split_l = (skin_l + _lum(hair)) / 2

    def closer(index: int, first: tuple[int, int, int], second: tuple[int, int, int]) -> bool:
        color = color_at(index)
        return _dist(color, first) <= _dist(color, second)

    def is_skin(index: int) -> bool:
        return lum_at(index) >= split_l and closer(index, skin, hair)

    skin_pixels = [i for i in head if is_skin(i)]
    face_box = _core_box(skin_pixels, width) or (
        cx - (hx1 - hx0) // 4,
        hy0 + (hy1 - hy0) // 5,
        cx + (hx1 - hx0) // 4,
        hy1,
    )
    fx0, fy0, fx1, fy1 = face_box
    face_h = max(1, fy1 - fy0)
    face_w = max(1, fx1 - fx0)

    def in_face_band(index: int, y0: float, y1: float, x0: float = 0.0, x1: float = 1.0) -> bool:
        x = index % width
        y = index // width
        return (
            fx0 + int(face_w * x0) <= x < fx0 + int(face_w * x1)
            and fy0 + int(face_h * y0) <= y < fy0 + int(face_h * y1)
        )

    eye_band = [i for i in skin_pixels if in_face_band(i, 0.18, 0.58)]
    dark_or_white = []
    for index in eye_band:
        lum = _lum(color_at(index))
        if lum < min(110, skin_l * 0.78) or lum > 210:
            dark_or_white.append(index)
    left_eye = [i for i in dark_or_white if i % width < cx]
    right_eye = [i for i in dark_or_white if i % width >= cx]
    eye_boxes = [box for box in (_bbox(left_eye, width), _bbox(right_eye, width)) if box]

    claimed = bytearray(width * height)
    groups: dict[str, list[int]] = {layer_id: [] for layer_id in ids}

    def take(index: int, layer_id: str) -> None:
        if layer_id not in groups or claimed[index]:
            return
        claimed[index] = 1
        groups[layer_id].append(index)

    for ex0, ey0, ex1, ey1 in eye_boxes:
        eye_h = max(1, ey1 - ey0)
        for index in foreground:
            x = index % width
            y = index // width
            if not (ex0 <= x < ex1 and ey0 <= y < ey1):
                continue
            lum = _lum(color_at(index))
            if y < ey0 + eye_h * 0.35 and lum < 90:
                take(index, "eyelash")
            elif lum > 200:
                take(index, "eyewhite")
            elif lum < skin_l * 0.92:
                take(index, "irides")
        brow_top = max(0, ey0 - int(eye_h * 0.7))
        for index in foreground:
            x = index % width
            y = index // width
            if ex0 - 2 <= x < ex1 + 2 and brow_top <= y < ey0 and _lum(color_at(index)) < skin_l * 0.8:
                take(index, "eyebrow")

    mouth_band = []
    for index in foreground:
        if not in_face_band(index, 0.68, 0.94, 0.32, 0.68):
            continue
        x = index % width
        y = index // width
        if any(ex0 - 2 <= x < ex1 + 2 and ey0 - 2 <= y < ey1 + 2 for ex0, ey0, ex1, ey1 in eye_boxes):
            continue
        color = color_at(index)
        pink = color[0] > color[1] + 8 and color[0] > color[2]
        dark = _lum(color) < skin_l * 0.72
        if _dist(color, skin) > 22 and (pink or dark):
            mouth_band.append(index)
    for index in _largest_blob(mouth_band, width):
        take(index, "mouth")

    face_bottom = fy0 + int(face_h * 0.78)
    for index in head:
        if claimed[index]:
            continue
        x = index % width
        y = index // width
        if not is_skin(index):
            in_front = fx0 - int(face_w * 0.15) <= x < fx1 + int(face_w * 0.15) and y < face_bottom
            take(index, "front_hair" if in_front else "back_hair")
        elif fx0 <= x < fx1 and fy0 <= y < fy1:
            take(index, "face")

    neck_bottom = min(bottom, neck + max(4, int(span * 0.06)))
    for index in foreground:
        y = index // width
        x = index % width
        if neck - 1 <= y < neck_bottom and abs(x - cx) <= max(6, face_w // 4):
            if closer(index, skin, cloth):
                take(index, "neck")
        elif neck <= y < hip:
            take(index, "topwear")
        elif y >= hip:
            take(index, "legwear")

    for index in foreground:
        if claimed[index]:
            continue
        y = index // width
        if y < neck:
            take(index, "back_hair")
        elif y < hip:
            take(index, "topwear")
        else:
            take(index, "legwear")

    # 前发盖住的地方补一圈到后发和脸上，头发一动才不会露出空的。
    extra_back: list[int] = []
    extra_face: list[int] = []
    for index in groups.get("front_hair", []):
        x = index % width
        y = index // width
        for oy in range(-5, 6):
            for ox in range(-5, 6):
                if ox * ox + oy * oy > 25:
                    continue
                nx, ny = x + ox, y + oy
                if not (0 <= nx < width and 0 <= ny < height):
                    continue
                neighbor = ny * width + nx
                if mask[neighbor] and closer(neighbor, hair, skin):
                    extra_back.append(neighbor)
                elif fy0 <= ny < fy1 and fx0 <= nx < fx1:
                    extra_face.append(neighbor)
    groups["back_hair"] = list(dict.fromkeys(groups.get("back_hair", []) + extra_back))
    groups["face"] = list(dict.fromkeys(groups.get("face", []) + extra_face))

    layers_dir = out_dir
    raw_dir = out_dir / "_raw"
    layers_dir.mkdir(parents=True, exist_ok=True)
    raw_dir.mkdir(parents=True, exist_ok=True)
    green = (0, 255, 0, 255)
    for layer_id in ids:
        cut = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        plate = Image.new("RGBA", (width, height), green)
        pix = cut.load()
        plate_px = plate.load()
        for index in groups.get(layer_id, []):
            x = index % width
            y = index // width
            color = (raw[index * 4], raw[index * 4 + 1], raw[index * 4 + 2], 255)
            pix[x, y] = color
            plate_px[x, y] = color
        cut.save(layers_dir / f"{layer_id}.png")
        plate.convert("RGB").save(raw_dir / f"{layer_id}.png")


def write_fixture(dest: Path, width: int, height: int, ids: list[str]) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "layers").mkdir(exist_ok=True)
    stacked = Image.new("RGBA", (width, height), (120, 200, 96, 255))
    for layer_id in ids:
        layer = _draw_layer(layer_id, width, height)
        layer.save(dest / "layers" / f"{layer_id}.png")
        stacked.alpha_composite(layer)
    stacked.convert("RGB").save(dest / "reference.png")


def main() -> int:
    parser = argparse.ArgumentParser(description="Live2D 图层抠图与 PSD 合成")
    sub = parser.add_subparsers(dest="cmd", required=True)

    matte = sub.add_parser("matte")
    matte.add_argument("--input", required=True)
    matte.add_argument("--output", required=True)

    pack = sub.add_parser("pack")
    pack.add_argument("--manifest", required=True)
    pack.add_argument("--output", required=True)

    split = sub.add_parser("split")
    split.add_argument("--input", required=True)
    split.add_argument("--output", required=True)
    split.add_argument("--ids", required=True, help="逗号分隔的图层 id")

    fixture = sub.add_parser("fixture")
    fixture.add_argument("--dir", required=True)
    fixture.add_argument("--width", type=int, default=240)
    fixture.add_argument("--height", type=int, default=320)
    fixture.add_argument("--ids", required=True, help="逗号分隔的图层 id，从底到顶")

    args = parser.parse_args()
    if args.cmd == "matte":
        matte_image(Path(args.input), Path(args.output))
    elif args.cmd == "split":
        ids = [item for item in args.ids.split(",") if item]
        split_reference(Path(args.input), Path(args.output), ids)
        print(args.output)
    elif args.cmd == "pack":
        pack_psd(Path(args.manifest), Path(args.output))
        print(args.output)
    elif args.cmd == "fixture":
        ids = [item for item in args.ids.split(",") if item]
        write_fixture(Path(args.dir), args.width, args.height, ids)
        print(args.dir)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
