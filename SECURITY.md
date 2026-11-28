# Security

## Local-only by default

The workstation host registers routes under `/dsh-local/ws` and rejects non-loopback requests.
Do not expose it through a public tunnel. The repository previously contained an frp/ComfyUI
public-access helper; do not ship or run it in the preview build.

## Report a vulnerability

Please report privately to the maintainer rather than opening a public issue. Include:

- affected version / build stamp
- exact request or action
- whether the host was bound to loopback only
- logs with personal paths redacted

## Good practices

- Keep `config.json` private; it contains local absolute paths.
- Do not put API keys or Civitai cookies in `config.json`.
- Model downloads are untrusted input: catalog URLs are allow-listed, but SHA256 verification is the
  final check. A failed checksum deletes the partial file.
- Do not run the workstation as Administrator unless required by a specific driver/tool.
