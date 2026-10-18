import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { resolvePython } from "../comic/python.ts";
import { LIVE2D_PATHS } from "./paths.ts";

export function runPython(args: string[], signal?: AbortSignal): Promise<string> {
  const exe = resolvePython();
  const script = path.join(LIVE2D_PATHS.scripts, "live2d.py");
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [script, ...args], {
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
    });
    let stdout = "";
    let stderr = "";
    const onAbort = () => {
      child.kill();
      reject(new Error("已取消"));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (err) => {
      signal?.removeEventListener("abort", onAbort);
      reject(err);
    });
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) return;
      if (code === 0) resolve(stdout.trim());
      else reject(new Error((stderr || stdout || `Python 退出 ${code}`).trim().slice(0, 2000)));
    });
  });
}

/** 测试里同步调用，避免把断言写成异步。 */
export function runPythonSync(args: string[]): string {
  const exe = resolvePython();
  const script = path.join(LIVE2D_PATHS.scripts, "live2d.py");
  const result = spawnSync(exe, [script, ...args], {
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || "Python 失败").trim().slice(0, 2000));
  }
  return (result.stdout || "").trim();
}

export async function matteFile(src: string, dest: string, signal?: AbortSignal): Promise<void> {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await runPython(["matte", "--input", src, "--output", dest], signal);
}

export async function packPsd(name: string, signal?: AbortSignal): Promise<string> {
  const { getPreset } = await import("./preset.ts");
  const { layerPath, readProject } = await import("./project.ts");
  const { projectDir } = await import("./paths.ts");
  const project = readProject(name);
  const preset = getPreset(project.preset);
  const dest = path.join(projectDir(name), "character.psd");
  const manifest = {
    layers: preset.layers.map((layer) => ({
      name: layer.name,
      file: layerPath(name, layer.id),
    })),
  };
  const manifestPath = path.join(projectDir(name), "_pack.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest), "utf8");
  await runPython(["pack", "--manifest", manifestPath, "--output", dest], signal);
  return dest;
}
