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
import hashlib
import json
import math
import os
import re
import sys

try:
    from PIL import Image, ImageChops, ImageDraw, ImageFont
except ImportError:  # pragma: no cover
    print("需要 Pillow。用带 Pillow 的 python 跑本脚本。", file=sys.stderr)
    raise

# 默认字体候选（2026-11-20 迁移解耦）。
# 平时由 Node 侧（packages/core/src/comic/paths.ts，读 config.json 的 fonts）通过 --fonts 传进来；
# 这里保留一份跨平台兜底，方便单独手跑脚本：
#   Windows → 微软雅黑 / 黑体 / 宋体
#   macOS   → 苹方 / 华文黑体
#   Linux   → Noto CJK / 文泉驿 / AR PL
DEFAULT_FONTS = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
    r"C:\Windows\Fonts\simsun.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "/System/Library/Fonts/STHeiti Medium.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
    "/usr/share/fonts/truetype/arphic/uming.ttc",
]
WINDOWS_BUBBLE_FONTS = {
    "yahei": "msyh.ttc",
    "heiti": "simhei.ttf",
    "songti": "simsun.ttc",
    "kaiti": "simkai.ttf",
    "fangsong": "simfang.ttf",
}


# ==================================================================== 贴图

def panel_fit_geometry(source, size):
    tw, th = size
    sw, sh = source
    sc = min(tw / sw, th / sh)
    nw, nh = max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))
    return nw, nh, (tw - nw) // 2, (th - nh) // 2


def fit_panel(im, size):
    """等比缩放居中贴到 size，不留裁切。"""
    nw, nh, x, y = panel_fit_geometry(im.size, size)
    out = Image.new("RGB", size, (255, 255, 255))
    out.paste(im.resize((nw, nh), Image.LANCZOS), (x, y))
    return out


def paste_breakout(canvas, overlay, placement, source_size, rect, neighbors):
    """叠加独立前景，越界部分仅可沿选定格边伸进留白。"""
    if overlay.getchannel("A").getextrema() in ((0, 0), (255, 255)):
        raise ValueError("出格前景需要同时包含可见内容和透明区域")
    x, y, width, height = map(int, rect)
    fit_w, fit_h, fit_x, fit_y = panel_fit_geometry(source_size, (width, height))
    w, h, _, _ = panel_fit_geometry(overlay.size, (fit_w, fit_h))
    scale = placement["scale"]
    if not (0.25 <= scale <= 2 and 0 <= placement["reach"] <= 0.5
            and -1 <= placement["x"] <= 1 and -1 <= placement["y"] <= 1):
        raise ValueError("位置或比例超出范围")
    ow, oh = max(1, round(w * scale)), max(1, round(h * scale))
    dx = x + fit_x + round((fit_w - ow) / 2 + placement["x"] * width)
    dy = y + fit_y + round((fit_h - oh) / 2 + placement["y"] * height)
    overlay = overlay.resize((ow, oh), Image.LANCZOS)
    allowed = [x, y, x + width - 1, y + height - 1]
    edge = placement["edge"]
    side = ("left", "top", "right", "bottom").index(edge)
    extension = round((width if side % 2 == 0 else height) * placement["reach"])
    allowed[side] += -extension if side < 2 else extension
    mask = Image.new("L", overlay.size)
    draw = ImageDraw.Draw(mask)
    draw.rectangle((allowed[0] - dx, allowed[1] - dy, allowed[2] - dx, allowed[3] - dy), fill=255)
    for nx, ny, nw, nh in neighbors:
        nx, ny, nw, nh = map(int, (nx, ny, nw, nh))
        draw.rectangle((nx - dx, ny - dy, nx + nw - 1 - dx, ny + nh - 1 - dy), fill=0)
    alpha = overlay.getchannel("A")
    overlay.putalpha(ImageChops.multiply(alpha, mask))
    canvas.paste(overlay, (dx, dy), overlay)


def cmd_breakout_layers(args):
    """把两张独立生成的图整理成同尺寸的角色层、背景层和普通分格预览。"""
    with Image.open(args.background) as raw, Image.open(args.character) as character:
        background = raw.convert("RGB")
        foreground = character.convert("RGBA")
    if background.size != foreground.size:
        raise ValueError("角色图和背景图尺寸不一致")
    alpha = foreground.getchannel("A")
    if alpha.getextrema() == (255, 255) and not args.require_alpha:
        r, g, b = foreground.convert("RGB").split()
        excess = ImageChops.subtract(g, ImageChops.lighter(r, b))
        candidate = ImageChops.multiply(
            excess.point(lambda n: 255 if n >= 35 else 0),
            g.point(lambda n: 255 if n >= 85 else 0),
        )
        w, h = candidate.size
        border = [(x, y) for x in range(w) for y in (0, h - 1)]
        border += [(x, y) for y in range(1, h - 1) for x in (0, w - 1)]
        for point in border:
            if candidate.getpixel(point) == 255:
                ImageDraw.floodfill(candidate, point, 128)
        alpha = candidate.point(lambda n: 0 if n == 128 else 255)
        if sum(alpha.getpixel(point) == 0 for point in border) < len(border) * 0.6:
            if not args.matte_model:
                raise ValueError("角色图没有可可靠移除的纯色底")
            alpha = local_matte(foreground.convert("RGB"), args.matte_model)
        foreground.putalpha(alpha)
    mask = alpha.point(lambda n: 255 if n >= 128 else 0)
    coverage = mask.histogram()[255] / (foreground.width * foreground.height)
    if alpha.getextrema()[0] > 32 or not (0.035 <= coverage <= 0.85):
        raise ValueError("角色透明层无效或未完整分离")
    left, top, right, bottom = mask.getbbox()
    width, height = right - left, bottom - top
    center = mask.crop((left + round(width * 0.36), top + round(height * 0.12),
                        left + round(width * 0.64), top + round(height * 0.36)))
    if center.histogram()[255] < center.width * center.height * 0.35:
        raise ValueError("角色头部中心大面积透明，需重出角色")
    foreground.save(args.foreground_out)
    Image.alpha_composite(background.convert("RGBA"), foreground).convert("RGB").save(args.composite_out)
    return 0


def local_matte(image, model_path):
    import numpy as np
    import torch
    from transformers import AutoModelForImageSegmentation
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    model = AutoModelForImageSegmentation.from_pretrained(
        model_path, trust_remote_code=True, local_files_only=True
    ).to("cpu").eval()
    pixels = np.array(image.resize((640, 640), Image.LANCZOS), dtype=np.float32)
    sample = torch.from_numpy(pixels / 255.0 - 0.5).permute(2, 0, 1).unsqueeze(0)
    with torch.inference_mode():
        prediction = model(sample)[0][0][0, 0]
    # 保留原图 RGB，仅替换透明度。限制外缘的小噪点。
    prediction = ((prediction - 0.1) / 0.85).clamp(0, 1)
    return Image.fromarray((prediction.numpy() * 255).astype(np.uint8)).resize(image.size, Image.LANCZOS)


