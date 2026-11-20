/**
 * 托管进程的对账。运行：node tests/owned-reap.test.ts
 *
 * 钉住两件事：映像名对不上的活进程不能杀（pid 可能已被复用），
 * 映像名对得上的才会被收掉，记录随后清空。
 */
import fs from "fs";
import os from "os";
import path from "path";
import { spawn } from "child_process";
import { configureCore, resetCoreConfig } from "../packages/core/src/config.ts";
import { processImage } from "../packages/core/src/proc.ts";
import { reapOwned } from "../packages/core/src/services.ts";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "ws-owned-"));
const home = process.env.LOCAL_AI_HOME;
const config = process.env.LOCAL_AI_CONFIG;
process.env.LOCAL_AI_HOME = root;
process.env.LOCAL_AI_CONFIG = path.join(root, "config.json");
configureCore({ root, workstation: root });
const ownedFile = path.join(root, "data", "logs", "owned.json");

let pass = 0;
let fail = 0;
function check(name: string, condition: boolean, detail = "") {
  if (condition) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}${detail ? `  ${detail}` : ""}`);
  }
}

function pidAlive(pid: number) {
  return processImage(pid) !== null;
}

function writeOwned(body: unknown) {
  fs.mkdirSync(path.dirname(ownedFile), { recursive: true });
  fs.writeFileSync(ownedFile, `${JSON.stringify(body, null, 2)}\n`);
}

const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
  windowsHide: true,
  stdio: "ignore",
});
const pid = child.pid ?? 0;
const image = processImage(pid);

try {
  check("测试进程活着", pid > 0 && pidAlive(pid), `pid=${pid} image=${image}`);

  writeOwned({ comfyui: { pid, image: "python.exe" } });
  await reapOwned();
  check("映像名不符时不杀", pidAlive(pid));
  check("不符的记录仍被清掉", !fs.existsSync(ownedFile) || fs.readFileSync(ownedFile, "utf8").trim() === "{}");

  writeOwned({ comfyui: { pid, image } });
  await reapOwned();
  const start = Date.now();
  while (pidAlive(pid) && Date.now() - start < 5000) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  check("映像名相符时杀掉", !pidAlive(pid));
  const left = fs.existsSync(ownedFile) ? fs.readFileSync(ownedFile, "utf8") : "";
  check("杀完后记录清空", left.includes("{}") || left.trim() === "{}");

  writeOwned({ indextts: { pid: 2147483646, image: "python.exe" } });
  await reapOwned();
  check("已经不存在的 pid 只清记录", !fs.readFileSync(ownedFile, "utf8").includes("2147483646"));
} finally {
  if (pidAlive(pid)) child.kill();
  resetCoreConfig();
  if (home === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = home;
  if (config === undefined) delete process.env.LOCAL_AI_CONFIG;
  else process.env.LOCAL_AI_CONFIG = config;
  fs.rmSync(root, { recursive: true, force: true });
}

console.log(`\n通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
