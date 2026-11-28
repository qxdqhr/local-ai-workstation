import assert from 'node:assert/strict';
import { resolveGeneration } from '../packages/core/src/comic/compile.ts';
import { apiGraph } from '../packages/core/src/comic/comfy.ts';
import type { ComicSpec, PromptLibrary } from '../packages/core/src/comic/types.ts';

const lib = {
  model: { checkpoint: 'base.safetensors', clip_name: 'clip.safetensors', clip_type: 'pixeldit', vae: 'vae.safetensors' },
  sampling: { steps: 30, cfg: 5, sampler_name: 'er_sde', scheduler: 'simple', denoise: 1 },
  canvas: { width: 896, height: 1152 },
  character: {}, style: {}, negative: {}, generation: { mode: 'img2img', denoise: 0.3 },
} as unknown as PromptLibrary;
for (const mode of ['img2img', 'inpaint', 'edit', 't2i'] as const) {
  const spec = {
    generation: { mode, denoise: 0.55 },
    references: [{ id: 'sheet', file: 'references/missing.png' }],
    pages: [{ page: 1, panels: ['p01'], reference: 'ref:sheet' }],
    panels: [{ id: 'p01', scene: 'walking', mode, denoise: 0.2, reference_panel: 'missing-panel', mask: 'missing-mask.png' }],
  } as unknown as ComicSpec;
  const original = JSON.stringify(spec);
  const resolved = resolveGeneration(lib, spec, spec.panels[0]);
  assert.deepEqual(resolved, { mode: 't2i', denoise: 1 });
  const graph = apiGraph(lib, 'POS', 'NEG', 123, resolved) as unknown as Record<string, {class_type: string; inputs: Record<string, unknown>}>;
  assert(!Object.values(graph).some(node => ['LoadImage', 'VAEEncode', 'VAEEncodeForInpaint'].includes(node.class_type)));
  assert.deepEqual(graph['19'].inputs.latent_image, ['28', 0]);
  assert.equal(graph['19'].inputs.denoise, 1);
  assert.equal(JSON.stringify(spec), original, 'legacy data is retained unchanged');
}
console.log('PASS comic generation: no image/mask loaders; full denoise; legacy data unchanged');
