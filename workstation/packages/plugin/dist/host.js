// packages/plugin/src/host/index.ts
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
var VERSION = "0.1.0";
var PREFIX = "/dsh-local/ws";
var LOOPBACK = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
function isLoopback(req) {
  const address = req?.socket?.remoteAddress;
  return typeof address === "string" && LOOPBACK.has(address);
}
function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(text));
  res.end(text);
}
function probeSpawn() {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let child;
    try {
      child = spawn(process.execPath, ["-e", 'process.stdout.write("pong")'], {
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"]
      });
    } catch (error) {
      resolve({ ok: false, reason: String(error) });
      return;
    }
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
      }
      resolve({ ok: false, reason: "timeout" });
    }, 8e3);
    child.stdout?.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ ok: false, reason: String(error) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ ok: code === 0 && stdout === "pong", code, stdout, stderr });
    });
  });
}
function probeFs() {
  const cwd = process.cwd();
  let entries;
  try {
    entries = fs.readdirSync(cwd).slice(0, 12);
  } catch (error) {
    entries = [`readdir \u5931\u8D25: ${String(error)}`];
  }
  return {
    cwd,
    readable: true,
    isLocalAiRoot: fs.existsSync(path.join(cwd, "workstation")),
    docs: fs.existsSync(path.join(cwd, "docs")),
    entries
  };
}
async function handler(req, res) {
  res.on("error", () => {
  });
  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: "loopback only" });
    return;
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  const route = url.pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
  if (req.method === "GET" && (route === "/ping" || route === "/")) {
    sendJson(res, 200, {
      ok: true,
      plugin: "@local/local-ai-workstation",
      version: VERSION,
      node: process.version,
      pid: process.pid,
      platform: process.platform,
      arch: process.arch,
      uptimeSeconds: Math.round(process.uptime()),
      now: (/* @__PURE__ */ new Date()).toISOString()
    });
    return;
  }
  if (req.method === "GET" && route === "/diag") {
    sendJson(res, 200, {
      ok: true,
      plugin: "@local/local-ai-workstation",
      fs: probeFs(),
      spawn: await probeSpawn(),
      env: {
        DSH_PROFILE: process.env.DSH_PROFILE ?? null,
        DSH_PROFILE_DIR: process.env.DSH_PROFILE_DIR ?? null
      }
    });
    return;
  }
  sendJson(res, 404, { ok: false, error: "not found", route });
}
var name = "@local/local-ai-workstation";
var inject = ["webServer"];
function apply(ctx) {
  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler }),
    "local-ai-workstation: /dsh-local/ws"
  );
}
export {
  apply,
  inject,
  name
};
