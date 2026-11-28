import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { configureCore } from "../packages/core/src/config.ts";
import { serviceViews, stopOwnedAll, stopService } from "../packages/core/src/services.ts";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "ws-service-ownership-"));
const child = spawn(process.execPath, ["-e", `
  require("node:http").createServer((req, res) => res.end("{}"))
    .listen(0, "127.0.0.1", function () { process.send(this.address().port); });
`], { stdio: ["ignore", "ignore", "inherit", "ipc"], windowsHide: true });

try {
  const [port] = await once(child, "message") as [number];
  process.env.LOCAL_AI_CONFIG = path.join(root, "config.json");
  configureCore({ root, workstation: root });
  fs.writeFileSync(process.env.LOCAL_AI_CONFIG, JSON.stringify({ services: { comfyui: { port } } }));
  const logs = path.join(root, "data", "logs");
  fs.mkdirSync(logs, { recursive: true });
  fs.writeFileSync(path.join(logs, "owned.json"), JSON.stringify({
    comfyui: { pid: child.pid, image: path.basename(process.execPath) },
  }));

  const service = (await serviceViews()).find(item => item.id === "comfyui");
  assert.ok(service?.listening);
  assert.equal(service?.owned, false);
  await stopOwnedAll();
  await assert.rejects(stopService("comfyui"), /由工作站外部启动/);
  assert.ok((await fetch(`http://127.0.0.1:${port}/system_stats`)).ok);
  console.log("External listener survives owned cleanup and a stop request, even with a matching legacy record.");
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    const exited = once(child, "exit");
    child.kill();
    await exited;
  }
  fs.rmSync(root, { recursive: true, force: true });
}
