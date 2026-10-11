# -*- coding: utf-8 -*-
"""Slice vocals for review. Does not write train_raw."""
import argparse
import json
import os
import sys

import librosa
import numpy as np
from scipy.io import wavfile

parser = argparse.ArgumentParser()
parser.add_argument("--vocal-dir", required=True)
parser.add_argument("--out-dir", required=True)
parser.add_argument("--manifest", required=True)
parser.add_argument("--train-raw", required=True)
parser.add_argument("--f0-lo", default="")
parser.add_argument("--f0-hi", default="")
parser.add_argument("--prefix", required=True)
parser.add_argument("--rvc", default="")
args = parser.parse_args()

rvc = args.rvc or os.environ.get("PYTHONPATH", "")
if rvc and rvc not in sys.path:
    sys.path.insert(0, rvc)
from train.dataset.slicer2 import Slicer

SR = 40000
MIN_SEC = 0.8
MAX_SEC = 12.0
f0_lo = float(args.f0_lo) if args.f0_lo else None
f0_hi = float(args.f0_hi) if args.f0_hi else None
use_f0 = f0_lo is not None and f0_hi is not None

passed_dir = os.path.join(args.out_dir, "passed")
reject_dir = os.path.join(args.out_dir, "rejected_pitch")
os.makedirs(passed_dir, exist_ok=True)
os.makedirs(reject_dir, exist_ok=True)

slicer = Slicer(sr=SR, threshold=-42, min_length=1500, min_interval=400, hop_size=15, max_sil_kept=500)


def write_wav(folder, name, chunk):
    pcm = np.clip(chunk, -1, 1)
    dest = os.path.join(folder, name)
    wavfile.write(dest, SR, (pcm * 32767).astype(np.int16))
    return dest


def median_f0(chunk):
    f0, _, _ = librosa.pyin(
        chunk,
        fmin=librosa.note_to_hz("C2"),
        fmax=librosa.note_to_hz("C6"),
        sr=SR,
        frame_length=2048,
    )
    voiced = f0[~np.isnan(f0)] if f0 is not None else np.array([])
    if len(voiced) < 5:
        return None
    return float(np.median(voiced))


passed = []
rejected = []
skipped_short = 0
skipped_silent = 0
files = sorted(name for name in os.listdir(args.vocal_dir) if name.lower().endswith(".wav"))
print(f"vocal_files={len(files)} f0={f0_lo}-{f0_hi}", flush=True)

for file_index, name in enumerate(files, 1):
    stem = os.path.splitext(name)[0]
    print(f"[{file_index}/{len(files)}] slice {name}", flush=True)
    audio, _ = librosa.load(os.path.join(args.vocal_dir, name), sr=SR, mono=True)
    for clip_index, chunk in enumerate(slicer.slice(audio)):
        if chunk.ndim > 1:
            chunk = chunk.mean(axis=0)
        dur = len(chunk) / SR
        if dur < MIN_SEC or dur > MAX_SEC:
            skipped_short += 1
            continue
        peak = float(np.abs(chunk).max()) if len(chunk) else 0
        if not np.isfinite(peak) or peak < 0.01:
            skipped_silent += 1
            continue
        chunk = chunk / peak * 0.9
        med = median_f0(chunk) if use_f0 else None
        out_name = f"{args.prefix}_{stem}_{clip_index:03d}.wav"
        info = {"name": out_name, "seconds": round(dur, 3), "f0": None if med is None else round(med, 2)}
        if use_f0 and (med is None or med < f0_lo or med > f0_hi):
            dest = write_wav(reject_dir, out_name, chunk)
            info["bytes"] = os.path.getsize(dest)
            rejected.append(info)
            continue
        dest = write_wav(passed_dir, out_name, chunk)
        info["bytes"] = os.path.getsize(dest)
        passed.append(info)

existing_sec = 0.0
existing_count = 0
if os.path.isdir(args.train_raw):
    for name in os.listdir(args.train_raw):
        if not name.lower().endswith(".wav"):
            continue
        y, sr = librosa.load(os.path.join(args.train_raw, name), sr=None, mono=True)
        existing_sec += len(y) / float(sr)
        existing_count += 1

manifest = {
    "passed": passed,
    "rejectedPitch": rejected,
    "skippedShort": skipped_short,
    "skippedSilent": skipped_silent,
    "existingCount": existing_count,
    "existingSec": round(existing_sec, 2),
}
os.makedirs(os.path.dirname(args.manifest), exist_ok=True)
with open(args.manifest, "w", encoding="utf-8") as handle:
    json.dump(manifest, handle, ensure_ascii=False, indent=2)
print(
    f"SLICE_DONE passed={len(passed)} rejected_pitch={len(rejected)} "
    f"short={skipped_short} silent={skipped_silent} existing_sec={existing_sec:.1f}",
    flush=True,
)