def inset_foreground(canvas, foreground, background, rect, fill, dialogue):
    """相同坐标贴两层，仅对背景收框；人物和分格的页面占位不动。"""
    x, y, width, height = map(int, rect)
    if foreground.size != background.size:
        return False
    nw, nh, dx, dy = panel_fit_geometry(foreground.size, (width, height))
    overlay = Image.new("RGBA", (width, height))
    overlay.paste(foreground.resize((nw, nh), Image.LANCZOS), (dx, dy))
    silhouette = overlay.getchannel("A").point(lambda n: 255 if n >= 128 else 0)
    box = silhouette.getbbox()
    if not box:
        return False
    distances = (box[0], box[1], width - box[2], height - box[3])
    raw_mask = foreground.getchannel("A").point(lambda n: 255 if n >= 128 else 0)
    fw, fh = raw_mask.size
    edges = ((0, 0, 1, fh), (0, 0, fw, 1), (fw - 1, 0, fw, fh), (0, fh - 1, fw, fh))
    span = min(width, height)
    candidates = sorted(range(4), key=lambda side: distances[side])
    for side in candidates:
        raw_edge = raw_mask.crop(edges[side])
        if distances[side] < max(1, round(span * 0.004)) or raw_edge.histogram()[255] > max(raw_edge.size) * 0.02:
            continue
        inset = max(round(span * 0.035), distances[side] + max(4, round(span * 0.025)))
        if inset > round(span * 0.16):
            break
        cut = [0, 0, width, height]
        cut[side] += inset if side < 2 else -inset
        strip = (0, 0, inset, height) if side == 0 else (0, 0, width, inset) if side == 1 else (
            width - inset, 0, width, height) if side == 2 else (0, height - inset, width, height)
        if silhouette.crop(strip).histogram()[255] < max(6, width * height * 0.0006):
            continue
        if any(
            g[0] * width < strip[2] and (g[0] + s[0]) * width > strip[0]
            and g[1] * height < strip[3] and (g[1] + s[1]) * height > strip[1]
            for g, s in ((item.get("at", [0.06, 0.06]), item.get("size", [0.56, 0.24])) for item in dialogue)
        ):
            continue
        fitted = fit_panel(background.convert("RGB"), (width, height))
        canvas.paste(fill, (x, y, x + width, y + height))
        canvas.paste(fitted.crop(cut), (x + cut[0], y + cut[1]))
        canvas.paste(overlay, (x, y), overlay)
        return True
    return False


# ==================================================================== 版面模板
# 2026-11-22：单页多分镜。模板按"格数"固定，保证确定性（LLM 只决定要几格）。
# cells 用网格坐标 (x, y, w, h)，单位是"一格"，w/h > 1 表示跨格。
PAGE_TEMPLATES = {
    1: {"cols": 1, "rows": 1, "cells": [(0, 0, 1, 1)]},
    2: {"cols": 2, "rows": 1, "cells": [(0, 0, 1, 1), (1, 0, 1, 1)]},
    # 三格：竖排三连（手机阅读友好）。不用"上大下二"——大格会变成横图，
    # 竖屏视频里横图缩得很小，反而更差。
    3: {"cols": 1, "rows": 3, "cells": [(0, 0, 1, 1), (0, 1, 1, 1), (0, 2, 1, 1)]},
    4: {"cols": 2, "rows": 2, "cells": [(0, 0, 1, 1), (1, 0, 1, 1), (0, 1, 1, 1), (1, 1, 1, 1)]},
}


def page_template(lay, count):
    """取版面模板：优先 layout.json 的 templates（按格数键），否则用内置。"""
    custom = (lay.get("templates") or {}).get(str(count))
    if isinstance(custom, dict) and custom.get("cells"):
        return custom
    return PAGE_TEMPLATES.get(count) or PAGE_TEMPLATES[2]


def template_size(lay, tpl):
    """模板对应的页面内容尺寸（像素）。"""
    pw, ph = lay["panel_size"]
    gap = lay.get("gap", 16)
    cols, rows = tpl["cols"], tpl["rows"]
    return pw * cols + gap * (cols - 1), ph * rows + gap * (rows - 1)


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


def rrect(x0, y0, w0, h0, rad):
    """圆角矩形的顶点（四段圆弧拼起来）。"""
    pts = []
    for ccx, ccy, a0 in ((x0 + rad, y0 + rad, 180), (x0 + w0 - rad, y0 + rad, 270),
                         (x0 + w0 - rad, y0 + h0 - rad, 0), (x0 + rad, y0 + h0 - rad, 90)):
        for i in range(13):
            a = math.radians(a0 + i * 90 / 12)
            pts.append((ccx + rad * math.cos(a), ccy + rad * math.sin(a)))
    return pts


def _tail_points(bx, by, bw, bh, tail_to, r, tail_from=None, tail_width=None):
    """尾巴三角形的三个顶点：底边两点（起点那端）、尖落在 tail 上。

    历史坑：早先这里的「尖」取的是气泡边上离 tail 最近的那个点，底边两点也在气泡里 ——
    于是整个三角形**完全落在气泡矩形内部**，又被后画的气泡盖掉，尾巴从来没露出来过。
    现在尖就是 tail（界面上那个能拖的圆点），底边留在气泡内侧，交界处不会出现细刺。

    tail_from 给了就用它当底边中心（界面上第二个圆点：尾巴从哪儿出去），
    底边与「起点→终点」垂直 —— 也就是说**起点到终点那条线正好是这个三角形的中线**；
    没给就自动贴离 tail 最近的那条边（那时底边中心是边上的某一点，不是气泡中心）。

    tail_width 给了就是根部宽度（像素，和 cell 同一套单位），不给按老规矩自动算：
    越长越宽（免得离得远成一根针），且有上限（免得涨成一把楔子）。

    返回 (b1, 尖, b2)，或 None 表示这条不该画。
    """
    tx, ty = tail_to
    span = math.hypot(tx - (bx + bw / 2), ty - (by + bh / 2))
    if tail_width is not None:
        half = max(1.0, float(tail_width) / 2.0)
    else:
        half = min(max(9.0, bh * 0.17 + span * 0.03), max(9.0, span * 0.40))

    if tail_from:
        fx, fy = tail_from
        ax, ay = tx - fx, ty - fy
        dist = math.hypot(ax, ay)
        if dist < 1:
            return None
        # 底边与「起点→终点」垂直 → 起点到终点那条线就是三角形的中线
        px, py = -ay / dist, ax / dist
        return [(fx + px * half, fy + py * half), (tx, ty), (fx - px * half, fy - py * half)]

    edges = [("l", bx, by + bh / 2), ("r", bx + bw, by + bh / 2),
             ("t", bx + bw / 2, by), ("b", bx + bw / 2, by + bh)]
    side = min(edges, key=lambda e: (e[1] - tx) ** 2 + (e[2] - ty) ** 2)[0]
    inset = max(2.0, r * 0.7)

    if side in ("t", "b"):
        px = min(max(tx, bx + r), bx + bw - r)
        base = (px, by + inset) if side == "t" else (px, by + bh - inset)
        b1, b2 = (px - half, base[1]), (px + half, base[1])
    else:
        py = min(max(ty, by + r), by + bh - r)
        base = (bx + inset, py) if side == "l" else (bx + bw - inset, py)
        b1, b2 = (base[0], py - half), (base[0], py + half)

    if math.hypot(tx - base[0], ty - base[1]) < 1:
        return None
    return [b1, (tx, ty), b2]


