# -*- coding: utf-8 -*-
"""Separate vocals with GPT-SoVITS UVR5. Run with the GPTSoVits interpreter."""
import argparse
import os
import sys
import traceback

parser = argparse.ArgumentParser()
parser.add_argument("--input-dir", required=True)
parser.add_argument("--vocal-dir", required=True)
parser.add_argument("--ins-dir", required=True)
parser.add_argument("--model", required=True, choices=["HP5_only_main_vocal", "HP2_all_vocals"])
parser.add_argument("--root", required=True)
args = parser.parse_args()

uvr_dir = os.path.join(args.root, "tools", "GPT-SoVITS", "tools", "uvr5")
weight = os.path.join(args.root, "models", "uvr", f"{args.model}.pth")
if not os.path.isfile(weight):
    raise SystemExit(f"找不到 UVR 权重: {weight}")

sys.path.insert(0, uvr_dir)
os.chdir(uvr_dir)

import torch
from vr import AudioPre

device = "cuda" if torch.cuda.is_available() else "cpu"
is_half = device == "cuda"
print(f"device={device} is_half={is_half} model={args.model}", flush=True)
os.makedirs(args.vocal_dir, exist_ok=True)
os.makedirs(args.ins_dir, exist_ok=True)

pre = AudioPre(agg=10, model_path=weight, device=device, is_half=is_half, tta=False)
files = sorted(name for name in os.listdir(args.input_dir) if name.lower().endswith(".wav"))
if not files:
    raise SystemExit("没有可分离的 wav")
print(f"files={len(files)}", flush=True)
failed = 0
for index, name in enumerate(files, 1):
    path = os.path.join(args.input_dir, name)
    print(f"[{index}/{len(files)}] UVR {name}", flush=True)
    try:
        pre._path_audio_(path, args.ins_dir, args.vocal_dir, format="wav", is_hp3=False)
    except Exception:
        failed += 1
        traceback.print_exc()
        print(f"FAIL {name}", flush=True)
del pre
if device == "cuda":
    torch.cuda.empty_cache()
if failed:
    raise SystemExit(f"UVR 失败 {failed} 个文件")
print("UVR_ALL_DONE", flush=True)
