import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { browserFixture } from './browser-fixture.mjs';

const css = execFileSync(
  process.execPath,
  ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'packages/plugin/src/client/styles.css', '--minify'],
  { encoding: 'utf8' },
);

const noCharacter = {
  loras: [
    { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: '' },
    { name: 'act.safetensors', kind: 'action', strength_model: 0.7, strength_clip: 0.7, trigger: '' },
  ],
  picks: {
    style: { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: '' },
    action: { name: 'act.safetensors', kind: 'action', strength_model: 0.7, strength_clip: 0.7, trigger: '' },
  },
  triggers: [],
  empty: false,
};

const withCharacter = {
  loras: [
    { name: 'char.safetensors', kind: 'character', strength_model: 0.8, strength_clip: 0.8, trigger: 'Yameii' },
    { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: '' },
  ],
  picks: {
    character: { name: 'char.safetensors', kind: 'character', strength_model: 0.8, strength_clip: 0.8, trigger: 'Yameii' },
    style: { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: '' },
  },
  triggers: ['Yameii'],
  empty: false,
};

let loraPickCall = 0;

await browserFixture(
  `import React from 'react';
import {createRoot} from 'react-dom/client';
import {SubmitJobCard} from './packages/ui/src/hub/jobs';
createRoot(document.getElementById('root')).render(
  <div className="ws-app ws-scope"><SubmitJobCard kind="image" onCreated={async()=>{}}/></div>
);`,
  [],
  async (page, errors) => {
    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      if (url.includes('/models') && !url.includes('lora')) {
        return route.fulfill({ json: { items: [{ id: 'anima-v1.0', label: 'Anima' }], current: 'anima-v1.0' } });
      }
      if (url.includes('/lora-presets')) {
        return route.fulfill({ json: { items: [] } });
      }
      if (url.includes('/prompts/random-pick')) {
        return route.fulfill({
          json: {
            positive: 'demo character',
            picks: { character: { id: 'c1', revision: 1, name: 'demo_char' } },
            empty: false,
          },
        });
      }
      if (url.includes('/loras/random-pick')) {
        loraPickCall += 1;
        const body = route.request().postDataJSON() ?? {};
        const exclude = body.excludeKinds?.includes('character');
        if (!exclude) {
          return route.fulfill({ json: withCharacter });
        }
        return route.fulfill({ json: noCharacter });
      }
      if (url.includes('/loras')) {
        return route.fulfill({
          json: {
            items: [
              { name: 'char.safetensors', label: 'Yameii', present: true, baseModels: ['*'], kind: 'character' },
              { name: 'style.safetensors', label: 'Style A', present: true, baseModels: ['*'], kind: 'style' },
              { name: 'act.safetensors', label: 'Action C', present: true, baseModels: ['*'], kind: 'action' },
            ],
          },
        });
      }
      return route.fulfill({ json: { ok: true } });
    });

    async function armConflictDialog() {
      loraPickCall = 0;
      await page.evaluate(() => {
        localStorage.removeItem('ws.single-image.random');
        localStorage.removeItem('ws.single-image.random-lora');
        localStorage.removeItem('ws.single-image.random-lora-exclude-character');
      });
      await page.reload();
      await page.addStyleTag({ content: css });
      await page.locator('#ws-job-model').waitFor();
      await page.getByRole('checkbox', { name: '随机组合提示词' }).check();
      await page.getByRole('checkbox', { name: '随机 LoRA' }).check();
      await page.getByRole('dialog', { name: '角色可能撞车' }).waitFor();
    }

    await armConflictDialog();
    await page.getByRole('button', { name: '继续' }).click();
    await page.waitForFunction(() => document.body.textContent?.includes('Yameii'));
    assert.match(await page.locator('p.text-xs.text-ws-dim').filter({ hasText: 'Yameii' }).last().textContent() ?? '', /Yameii/);

    await armConflictDialog();
    await page.getByRole('button', { name: '重抽' }).click();
    await page.waitForFunction(() => !document.body.textContent?.includes('Yameii (character'));
    const rerollText = await page.locator('p.text-xs.text-ws-dim').filter({ hasText: /Style A|Action C/ }).last().textContent();
    assert.match(rerollText ?? '', /Style A|Action C/);
    assert.doesNotMatch(rerollText ?? '', /Yameii/);

    await armConflictDialog();
    await page.getByRole('button', { name: '关掉角色类' }).click();
    await page.waitForFunction(() => localStorage.getItem('ws.single-image.random-lora-exclude-character') === '1');
    await page.getByRole('button', { name: '随机 LoRA 换一组' }).click();
    await page.waitForTimeout(200);
    const afterExclude = await page.locator('p.text-xs.text-ws-dim').filter({ hasText: /Style A|Action C/ }).last().textContent();
    assert.doesNotMatch(afterExclude ?? '', /Yameii/);

    assert.deepEqual(errors, []);
    console.log('PASS random-lora-character-conflict: continue, reroll, exclude');
  },
);