def draw_bubble(layer, cell, text, font, line_gap, kind, tail_to=None, tail_from=None,
                fill=True, show_tail=True, tail_width=None, style=None, border_width=None, border_scale=1):
    """把一条对白画进 cell=(x, y, w, h)。

    **cell 就是气泡本身**：成品里气泡的位置与大小严格等于这个矩形。
    界面上那个能拖能缩的「位置框」画的就是它，所以这里不能按文字重算尺寸 ——
    早先按「可用区域」实现（气泡缩到文字大小、再居中放在框里），
    结果是拖了框、成品里的气泡既不在那个位置、也不是那个大小。

    fill=False：不画气泡（无白底、无描边），文字带一圈白描边直接压在画面上
                （与有声漫画的「字幕模式」同一路子）。框仍然决定文字块的位置和换行宽度。
    show_tail=False：这一条不画尾巴（tail 坐标保留着，随时能再打开）。
    tail_width：尾巴根部宽度（像素，和 cell 同一套单位）；不给就按老规矩自动算。

    文字放不进框就**按框裁切**（越出气泡的墨迹一律不画），并由返回值告诉调用方，
    由调用方提示用户把框拖大一点或缩短台词。无白底时不裁 —— 没有可见的边界可越，
    硬裁只会把字切一半；放不下照样告警，让用户去把框拖大。

    **返回一个字典**：{"need_h", "clipped", "tail"}。
    `tail` 是这条尾巴**实际画在哪**（底边中点 base / 尖 tip / 半宽 half，坐标与 cell 同单位），
    没画尾巴就是 None —— 界面拿它把那条虚线正好画成三角形的中线，
    而不是自己再算一遍（算第二遍必然和这里分叉）。
    """
    x, y, w, h = (float(v) for v in cell)
    w, h = max(1.0, w), max(1.0, h)
    draw = ImageDraw.Draw(layer)
    lines, lh, need_h, pad = text_fit(text, font, bubble_text_width(w, style, fill), line_gap, draw)
    too_tall = need_h > h
    clipped = too_tall and fill          # 无白底时没有可见边界可越，不裁
    pad_y = min(pad, max(0.0, h / 4)) if too_tall else min(pad, (h - need_h) / 2)

    # 放不下时改成贴顶：看到的是台词的**开头**，而不是上下两头各被切一半
    ty0 = y + pad_y if too_tall else y + (h - need_h) / 2
    cx, cy = x + w / 2, y + h / 2
    tail_info = None

    if not fill:
        # 无白底：只有字 + 一圈白描边（压在深色画面上也读得清），不画形状所以也不用裁切
        bare = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        bd = ImageDraw.Draw(bare)
        stroke = max(2, int(getattr(font, "size", 30) * 0.11))
        ty = ty0
        for l in lines:
            bd.text((cx, ty), l, font=font, fill=(10, 10, 10, 255), anchor="ma",
                    stroke_width=stroke, stroke_fill=(255, 255, 255, 255))
            ty += lh
        layer.alpha_composite(bare)
        return {"need_h": need_h, "clipped": clipped, "tail": None}
    # 圆角半径跟着框走：对话气泡偏圆（原来是胶囊感），旁白方框只倒一点点角
    style = style or {"narration": "box", "thought": "cloud"}.get(kind, "rounded")
    radius_ratio = 0.12 if style == "box" else 0.40
    r = int(min(max(4.0, min(w, h) * radius_ratio), w / 2, h / 2))
    # 描边宽度：心里话的云朵细一点，别的跟着框走
    stroke_w = max(2, int(min(w, h) * (0.022 if style == "cloud" else 0.040)))
    custom_border = (isinstance(border_width, (int, float)) and not isinstance(border_width, bool)
                     and math.isfinite(border_width))
    if custom_border:
        stroke_w = max(1, round(max(1, min(32, border_width)) * border_scale))
    tail_pts = None

    if style == "cloud":
        # 云朵内切在框里：以框为横纵轴画带起伏的椭圆，避免宽高不等时变形。
        # 四个方向**各自**归一化 —— 起伏函数的峰值不在正南正北，只按整体极值缩放的话，
        # 云朵会有一侧缩进框内约 10%，「拖了多大就画多大」对心里话就不成立。
        n = 96
        raw = [(0.50 + 0.055 * math.sin(4 * (2 * math.pi * i / n))
                + 0.03 * math.cos(7 * (2 * math.pi * i / n))) for i in range(n)]
        comp = [(raw[i] * math.cos(2 * math.pi * i / n), raw[i] * math.sin(2 * math.pi * i / n))
                for i in range(n)]
        lim = [max([c[0] for c in comp if c[0] > 0] or [1.0]),
               max([-c[0] for c in comp if c[0] < 0] or [1.0]),
               max([c[1] for c in comp if c[1] > 0] or [1.0]),
               max([-c[1] for c in comp if c[1] < 0] or [1.0])]
        pts = []
        for dx, dy in comp:
            pts.append((cx + w / 2 * dx / (lim[0] if dx > 0 else lim[1]),
                        cy + h / 2 * dy / (lim[2] if dy > 0 else lim[3])))
        shape = pts
        if tail_to and show_tail and kind != "narration":
            tx, ty = tail_to
            for i, fr in enumerate((0.17, 0.10, 0.05)):
                rr = max(4, int(min(w, h) * fr))
                px = cx + (tx - cx) * (0.60 + 0.18 * i)
                py = cy + (ty - cy) * (0.60 + 0.18 * i)
                draw.ellipse([px - rr, py - rr, px + rr, py + rr], fill=(255, 255, 255, 248),
                             outline=(20, 20, 20, 255),
                             width=stroke_w if custom_border else max(2, int(min(w, h) * 0.018)))
            # 心里话的尾巴是一串小圆：中线就是「气泡中心 → 尖」那条
            tail_info = {"base": [cx, cy], "tip": [tx, ty], "half": min(w, h) * 0.05}
    else:
        if style in ("ellipse", "burst"):
            count = 72 if style == "ellipse" else 32
            shape = []
            for i in range(count):
                angle = 2 * math.pi * i / count
                scale = 0.80 if style == "burst" and i % 2 else 1.0
                shape.append((cx + w / 2 * scale * math.cos(angle), cy + h / 2 * scale * math.sin(angle)))
        else:
            shape = rrect(x, y, w, h, r)
        # 对话气泡：先画尾巴（填白 + 描边），再把气泡本体压上去。
        if kind != "narration" and tail_to and show_tail:
            inside = x <= tail_to[0] <= x + w and y <= tail_to[1] <= y + h
            tail_pts = None if (inside and not tail_from) else _tail_points(
                x, y, w, h, tail_to, r, tail_from or ((cx, cy) if style in ("ellipse", "burst") else None),
                tail_width)
            if tail_pts:
                b1, apex, b2 = tail_pts
                # 只填白 + 描**两条侧边**：底边不描。
                # 底边就在气泡里（或被气泡盖住），一旦描上，起点正好落在气泡轮廓上时
                # 那道线就会从尾巴根部横穿出来 —— 又是「两个图形硬拼」的样子。
                draw.polygon(tail_pts, fill=(255, 255, 255, 250))
                draw.line([b1, apex, b2], fill=(18, 18, 18, 255), width=stroke_w, joint="curve")
                tail_info = {
                    "base": [(b1[0] + b2[0]) / 2.0, (b1[1] + b2[1]) / 2.0],
                    "tip": [apex[0], apex[1]],
                    "half": math.hypot(b1[0] - b2[0], b1[1] - b2[1]) / 2.0,
                }

    # 气泡本体：填白（尾巴也填白，同色，先后无所谓）。
    draw.polygon(shape, fill=(255, 255, 255, 250))
    if tail_pts:
        draw.polygon(tail_pts, fill=(255, 255, 255, 250))

    # 描边：把「气泡 + 尾巴」当成**一个形状**来画线。
    #
    # 早先是尾巴描一圈、气泡再描一圈 —— 气泡的线会从尾巴根部横穿过去，
    # 看起来就是两个图形硬拼在一起（用户的原话：「相交处不要有黑线分隔开」）。
    # 现在每个部件的线只保留**没被另一个部件盖住**的那部分，合起来正好是并集的外轮廓：
    # 一条连续的线，尾巴从气球上长出来，而不是贴上去的。
    ink = (18, 18, 18, 255)
    if not tail_pts:
        draw.line(shape + [shape[0]], fill=ink, width=stroke_w, joint="curve")
    else:
        def mask_of(pts):
            m = Image.new("L", layer.size, 0)
            ImageDraw.Draw(m).polygon(pts, fill=255)
            return m

        rect_mask = mask_of(shape)
        tail_mask = mask_of(tail_pts)

        def stroke_clipped(pts, clip_mask):
            """画一圈线，但擦掉落在另一个部件内部的那部分。"""
            tmp = Image.new("RGBA", layer.size, (0, 0, 0, 0))
            ImageDraw.Draw(tmp).line(pts, fill=ink, width=stroke_w, joint="curve")
            tmp.putalpha(ImageChops.multiply(tmp.getchannel("A"), ImageChops.invert(clip_mask)))
            layer.alpha_composite(tmp)

        stroke_clipped(tail_pts + [tail_pts[0]], rect_mask)   # 尾巴三条边，去掉伸进气泡里的
        stroke_clipped(shape + [shape[0]], tail_mask)         # 气泡轮廓，去掉被尾巴盖住的

    if not text:
        return {"need_h": need_h, "clipped": False, "tail": tail_info}

    # 文字画在临时层上，只保留气泡形状**以内**的部分，再叠回气泡上。
    #
    # ⚠️ 这里必须用 alpha_composite，不能用 layer.paste(text_layer, mask)：
    #    paste 带 mask 是「用源像素替换目标像素」，而文字层的空白处是 (0,0,0,0) ——
    #    于是气泡的白底会被整片抹成透明，成品里只剩一圈描边和字，画面直接从气泡里透出来。
    #    这个 bug 只有量像素才发现（缩略图里浅色地面看着也像白底），所以 bubble_check.py 现在守着它。
    text_layer = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    td = ImageDraw.Draw(text_layer)
    ty = ty0
    for l in lines:
        td.text((cx, ty), l, font=font, fill=(10, 10, 10, 255), anchor="ma")
        ty += lh
    mask = Image.new("L", layer.size, 0)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    text_layer.putalpha(ImageChops.multiply(text_layer.getchannel("A"), mask))
    layer.alpha_composite(text_layer)
    return {"need_h": need_h, "clipped": clipped, "tail": tail_info}


