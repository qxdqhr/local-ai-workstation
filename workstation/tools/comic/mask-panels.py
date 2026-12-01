"""
不规则分格的「预遮罩」步骤（2026-12-01，第二版）

问题（用户指出）：左列格子是矩形，但斜切的可见区一直延伸到主格边线，
拼出来中间留了一个越来越宽的三角白缝 —— 因为遮罩层是按「格子矩形」建的，
多边形的右半边落在矩形外面，那里没有像素可填。

现在改成：**按多边形的外接矩形（bbox）建画布**。
左列每格先用「一直到斜缝」的宽矩形铺图、再按梯形遮罩切掉右斜边，
于是左列的右斜边与主格的左斜边严丝合缝。
为了不改渲染器，影子 spec 里的格子 x/y/w/h 直接改成 bbox，
同时把该格对白框的 at/size/尾巴从「原矩形」换算到「bbox」坐标系。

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


def remap_point(point, rect, box):
    rx, ry, rw, rh = rect
    bx, by, bw, bh = box
    return [(rx + point[0] * rw - bx) / bw, (ry + point[1] * rh - by) / bh]


def remap_dialogue(items, rect, box):
    """对白框坐标从「格子矩形」换算到「bbox」坐标系。"""
    out = []
    rx, ry, rw, rh = rect
    bx, by, bw, bh = box
    for item in items or []:
        clone = dict(item)
        if isinstance(clone.get("at"), list):
            clone["at"] = [round(v, 5) for v in remap_point(clone["at"], rect, box)]
        if isinstance(clone.get("size"), list):
            clone["size"] = [round(clone["size"][0] * rw / bw, 5), round(clone["size"][1] * rh / bh, 5)]
        for key in ("tail", "tail_from"):
            if isinstance(clone.get(key), list):
                clone[key] = [round(v, 5) for v in remap_point(clone[key], rect, box)]
        out.append(clone)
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

    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(os.path.join(out_dir, "panels"), exist_ok=True)
    if os.path.exists(layout_path):
        shutil.copy(layout_path, os.path.join(out_dir, "layout.json"))

    panels_by_id = {p["id"]: p for p in spec.get("panels") or []}
    baked = 0

    for page in spec.get("pages") or []:
        cells = page.get("cells") or []
        for index, pid in enumerate(page.get("panels") or []):
            cell = cells[index] if index < len(cells) else None
            if not cell:
                continue
            src = os.path.join(src_dir, "panels", f"{pid}.png")
            dst = os.path.join(out_dir, "panels", f"{pid}.png")
            if not os.path.exists(src):
                continue
            poly = cell.get("poly")
            rect = (float(cell["x"]), float(cell["y"]), float(cell["w"]), float(cell["h"]))
            if not isinstance(poly, list) or len(poly) < 3:
                shutil.copy(src, dst)
                continue

            box = bbox_of(poly)
            bw, bh = int(round(box[2])), int(round(box[3]))
            with Image.open(src) as im:
                im = im.convert("RGB")
                # cover：铺满 bbox（多出来的部分裁掉），这样多边形里不会出现底色带
                ratio = max(bw / im.width, bh / im.height)
                nw, nh = max(1, int(im.width * ratio)), max(1, int(im.height * ratio))
                resized = im.resize((nw, nh), Image.LANCZOS)
                ox = int((nw - bw) / 2)
                oy = int((nh - bh) / 2)
                fitted = resized.crop((ox, oy, ox + bw, oy + bh))

            mask = Image.new("L", (bw, bh), 0)
            rel = [(px - box[0], py - box[1]) for px, py in poly]
            ImageDraw.Draw(mask).polygon(rel, fill=255)
            canvas = Image.new("RGB", (bw, bh), bg)
            canvas.paste(fitted, (0, 0), mask)
            canvas.save(dst)
            baked += 1

            # 影子 spec：格子改成 bbox，对白框坐标跟着换算
            cell["x"], cell["y"], cell["w"], cell["h"] = box
            cell.pop("poly", None)
            panel = panels_by_id.get(pid)
            if panel is not None:
                panel["dialogue"] = remap_dialogue(panel.get("dialogue"), rect, box)
            page_dialogue = (page.get("dialogue") or {}).get(pid)
            if page_dialogue:
                page["dialogue"][pid] = remap_dialogue(page_dialogue, rect, box)

    for page in spec.get("pages") or []:
        for cell in page.get("cells") or []:
            cell.pop("poly", None)
    json.dump(spec, open(os.path.join(out_dir, "comic.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    print(f"已按 bbox 烘多边形遮罩 {baked} 格 → {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
