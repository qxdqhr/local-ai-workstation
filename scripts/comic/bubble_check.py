#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""气泡几何自检 —— 不需要任何项目文件，也不出图。

    python scripts/comic/bubble_check.py

守的是两件**只有肉眼才发现过**的事，它们都属于「拖了框、成品不对」这一类：

  1. 气泡是否严格落在 dialogue 的 `at`/`size` 矩形上（框就是气泡本身），
     以及文字比框高时是否报 clipped 且墨迹不越出框；
  2. 尾巴是否真的画得出来 —— 早先的三角**完全落在气泡内部**、又被后画的气泡盖掉，
     结果 `tail` 拖了等于没拖（画面上永远看不到尾巴）。

用不着 Pillow 之外的依赖：直接调 comic.py 里的 draw_bubble，
把结果画在透明层上，量它的 alpha 包围盒。
"""

import importlib.util
import math
import os
import sys

from PIL import Image, ImageChops

# Windows 上默认是 GBK 代码页，打印 ✓/✗ 会直接 UnicodeEncodeError 崩掉 ——
# 这是个要人随手跑的自检，不该因为控制台编码而挂。
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # pragma: no cover
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("comicpy", os.path.join(HERE, "comic.py"))
comicpy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(comicpy)

FONT = comicpy._font_loader(comicpy.DEFAULT_FONTS)(30)
LINE_GAP = 8


def ink(cell, text, kind="speech", tail=None, **kw):
    """把一条对白画到空白层上，返回 (墨迹包围盒, 需要的高度, 是否被裁)。"""
    layer = Image.new("RGBA", (1600, 1200), (0, 0, 0, 0))
    res = comicpy.draw_bubble(layer, cell, text, FONT, LINE_GAP, kind, tail, **kw)
    return layer.getbbox(), res["need_h"], res["clipped"]


def probe(cell, text, kind="speech", tail=None, **kw):
    """同 ink()，但把那一层和渲染器报的尾巴几何也带回来。"""
    layer = Image.new("RGBA", (1600, 1200), (0, 0, 0, 0))
    res = comicpy.draw_bubble(layer, cell, text, FONT, LINE_GAP, kind, tail, **kw)
    return layer, res["need_h"], res["clipped"], res["tail"]


def white_ratio(layer, cell):
    """框内「白底」像素占比（不画字时用，免得字形干扰）。"""
    x, y, w, h = cell
    crop = layer.crop((x - 2, y - 2, x + w + 2, y + h + 2))
    r, g, b, a = crop.split()
    rgb_min = ImageChops.darker(ImageChops.darker(r, g), b)
    white_mask = rgb_min.point(lambda v: 255 if v >= 245 else 0)
    opaque_mask = a.point(lambda v: 255 if v > 200 else 0)
    white = ImageChops.multiply(white_mask, opaque_mask).histogram()[255]
    return white / float(crop.size[0] * crop.size[1])


def main():
    bad = []

    # ---- 1) 气泡 == 框（四种形状都比一遍）
    cases = [
        ((100, 200, 372, 128), "うん、また明日も一緒にやろう", "speech"),
        ((700, 200, 372, 128), "うん、また明日も一緒にやろう", "speech"),
        ((100, 500, 300, 60), "短い台詞", "speech"),
        ((500, 500, 300, 200), "縦に余裕のある枠", "narration"),
        ((900, 500, 300, 200), "雲の形", "thought"),
        ((100, 800, 400, 120), "ずっと長い台詞をここに入れてみる", "speech"),
    ]
    for cell, text, kind in cases:
        bb, _, _ = ink(cell, text, kind)
        want = (cell[0], cell[1], cell[0] + cell[2], cell[1] + cell[3])
        # 描边画在路径上（半宽在外），再加 2px 取整余量
        tol = max(3, int(min(cell[2], cell[3]) * 0.04 / 2) + 2)
        if not bb or any(abs(bb[i] - want[i]) > tol for i in range(4)):
            bad.append("%s 框 %s → 墨迹 %s（应等于框，容差 %dpx）" % (kind, cell, bb, tol))

    # ---- 2) 气泡内部必须是白底（不是只有一圈描边）
    #
    # 这一条是血换来的：文字层的裁切一度用 layer.paste(text_layer, mask) 实现，
    # 而 paste 带 mask 是「用源像素替换目标」—— 文字层空白处是透明的，
    # 于是整片白底被抹掉，成品里画面直接从气泡里透出来，看起来像「气泡没有背景」。
    # 只比 alpha 包围盒是看不出来的（描边还在），必须量内部有没有白。
    #
    # ⚠️ 这里必须**带着文字**画：抹白底那一步发生在文字裁切时，空文字会在那之前就 return，
    #    用空文字测等于什么都没测（第一版守卫就是这么假通过的）。
    #    判据是框内白像素占比：字形只吃掉两三成，四种形状都应该在 55% 以上。
    for cell, text, kind in cases:
        layer, _, _, _ = probe(cell, text, kind)
        ratio = white_ratio(layer, cell)
        if ratio < 0.55:
            bad.append("%s 框 %s：框内白底只占 %.0f%%（低于 55%%）—— 气泡没填白，画面会透出来"
                       % (kind, cell, ratio * 100))

    # ---- 3) 框太矮：必须报 clipped，且墨迹不越出框
    small = (100, 400, 372, 47)
    bb, need_h, clipped = ink(small, "うん、また明日も一緒にやろう")
    tol = max(3, int(47 * 0.04 / 2) + 2)
    if not clipped:
        bad.append("框 372×47 装不下两行 30 号字，却没有报 clipped（need_h=%.0f）" % need_h)
    if not bb or bb[1] < small[1] - tol or bb[3] > small[1] + small[3] + tol:
        bad.append("框太矮时墨迹越出了气泡：%s" % (bb,))

    # ---- 4) 尾巴要真的画出来（指向上方 200px 处）
    box = (100, 400, 372, 128)
    plain, _, _ = ink(box, "テスト")
    tailed, _, _ = ink(box, "テスト", tail=(box[0] + box[2] // 2, box[1] - 200))
    if not tailed or tailed[1] >= plain[1] - 20:
        bad.append("尾巴没画出来：无尾巴墨迹上边 %s，有尾巴 %s" % (plain and plain[1], tailed and tailed[1]))

    # ---- 5) 尾巴尖落在气泡内时不画尾巴（省得在气泡里长出一块）
    inside, _, _ = ink(box, "テスト", tail=(box[0] + 10, box[1] + 10))
    if inside != plain:
        bad.append("尾巴尖在气泡内时不该画尾巴：%s vs %s" % (inside, plain))

    # ---- 6) show_tail=False：关掉尾巴就不该有超出气泡的墨迹
    off, _, _ = ink(box, "テスト", tail=(box[0] + box[2] // 2, box[1] - 200), show_tail=False)
    if not off or off[1] < box[1] - 3:
        bad.append("show_tail=False 时仍然画了尾巴：%s" % (off,))

    # ---- 7) fill=False：不画气泡形状，只剩带白描边的字
    bare_layer, _, _, _ = probe(box, "テスト", fill=False)
    bare_ratio = white_ratio(bare_layer, box)
    if bare_ratio > 0.25:
        bad.append("fill=False 时框内白了 %.0f%% —— 白底没被去掉" % (bare_ratio * 100))
    bb_bare = bare_layer.getbbox()
    if not bb_bare:
        bad.append("fill=False 时什么都没画（字也丢了）")
    elif bb_bare[0] <= box[0] + 2 or bb_bare[2] >= box[0] + box[2] - 2:
        bad.append("fill=False 时墨迹横跨整个框（像是还画着气泡形状）：%s" % (bb_bare,))
    r, g, b, a = bare_layer.split()
    rgb_max = ImageChops.lighter(ImageChops.lighter(r, g), b)
    dark = ImageChops.multiply(rgb_max.point(lambda v: 255 if v < 80 else 0),
                               a.point(lambda v: 255 if v > 200 else 0)).histogram()[255]
    if dark < 50:
        bad.append("fill=False 时字没画上（深色像素只有 %d）" % dark)
    if white_ratio(bare_layer, box) * box[2] * box[3] < 50:
        bad.append("fill=False 时字外面那圈白描边太少了")

    # ---- 8) tail_from：尾巴从起点出去（不是自动贴最近边），且**起点→终点就是三角形的中线**
    # 起点放在气泡右上角、终点在正上方 → 尾巴的横向位置应该在起点附近，而不是框中心
    start = (box[0] + box[2] * 0.8, box[1])
    tip = (start[0], box[1] - 150)
    from_layer, _, _, tail_geo = probe(box, "テスト", tail=tip, tail_from=start)
    # 裁到气泡**上边之外**（留 6px 避开描边），否则量到的是气泡自己的上边线
    above = from_layer.crop((box[0], 0, box[0] + box[2], box[1] - 6)).getbbox()
    if not above:
        bad.append("tail_from 指定后尾巴没画出来")
    else:
        mid = box[0] + (above[0] + above[2]) / 2.0
        if abs(mid - start[0]) > 20:
            bad.append("tail_from 起点 (%.0f) 与气泡外那段尾巴的中心 (%.0f) 相差 %.0fpx —— 起点没生效"
                       % (start[0], mid, abs(mid - start[0])))
    # 渲染器报的「底边中点」必须就是起点本身，否则界面上那条虚线就不是中线
    if not tail_geo:
        bad.append("画了尾巴却没有回报 tail 几何：界面没法把虚线画成中线")
    else:
        bx_, by_ = tail_geo["base"]
        tx_, ty_ = tail_geo["tip"]
        if abs(bx_ - start[0]) > 0.01 or abs(by_ - start[1]) > 0.01:
            bad.append("回报的底边中点 (%.1f, %.1f) 与 tail_from (%.1f, %.1f) 不一致 —— 中线对不上"
                       % (bx_, by_, start[0], start[1]))
        if abs(tx_ - tip[0]) > 0.01 or abs(ty_ - tip[1]) > 0.01:
            bad.append("回报的尖 (%.1f, %.1f) 与 tail (%.1f, %.1f) 不一致" % (tx_, ty_, tip[0], tip[1]))

    # ---- 9) tail_width：给了就按给的宽度画（根部半宽 = 宽度 / 2）
    for want in (40.0, 12.0):
        _, _, _, geo = probe(box, "テスト", tail=(box[0] + 40, box[1] - 120), tail_width=want)
        if not geo:
            bad.append("tail_width=%.0f 时没画尾巴" % want)
        elif abs(geo["half"] - want / 2.0) > 0.01:
            bad.append("tail_width=%.0f 按说半宽 %.1f，实际 %.1f" % (want, want / 2.0, geo["half"]))
    # 不给宽度时按老规矩自动算（跟气泡高度、尾巴长度走），至少不该是 0
    _, _, _, auto_geo = probe(box, "テスト", tail=(box[0] + 40, box[1] - 120))
    if not auto_geo or auto_geo["half"] <= 0:
        bad.append("没给 tail_width 时算不出宽度：%s" % (auto_geo,))

    # ---- 10) 自动贴边时也要回报几何（那时底边中点在「最近那条边」往内躲 r*0.7 的位置，
    #          不是气泡中心 —— 界面那条线必须从那儿画出去，否则会跟真实尾巴错开）
    _, _, _, auto_tail = probe(box, "テスト", tail=(box[0] + box[2] / 2, box[1] - 120))
    if not auto_tail:
        bad.append("自动贴边时没有回报 tail 几何")
    else:
        bx_, by_ = auto_tail["base"]
        slack = 0.6 * min(box[2], box[3]) + 6      # 允许的「往内躲」距离
        near_top = abs(by_ - box[1]) <= slack and box[0] <= bx_ <= box[0] + box[2]
        near_bottom = abs(by_ - (box[1] + box[3])) <= slack and box[0] <= bx_ <= box[0] + box[2]
        near_left = abs(bx_ - box[0]) <= slack and box[1] <= by_ <= box[1] + box[3]
        near_right = abs(bx_ - (box[0] + box[2])) <= slack and box[1] <= by_ <= box[1] + box[3]
        if not (near_top or near_bottom or near_left or near_right):
            bad.append("自动贴边时底边中点 (%.0f, %.0f) 不在气泡任何一条边附近 —— 界面那条线会画歪"
                       % (bx_, by_))

    # ---- 11) 尾巴与气泡的交界处不能有横穿的黑线
    #
    # 用户的原话：「三角形和气泡矩形相交处不要有黑线分隔开，现在反倒是两个图形的硬拼装」。
    # 成因是尾巴描一圈、气泡再描一圈，气泡的线从尾巴根部横穿过去。
    # 现在两边各自擦掉落在对方内部的那截线，交界处沿尾巴中线应该是**白的**。
    for label, box2, tip2, from2, width2 in (
        ("自动贴边", (100, 400, 372, 128), (286, 250), None, None),
        ("起点在气泡边上", (100, 400, 372, 128), (150, 250), (150, 400), None),
        ("起点在气泡角上（底边会探出圆角）", (100, 400, 372, 128), (120, 240), (120, 400), None),
        ("起点在气泡内", (100, 400, 372, 128), (150, 250), (150, 450), None),
    ):
        layer2, _, _, geo2 = probe(box2, "", tail=tip2, tail_from=from2, tail_width=width2)
        if not geo2:
            bad.append("交界检查（%s）：没有回报尾巴几何" % label)
            continue
        bx_, by_ = geo2["base"]
        tx_, ty_ = geo2["tip"]
        span2 = math.hypot(tx_ - bx_, ty_ - by_)
        ux, uy = (tx_ - bx_) / span2, (ty_ - by_) / span2
        dark = 0
        for step in range(3, 26):
            px, py = int(round(bx_ + ux * step)), int(round(by_ + uy * step))
            r, g, b, a = layer2.getpixel((px, py))
            if a > 128 and min(r, g, b) < 90:
                dark += 1
        if dark:
            bad.append("交界检查（%s）：沿尾巴中线有 %d 个深色像素 —— 根部被横穿了一道线" % (label, dark))

    load_font = comicpy._font_loader(comicpy.DEFAULT_FONTS)
    heights = []
    for size in (9, 32):
        font, gap = comicpy.bubble_font({"font_size": size, "font_family": "songti"}, load_font, 30, 8)
        layer = Image.new("RGBA", (400, 200))
        result = comicpy.draw_bubble(layer, (20, 20, 240, 100), "小字测试", font, gap, "speech")
        heights.append(result["need_h"])
    if heights[0] >= heights[1]:
        bad.append("调整字号没有改变文字高度：%s" % heights)

    masks = set()
    for style in ("rounded", "ellipse", "box", "cloud", "burst"):
        layer = Image.new("RGBA", (400, 200))
        comicpy.draw_bubble(layer, (20, 20, 240, 100), "", FONT, LINE_GAP, "speech", style=style)
        masks.add(layer.getchannel("A").tobytes())
    if len(masks) != 5:
        bad.append("五种气泡样式没有画出不同轮廓")

    for line in bad:
        print("✗ %s" % line)
    print("气泡几何自检：%s" % ("全部通过 ✓" if not bad else "%d 项失败 ✗" % len(bad)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
