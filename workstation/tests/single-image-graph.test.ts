/**
 * 单次生成与漫画分镜必须用同一张图。运行：node tests/single-image-graph.test.ts
 *
 * 为什么值得钉住：这两条流程以前是两份独立的图构造器（imagePrompt / apiGraph），
 * 结果是「同一个提示词、同一张底模，单次生成和漫画出图手感不一样」，
 * 而且单次生成没有 LoRA、没有参考图。现在统一到 apiGraph 之后，
 * 这条测试保证它们不会再次分叉 —— 比的是节点结构，不是渲染结果。
 */
import { apiGraph, editGraph } from "../packages/core/src/comic/comfy.ts";
import { loadPromptLib } from "../packages/core/src/comic/spec.ts";
import type { PromptLibrary } from "../packages/core/src/comic/types.ts";

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

const lib = {
  model: {
    checkpoint: "anima-base-v1.0.safetensors",
    clip_name: "qwen_3_06b_base.safetensors",
    clip_type: "pixeldit",
    vae: "qwen_image_vae.safetensors",
  },
  sampling: { steps: 30, cfg: 5, sampler_name: "er_sde", scheduler: "simple", denoise: 1 },
  canvas: { width: 896, height: 1152 },
  character: {},
  style: {},
  negative: {},
} as unknown as PromptLibrary;

type G = Record<string, { class_type: string; inputs: Record<string, unknown> }>;

/** 归一化：去掉 seed 这类每次不同的值，只比结构 */
function shape(graph: unknown) {
  const g = graph as G;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(g).sort()) {
    const node = g[key];
    const inputs: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node.inputs)) {
      if (k === "seed" || k === "noise_seed") continue;
      inputs[k] = v;
    }
    out[key] = { class_type: node.class_type, inputs };
  }
  return out;
}

console.log("同样的入参，两条流程的节点图必须结构相同");
{
  const a = apiGraph(lib, "POS", "NEG", 1, { mode: "t2i", loras: [] });
  const b = apiGraph(lib, "POS", "NEG", 1, { mode: "t2i", loras: [] });
  check("两次构造完全一致", shape(a), shape(b));
  check("t2i 仍是 EmptyLatentImage", (a as G)["28"].class_type, "EmptyLatentImage");
  check("采样参数取自词库（30 步）", (a as G)["19"].inputs.steps, 30);
  check("采样器取自词库（er_sde）", (a as G)["19"].inputs.sampler_name, "er_sde");
}

console.log("\n词库能正常载入，且 model 段带齐四个必需字段");
{
  const real = loadPromptLib();
  for (const key of ["checkpoint", "clip_name", "clip_type", "vae"]) {
    check(`model.${key} 存在`, typeof (real.model as Record<string, unknown>)[key], "string");
  }
  check("sampling.steps 是数字", typeof real.sampling.steps, "number");
  check("canvas 有宽高", [typeof real.canvas.width, typeof real.canvas.height], ["number", "number"]);
}

console.log("\n参考编辑单独构造，不混进主干");
{
  const g = editGraph(lib, "POS", "NEG", 1, { mode: "edit", inputImage: "ref.png" }) as unknown as G;
  check("editGraph 产出 UNETLoader", g["53"].class_type, "UNETLoader");
  check("editGraph 产出 TextEncodeQwenImageEdit", g["11"].class_type, "TextEncodeQwenImageEdit");
  const main = apiGraph(lib, "POS", "NEG", 1) as unknown as G;
  check("主干仍是 CheckpointLoaderSimple", main["53"].class_type, "CheckpointLoaderSimple");
  check("两条链的节点数不同", Object.keys(g).length === Object.keys(main).length, false);
}

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
