"""
绿幕角色层 + 自己抠像（2026-12-01）

为什么不用现成的 breakout-layers：
  它在「角色图没有透明通道」时会用 RMBG-1.4 做抠像。这套模型对「头发压头发、手臂压头发」的
  动漫图会挖洞 —— 用户看到的「人物细节被破坏」就是它把发丝和袖子抠成了红块/白洞。
  这里改成：让 ComfyUI 画在纯绿底上，再自己按颜色抠 —— 绿底是纯色，边界可判定，
  不会凭空挖掉人物内部；再补一步 despill 去掉边缘绿色残光。

用法：
  python work/scripts/green_breakout.py --project saki_tpl_right_3 --panel p01
"""
import argparse
import json
import hashlib
import os
import sys
import time
import urllib.request
import uuid

from PIL import Image, ImageChops, ImageFilter

COMFY = "http://127.0.0.1:8188"
MODEL = {
    "checkpoint": "anima-base-v1.0.safetensors",
    "clip_name": "qwen_3_06b_base.safetensors",
    "clip_type": "pixeldit",
    "vae": "qwen_image_vae.safetensors",
}

SAKI = (
    "hanami_saki, gakuen_idolmaster, 1girl, solo, auburn hair, reddish brown hair, double bun, sidelocks, "
    "blue eyes, energetic, red tracksuit, white sneakers"
)


def post(path, payload):
    req = urllib.request.Request(
        COMFY + path,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.loads(res.read().decode("utf-8"))


def get(path):
    with urllib.request.urlopen(COMFY + path, timeout=60) as res:
        return json.loads(res.read().decode("utf-8"))


def graph(positive, negative, seed, width, height, prefix):
    return {
        "53": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": MODEL["checkpoint"]}},
        "45": {"class_type": "CLIPLoader", "inputs": {"clip_name": MODEL["clip_name"], "type": MODEL["clip_type"]}},
        "15": {"class_type": "VAELoader", "inputs": {"vae_name": MODEL["vae"]}},
        "11": {"class_type": "CLIPTextEncode", "inputs": {"text": positive, "clip": ["45", 0]}},
        "12": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["45", 0]}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed, "steps": 30, "cfg": 5.0, "sampler_name": "er_sde", "scheduler": "simple",
                "denoise": 1.0, "model": ["53", 0], "positive": ["11", 0], "negative": ["12", 0], "latent_image": ["5", 0],
            },
        },
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": width, "height": height, "batch_size": 1}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["15", 0]}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": prefix}},
    }


def generate(positive, negative, seed, width, height, prefix):
    body = post("/prompt", {"prompt": graph(positive, negative, seed, width, height, prefix), "client_id": "green-breakout"})
    pid = body["prompt_id"]
    started = time.time()
    while time.time() - started < 600:
        history = get(f"/history/{pid}")
        item = history.get(pid)
        if item and item.get("outputs"):
            files = item["outputs"]["9"]["images"]
            view = {"filename": files[0]["filename"], "subfolder": files[0].get("subfolder", ""), "type": "output"}
            query = urllib.parse.urlencode(view)
            with urllib.request.urlopen(f"{COMFY}/view?{query}", timeout=120) as res:
                return res.read(), time.time() - started
        time.sleep(2)
    raise SystemExit("生成超时")


def key_green(image):
    """按绿色主键抠像：只认「绿明显高于红蓝」的像素，人物内部不会被挖空。"""
    rgb = image.convert("RGB")
    r, g, b = rgb.split()
    excess = ImageChops.subtract(g, ImageChops.lighter(r, b))
    # 强绿（>40）判为背景；过渡带（12~40）按比例给半透明，保留边缘发丝
    alpha = excess.point(lambda n: 0 if n >= 40 else (255 if n <= 12 else int(255 * (40 - n) / 28)))
    # 收一点边缘去绿残光（只影响半透明带，不动实心部分）
    alpha = ImageChops.multiply(alpha, ImageChops.lighter(alpha.filter(ImageFilter.MinFilter(3)), alpha.point(lambda n: 0 if n < 96 else 255)))
    # despill：绿通道不得高于红蓝均值，避免边缘泛绿
    limit = Image.eval(ImageChops.add(r, b) if False else ImageChops.lighter(r, b), lambda n: n)
    g2 = ImageChops.darker(g, limit)
    out = Image.merge("RGB", (r, g2, b)).convert("RGBA")
    out.putalpha(alpha)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--panel", required=True)
    ap.add_argument("--scene", default="")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()

    root = os.path.join(r"D:\Local_AI\projects\comic", args.project)
    spec = json.load(open(os.path.join(root, "comic.json"), encoding="utf-8"))
    panel = next(p for p in spec["panels"] if p["id"] == args.panel)
    scene = args.scene or panel["scene"]
    canvas = panel.get("canvas") or {"width": 1016, "height": 1288}
    width, height = int(canvas["width"]), int(canvas["height"])
    seed = args.seed or int(hashlib.sha256(f"{args.project}{args.panel}".encode()).hexdigest()[:8], 16) % 2**31

    positive = (
        "solo, 1girl, cowboy shot, zoomed out, centered anime illustration, detailed expressive face, "
        "visible eyes, naturally colored skin, " + SAKI + ", " + scene
        + ". Flat pure green screen background filling every corner, no scenery, no green cast on the figure. "
        + "comic_panel"
    )
    negative = (
        "scenery, gradient background, text, watermark, duplicate character, cropped hair, offscreen head, "
        "extreme close-up, lowres, worst quality, bad anatomy"
    )
    print("提交绿幕角色…", width, "x", height)
    blob, seconds = generate(positive, negative, seed, width, height, "comic/breakout/green")
    raw = os.path.join(r"D:\Local_AI\work\tmp", f"green-{args.panel}.png")
    open(raw, "wb").write(blob)
    print(f"生成完成 {seconds:.0f}s → {raw}")

    with Image.open(raw) as im:
        cut = key_green(im)
    coverage = cut.getchannel("A").point(lambda n: 255 if n >= 128 else 0).histogram()[255] / (cut.width * cut.height)
    print(f"抠像覆盖率 {coverage * 100:.1f}%")
    asset_dir = os.path.join(root, "breakouts")
    os.makedirs(asset_dir, exist_ok=True)
    name = f"{uuid.uuid4()}.png"
    cut.save(os.path.join(asset_dir, name))

    cfg_path = os.path.join(root, "breakouts.json")
    cfg = json.load(open(cfg_path, encoding="utf-8")) if os.path.exists(cfg_path) else {}
    entry = cfg.get(args.panel, {})
    with open(os.path.join(root, "panels", f"{args.panel}.png"), "rb") as src:
        digest = hashlib.sha256(src.read()).hexdigest()
    entry.update({"mode": "auto", "enabled": True, "asset": name, "sourceDigest": digest})
    entry.setdefault("background", "")
    entry.setdefault("scale", 1.0)
    entry.setdefault("x", 0.0)
    entry.setdefault("y", 0.0)
    entry.setdefault("edge", "right")
    entry.setdefault("reach", 0.25)
    cfg[args.panel] = entry
    json.dump(cfg, open(cfg_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("已写入抠好的角色层:", name)


if __name__ == "__main__":
    main()
