"""
不规则分格的「整页预合成」（2026-12-01，第三版）

为什么改到第三版：
- 渲染器（scripts/comic/comic.py）只按矩形**不透明**贴图，既没有多边形遮罩、也不吃 alpha；
- 而斜切分格的两块是互相咬合的梯形，bbox 必然重叠：谁后贴，谁就把对方的斜边涂成底色 ——
  于是中间留出一条越来越宽的白缝（前两版就是死在这里）。

做法：干脆不让渲染器贴格子。
把「页底色 + 每格按多边形裁切」先合成为**一整张页底图**，
影子 spec 里只放一个覆盖整页的格子（x=0,y=0,w=页宽,h=页高），
所有对白框改挂到这个合成格的 page 级对话上、坐标换算成整页比例。
渲染器于是只做两件事：贴那张整页图（1:1）+ 画气泡。

用法：
  python mask_panels.py --spec <comic.json> --out <影子目录>
"""
import argparse
import hashlib
import json
import os
import shutil
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

DEFAULT_BG = (252, 250, 246)


def panel_fit(size_source, size_box):
    """等比缩放居中：返回 (nw, nh, x, y)，与渲染器 panel_fit_geometry 一致。"""
    tw, th = size_box
    sw, sh = size_source
    scale = min(tw / sw, th / sh)
    nw, nh = max(1, int(round(sw * scale))), max(1, int(round(sh * scale)))
    return nw, nh, (tw - nw) // 2, (th - nh) // 2


def paste_breakout(page_size, overlay, placement, cover, rect, poly=None):
    """
    出格贴图（2026-12-01，第二版）

    与渲染器的差别：渲染器用**轴对齐矩形**当允许区域，斜切格上会把人物沿一条直线切掉
    （用户看到的「人物细节被破坏」就是这条硬边）。这里改成：
      允许区 = 格子多边形 ∪ 指定边外侧的条带（宽度 = reach × 边长）
    这样越界部分是顺着格子实际边界走的，不会横切人物。

    cover = (ratio, offset_x, offset_y, dest_x, dest_y, dest_w, dest_h)
    """
    page_w, page_h = page_size
    x, y, width, height = (int(round(v)) for v in rect)
    ratio, off_x, off_y, dest_x, dest_y, dest_w, dest_h = cover
    scale = float(placement.get("scale", 1))
    reach = float(placement.get("reach", 0))
    offset_x = float(placement.get("x", 0))
    offset_y = float(placement.get("y", 0))
    ow = max(1, round(overlay.width * ratio * scale))
    oh = max(1, round(overlay.height * ratio * scale))
    dx = int(round(dest_x + off_x + (dest_w - ow) / 2 + offset_x * width))
    dy = int(round(dest_y + off_y + (dest_h - oh) / 2 + offset_y * height))

    resized = overlay.resize((ow, oh), Image.LANCZOS)

    # 允许区：格子多边形 + 指定边外侧条带
    allowed = Image.new("L", resized.size, 0)
    draw = ImageDraw.Draw(allowed)
    if isinstance(poly, list) and len(poly) >= 3:
        rel = [(px - dx, py - dy) for px, py in poly]
        draw.polygon(rel, fill=255)
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
    else:
        draw.rectangle((x - dx, y - dy, x + width - 1 - dx, y + height - 1 - dy), fill=255)
        xs, ys = [x, x + width], [y, y + height]

    edge = placement.get("edge", "bottom")
    if reach > 0:
        if edge == "right":
            draw.rectangle((max(xs) - dx, min(ys) - dy, max(xs) + reach * width - dx, max(ys) - dy), fill=255)
        elif edge == "left":
            draw.rectangle((min(xs) - reach * width - dx, min(ys) - dy, min(xs) - dx, max(ys) - dy), fill=255)
        elif edge == "bottom":
            draw.rectangle((min(xs) - dx, max(ys) - dy, max(xs) - dx, max(ys) + reach * height - dy), fill=255)
        else:
            draw.rectangle((min(xs) - dx, min(ys) - reach * height - dy, max(xs) - dx, min(ys) - dy), fill=255)

    # alpha 收 1px：抠像边缘会带一圈背景亮色，放大后特别显眼
    alpha = resized.getchannel("A").filter(ImageFilter.MinFilter(3))
    resized.putalpha(ImageChops.multiply(alpha, allowed))

    layer = Image.new("RGBA", (page_w, page_h), (0, 0, 0, 0))
    layer.paste(resized, (dx, dy), resized)
    return layer

