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
import json
import os
import shutil
import sys

from PIL import Image, ImageDraw

DEFAULT_BG = (252, 250, 246)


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

        for index, pid in enumerate(page.get("panels") or []):
            cell = cells[index] if index < len(cells) else None
            if not cell:
                continue
            src = os.path.join(src_dir, "panels", f"{pid}.png")
            if not os.path.exists(src):
                continue
            rect = (float(cell["x"]), float(cell["y"]), float(cell["w"]), float(cell["h"]))
            poly = cell.get("poly")

            with Image.open(src) as im:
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