def abs_pt(p, ox, oy, pw, ph):
    """格子内 0~1 的点 -> 页面绝对坐标（尾巴起点/终点都要走这一步）。"""
    return (ox + p[0] * pw, oy + p[1] * ph)


def _pad_for(w):
    """文字与气泡内壁的呼吸位。**只看宽度**：如果它还随高度变，
    「按文字算需要多高」就变成一个发散的不动点（高度→pad→需要更高→pad 更大…）。"""
    return min(max(4, int(w * 0.06)), 16, max(2, int(w / 4)))


def text_fit(text, font, w, line_gap, draw):
    """按框宽换行，返回 (lines, lh, 需要的块高, 呼吸位)。

    draw_bubble 与 fit-dialogue 共用这一套算法 —— 两边如果各写一份，
    「提示说需要 96px、撑开后又还是差 2px」这种偏差就会冒出来。
    """
    pad = _pad_for(w)
    lines = wrap(text, font, max(4.0, w - 2 * pad), draw) or [""]
    asc, desc = font.getmetrics()
    lh = asc + desc + line_gap
    return lines, lh, lh * len(lines), pad


def bubble_text_width(width, style, fill):
    if fill and style in ("ellipse", "cloud", "burst"):
        return width * (0.66 if style == "burst" else 0.72)
    return width


def needed_box_height(text, font, w, line_gap, draw):
    """这条台词要多高的框才刚好装下（含上下呼吸位）。"""
    _, _, need, pad = text_fit(text, font, w, line_gap, draw)
    return need + 2 * pad