def bbox_of(poly):
    xs = [p[0] for p in poly]
    ys = [p[1] for p in poly]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def to_page(item, rect, page_w, page_h):
    """格子内 0~1 → 整页 0~1。"""
    rx, ry, rw, rh = rect
    out = dict(item)
    if isinstance(out.get("at"), list):
        out["at"] = [round((rx + out["at"][0] * rw) / page_w, 5), round((ry + out["at"][1] * rh) / page_h, 5)]
    if isinstance(out.get("size"), list):
        out["size"] = [round(out["size"][0] * rw / page_w, 5), round(out["size"][1] * rh / page_h, 5)]
    for key in ("tail", "tail_from"):
        if isinstance(out.get(key), list):
            out[key] = [round((rx + out[key][0] * rw) / page_w, 5), round((ry + out[key][1] * rh) / page_h, 5)]
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    spec_path = os.path.abspath(args.spec)
    src_dir = os.path.dirname(spec_path)
    out_dir = os.path.abspath(args.out)

    spec = json.load(open(spec_path, encoding="utf-8"))
    layout_path = os.path.join(src_dir, "layout.json")
    layout = json.load(open(layout_path, encoding="utf-8")) if os.path.exists(layout_path) else {}
    bg = tuple(layout.get("background") or DEFAULT_BG)
    page_cfg = layout.get("page") or {}
    panels_by_id = {p["id"]: p for p in spec.get("panels") or []}
    breakout_path = os.path.join(src_dir, "breakouts.json")
    breakouts = json.load(open(breakout_path, encoding="utf-8")) if os.path.exists(breakout_path) else {}

    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(os.path.join(out_dir, "panels"), exist_ok=True)
    if os.path.exists(layout_path):
        shutil.copy(layout_path, os.path.join(out_dir, "layout.json"))

    shadow_panels = []
    shadow_pages = []

    for page in spec.get("pages") or []:
        cells = page.get("cells") or []
        if not cells:
            continue
        page_w = int(page_cfg.get("width") or max(float(c["x"]) + float(c["w"]) for c in cells) + 32)
        page_h = int(page_cfg.get("height") or max(float(c["y"]) + float(c["h"]) for c in cells) + 32)
        # 影子格要扣掉 margin：渲染器会自己再加一圈 margin，不扣的话整页会被缩小 2.6%
        margin = int(layout.get("margin") or 32)
        cell_w = max(1, page_w - margin)
        cell_h = max(1, page_h - margin)

        canvas = Image.new("RGBA", (page_w, page_h), bg + (255,))
        relocated = {}
        cover = {}

        for index, pid in enumerate(page.get("panels") or []):
            cell = cells[index] if index < len(cells) else None
            if not cell:
                continue
            src = os.path.join(src_dir, "panels", f"{pid}.png")
            if not os.path.exists(src):
                continue
            # 出格格：格子里要先贴「背景板」，人物由下面的出格层负责；
            # 直接贴合成图会把人物画两遍（第一版就是这个重影）
            cell_source = src
            placement_cell = breakouts.get(pid) if breakouts else None
            if placement_cell and placement_cell.get("enabled") and placement_cell.get("mode") == "auto":
                plate = placement_cell.get("background")
                plate_path = os.path.join(src_dir, "breakouts", plate) if isinstance(plate, str) else ""
                if plate_path and os.path.exists(plate_path):
                    cell_source = plate_path
            rect = (float(cell["x"]), float(cell["y"]), float(cell["w"]), float(cell["h"]))
            poly = cell.get("poly")

            with Image.open(cell_source) as im:
                im = im.convert("RGB")
                # 贴到多边形 bbox（有 poly）或格子矩形上，cover 之后多出来的裁掉
                if isinstance(poly, list) and len(poly) >= 3:
                    box = bbox_of(poly)
                else:
                    box = rect
                bx, by, bw, bh = box
                bw, bh = max(1, int(round(bw))), max(1, int(round(bh)))
                ratio = max(bw / im.width, bh / im.height)
                nw, nh = max(1, int(im.width * ratio)), max(1, int(im.height * ratio))
                resized = im.resize((nw, nh), Image.LANCZOS)
                ox = int((nw - bw) / 2)
                oy = int((nh - bh) / 2)
                fitted = resized.crop((ox, oy, ox + bw, oy + bh))
                # 出格层要用同一套变换才对得上底图
                cover[index] = (ratio, ox, oy, float(bx), float(by), bw, bh)

            layer = Image.new("RGBA", (page_w, page_h), (0, 0, 0, 0))
            layer.paste(fitted.convert("RGBA"), (int(round(bx)), int(round(by))))
            if isinstance(poly, list) and len(poly) >= 3:
                mask = Image.new("L", (page_w, page_h), 0)
                ImageDraw.Draw(mask).polygon([(px, py) for px, py in poly], fill=255)
                layer.putalpha(mask)
            canvas.alpha_composite(layer)

            # 对白挂到合成格的 page 级对话
            items = (panels_by_id.get(pid, {}).get("dialogue") or []) + (page.get("dialogue") or {}).get(pid, [])
            if items:
                shadow_id = f"__page_{page['page']}"
                relocated.setdefault(shadow_id, []).extend(to_page(item, rect, cell_w, cell_h) for item in items)

        # 出格（2026-12-01）：整页合成之后再把人物层叠上去，
        # 这样它就能越过斜缝／横缝，盖到邻格和留白上 —— 帧内贴图做不到这件事。
        for index, pid in enumerate(page.get("panels") or []):
            placement = breakouts.get(pid) if breakouts else None
            if not placement or not placement.get("enabled") or placement.get("mode") != "auto":
                continue
            cell = cells[index] if index < len(cells) else None
            if not cell:
                continue
            src_panel = os.path.join(src_dir, "panels", f"{pid}.png")
            asset = placement.get("asset")
            if not (isinstance(asset, str) and os.path.exists(os.path.join(src_dir, "breakouts", asset))):
                continue
            if os.path.exists(src_panel):
                with open(src_panel, "rb") as source:
                    if hashlib.sha256(source.read()).hexdigest() != placement.get("sourceDigest"):
                        print(f"⚠ {pid} 出格两层已过期，跳过", file=sys.stderr)
                        continue
            rect = (float(cell["x"]), float(cell["y"]), float(cell["w"]), float(cell["h"]))
            if index not in cover:
                continue
            with Image.open(os.path.join(src_dir, "breakouts", asset)) as layer:
                overlay = layer.convert("RGBA")
                canvas.alpha_composite(
                    paste_breakout(canvas.size, overlay, placement, cover[index], rect, cell.get("poly"))
                )

        baked_name = f"__page_{page['page']}.png"
        canvas.convert("RGB").save(os.path.join(out_dir, "panels", baked_name))

        shadow_panels.append({"id": f"__page_{page['page']}", "scene": "baked", "dialogue": []})
        shadow_pages.append({
            "page": page["page"],
            "panels": [f"__page_{page['page']}"],
            "layout": page.get("layout", ""),
            "caption": page.get("caption", ""),
            "cells": [{"x": 0, "y": 0, "w": cell_w, "h": cell_h}],
            "dialogue": relocated,
        })

    shadow = {
        "title": spec.get("title", ""),
        "character_tag": spec.get("character_tag", ""),
        "style_tag": spec.get("style_tag", ""),
        "panels": shadow_panels,
        "pages": shadow_pages,
    }
    json.dump(shadow, open(os.path.join(out_dir, "comic.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"已整页预合成 {len(shadow_pages)} 页 → {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
