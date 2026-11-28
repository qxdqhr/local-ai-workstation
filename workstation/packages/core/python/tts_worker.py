# -*- coding: utf-8 -*-
"""One-shot IndexTTS HTTP worker. Emotion follows the reference audio."""
import argparse
import json
import os
import sys
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

os.environ.setdefault("HF_ENDPOINT", "https://hf-mirror.com")
os.environ.setdefault("PYTHONUTF8", "1")

parser = argparse.ArgumentParser()
parser.add_argument("--port", type=int, default=7861)
parser.add_argument("--lang", choices=["ZH", "JA"], required=True)
args = parser.parse_args()

LOCAL = os.path.abspath(os.path.join(os.getcwd(), "..", ".."))
VERSION = "2.5" if args.lang == "JA" else "2"
MODEL_DIR = os.path.join(LOCAL, "models", "indextts", f"IndexTTS-{VERSION}")
LOCK = threading.Lock()
TTS = None


def load_tts():
    global TTS
    if TTS is not None:
        return TTS
    import torch

    cfg = os.path.join(MODEL_DIR, "config.yaml")
    if not os.path.isfile(os.path.join(MODEL_DIR, "gpt.pth")):
        raise FileNotFoundError(f"找不到权重: {MODEL_DIR}")
    if VERSION == "2.5":
        from indextts.infer_v2_5 import IndexTTS2

        use_bf16 = torch.cuda.is_available() and torch.cuda.is_bf16_supported()
        TTS = IndexTTS2(
            model_dir=MODEL_DIR,
            cfg_path=cfg,
            use_bf16=use_bf16,
            use_qwen_emo=False,
        )
    else:
        from indextts.infer_v2 import IndexTTS2

        TTS = IndexTTS2(
            model_dir=MODEL_DIR,
            cfg_path=cfg,
            use_fp16=torch.cuda.is_available(),
            use_qwen_emo=False,
        )
    return TTS


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *log_args):
        print(fmt % log_args, flush=True)

    def _json(self, code, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith("/health"):
            self._json(200, {"ok": True, "lang": args.lang, "version": VERSION})
            return
        self._json(404, {"error": "not found"})

    def do_POST(self):
        if not self.path.startswith("/speak"):
            self._json(404, {"error": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            ref = body["ref"]
            text = body["text"]
            out = body["out"]
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with LOCK:
                tts = load_tts()
                if VERSION == "2.5":
                    tts.infer(spk_audio_prompt=ref, text=text, output_path=out, lang=args.lang, verbose=True)
                else:
                    tts.infer(spk_audio_prompt=ref, text=text, output_path=out, verbose=True)
            self._json(200, {"ok": True, "out": out})
        except Exception:
            err = traceback.format_exc()
            print(err, flush=True)
            self._json(500, {"error": err})


def main():
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"tts_worker lang={args.lang} version={VERSION} port={args.port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
