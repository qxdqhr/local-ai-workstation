/**
 * 单次生成产物元数据：侧车 JSON + PNG 内嵌。
 * 运行：node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/image-metadata.test.ts
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buildImageOutputMetadata,
  listPngChunkTypes,
  minimalPngBuffer,
  readPngTextByKeyword,
  writeImageOutputMetadata,
  writeSidecarJson,
} from "../packages/core/src/image-metadata.ts";
import type { Job } from "../packages/core/src/types.ts";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ws-meta-"));

function fakeJob(positive: string): Job {
  return {
    id: "job-test-001",
    type: "image",
    status: "running",
    title: positive.slice(0, 32),
    createdAt: "2026-11-17T00:00:00.000Z",
    updatedAt: "2026-11-17T00:00:00.000Z",
    input: {
      positive,
      negative: "low quality",
      seed: 42,
      width: 896,
      height: 1152,
      modelVersion: "anima-v1.0",
      mode: "t2i",
      loras: [
        { name: "style-lora", strength_model: 0.8, strength_clip: 0.8, enabled: true, trigger: "s1" },
      ],
      randomPromptSources: {
        character: { id: "c1", revision: 1, name: "测试角色" },
      },
      randomLoraSources: [
        {
          name: "style-lora",
          kind: "style",
          strength_model: 0.8,
          strength_clip: 0.8,
          strengthSource: "policy",
        },
      ],
    },
  };
}

const positive = "1girl, solo, masterpiece, best quality";
const job = fakeJob(positive);
const pngPath = path.join(tmp, "image-0.png");
const webpPath = path.join(tmp, "image-0.webp");
fs.writeFileSync(pngPath, minimalPngBuffer());
fs.writeFileSync(webpPath, Buffer.from("RIFF....WEBP"));

writeImageOutputMetadata({
  job,
  imagePath: pngPath,
  fileName: "image-0.png",
  seed: 3725758387,
  width: 896,
  height: 1152,
  mode: "t2i",
  modelVersion: "anima-v1.0",
  sampling: { steps: 30, cfg: 5, sampler_name: "er_sde", scheduler: "simple", denoise: 1 },
});

const sidecar = JSON.parse(fs.readFileSync(path.join(tmp, "image-0.json"), "utf8")) as Record<string, unknown>;
assert.equal(sidecar.schema, 1);
assert.equal((sidecar.prompt as { positive: string }).positive, positive);
assert.equal(sidecar.jobId, job.id);
assert.equal((sidecar.image as { seed: number }).seed, 3725758387);
assert.ok(Array.isArray(sidecar.loras));
assert.ok((sidecar.random as { promptSources?: unknown }).promptSources);
console.log("PASS sidecar JSON fields and prompt.positive match job input");

assert.equal(readPngTextByKeyword(pngPath, "ws.positive"), positive);
assert.equal(readPngTextByKeyword(pngPath, "ws.negative"), "low quality");
const parameters = readPngTextByKeyword(pngPath, "parameters");
assert.ok(parameters?.includes(positive));
assert.ok(parameters?.includes("Negative prompt: low quality"));
assert.ok(parameters?.includes("Seed: 3725758387"));
assert.ok(parameters?.includes("896x1152"));
const chunkTypes = listPngChunkTypes(pngPath);
const idatAt = chunkTypes.indexOf("IDAT");
assert.ok(idatAt > 0, `chunk sequence: ${chunkTypes.join(" → ")}`);
assert.equal(chunkTypes[0], "IHDR");
assert.ok(chunkTypes.indexOf("iTXt") < idatAt, "iTXt must precede first IDAT");
assert.ok(chunkTypes.lastIndexOf("tEXt") < idatAt, "tEXt must precede first IDAT");
assert.equal(chunkTypes[chunkTypes.length - 1], "IEND");
console.log(`PASS PNG chunk order before IDAT: ${chunkTypes.join(" → ")}`);
console.log("PASS PNG ws.* and parameters readable");

writeImageOutputMetadata({
  job,
  imagePath: webpPath,
  fileName: "image-0.webp",
  seed: 1,
  width: 512,
  height: 512,
  mode: "t2i",
  modelVersion: "anima-v1.0",
});
assert.ok(fs.existsSync(path.join(tmp, "image-0.json")));
console.log("PASS non-PNG writes sidecar only without error");

let logged = "";
writeImageOutputMetadata({
  job,
  imagePath: path.join(tmp, "readonly", "image-0.png"),
  fileName: "image-0.png",
  seed: 1,
  width: 512,
  height: 512,
  mode: "t2i",
  modelVersion: "anima-v1.0",
  onError: (msg) => {
    logged = msg;
  },
});
assert.ok(logged.length > 0, "should log on write failure");
console.log("PASS write failure does not throw");

const meta = buildImageOutputMetadata({
  job,
  imagePath: pngPath,
  fileName: "image-0.png",
  seed: 3725758387,
  width: 896,
  height: 1152,
  mode: "t2i",
  modelVersion: "anima-v1.0",
});
assert.equal(meta.prompt.positive, positive);
writeSidecarJson(meta, pngPath);
assert.ok(fs.statSync(path.join(tmp, "image-0.json")).isFile());
console.log("PASS buildImageOutputMetadata structure");

console.log(`\nAll image-metadata tests passed (${tmp})`);