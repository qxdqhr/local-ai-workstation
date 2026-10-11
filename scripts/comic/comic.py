#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""漫画渲染器（只做像素，不做网络）· 由 workstation/lib/comic 用 child_process 调用

    python scripts/comic/comic.py page    <漫画.json> [--layout L.json] [--out DIR] [--fonts JSON]
    python scripts/comic/comic.py contact <漫画.json> [--fonts JSON]

为什么这里只有渲染：
    生成（ComfyUI HTTP、队列、重试、日志）已经全部搬到 TypeScript：
      workstation/lib/comic/runner.ts   逐格出图
      workstation/lib/comic/render.ts   调本脚本拼页
    所以本文件不再有 --url / 轮询 / 生成代码，避免两套实现漂移。

为什么中文对白仍然用 PIL 而不是 node-canvas：
    Anima/Qwen 这类底模写中文必糊，所以文字必须后置合成；
    PIL + 微软雅黑在这台机器上已验证；纯 Node 要加原生依赖（@napi-rs/canvas），
    且 TTC 字体集合的注册要先验证。这层被 render.ts 包住，将来想换只改一个文件。

坐标约定：dialogue 的 at/size/tail 全部是**格子内 0~1 归一化值**。
"""

import argparse
import json
import math
import os
import sys

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:  # pragma: no cover
    print("需要 Pillow。用带 Pillow 的 python 跑本脚本。", file=sys.stderr)
    raise

# 默认字体候选。Node 侧（lib/comic/paths.ts）是同一份清单，可用 --fonts 覆盖。
DEFAULT_FONTS = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
    r"C:\Windows\Fonts\simsun.ttc",
]


# ==================================================================== 贴图

def fit_panel(im, size):
    """等比缩放居中贴到 size，不留裁切。"""
    tw, th = size
    sw, sh = im.size
    sc = min(tw / sw, th / sh)
    nw, nh = max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))
    out = Image.new("RGB", (tw, th), (255, 255, 255))
    out.paste(im.resize((nw, nh), Image.LANCZOS), ((tw - nw) // 2, (th - nh) // 2))
    return out


# ==================================================================== 气泡

def wrap(text, font, max_w, draw):
    lines, cur = [], ""
    for ch in text:
        if ch == "\n":
            lines.append(cur)
            cur = ""
            continue
        if draw.textlength(cur + ch, font=font) <= max_w or not cur:
            cur += ch
        else:
            lines.append(cur)
            cur = ch
    if cur:
        lines.append(cur)
    return lines


def draw_bubble(layer, cell, text, font, line_gap, kind, tail_to=None):
    """cell=(x,y,w,h) 气泡可用区域（格子内像素坐标）；tail_to 为尾巴尖的绝对坐标。"""
    draw = ImageDraw.Draw(layer)
    x, y, w, h = cell
    if kind == "narration":
        pad = max(6, int(h * 0.16))
        lines = wrap(text, font, w - 2 * pad, draw)
        asc, desc = font.getmetrics()
        lh = asc + desc + line_gap
        bh = lh * len(lines) + 2 * pad
        draw.rounded_rectangle([x, y, x + w, y + bh], radius=int(bh * 0.12),
                               fill=(255, 255, 255, 246), outline=(20, 20, 20, 255),
                               width=max(2, int(bh * 0.035)))
        ty = y + pad
        for l in lines:
            draw.text((x + w / 2, ty), l, font=font, fill=(10, 10, 10, 255), anchor="ma")
            ty += lh
        return

    pad = max(8, int(h * 0.18))
    lines = wrap(text, font, w - 2 * pad, draw)
    asc, desc = font.getmetrics()
    lh = asc + desc + line_gap
    tw = max((draw.textlength(l, font=font) for l in lines), default=0)
    bh = min(h, lh * len(lines) + 2 * pad)
    bw = min(w, max(tw + 2 * pad, bh * 0.80))
    bx, by = x + (w - bw) / 2, y + (h - bh) / 2
    r = int(bh * 0.40)

    if kind == "thought":
        cx, cy = bx + bw / 2, by + bh / 2
        pts = []
        n = 96
        for i in range(n):
            a = 2 * math.pi * i / n
            rr = 0.50 + 0.055 * math.sin(4 * a) + 0.03 * math.cos(7 * a)
            # 以 bw 为横轴、bh 为纵轴直接画椭圆，避免宽高不等时云朵变形
            pts.append((cx + bw * rr * math.cos(a), cy + bh * rr * math.sin(a)))
        draw.polygon(pts, fill=(255, 255, 255, 248))
        draw.line(pts + [pts[0]], fill=(20, 20, 20, 255), width=max(2, int(bh * 0.022)))
        if tail_to:
            tx, ty = tail_to
            for i, fr in enumerate((0.17, 0.10, 0.05)):
                rr = max(4, int(bh * fr))
                px = cx + (tx - cx) * (0.60 + 0.18 * i)
                py = cy + (ty - cy) * (0.60 + 0.18 * i)
                draw.ellipse([px - rr, py - rr, px + rr, py + rr], fill=(255, 255, 255, 248),
                             outline=(20, 20, 20, 255), width=max(2, int(bh * 0.018)))
        ty = cy - (lh * len(lines)) / 2
        for l in lines:
            draw.text((cx, ty), l, font=font, fill=(10, 10, 10, 255), anchor="ma")
            ty += lh
        return

    # 对话气泡：先画三角尾巴，再把气泡压在上面，
    # 这样尾巴与气泡交界处不会出现细刺，尾巴宽度也稳定。
    def rrect(x0, y0, w0, h0, rad):
        pts = []
        for ccx, ccy, a0 in ((x0 + rad, y0 + rad, 180), (x0 + w0 - rad, y0 + rad, 270),
                             (x0 + w0 - rad, y0 + h0 - rad, 0), (x0 + rad, y0 + h0 - rad, 90)):
            for i in range(13):
                a = math.radians(a0 + i * 90 / 12)
                pts.append((ccx + rad * math.cos(a), ccy + rad * math.sin(a)))
        return pts

    if tail_to:
        tx, ty = tail_to
        edges = [("l", bx, by + bh / 2), ("r", bx + bw, by + bh / 2),
                 ("t", bx + bw / 2, by), ("b", bx + bw / 2, by + bh)]
        side = min(edges, key=lambda e: (e[1] - tx) ** 2 + (e[2] - ty) ** 2)[0]
        half = max(9, int(bh * 0.17))
        if side == "l":
            mid, b1, b2 = (bx, ty), (bx + r * 0.7, ty - half), (bx + r * 0.7, ty + half)
        elif side == "r":
            mid, b1, b2 = (bx + bw, ty), (bx + bw - r * 0.7, ty - half), (bx + bw - r * 0.7, ty + half)
        elif side == "t":
            mid, b1, b2 = (tx, by), (tx - half, by + r * 0.7), (tx + half, by + r * 0.7)
        else:
            mid, b1, b2 = (tx, by + bh), (tx - half, by + bh - r * 0.7), (tx + half, by + bh - r * 0.7)
        tail_pts = [b1, (mid[0], mid[1]), b2]
        draw.polygon(tail_pts, fill=(255, 255, 255, 250), outline=(18, 18, 18, 255))
        draw.line(tail_pts, fill=(18, 18, 18, 255), width=max(2, int(bh * 0.040)))

    pts = rrect(bx, by, bw, bh, r)
    draw.polygon(pts, fill=(255, 255, 255, 250))
    draw.line(pts + [pts[0]], fill=(18, 18, 18, 255), width=max(2, int(bh * 0.040)))
    ty2 = by + pad
    for l in lines:
        draw.text((bx + bw / 2, ty2), l, font=font, fill=(10, 10, 10, 255), anchor="ma")
        ty2 += lh


# ==================================================================== 命令

def _load(spec_path, layout_path=None, fonts=None):
    spec = json.load(open(spec_path, encoding="utf-8"))
    lay = None
    if layout_path:
        lay = json.load(open(layout_path, encoding="utf-8"))
    return spec, lay, (fonts or DEFAULT_FONTS)


def _font_loader(cands):
    cache = {}

    def load(size):
        if size in cache:
            return cache[size]
        for p in cands:
            if os.path.exists(p):
                try:
                    cache[size] = ImageFont.truetype(p, size)
                    return cache[size]
                except Exception:
                    continue
        cache[size] = ImageFont.load_default()
        return cache[size]

    return load


def cmd_page(args):
    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    lay_path = args.layout or os.path.join(spec_dir, "layout.json")
    spec, lay, fonts = _load(spec_path, lay_path, args.fonts)
    load_font = _font_loader(fonts)

    panels_dir = os.path.join(spec_dir, "panels")
    out_dir = args.out or os.path.join(spec_dir, "pages")
    os.makedirs(out_dir, exist_ok=True)

    pw, ph = lay["panel_size"]
    gap, margin = lay.get("gap", 16), lay.get("margin", 28)
    bg = tuple(lay.get("background", [252, 250, 246]))
    line_gap = lay.get("line_gap", 8)
    sizes = lay.get("font_sizes", {})
    head = lay.get("caption_band", 52)
    by_id = {p["id"]: p for p in spec["panels"]}
    cw = margin * 2 + pw * 2 + gap
    canvas_h = head + margin + ph + margin

    made = []
    for page in spec["pages"]:
        no, cells = page["page"], page["panels"]
        page_img = Image.new("RGB", (cw, canvas_h), bg)
        layer = Image.new("RGBA", page_img.size, (0, 0, 0, 0))

        cap = page.get("caption")
        if cap:
            ImageDraw.Draw(layer).text(
                (cw / 2, head * 0.56), cap, font=load_font(lay.get("caption_size", 30)),
                fill=(40, 40, 40, 255), anchor="mm")

        for ci, pid in enumerate(cells):
            src = os.path.join(panels_dir, "%s.png" % pid)
            if not os.path.exists(src):
                print("!! 缺 %s，跳过第%d页" % (src, no), file=sys.stderr)
                continue
            ox = margin + ci * (pw + gap)
            oy = head + margin
            page_img.paste(fit_panel(Image.open(src).convert("RGB"), (pw, ph)), (ox, oy))

            items = (by_id.get(pid, {}).get("dialogue") or []) + \
                    (page.get("dialogue") or {}).get(pid, [])
            for it in items:
                gx, gy = it.get("at", [0.06, 0.06])
                gw, gh = it.get("size", [0.56, 0.24])
                tail_to = None
                if it.get("tail"):
                    tx, ty = it["tail"]
                    tail_to = (ox + tx * pw, oy + ty * ph)
                kind = it.get("kind", "speech")
                draw_bubble(layer, (ox + gx * pw, oy + gy * ph, gw * pw, gh * ph),
                            it["text"], load_font(sizes.get(kind, 30)), line_gap, kind, tail_to)

        dst = os.path.join(out_dir, "page_%02d.png" % no)
        Image.alpha_composite(page_img.convert("RGBA"), layer).convert("RGB").save(dst, quality=95)
        made.append(dst)
        n = sum(len((by_id.get(p, {}).get("dialogue") or []) +
                    (page.get("dialogue") or {}).get(p, [])) for p in cells)
        print("第%d页 -> %s  (%dx%d, %d 个对话框)" % (no, os.path.basename(dst), cw, canvas_h, n))

    print("-" * 60)
    print("完成 %d 页 -> %s" % (len(made), out_dir))
    return 0


def cmd_export(args):
    """把成品页打包成 zip，并附一份 manifest.txt。

    为什么连 manifest 一起打：成品页是可复现的产物，但复现需要种子/提示词/尺寸这些参数。
    只给几张 png，过几天就没人知道当初是用什么出的了。
    """
    import zipfile
    from datetime import datetime

    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    spec = json.load(open(spec_path, encoding="utf-8"))
    project = os.path.basename(spec_dir)
    pages_dir = os.path.join(spec_dir, "pages")

    page_files = []
    if os.path.isdir(pages_dir):
        page_files = sorted(
            f for f in os.listdir(pages_dir)
            if f.startswith("page_") and f.lower().endswith(".png")
        )
    if not page_files:
        print("!! 还没有成品页，先点「拼页」", file=sys.stderr)
        return 2

    # 导出物放 exports/ 子目录，别跟 comic.json / pages/ 混在项目根目录
    exports_dir = os.path.join(spec_dir, "exports")
    os.makedirs(exports_dir, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = args.out or os.path.join(exports_dir, "%s-%s.zip" % (project, stamp))

    # manifest 尽量写全「复现需要的参数」，但不复制整份 comic.json
    lines = [
        "项目: %s" % project,
        "标题: %s" % spec.get("title", ""),
        "导出时间: %s" % datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "",
        "角色 tag: %s" % spec.get("character_tag", ""),
        "风格 tag: %s" % spec.get("style_tag", ""),
        "负向 tag: %s" % spec.get("negative_tag", ""),
        "全篇种子: %s" % spec.get("seed", "（无，各格自带）"),
        "人设段(全篇): %s" % (spec.get("persona") or "（用词库 _persona 默认）"),
        "负向(全篇): %s" % (spec.get("negative") or "（用词库默认）"),
        "",
        "成品页 %d 张：" % len(page_files),
    ]
    for name in page_files:
        lines.append("  %s" % name)
    lines += ["", "分格："]
    for panel in spec.get("panels", []):
        lines.append("  %s  seed=%s" % (panel.get("id"), panel.get("seed", "（继承全篇）")))
        lines.append("      剧情: %s" % panel.get("scene", ""))
        for bubble in panel.get("dialogue") or []:
            lines.append("      对白[%s]: %s" % (bubble.get("kind", "speech"), bubble.get("text", "")))

    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as zf:
        for name in page_files:
            zf.write(os.path.join(pages_dir, name), name)
        if args.include_panels:
            panels_dir = os.path.join(spec_dir, "panels")
            for panel in spec.get("panels", []):
                src = os.path.join(panels_dir, "%s.png" % panel.get("id"))
                if os.path.exists(src):
                    zf.write(src, "panels/%s.png" % panel.get("id"))
        if args.include_spec:
            for extra in ("comic.json", "layout.json", "fixes.json"):
                src = os.path.join(spec_dir, extra)
                if os.path.exists(src):
                    zf.write(src, extra)
        zf.writestr("manifest.txt", "\n".join(lines) + "\n")

    size = os.path.getsize(dest)
    print("导出 %d 页 -> %s  (%.1f MB)" % (len(page_files), dest, size / 1024 / 1024))
    return 0


def cmd_contact(args):
    """把所有 panel 拼成一张联络表，方便一眼挑出要重跑的格。"""
    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    spec = json.load(open(spec_path, encoding="utf-8"))
    _, _, fonts = _load(spec_path, None, args.fonts)
    load_font = _font_loader(fonts)

    panels_dir = os.path.join(spec_dir, "panels")
    ids = [p["id"] for p in spec["panels"]]
    cw, ch, cols = 300, 386, 4
    rows = (len(ids) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cw + (cols + 1) * 8, rows * (ch + 26) + 8), (240, 238, 234))
    d = ImageDraw.Draw(sheet)
    f = load_font(20)
    for i, pid in enumerate(ids):
        src = os.path.join(panels_dir, "%s.png" % pid)
        cx = 8 + (i % cols) * (cw + 8)
        cy = 8 + (i // cols) * (ch + 26)
        if os.path.exists(src):
            sheet.paste(fit_panel(Image.open(src).convert("RGB"), (cw, ch)), (cx, cy))
        d.text((cx + cw / 2, cy + ch + 3), pid, font=f, fill=(30, 30, 30), anchor="ma")
    dst = os.path.join(spec_dir, "contact_sheet.png")
    sheet.save(dst)
    print("联络表 -> %s  (%dx%d)" % (dst, sheet.size[0], sheet.size[1]))
    return 0


def main():
    ap = argparse.ArgumentParser(description="漫画渲染器（供 Node 调用）")
    sub = ap.add_subparsers(dest="cmd", required=True)

    for name, fn, helptext in (("page", cmd_page, "拼页 + 叠中文对白"),
                               ("contact", cmd_contact, "出联络表")):
        sp = sub.add_parser(name, help=helptext)
        sp.add_argument("spec", help="漫画定义 JSON")
        sp.add_argument("--layout", default="", help="落版参数 JSON，默认 <spec 目录>/layout.json")
        sp.add_argument("--out", default="", help="输出目录，默认 <spec 目录>/pages")
        sp.add_argument("--fonts", default="", help="字体候选，JSON 数组；默认用内置清单")
        sp.set_defaults(func=fn)

    ex = sub.add_parser("export", help="打包成品页为 zip（附 manifest.txt）")
    ex.add_argument("spec", help="漫画定义 JSON")
    ex.add_argument("--out", default="", help="zip 路径，默认 <spec 目录>/<项目名>-comic.zip")
    ex.add_argument("--include-panels", action="store_true", help="连分格原图一起打包")
    ex.add_argument("--include-spec", action="store_true", help="连 comic.json/layout.json/fixes.json 一起打包")
    ex.add_argument("--fonts", default="", help="（未使用，保持参数一致）")
    ex.set_defaults(func=cmd_export)

    args = ap.parse_args()
    if args.fonts:
        args.fonts = json.loads(args.fonts)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