def cmd_fit(args):
    """把每条对白的框撑到刚好装下它自己的台词（只改高度，位置/宽度不动）。

    为什么需要它：`at`/`size` 早先是「可用区域」语义 —— 气泡会按文字自己缩身，
    所以历史项目里拖出来的框普遍比台词矮（旧成品里字是画到气泡外面的）。
    改成「框 = 气泡」之后那些框会裁字，这个子命令就是一次性的迁移工具。
    默认只打印对比表，加 --apply 才写回（并留一份 .bak）。
    """
    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    lay_path = args.layout or os.path.join(spec_dir, "layout.json")
    spec, lay, fonts = _load(spec_path, lay_path, args.fonts)
    load_font = _font_loader(fonts)
    draw = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    pw, ph = lay["panel_size"]
    line_gap = lay.get("line_gap", 8)
    sizes = lay.get("font_sizes", {})

    rows = []

    panel_styles = {panel["id"]: panel.get("dialogueDefaults") or {} for panel in spec["panels"]}

    def fit_one(pid, idx, it):
        it_styled = {**(spec.get("dialogueDefaults") or {}), **panel_styles.get(pid, {}), **it}
        kind = it.get("kind", "speech")
        at = list(it.get("at", [0.06, 0.06]))
        size = list(it.get("size", [0.56, 0.24]))
        w_px = max(1.0, size[0] * pw)
        font, gap = bubble_font(it_styled, load_font, sizes.get(kind, 30), line_gap)
        text_width = bubble_text_width(w_px, it_styled.get("bubble_style"), not it.get("no_fill"))
        need_h = needed_box_height(it.get("text") or "", font, text_width, gap, draw)
        new_h = min(1.0, max(0.02, need_h / ph))
        if new_h <= size[1] + 1e-6:
            return
        # 竖直方向保持中心：用户在界面上是把这个框摆在那个位置的，只补高度
        cy = at[1] + size[1] / 2
        new_y = min(max(0.0, cy - new_h / 2), max(0.0, 1 - new_h))
        rows.append((pid, idx, kind, size[0] * pw, size[1] * ph, w_px, need_h, at[1], new_y))
        it["size"] = [round(size[0], 3), round(new_h, 3)]
        it["at"] = [round(at[0], 3), round(new_y, 3)]

    for panel in spec["panels"]:
        for idx, it in enumerate(panel.get("dialogue") or []):
            fit_one(panel["id"], idx + 1, it)
    for page in spec.get("pages") or []:
        for pid, items in (page.get("dialogue") or {}).items():
            for idx, it in enumerate(items):
                fit_one(pid, idx + 1, it)

    if not rows:
        print("每条对白的框都已经装得下台词，不用动。")
        return 0
    print("%-6s %-6s %-9s %-20s %s" % ("格", "第N条", "类型", "框 宽×高(px)", "撑成 宽×高(px)"))
    for pid, idx, kind, w0, h0, w_px, need_h, y0, y1 in rows:
        print("%-6s %-8d %-9s %-20s %.0f×%.0f（at y %.2f -> %.2f）"
              % (pid, idx, kind, "%.0f×%.0f" % (w0, h0), w0, need_h, y0, y1))
    print("-" * 60)
    print("要撑开的对白：%d 条" % len(rows))
    if not args.apply:
        print("这是试算。确认无误后加 --apply 写回 comic.json（会先备份成 comic.json.bak）。")
        return 0
    bak = spec_path + ".bak"
    with open(bak, "w", encoding="utf-8") as f:
        json.dump(json.load(open(spec_path, encoding="utf-8")), f, ensure_ascii=False, indent=1)
    with open(spec_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("已写回 %s（原文件备份在 %s）" % (spec_path, os.path.basename(bak)))
    return 0


# ==================================================================== 命令

def _load(spec_path, layout_path=None, fonts=None):
    spec = json.load(open(spec_path, encoding="utf-8"))
    runs_dir = os.path.dirname(os.path.dirname(spec_path))
    base_file = os.path.join(os.path.dirname(runs_dir), "comic.json")
    if os.path.basename(runs_dir) == "runs" and os.path.isfile(base_file):
        with open(base_file, encoding="utf-8") as base:
            spec["dialogueDefaults"] = json.load(base).get("dialogueDefaults")
    lay = None
    if layout_path:
        lay = json.load(open(layout_path, encoding="utf-8"))
    return spec, lay, (fonts or DEFAULT_FONTS)


def _font_loader(cands):
    cache = {}

    def load(size, family=None):
        key = (size, family)
        if key in cache:
            return cache[key]
        selected = WINDOWS_BUBBLE_FONTS.get(family) if isinstance(family, str) else None
        preferred = [os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", selected)] if selected else []
        for p in [*preferred, *cands]:
            if os.path.exists(p):
                try:
                    cache[key] = ImageFont.truetype(p, size)
                    return cache[key]
                except Exception:
                    continue
        cache[key] = ImageFont.load_default()
        return cache[key]

    return load


def bubble_font(item, load_font, default_size, line_gap, scale=1.0):
    size = item.get("font_size")
    if isinstance(size, (int, float)) and not isinstance(size, bool) and math.isfinite(size):
        px = max(1, round(max(6, min(160, size)) * scale))
        line_gap = min(line_gap, max(1, round(px / 4)))
    else:
        px = default_size
    return load_font(px, item.get("font_family")), line_gap


def cmd_page(args):
    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    lay_path = args.layout or os.path.join(spec_dir, "layout.json")
    spec, lay, fonts = _load(spec_path, lay_path, args.fonts)
    load_font = _font_loader(fonts)

    panels_dir = os.path.join(spec_dir, "panels")
    breakout_file = os.path.join(spec_dir, "breakouts.json")
    breakouts = {}
    if os.path.isfile(breakout_file):
        with open(breakout_file, encoding="utf-8") as source:
            breakouts = json.load(source)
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
    clipped_n = 0
    report_pages = []

    def render_page(cells, tpl, font_scale):
        """按版面重画一页，返回 (图像, 对话框数, 裁切明细)。

        2026-11-22 修订：优先用页面自带的 `cells`（像素矩形，由 Node 的
        comic/page-geometry.ts 算好写进 comic.json）。这样「每页一样大」由页面尺寸
        统一控制，格子大小随格数变化；只有老项目（没有 cells）才按 panel_size 网格推。
        """
        explicit = page.get("cells")
        if isinstance(explicit, list) and len(explicit) >= len(cells):
            rects = [
                (float(c["x"]), float(c["y"]), float(c["w"]), float(c["h"]))
                for c in explicit[: len(cells)]
            ]
            page_w = int(round(max(r[0] + r[2] for r in rects) + margin))
            page_h = int(round(max(r[1] + r[3] for r in rects) + margin))
            cw_, ch_ = page_w, page_h
        else:
            content_w, content_h = template_size(lay, tpl)
            cw_ = margin * 2 + content_w
            ch_ = head + margin + content_h + margin
            rects = []
            for (gx, gy, gw_u, gh_u) in tpl["cells"]:
                w = pw * gw_u + gap * (gw_u - 1)
                h = ph * gh_u + gap * (gh_u - 1)
                x = margin + gx * (pw + gap)
                y = head + margin + gy * (ph + gap)
                rects.append((x, y, w, h))

        page_img = Image.new("RGB", (cw_, ch_), bg)
        layer = Image.new("RGBA", page_img.size, (0, 0, 0, 0))

        cap = page.get("caption")
        if cap:
            ImageDraw.Draw(layer).text(
                (cw_ / 2, head * 0.56), cap, font=load_font(lay.get("caption_size", 30)),
                fill=(40, 40, 40, 255), anchor="mm")

        clipped_here = []
        foregrounds = []
        boxes = 0
        for ci, pid in enumerate(cells):
            if ci >= len(rects):
                break
            src = os.path.join(panels_dir, "%s.png" % pid)
            if not os.path.exists(src):
                print("!! 缺 %s，跳过第%d页" % (src, no), file=sys.stderr)
                continue
            ox, oy, cw_px, ch_px = rects[ci]
            with Image.open(src) as source:
                page_img.paste(fit_panel(source.convert("RGB"), (int(cw_px), int(ch_px))), (int(ox), int(oy)))
                if pid in breakouts and breakouts[pid].get("mode") != "auto":
                    foregrounds.append((ci, pid, source.size))
            items = (by_id.get(pid, {}).get("dialogue") or []) + (page.get("dialogue") or {}).get(pid, [])
            placement = breakouts.get(pid)
            if placement and placement.get("mode") == "auto" and placement.get("enabled"):
                try:
                    assets = [placement.get("asset"), placement.get("background")]
                    if not all(isinstance(asset, str) and re.fullmatch(r"[0-9a-f-]{36}\.png", asset) for asset in assets):
                        raise ValueError("尚未生成背景和角色层")
                    with open(src, "rb") as content:
                        if hashlib.sha256(content.read()).hexdigest() != placement.get("sourceDigest"):
                            raise ValueError("两层已过期，需重出此格")
                    with Image.open(os.path.join(spec_dir, "breakouts", assets[0])) as character, \
                            Image.open(os.path.join(spec_dir, "breakouts", assets[1])) as backing:
                        if not inset_foreground(page_img, character.convert("RGBA"), backing, rects[ci], bg, items):
                            raise ValueError("角色未靠近可安全内收的格边")
                except (OSError, KeyError, TypeError, ValueError) as error:
                    print("⚠ 格 %s 保留普通分格：%s" % (pid, error), file=sys.stderr)

            # 视频用页：只要画面，不画台词气泡（台词交给底部字幕，避免一页两处文字）
            if getattr(args, "no_bubbles", False):
                continue
            for ii, it in enumerate(items):
                it = {**(spec.get("dialogueDefaults") or {}), **(by_id.get(pid, {}).get("dialogueDefaults") or {}), **it}
                boxes += 1
                gx, gy = it.get("at", [0.06, 0.06])
                gw, gh = it.get("size", [0.56, 0.24])
                kind = it.get("kind", "speech")
                base_size = sizes.get(kind, 30)
                font, bubble_gap = bubble_font(it, load_font, max(22, round(base_size * font_scale)), line_gap)
                res = draw_bubble(
                    layer, (ox + gx * cw_px, oy + gy * ch_px, gw * cw_px, gh * ch_px),
                    it.get("text") or "", font, bubble_gap, kind,
                    abs_pt(it["tail"], ox, oy, cw_px, ch_px) if it.get("tail") else None,
                    abs_pt(it["tail_from"], ox, oy, cw_px, ch_px) if it.get("tail_from") else None,
                    fill=not it.get("no_fill"), show_tail=not it.get("no_tail"),
                    tail_width=it.get("tail_width") * cw_px if it.get("tail_width") else None,
                    style=it.get("bubble_style"), border_width=it.get("border_width"))
                need_h, clipped = res["need_h"], res["clipped"]
                if clipped:
                    clipped_here.append((pid, ii, kind, it.get("text") or "", gw * cw_px, gh * ch_px, need_h))
        for ci, pid, source_size in foregrounds:
            placement = breakouts[pid]
            try:
                asset = placement["asset"]
                if not re.fullmatch(r"[0-9a-f-]{36}\.png", asset):
                    raise ValueError("素材名称无效")
                with Image.open(os.path.join(spec_dir, "breakouts", asset)) as foreground:
                    paste_breakout(page_img, foreground.convert("RGBA"), placement, source_size, rects[ci],
                                   [r for index, r in enumerate(rects[:len(cells)]) if index != ci])
            except (OSError, KeyError, TypeError, ValueError) as error:
                print("⚠ 格 %s 的出格前景未叠加: %s" % (pid, error), file=sys.stderr)
        return page_img, layer, boxes, clipped_here

    for page in spec["pages"]:
        no, cells = page["page"], page["panels"]
        if getattr(args, "only_page", None) is not None and no != args.only_page:
            continue
        tpl = page_template(lay, len(cells))
        # 三格以上先把字号压到 85%（小格里字更容易溢出），压了还放不下就回退 2 列版面
        font_scale = 0.85 if len(cells) >= 3 else 1.0
        page_img, layer, boxes, clipped_here = render_page(cells, tpl, font_scale)
        fallback = False
        if clipped_here and len(cells) > 2:
            rows = (len(cells) + 1) // 2
            tpl = {"cols": 2, "rows": rows, "cells": [(i % 2, i // 2, 1, 1) for i in range(len(cells))]}
            page_img, layer, boxes, clipped_here = render_page(cells, tpl, 1.0)
            fallback = True
            print("⚠ 第%d页 %d 格的字放不下，已回退 2 列版面（%dx%d）"
                  % (no, len(cells), tpl["cols"], tpl["rows"]))
            print("FALLBACK page=%d from=%d to=2" % (no, len(cells)))

        for (pid, ii, kind, text, boxw, boxh, need_h) in clipped_here:
            clipped_n += 1
            clean = " ".join(text.split())
            print("⚠ %s 第%d条（%s）：「%s」在 %.0f×%.0f px 的框里放不下 —— "
                  "%d 号字要 %.0f px 高，超出部分已按框裁掉。把框拖高/拖宽一点，或缩短这条台词。"
                  % (pid, ii + 1, kind, clean[:24], boxw, boxh,
                     max(22, int(round(sizes.get(kind, 30) * font_scale))), need_h))

        dst = os.path.join(out_dir, "page_%02d.png" % no)
        Image.alpha_composite(page_img.convert("RGBA"), layer).convert("RGB").save(dst, quality=95)
        made.append(dst)
        report_pages.append({
            "page": no,
            "panels": len(cells),
            "fallback": fallback,
            "clipped": len(clipped_here),
            "boxes": boxes,
        })
        print("第%d页 -> %s  (%dx%d, %d 格, %d 个对话框%s)"
              % (no, os.path.basename(dst), page_img.width, page_img.height, len(cells), boxes,
                 "，已回退版面" if fallback else ""))

    # 成片报告用：拼页阶段的结构化结果（Node 侧读了写进 report）
    try:
        with open(os.path.join(out_dir, "report.json"), "w", encoding="utf-8") as fh:
            json.dump({"pages": report_pages, "clipped": clipped_n,
                       "fallbackPages": [r["page"] for r in report_pages if r["fallback"]]},
                      fh, ensure_ascii=False, indent=2)
    except OSError as err:
        print("!! 写 pages/report.json 失败：%s" % err, file=sys.stderr)

    print("-" * 60)
    if clipped_n:
        print("⚠ 有 %d 条对白放不进它自己的框（上面逐条列了），已按框裁切。" % clipped_n)
        print("   一次修好：在 workstation 下跑  npm run comic -- fit %s --apply"
              % os.path.basename(spec_dir))
        print("   （只把框加高到刚好装下台词，位置中心与宽度不动；先跑一次不带 --apply 可以只看对比表）")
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
    if spec.get("characterMode") == "cast-v1":
        project_dir = os.path.dirname(os.path.dirname(spec_dir)) if os.path.basename(os.path.dirname(spec_dir)) == "runs" else spec_dir
        registry_file = os.path.join(project_dir, "characters.json")
        if os.path.isfile(registry_file):
            registry = json.load(open(registry_file, encoding="utf-8"))
            spec["characters"] = registry["characters"]
            spec["characterRevision"] = registry["revision"]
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
        ("项目角色: %s" % ", ".join(c["name"] for c in spec.get("characters", []))) if spec.get("characterMode") == "cast-v1" else ("角色 tag: %s" % spec.get("character_tag", "")),
        "风格 tag: %s" % spec.get("style_tag", ""),
        "负向 tag: %s" % spec.get("negative_tag", ""),
        "全篇种子: %s" % spec.get("seed", "（无，各格自带）"),
        ("公共补充: %s" % spec.get("commonPrompt", "")) if spec.get("characterMode") == "cast-v1" else ("人设段(全篇): %s" % (spec.get("persona") or "（用词库 _persona 默认）")),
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
        if spec.get("characterMode") == "cast-v1":
            by_id = {c["id"]: c["name"] for c in spec.get("characters", [])}
            lines.append("      出场角色: %s" % ", ".join(by_id.get(cid, cid) for cid in panel.get("cast", [])))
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
                    if extra == "comic.json" and spec.get("characterMode") == "cast-v1":
                        zf.writestr(extra, json.dumps(spec, ensure_ascii=False, indent=2))
                    else:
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


def draw_subtitle_block(
    layer,
    text,
    load_font,
    canvas_w,
    canvas_h,
    oy,
    nh,
    ink,
    start,
    line_gap,
    align="center",
    max_width=None,
    bottom_margin=16,
):
    """字幕排版：与 frames 里的底部字幕 / 中文 gloss **同一套** `_fit_block`。

    align=center → 底边正中（bubble 模式 gloss）；
    align=left   → 左对齐写在下衬底（subtitle 模式）。
    衬底不够高时贴着画布底边。
    """
    text = (text or "").strip()
    if not text:
        return
    bottom = canvas_h - (oy + nh)
    d = ImageDraw.Draw(layer)
    side = 80 if align == "center" else 72
    max_w = max_width if max_width is not None else max(40, canvas_w - side)
    max_h = bottom - 12 if bottom >= 36 else max(40, int(canvas_h * 0.12))
    font, lines, lh = _fit_block(text, load_font, max_w, max_h, start, line_gap, d)
    block_h = lh * len(lines)
    margin = max(0, int(bottom_margin))
    if bottom >= block_h + 12:
        ty = oy + nh + max(0, (bottom - block_h) / 2)
    else:
        ty = canvas_h - margin - block_h
        if ty < 0:
            ty = 0
    if align == "left":
        x, anchor = 36, "la"
    else:
        x, anchor = canvas_w / 2.0, "ma"
    for line in lines:
        d.text((x, ty), line, font=font, fill=ink, anchor=anchor)
        ty += lh


def _draw_bottom_center(layer, text, load_font, oy, nh, ink, start, line_gap):
    """把中文写在整幅视频的底部正中。优先落在下衬底里，衬底不够就贴着画面底边。"""
    draw_subtitle_block(
        layer, text, load_font, 1080, 1920, oy, nh, ink, start, line_gap,
        align="center", max_width=1080 - 80, bottom_margin=16,
    )


def _ink(bg):
    r, g, b = bg[:3]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return (20, 20, 20, 255) if lum > 160 else (245, 245, 240, 255)


def _fade(im, factor):
    r, g, b, a = im.split()
    a = a.point(lambda v: int(v * factor))
    return Image.merge("RGBA", (r, g, b, a))


def _fit_block(text, load_font, max_w, max_h, start, line_gap, draw):
    """在衬底高度里放下这段字。放不下就缩小字号。"""
    size = max(16, int(start))
    font = load_font(size)
    lines = wrap(text, font, max_w, draw) or [""]
    while size > 16:
        asc, desc = font.getmetrics()
        lh = asc + desc + line_gap
        if lh * len(lines) <= max_h:
            break
        size -= 2
        font = load_font(size)
        lines = wrap(text, font, max_w, draw) or [""]
    asc, desc = font.getmetrics()
    lh = asc + desc + line_gap
    return font, lines, lh


def cmd_frames(args):
    """按有声漫画的镜头清单出静帧。一帧一个 PNG，时间轴由 Node 用 ffmpeg 拼。"""
    plan = json.load(open(args.plan, encoding="utf-8"))
    out_dir = plan["outDir"]
    os.makedirs(out_dir, exist_ok=True)
    load_font = _font_loader(plan.get("fonts") or DEFAULT_FONTS)
    bg = tuple(plan.get("background") or [252, 250, 246])
    if len(bg) == 3:
        bg = (bg[0], bg[1], bg[2])
    line_gap = int(plan.get("lineGap") or 8)
    sizes = plan.get("fontSizes") or {}
    panel_w = float((plan.get("panelSize") or [600, 780])[0]) or 600.0
    scale = 1080.0 / panel_w
    caption_size = max(16, int(round(float(plan.get("captionSize") or 30) * scale)))
    mode = plan.get("mode") or "bubble"
    ink = _ink(bg)
    made = 0

    for frame in plan.get("frames") or []:
        canvas = Image.new("RGB", (1080, 1920), bg)
        src = frame["image"]
        im = Image.open(src).convert("RGB")
        nh = max(1, int(round(im.height * (1080.0 / im.width))))
        if nh > 1920:
            nh = 1920
            nw = max(1, int(round(im.width * (1920.0 / im.height))))
        else:
            nw = 1080
        fitted = im.resize((nw, nh), Image.LANCZOS)
        ox = (1080 - nw) // 2
        oy = (1920 - nh) // 2
        canvas.paste(fitted, (ox, oy))
        layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))

        caption = (frame.get("caption") or "").strip()
        if caption and oy >= 20:
            d = ImageDraw.Draw(layer)
            font, lines, lh = _fit_block(caption, load_font, 1080 - 48, oy - 8, caption_size, max(2, line_gap // 2), d)
            block_h = lh * len(lines)
            ty = max(0, (oy - block_h) / 2)
            for line in lines:
                d.text((540, ty), line, font=font, fill=ink, anchor="ma")
                ty += lh

        if mode == "bubble":
            bubbles = frame.get("bubbles") or []
            active = frame.get("active")
            inactive = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
            current = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
            for i, it in enumerate(bubbles):
                gx, gy = it.get("at") or [0.06, 0.06]
                gw, gh = it.get("size") or [0.56, 0.24]
                kind = it.get("kind") or "speech"
                font, bubble_gap = bubble_font(it, load_font, max(16, round(float(sizes.get(kind, 30)) * scale)),
                                               max(2, round(line_gap * scale / 2)), scale)
                target = current if i == active else inactive
                res = draw_bubble(
                    target,
                    (ox + gx * nw, oy + gy * nh, gw * nw, gh * nh),
                    it.get("text") or "",
                    font,
                    bubble_gap,
                    kind,
                    abs_pt(it["tail"], ox, oy, nw, nh) if it.get("tail") else None,
                    abs_pt(it["tail_from"], ox, oy, nw, nh) if it.get("tail_from") else None,
                    fill=not it.get("no_fill"),
                    show_tail=not it.get("no_tail"),
                    tail_width=it.get("tail_width") * nw if it.get("tail_width") else None,
                    style=it.get("bubble_style"),
                    border_width=it.get("border_width"),
                    border_scale=scale,
                )
                if res["clipped"]:
                    print("⚠ %s 第%d条气泡在这个尺寸的框里放不下（要 %.0f px 高），"
                          "超出部分已按框裁掉 —— 和拼页同一套规矩，去 /comic/<项目> 里把框拖高"
                          % (frame.get("file"), i + 1, res["need_h"]))
            layer.alpha_composite(_fade(inactive, 0.38))
            layer.alpha_composite(current)
            gloss = (frame.get("subtitle") or "").strip()
            if gloss:
                _draw_bottom_center(
                    layer, gloss, load_font, oy, nh, ink,
                    max(16, int(round(float(sizes.get("speech", 30)) * scale))),
                    max(2, line_gap // 2),
                )
        else:
            subtitle = (frame.get("subtitle") or "").strip()
            bottom = 1920 - (oy + nh)
            if subtitle and bottom >= 20:
                start = max(16, int(round(float(sizes.get("speech", 30)) * scale)))
                draw_subtitle_block(
                    layer, subtitle, load_font, 1080, 1920, oy, nh, ink, start,
                    max(2, line_gap // 2), align="left", max_width=1080 - 72, bottom_margin=12,
                )

        out = os.path.join(out_dir, frame["file"])
        Image.alpha_composite(canvas.convert("RGBA"), layer).convert("RGB").save(out, quality=95)
        made += 1

    print("静帧 %d 张 -> %s" % (made, out_dir))
    return 0


def cmd_subtitle(args):
    """渲染透明底字幕条 PNG（可批量），字体/断行与 frames 共用 `_fit_block`。

    plan.json::
      {
        "outDir": "...",
        "fonts": [...],
        "width": 896, "height": 1152,
        "fontSize": 45, "lineGap": 4,
        "maxWidth": 820, "bottomMargin": 24,
        "align": "center",
        "background": [252, 250, 246],
        "items": [{"file": "p09_0.png", "text": "咲季：……"}]
      }
    """
    plan = json.load(open(args.plan, encoding="utf-8"))
    out_dir = plan.get("outDir") or os.path.dirname(os.path.abspath(args.plan))
    os.makedirs(out_dir, exist_ok=True)
    load_font = _font_loader(plan.get("fonts") or DEFAULT_FONTS)
    bg = tuple(plan.get("background") or [252, 250, 246])
    if len(bg) >= 3:
        bg = (int(bg[0]), int(bg[1]), int(bg[2]))
    else:
        bg = (252, 250, 246)
    ink = _ink(bg)
    width = max(64, int(plan.get("width") or 1080))
    height = max(64, int(plan.get("height") or 1920))
    font_size = max(16, int(round(float(plan.get("fontSize") or 30))))
    line_gap = max(1, int(plan.get("lineGap") or 4))
    max_width = plan.get("maxWidth")
    max_width = int(max_width) if max_width is not None else max(40, width - 80)
    bottom_margin = max(0, int(plan.get("bottomMargin") or 16))
    align = "left" if plan.get("align") == "left" else "center"
    made = 0
    skipped = 0
    for item in plan.get("items") or []:
        text = (item.get("text") or "").strip()
        name = item.get("file") or ("sub_%04d.png" % made)
        try:
            layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
            if text:
                # 动画分格视频铺满画布：oy=0、nh=height，文字贴底（与 frames 衬底逻辑同一函数）
                draw_subtitle_block(
                    layer, text, load_font, width, height, 0, height, ink, font_size,
                    line_gap, align=align, max_width=max_width, bottom_margin=bottom_margin,
                )
            out = os.path.join(out_dir, name)
            layer.save(out, format="PNG", optimize=True)
            made += 1
        except Exception as err:
            skipped += 1
            print("字幕跳过 %s：%s" % (name, err), file=sys.stderr)
    print("字幕 %d 张（跳过 %d）-> %s" % (made, skipped, out_dir))
    return 0


def cmd_preview(args):
    """把某一格的对白画成**每一条一张**透明 PNG（格子尺寸），给界面做真实预览。

    输入的对白来自 `--dialogue` 那个 JSON 文件 —— 也就是**界面上的当前值**，
    不需要先落盘，所以拖着框就能看到成品里长什么样。

    为什么不让浏览器自己画一遍气泡：那就成了两套排版（浏览器 canvas + PIL），
    断行位置、圆角、云朵稍有差别，「预览和成品不一样」立刻又回来 ——
    这正是被投诉过的那类问题。所以预览走**同一份 draw_bubble**。

    为什么**一条一张**而不是合成一张：界面上拖动某一条时，只有那一条跟着动；
    一条一张的话每张图都能各自平移/缩放跟着指针走（等真图回来再对齐），
    合成一张就只能整片跟着动。多画几张在同一个进程里几乎不额外花时间
    （贵的是 Python 启动，不是画图）。

    输出一个 JSON 到 stdout：{"size":[w,h], "shots":[{index,at,size,png,need_h,box_h,clipped}]}。
    """
    import base64
    import io

    spec_path = os.path.abspath(args.spec)
    lay_path = args.layout or os.path.join(os.path.dirname(spec_path), "layout.json")
    spec, lay, fonts = _load(spec_path, lay_path, args.fonts)
    load_font = _font_loader(fonts)
    items = json.load(open(args.dialogue, encoding="utf-8")) if args.dialogue else []
    panel = next((p for p in spec["panels"] if p["id"] == args.panel), {})
    defaults = {**(spec.get("dialogueDefaults") or {}), **(panel.get("dialogueDefaults") or {})}
    if isinstance(items, dict):
        defaults = items.get("defaults", defaults)
        items = items.get("dialogue") or []

    pw, ph = lay["panel_size"]
    line_gap = lay.get("line_gap", 8)
    sizes = lay.get("font_sizes", {})

    shots = []
    for i, it in enumerate(items):
        it = {**defaults, **it}
        kind = it.get("kind", "speech")
        at = it.get("at", [0.06, 0.06])
        size = it.get("size", [0.56, 0.24])
        layer = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
        font, bubble_gap = bubble_font(it, load_font, sizes.get(kind, 30), line_gap)
        res = draw_bubble(
            layer, (at[0] * pw, at[1] * ph, size[0] * pw, size[1] * ph),
            it.get("text") or "", font, bubble_gap, kind,
            abs_pt(it["tail"], 0, 0, pw, ph) if it.get("tail") else None,
            abs_pt(it["tail_from"], 0, 0, pw, ph) if it.get("tail_from") else None,
            fill=not it.get("no_fill"), show_tail=not it.get("no_tail"),
            tail_width=it.get("tail_width") * pw if it.get("tail_width") else None,
            style=it.get("bubble_style"), border_width=it.get("border_width"))
        buf = io.BytesIO()
        layer.save(buf, format="PNG", optimize=True)
        # 尾巴**实际画在哪**（归一化回 0~1）：界面拿它把虚线正好画成三角形的中线，
        # 而不是自己再推一遍「自动贴哪条边」—— 推第二遍必然和渲染器分叉。
        tail = None
        if res["tail"]:
            tail = {
                "base": [res["tail"]["base"][0] / pw, res["tail"]["base"][1] / ph],
                "tip": [res["tail"]["tip"][0] / pw, res["tail"]["tip"][1] / ph],
                "width": res["tail"]["half"] * 2.0 / pw,
            }
        shots.append({
            "index": i,
            "at": at,
            "size": size,
            "need_h": round(res["need_h"], 1),
            "box_h": round(size[1] * ph, 1),
            "clipped": res["clipped"],
            "tail": tail,
            "png": base64.b64encode(buf.getvalue()).decode("ascii"),
        })

    print(json.dumps({"panel": args.panel, "size": [pw, ph], "shots": shots}))
    return 0


def main():
    ap = argparse.ArgumentParser(description="漫画渲染器（供 Node 调用）")
    sub = ap.add_subparsers(dest="cmd", required=True)
    layers = sub.add_parser("breakout-layers", help="生成出格双层素材及普通分格预览")
    layers.add_argument("background")
    layers.add_argument("character")
    layers.add_argument("foreground_out")
    layers.add_argument("composite_out")
    layers.add_argument("--require-alpha", action="store_true")
    layers.add_argument("--matte-model")
    layers.set_defaults(func=cmd_breakout_layers)

    for name, fn, helptext in (("page", cmd_page, "拼页 + 叠中文对白"),
                               ("contact", cmd_contact, "出联络表")):
        sp = sub.add_parser(name, help=helptext)
        sp.add_argument("spec", help="漫画定义 JSON")
        sp.add_argument("--layout", default="", help="落版参数 JSON，默认 <spec 目录>/layout.json")
        sp.add_argument("--out", default="", help="输出目录，默认 <spec 目录>/pages")
        sp.add_argument("--fonts", default="", help="字体候选，JSON 数组；默认用内置清单")
        sp.add_argument("--only-page", type=int, help="只拼指定页面")
        sp.add_argument(
            "--no-bubbles", action="store_true",
            help="只拼画面、不画台词气泡（给视频用：视频里的台词靠字幕，不该再压在图上）")
        sp.set_defaults(func=fn)

    pv = sub.add_parser("preview", help="单格对白预览（透明 PNG，给界面用）")
    pv.add_argument("spec", help="漫画定义 JSON")
    pv.add_argument("--layout", default="", help="落版参数 JSON，默认 <spec 目录>/layout.json")
    pv.add_argument("--panel", default="", help="格 id（只用于回显）")
    pv.add_argument("--dialogue", default="", help="对白数组的 JSON 文件（界面上的当前值）")
    pv.add_argument("--fonts", default="", help="字体候选，JSON 数组；默认用内置清单")
    pv.set_defaults(func=cmd_preview)

    ex = sub.add_parser("export", help="打包成品页为 zip（附 manifest.txt）")
    ex.add_argument("spec", help="漫画定义 JSON")
    ex.add_argument("--out", default="", help="zip 路径，默认 <spec 目录>/<项目名>-comic.zip")
    ex.add_argument("--include-panels", action="store_true", help="连分格原图一起打包")
    ex.add_argument("--include-spec", action="store_true", help="连 comic.json/layout.json/fixes.json 一起打包")
    ex.add_argument("--fonts", default="", help="（未使用，保持参数一致）")
    ex.set_defaults(func=cmd_export)

    ft = sub.add_parser("fit-dialogue", help="把对白框撑到刚好装下台词（老项目迁移用）")
    ft.add_argument("spec", help="漫画定义 JSON")
    ft.add_argument("--layout", default="", help="落版参数 JSON，默认 <spec 目录>/layout.json")
    ft.add_argument("--apply", action="store_true", help="真的写回 comic.json（默认只试算）")
    ft.add_argument("--fonts", default="", help="字体候选，JSON 数组；默认用内置清单")
    ft.set_defaults(func=cmd_fit)

    fr = sub.add_parser("frames", help="有声漫画静帧（1080×1920）")
    fr.add_argument("plan", help="镜头清单 JSON")
    fr.set_defaults(func=cmd_frames)

    sb = sub.add_parser("subtitle", help="透明底字幕 PNG（与 frames 同一套字体排版）")
    sb.add_argument("plan", help="字幕清单 JSON")
    sb.set_defaults(func=cmd_subtitle)

    args = ap.parse_args()
    if getattr(args, "fonts", None):
        args.fonts = json.loads(args.fonts)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
