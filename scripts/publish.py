#!/usr/bin/env python3
"""投稿管理 CLI：调工作站 /api/publish/*，API 不可用时给出明确提示。"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request

API_BASE = "http://127.0.0.1:3000/api/publish"


def api(method: str, path: str, body: dict | None = None) -> dict:
    url = f"{API_BASE}{path}"
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=600) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.URLError as e:
        raise SystemExit(
            f"工作站 API 不可用（{url}）。请先启动 http://127.0.0.1:3000 ：{e}"
        ) from e
    except urllib.error.HTTPError as e:
        text = e.read().decode("utf-8", errors="replace")
        try:
            detail = json.loads(text)
        except json.JSONDecodeError:
            detail = {"error": text}
        raise SystemExit(detail.get("error") or text) from e


def cmd_draft(args: argparse.Namespace) -> None:
    out = api("POST", "/draft", {"videoPath": args.video})
    print(json.dumps(out, ensure_ascii=False, indent=2))


def cmd_upload(args: argparse.Namespace) -> None:
    if not args.title:
        raise SystemExit("upload 需要 --title")
    tags = args.tag or []
    draft = api("POST", "/draft", {
        "videoPath": args.video,
        "visibility": args.visibility,
    })
    record = draft.get("record") or {}
    rid = record.get("id")
    if not rid:
        raise SystemExit("draft 未返回记录 id")
    patch = {"title": args.title}
    if args.desc:
        patch["desc"] = args.desc
    if tags:
        patch["tags"] = tags
    api("PUT", f"/{rid}", patch)
    out = api("POST", "/upload", {
        "id": rid,
        "confirm": True,
        "dryRun": args.dry_run,
    })
    print(json.dumps(out, ensure_ascii=False, indent=2))


def cmd_list(_: argparse.Namespace) -> None:
    out = api("GET", "")
    print(json.dumps(out, ensure_ascii=False, indent=2))


def cmd_status(args: argparse.Namespace) -> None:
    out = api("GET", "")
    records = out.get("records") or []
    hit = next((r for r in records if r.get("bvid") == args.bvid), None)
    if hit:
        print(json.dumps(hit, ensure_ascii=False, indent=2))
        return
    bili = out.get("biliList")
    if isinstance(bili, list):
        hit = next((x for x in bili if isinstance(x, dict) and x.get("bvid") == args.bvid), None)
        if hit:
            print(json.dumps(hit, ensure_ascii=False, indent=2))
            return
    raise SystemExit(f"未找到 bvid={args.bvid}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Local_AI 投稿管理（B 站）")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_draft = sub.add_parser("draft", help="拖入视频建草稿")
    p_draft.add_argument("video", help="成片 mp4 路径")
    p_draft.set_defaults(func=cmd_draft)

    p_upload = sub.add_parser("upload", help="建草稿并上传")
    p_upload.add_argument("video", help="成片 mp4 路径")
    p_upload.add_argument("--title", required=True)
    p_upload.add_argument("--tag", action="append", default=[])
    p_upload.add_argument("--desc", default="")
    p_upload.add_argument("--visibility", choices=["public", "private"], default="public")
    p_upload.add_argument("--dry-run", action="store_true")
    p_upload.set_defaults(func=cmd_upload)

    p_list = sub.add_parser("list", help="本站记录 + B 站列表")
    p_list.set_defaults(func=cmd_list)

    p_status = sub.add_parser("status", help="按 bvid 查记录")
    p_status.add_argument("bvid")
    p_status.set_defaults(func=cmd_status)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()