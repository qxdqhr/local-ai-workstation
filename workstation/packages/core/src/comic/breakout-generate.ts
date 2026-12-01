import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { comfyDownload, comfySubmit, comfySubmitGraph, comfyUploadImage, comfyWait } from './comfy.ts';
import { COMIC_PATHS } from './paths.ts';
import { localAiRoot, workstationRoot } from '../config.ts';
import { resolveThumbnailPython } from './python.ts';
import { ComfyExecutionUnknown } from '../comfy-cancellation.ts';
import type { LoraSpec, PromptLibrary } from './types.ts';

const execFileAsync = promisify(execFile);
type Options = { baseUrl?: string; signal?: AbortSignal; pollMs?: number; timeoutMs?: number };

const people = /\b(?:[1-9]\s*(?:girls?|boys?)|persons?|people|fans|crowds?|girls?|boys?|wom[ae]n|m[ae]n|characters?|silhouettes?|students?|performers?)\b|人群|人物|角色|观众|男孩|女孩/i;

/**
 * 背景板不能带「人的属性」（2026-12-01）。
 *
 * 只过滤 1girl/person 是不够的：场景段里写着「red tracksuit, bright grin」这类
 * 人体/衣着描述，模型照样会照着画出一个穿红运动服的人 —— 用户连着两版都看到
 * 背景板上多出一个咲季。这里把衣着、身体部位、表情、姿态类词一并剔掉，
 * 背景板只留「地点 + 光线 + 氛围」。
 */
const bodyish = new RegExp(
  [
    'hair', 'eyes?', 'skin', 'face', 'head', 'grin', 'smile', 'smirk', 'blush', 'expression',
    'arm(s)?', 'hand(s)?', 'leg(s)?', 'knee(s)?', 'shoulder(s)?', 'body', 'pose', 'posing',
    'crouch(ing)?', 'stretch(ing)?', 'sitting', 'standing', 'kneel(ing)?', 'leaning?', 'holding',
    'tracksuit', 'jacket', 'jersey', 'uniform', 'clothes', 'clothing', 'outfit', 'sleeve',
    'shoe(s)?', 'sneaker(s)?', 'sock(s)?', 'watch', 'ribbon', 'bun(s)?', 'sidelocks', 'ponytail',
    'auburn', 'red', 'blue eyes?', 'cat', 'pet', 'key', 'bottle', 'towel', 'phone',
  ].join('|'),
  'i',
);

function withoutBody(input: string) {
  return input
    .split(/[,;，；\n]/)
    .map((part) => part.trim())
    .filter((part) => part && !bodyish.test(part))
    .join(', ');
}
const crowds = /\b(?:queue of fans|crowds?|groups? of people|background figures|extra characters)\b|人群|观众/i;

function without(input: string, pattern: RegExp) {
  return input.split(/[,;，；\n]/).map(part => part.trim()).filter(part => part && !pattern.test(part)).join(', ');
}

