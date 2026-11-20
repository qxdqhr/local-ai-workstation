/**
 * 服务 ready 探测。运行：node tests/service-ready.test.ts
 */
import { probeServiceReady, readyProbePath } from "../packages/core/src/services.ts";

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

function mockFetch(status: number, delayMs = 0, body = "{}") {
  return async () => {
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    return { status, json: async () => JSON.parse(body) } as Response;
  };
}

function timeoutFetch(delayMs: number) {
  return async (_url: string, init?: RequestInit) => {
    await new Promise((r) => setTimeout(r, delayMs));
    if (init?.signal?.aborted) throw new Error("aborted");
    return { status: 200 };
  };
}

console.log("readyProbePath");
check("ComfyUI → /system_stats", readyProbePath("comfyui") === "/system_stats");
check("Gradio 服务 → /", readyProbePath("rvc") === "/");
check("worker 无探测路径", readyProbePath("indextts-worker") === null);

console.log("\nprobeServiceReady");
{
  const fetch200 = mockFetch(200);
  check("200 → ready", await probeServiceReady("comfyui", 8188, fetch200 as typeof fetch));
  const fetch500 = mockFetch(500);
  check("500 → not ready", !(await probeServiceReady("comfyui", 8188, fetch500 as typeof fetch)));
  const fetch302 = mockFetch(302);
  check("302 → ready", await probeServiceReady("rvc", 7865, fetch302 as typeof fetch));
  check("超时 → not ready", !(await probeServiceReady("comfyui", 8188, timeoutFetch(3000) as typeof fetch, 200)));
  const fetchNonJson = async () => ({ status: 200 });
  check("非 JSON 200 → ready", await probeServiceReady("uvr", 9873, fetchNonJson));
  check("worker → not ready", !(await probeServiceReady("indextts-worker", 7861, fetch200 as typeof fetch)));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);