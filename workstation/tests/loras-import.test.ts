import { changeLoraIndex } from "../packages/core/src/models/lora-store.ts";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { configureCore, resetCoreConfig } from "../packages/core/src/config.ts";
import { listLoras, lorasWeightDir } from "../packages/core/src/comic/loras.ts";
import { loraPreviewGet } from "../packages/core/src/comic/loras-http.ts";
import { getLoraImport, importLoraFromCivitai, parseCivitaiUrl, startLoraImport } from "../packages/core/src/comic/loras-import.ts";

test("LoRA 校验、自动下载与列表回归", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ws-loras-test-"));
  const oldFetch = globalThis.fetch;
  const oldHome = process.env.LOCAL_AI_HOME;
  const oldConfig = process.env.LOCAL_AI_CONFIG;
  process.env.LOCAL_AI_HOME = root;
  process.env.LOCAL_AI_CONFIG = path.join(root, "config.json");
  configureCore({ root, workstation: root });
  const catalogFile = path.join(root, "scripts", "comic", "loras.json");
  fs.mkdirSync(path.dirname(catalogFile), { recursive: true });
  const header = Buffer.from(JSON.stringify({ "lora.weight": { dtype: "F32", shape: [1], data_offsets: [0, 4] } }));
  const prefix = Buffer.alloc(8);
  prefix.writeBigUInt64LE(BigInt(header.length));
  const weights = Buffer.concat([prefix, header, Buffer.alloc(4)]);
  const sha = createHash("sha256").update(weights).digest("hex");
  const source = "https://civitai.com/models/7?modelVersionId=9";
  let modelType = "LORA";
  let payload = weights;
  let contentType = "application/octet-stream";
  let declaredSize = weights.length;
  let sha256: string | undefined = sha;
  let previewFail = false;
  let downloads = 0;
  let metadata = 0;
  const reset = () => {
    modelType = "LORA"; payload = weights; contentType = "application/octet-stream";
    declaredSize = weights.length; sha256 = sha; previewFail = false;
    downloads = 0; metadata = 0;
    fs.writeFileSync(catalogFile, JSON.stringify({ items: {} }));
  };
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname === "/api/v1/models/7") return Response.json({ modelVersions: [{ id: 9 }] });
    if (url.pathname === "/api/v1/model-versions/9") {
      metadata++;
      return Response.json({
        id: 9, name: "v1", baseModel: "SDXL 1.0", trainedWords: ["style trigger"],
        model: { name: "Example", type: modelType },
        files: [
          { type: "Model", primary: true, name: "unsafe.ckpt", downloadUrl: "https://civitai.com/unsafe" },
          { type: "Model", name: "example.safetensors", hashes: sha256 ? { SHA256: sha256 } : {}, downloadUrl: "https://civitai.com/weights" },
        ],
        images: [{ type: "video", url: "https://images.example/video.mp4" }, { type: "image", url: "https://images.example/preview.avif" }],
      });
    }
    if (url.pathname === "/weights") {
      downloads++;
      return new Response(payload, { headers: { "content-type": contentType, "content-length": String(declaredSize) } });
    }
    if (url.pathname === "/preview.avif") {
      if (previewFail) return new Response("failed", { status: 503 });
      return new Response(Buffer.from("preview"), { headers: { "content-type": "image/avif" } });
    }
    throw new Error(`Unexpected mocked request: ${url.pathname}`);
  };
  try {
    await t.test("链接校验支持镜像和直链，拒绝其他协议和域名", () => {
      assert.deepEqual(parseCivitaiUrl("civitai.red/models/7?modelVersionId=9"), { modelId: 7, versionId: 9, site: "civitai.red" });
      assert.equal(parseCivitaiUrl("https://civitai.com/api/download/models/9").versionId, 9);
      assert.throws(() => parseCivitaiUrl("ftp://civitai.com/models/7"));
      assert.throws(() => parseCivitaiUrl("https://civitai.com.evil.test/models/7"));
    });
    await t.test("一次调用完成校验、权重下载、预览与登记，优先选择 safetensors", async () => {
      reset();
      const phases: string[] = [];
      const result = await importLoraFromCivitai("https://civitai.red/models/7", (progress) => phases.push(progress.phase));
      assert.equal(result.bytes, weights.length);
      assert.equal(result.preview, true);
      assert.equal(downloads, 1);
      assert.deepEqual(fs.readFileSync(path.join(lorasWeightDir(), result.name)), weights);
      assert.equal(JSON.parse(fs.readFileSync(catalogFile, "utf8")).items[result.name].trigger, "style trigger");
      assert.ok(phases.includes("validating") && phases.includes("downloading") && phases.includes("preview"));
      assert.equal(loraPreviewGet(result.name).headers.get("content-type"), "image/avif");
    });
    await t.test("普通列表排除预览、临时文件、说明和目录", () => {
      const dir = lorasWeightDir();
      fs.writeFileSync(path.join(dir, "example.safetensors.old.part"), "partial");
      fs.writeFileSync(path.join(dir, "notes.json"), "{}");
      fs.mkdirSync(path.join(dir, "folder.safetensors"));
      const list = listLoras();
      assert.deepEqual(list.map((item) => item.name), ["example.safetensors"]);
      assert.equal(list[0].present, true);
      assert.equal(list[0].preview, true);
    });
    await t.test("非 LoRA 类型在下载前被拒绝", async () => {
      reset(); modelType = "Checkpoint";
      await assert.rejects(importLoraFromCivitai(source), /不是 LoRA/);
      assert.equal(downloads, 0);
    });
    await t.test("SHA256 不匹配时保留旧文件，不登记、不遗留本次临时文件", async () => {
      reset(); sha256 = "0".repeat(64);
      const target = path.join(lorasWeightDir(), "example.safetensors");
      fs.writeFileSync(target, "old valid file");
      await assert.rejects(importLoraFromCivitai(source), /SHA256/);
      assert.equal(fs.readFileSync(target, "utf8"), "old valid file");
      assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(catalogFile, "utf8")).items), []);
      assert.deepEqual(fs.readdirSync(lorasWeightDir()).filter((name) => name.endsWith(".part")), ["example.safetensors.old.part"]);
    });
    await t.test("网页响应不能冒充权重", async () => {
      reset(); contentType = "text/html";
      await assert.rejects(importLoraFromCivitai(source), /没有返回 LoRA/);
    });
    await t.test("缺少哈希时仍拒绝损坏的 safetensors", async () => {
      reset(); sha256 = undefined; payload = Buffer.from("not safetensors"); declaredSize = payload.length;
      await assert.rejects(importLoraFromCivitai(source), /不是有效的 safetensors/);
    });
    await t.test("长度不符的截断下载不能落盘", async () => {
      reset(); declaredSize = weights.length + 1;
      await assert.rejects(importLoraFromCivitai(source), /不完整/);
    });
    await t.test("预览失败不影响已完成的权重下载", async () => {
      reset(); previewFail = true;
      const result = await importLoraFromCivitai(source);
      assert.equal(result.bytes, weights.length);
      assert.equal(result.preview, false);
      assert.ok(JSON.parse(fs.readFileSync(catalogFile, "utf8")).items[result.name]);
    });
    await t.test("损坏的清单不被静默覆盖", async () => {
      reset(); fs.writeFileSync(catalogFile, "{broken");
      await assert.rejects(importLoraFromCivitai(source), /清单读取失败/);
      assert.equal(metadata, 0);
      assert.equal(fs.readFileSync(catalogFile, "utf8"), "{broken");
    });
    await t.test("删除登记后可通过 Civitai 显式重新导入", async () => {
      reset();
      changeLoraIndex(index => { index.deleted.push("example.safetensors"); });
      await importLoraFromCivitai(source);
      assert.ok(listLoras().some(item => item.name === "example.safetensors" && item.catalogued));
    });
    await t.test("后台任务自动完成，重复提交复用任务，重开页面可读取结果", async () => {
      reset();
      const first = startLoraImport(source);
      assert.equal(startLoraImport(source).id, first.id);
      assert.throws(() => startLoraImport("https://civitai.com/models/8"), /正在导入/);
      let job = getLoraImport(first.id)!;
      for (let i = 0; i < 200 && !["completed", "failed"].includes(job.phase); i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        job = getLoraImport(first.id)!;
      }
      assert.equal(job.phase, "completed", job.error);
      assert.equal(job.result?.name, "example.safetensors");
      assert.equal(downloads, 1);
      assert.equal(getLoraImport("missing"), undefined);
    });
    await t.test("后台校验失败明确结束任务", async () => {
      reset(); modelType = "Checkpoint";
      const first = startLoraImport(source);
      let job = getLoraImport(first.id)!;
      for (let i = 0; i < 200 && !["completed", "failed"].includes(job.phase); i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        job = getLoraImport(first.id)!;
      }
      assert.equal(job.phase, "failed");
      assert.match(job.error!, /不是 LoRA/);
      assert.equal(downloads, 0);
    });
  } finally {
    globalThis.fetch = oldFetch;
    if (oldHome === undefined) delete process.env.LOCAL_AI_HOME; else process.env.LOCAL_AI_HOME = oldHome;
    if (oldConfig === undefined) delete process.env.LOCAL_AI_CONFIG; else process.env.LOCAL_AI_CONFIG = oldConfig;
    resetCoreConfig();
    assert.ok(root.startsWith(path.join(os.tmpdir(), "ws-loras-test-")));
    fs.rmSync(root, { recursive: true, force: true });
  }
});