export async function generateBreakoutLayers(input: {
  library: PromptLibrary;
  setting: string;
  style: string;
  characterPrompt: string;
  negative: string;
  loras?: LoraSpec[];
  seed: number;
  onSubmit: (phase: string, id: string) => void;
}, options: Options) {
  const temporary = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'comic-breakout-'));
  const background = path.join(temporary, 'background.png');
  const rawCharacter = path.join(temporary, 'character.png');
  const foreground = path.join(temporary, 'foreground.png');
  const composite = path.join(temporary, 'composite.png');
  const draw = async (prompt: string, negative: string, file: string, phase: string, loras?: LoraSpec[]) => {
    const id = await comfySubmit(input.library, prompt, negative, input.seed, options, {
      mode: 't2i',
      outputPrefix: 'comic/breakout/' + phase,
      loras,
    });
    input.onSubmit(phase, id);
    const output = await comfyWait(id, options);
    await comfyDownload(output.files[0], file, options);
    return output.seconds;
  };
  try {
    const matteModel = path.join(localAiRoot(), 'models', 'triposg', 'RMBG-1.4');
    const hasLocalMatte = fs.existsSync(path.join(matteModel, 'config.json'));
    const backgroundTime = await draw(
      'no_humans, nobody, unpopulated, scenery only, indoors, architecture, empty room, '
        + 'empty background plate, eye-level camera, soft diffuse light. '
        + input.style + '. Setting and framing: ' + withoutBody(without(input.setting, people)) + '. Vacant interior, clear open space in the center.',
      /*
       * 2026-12-01：背景板老是画出一个穿红运动服的咲季（模型无视 no_humans）。
       * 这里把人物类负向词堆足并显式点名这套角色要素，否则出格页的背景板上会多出一个小人。
       */
      'person, human, character, solo, 1girl, girl, woman, boy, man, face, skin, eyes, hair, silhouette, '
        + 'tracksuit, red clothes, sports wear, running shoes, anime character, standing figure, '
        + 'text, watermark, signature',
      background, 'background', [],
    );
    /*
     * 2026-12-01：一律画绿幕。
     * 之前「有本地抠像模型就画灰底、交给 RMBG」，但 RMBG 在「头发压头发 / 手臂压头发」的
     * 动漫图上会挖洞（发丝和袖子变成红块、交界出现白洞），用户连着两版都看到人物细节被破坏。
     * 绿幕是纯色底，颜色键不会动人物内部，细节能保住 —— 抠像改用 tools/comic/breakout-key.py。
     */
    const characterBackground = input.library.model.base === 'qwen-image-2.1'
      ? 'A truly transparent background in PNG with alpha; no scenery.'
      : 'A flat vivid pure green chroma key background fills every corner; no scenery and no green cast on the figure.';
    const characterTime = await draw(
      'solo, 1girl, cowboy shot, zoomed out, centered anime illustration of a living person, detailed expressive face, visible eyes, naturally colored skin. '
        + without(input.characterPrompt, crowds)
        + '. The camera shows the whole head and hair with visible empty space above, and the torso through the hips. Eye-level camera, soft diffuse light.'
        + ' ' + characterBackground,
      input.negative + ', scenery, gradient background, frame, picture frame, border, white border, polaroid, '
        + 'text, duplicate character, cropped hair, offscreen head, extreme close-up',
      rawCharacter, 'character', input.loras,
    );
    const python = await resolveThumbnailPython();
    const keyer = path.join(workstationRoot(), 'tools', 'comic', 'breakout-key.py');
    const prepare = async (source: string, requireAlpha = false) => {
      if (!requireAlpha && fs.existsSync(keyer)) {
        // 绿幕颜色键（2026-12-01）：默认路径，不再用 RMBG 抠像
        await execFileAsync(python, [
          keyer, '--character', source, '--background', background,
          '--foreground', foreground, '--composite', composite,
        ], {
          timeout: 90_000,
          windowsHide: true,
          signal: options.signal,
          env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
        });
        return;
      }
      await execFileAsync(python, [
        COMIC_PATHS.renderer, 'breakout-layers', background, source, foreground, composite,
        ...(requireAlpha ? ['--require-alpha'] : []),
        ...(!requireAlpha && hasLocalMatte ? ['--matte-model', matteModel] : []),
      ], {
        timeout: 90_000,
        windowsHide: true,
        signal: options.signal,
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      });
    };
    let fallbackTime = 0;
    try {
      try {
        await prepare(rawCharacter);
      } catch (error) {
        options.signal?.throwIfAborted();
        if (error instanceof ComfyExecutionUnknown) throw error;
        /*
         * 绿幕没铺满（模型偶尔只围一圈绿、四角灰白）时，抠出来是一块带框的矩形。
         * 换 seed 重画一次，并再次强调纯绿底；仍失败就往上抛，让人看到明确原因。
         */
        const retrySeed = (input.seed + 1013904223) % 2 ** 31;
        await draw(
          'solo, 1girl, cowboy shot, zoomed out, centered anime illustration, detailed expressive face, visible eyes, naturally colored skin, '
            + without(input.characterPrompt, crowds)
            + '. Flat pure green (#00d828) backdrop covering the ENTIRE canvas edge to edge, corners included, '
            + 'no scenery, no gradient, no vignette, no green cast on the figure. comic_panel',
          input.negative + ', scenery, gradient background, gray background, white background, vignette, '
            + 'text, duplicate character, cropped hair, offscreen head',
          rawCharacter, 'character-retry', input.loras,
        );
        await prepare(rawCharacter);
      }
    } catch (error) {
      options.signal?.throwIfAborted();
      if (error instanceof ComfyExecutionUnknown) throw error;
      const workflow = process.env.LOCAL_AI_QWEN_BREAKOUT_WORKFLOW?.trim();
      if (!workflow) throw new Error('未能得到可靠的透明角色。请重出该格，或配置千问 2.1 透明提取工作流。', { cause: error });
      const graph = JSON.parse(await fs.promises.readFile(workflow, 'utf8')) as Record<string, {
        class_type: string; inputs: Record<string, unknown>;
      }>;
      const inputs = Object.values(graph).filter(node => node.class_type === 'LoadImage'
        && node.inputs.image === '__BREAKOUT_INPUT__');
      if (inputs.length !== 1 || Object.values(graph).filter(node => node.class_type === 'SaveImage').length !== 1) {
        throw new Error('千问透明提取工作流须有一个角色输入和一个 PNG 输出');
      }
      inputs[0].inputs.image = await comfyUploadImage(rawCharacter, options);
      const id = await comfySubmitGraph(graph, options);
      input.onSubmit('qwen-alpha', id);
      const result = await comfyWait(id, options);
      const extracted = path.join(temporary, 'qwen-foreground.png');
      await comfyDownload(result.files[0], extracted, options);
      await prepare(extracted, true);
      fallbackTime = result.seconds;
    }
    return {
      foreground: await fs.promises.readFile(foreground),
      background: await fs.promises.readFile(background),
      composite: await fs.promises.readFile(composite),
      seconds: backgroundTime + characterTime + fallbackTime,
    };
  } finally {
    await fs.promises.rm(temporary, { recursive: true, force: true });
  }
}
