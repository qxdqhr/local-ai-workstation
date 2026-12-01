"""
绿幕抠像（2026-12-01）

流水线里原来用 RMBG-1.4 抠角色层，遇到「头发压头发、手臂压头发」的动漫图会挖洞：
发丝和袖子被抠成红块、交界处出现白洞（用户看到的就是这个）。

这里改成「绿幕 + 颜色键」：
  1. 只把「绿色明显高于红/蓝」的像素判为背景 —— 人物内部永远不被挖空；
  2. 过渡带按比例保留半透明，发丝这类细节能留住；
  3. despill：绿通道压到不超过红蓝，去掉边缘绿光。

用法（与渲染器的 breakout-layers 参数风格保持一致，方便替换）：
  python breakout-key.py --character a.png --background b.png \
      --foreground out_fg.png --composite out_comp.png
"""
import argparse
import sys

from PIL import Image, ImageChops


def key_green(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    r, g, b = rgb.split()
    # 「绿超出红/蓝多少」作为背景判据
    excess = ImageChops.subtract(g, ImageChops.lighter(r, b))
    alpha = excess.point(lambda n: 0 if n >= 40 else (255 if n <= 12 else int(255 * (40 - n) / 28)))
    # despill：绿通道不得高于红蓝的较大者
    limit = ImageChops.lighter(r, b)
    green = ImageChops.darker(g, limit)
    out = Image.merge("RGB", (r, green, b)).convert("RGBA")
    out.putalpha(alpha)
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--character", required=True, help="绿幕角色图")
    ap.add_argument("--background", required=True, help="背景板")
    ap.add_argument("--foreground", required=True, help="输出的透明角色层")
    ap.add_argument("--composite", required=True, help="输出的普通分格预览")
    args = ap.parse_args()

    with Image.open(args.character) as raw, Image.open(args.background) as back:
        background = back.convert("RGB")
        foreground = key_green(raw)
    if background.size != foreground.size:
        background = background.resize(foreground.size, Image.LANCZOS)

    mask = foreground.getchannel("A").point(lambda n: 255 if n >= 128 else 0)
    alpha = foreground.getchannel("A")
    coverage = mask.histogram()[255] / (foreground.width * foreground.height)
    if not (0.02 <= coverage <= 0.85):
        print(f"⚠ 抠像覆盖率异常（{coverage * 100:.1f}%），拒绝写出", file=sys.stderr)
        return 2

    # 四角必须基本透明：模型有时只把人物周围画成绿幕、四角却是灰白，
    # 那样抠出来会是一块带边框的矩形（用户看到过「小相框」就是这个）。
    # 只查四角、不查整圈 —— 特写格子的人物本来就贴着上下边，查整圈会误杀。
    clear_corners = 0
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        w, h = foreground.width // 8, foreground.height // 8
        x0 = 0 if cx == 0 else foreground.width - w
        y0 = 0 if cy == 0 else foreground.height - h
        patch = alpha.crop((x0, y0, x0 + w, y0 + h))
        if sum(1 for value in patch.getdata() if value < 16) / (w * h) >= 0.7:
            clear_corners += 1
    if clear_corners < 3:
        print(f"⚠ 绿幕没铺满（仅 {clear_corners}/4 个角是透明的），需重出角色", file=sys.stderr)
        return 4

    # 不许是「方框」：模型偶尔会把人物画进一个矩形画面里（绿幕只围在框外），
    # 抠出来就是一块带边的相框。判据：实心区面积 / 外接框面积 ≈ 1 且外接框够大。
    bbox = mask.getbbox()
    if bbox:
        solid = mask.histogram()[255]
        box_area = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
        if box_area > 0 and solid / box_area > 0.97 and box_area > 0.05 * foreground.width * foreground.height:
            print("⚠ 抠出来是方框（绿幕只围在人物框外），需重出角色", file=sys.stderr)
            return 5

    # 头部中心不能大面积透明（说明画面里根本没画人）
    left, top, right, bottom = mask.getbbox() or (0, 0, foreground.width, foreground.height)
    width, height = right - left, bottom - top
    center = mask.crop((
        left + round(width * 0.36), top + round(height * 0.12),
        left + round(width * 0.64), top + round(height * 0.36),
    ))
    if center.width > 0 and center.height > 0:
        solid = center.histogram()[255] / (center.width * center.height)
        if solid < 0.25:
            print(f"⚠ 头部中心大面积透明（{solid * 100:.0f}%），需重出角色", file=sys.stderr)
            return 3

    foreground.save(args.foreground)
    Image.alpha_composite(background.convert("RGBA"), foreground).convert("RGB").save(args.composite)
    print(f"抠像完成：覆盖率 {coverage * 100:.1f}% → {args.foreground}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
