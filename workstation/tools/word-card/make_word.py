"""拟声字卡片（2026-11-24）：把「ドン」「パンッ」这类拟声字渲成透明 PNG。

为什么不用 ffmpeg 的 drawtext：
- drawtext **没有旋转**，用户要的「倾斜贴字」做不到；
- 描边只能一种颜色一种粗细，做不出「粗描边 + 彩色字」。

所以这里用 PIL 直接画一张 RGBA，再由 ffmpeg 旋转 + 淡入 + 叠到画面上。
参数全部走命令行，方便 Node 侧调用。

用法：
  python make_word.py --text "ドン" --out x.png --size 200 --color "#ffffff" \
      --outline "#111111" --outline-width 0.09 --font "C:/Windows/Fonts/msyhbd.ttc"
"""
import argparse
import os
import sys

from PIL import Image, ImageDraw, ImageFont


def load_font(path, size):
    candidates = [path] if path else []
    candidates += [
        r"C:\Windows\Fonts\msyhbd.ttc",
        r"C:\Windows\Fonts\meiryob.ttc",
        r"C:\Windows\Fonts\msgothic.ttc",
    ]
    for item in candidates:
        if item and os.path.isfile(item):
            try:
                return ImageFont.truetype(item, size)
            except OSError:
                continue
    return ImageFont.load_default()


def parse_color(text, default=(255, 255, 255)):
    text = (text or "").strip().lstrip("#")
    if len(text) == 6:
        try:
            return tuple(int(text[i : i + 2], 16) for i in (0, 2, 4))
        except ValueError:
            pass
    return default


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--text", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--size", type=int, default=200, help="字号（像素，按画布宽度算好的）")
    ap.add_argument("--color", default="#ffffff")
    ap.add_argument("--outline", default="#111111")
    ap.add_argument("--outline-width", type=float, default=0.09, help="描边粗细占字号的比例")
    ap.add_argument("--font", default="")
    ap.add_argument("--pad", type=int, default=24)
    args = ap.parse_args()

    size = max(12, args.size)
    font = load_font(args.font, size)
    stroke = max(0, int(round(size * max(0.0, args.outline_width))))
    text = args.text

    probe = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
    box = ImageDraw.Draw(probe).textbbox((0, 0), text, font=font, stroke_width=stroke)
    width = max(1, box[2] - box[0]) + args.pad * 2
    height = max(1, box[3] - box[1]) + args.pad * 2

    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    origin = (args.pad - box[0], args.pad - box[1])
    fill = parse_color(args.color)
    outline = parse_color(args.outline, (17, 17, 17))
    if stroke > 0:
        draw.text(origin, text, font=font, fill=fill + (255,), stroke_width=stroke, stroke_fill=outline + (255,))
    else:
        draw.text(origin, text, font=font, fill=fill + (255,))

    os.makedirs(os.path.dirname(os.path.abspath(args.out)) or ".", exist_ok=True)
    img.save(args.out)
    print(f"{width}x{height}")


if __name__ == "__main__":
    sys.exit(main())
