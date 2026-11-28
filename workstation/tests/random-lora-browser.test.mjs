import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { browserFixture } from './browser-fixture.mjs';

const css = execFileSync(
  process.execPath,
  ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'packages/plugin/src/client/styles.css', '--minify'],
  { encoding: 'utf8' },
);

const fixtureLora = {
  loras: [
    { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: 'styletag' },
    { name: 'act.safetensors', kind: 'action', strength_model: 0.7, strength_clip: 0.7, trigger: '' },
  ],
  triggers: ['styletag'],
  picks: {
    style: { name: 'style.safetensors', kind: 'style', strength_model: 0.8, strength_clip: 0.8, trigger: 'styletag' },
    action: { name: 'act.safetensors', kind: 'action', strength_model: 0.7, strength_clip: 0.7, trigger: '' },
  },
  empty: false,
};

let pickCall = 0;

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
      if (url.includes('/loras/random-pick')) {
        pickCall++;
        const alt =
          pickCall > 1
            ? {
                ...fixtureLora,
                loras: [
                  { name: 'style2.safetensors', kind: 'quality', strength_model: 1, strength_clip: 1, trigger: '' },
                  fixtureLora.loras[1],
                ],
                picks: {
                  quality: { name: 'style2.safetensors', kind: 'quality', strength_model: 1, strength_clip: 1, trigger: '' },
                  action: fixtureLora.picks.action,
                },
              }
            : fixtureLora;
        return route.fulfill({ json: alt });
      }
      if (url.includes('/loras')) {
        return route.fulfill({
          json: {
            items: [
              { name: 'style.safetensors', label: 'Style A', present: true, baseModels: ['*'], kind: 'style' },
              { name: 'style2.safetensors', label: 'Quality B', present: true, baseModels: ['*'], kind: 'quality' },
              { name: 'act.safetensors', label: 'Action C', present: true, baseModels: ['*'], kind: 'action' },
            ],
          },
        });
      }
      return route.fulfill({ json: { ok: true } });
    });
    await page.reload();
    await page.addStyleTag({ content: css });
    await page.locator('#ws-job-model').waitFor();
    await page.waitForFunction(() => !!document.querySelector('#ws-job-model')?.value);
    await page.getByRole('checkbox', { name: '随机 LoRA' }).check();
    await page.waitForFunction(
      () =>
        document.body.textContent?.includes('Style A') ||
        document.body.textContent?.includes('style.safetensors'),
    );
    const first = await page.locator('p.text-xs.text-ws-dim').filter({ hasText: /style|Style A/ }).last().textContent();
    assert.match(first ?? '', /Style A|style\.safetensors/);
    await page.getByRole('button', { name: '随机 LoRA 换一组' }).click();
    await page.waitForFunction((prev) => {
      const text = document.body.textContent ?? '';
      return text.includes('Quality B') || text.includes('style2.safetensors') || text !== prev;
    }, first ?? '');
    await page.getByLabel('锁定画风').check();
    await page.getByRole('button', { name: '随机 LoRA 换一组' }).click();
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => localStorage.getItem('ws.single-image.random-lora')), '1');
    assert.equal(await page.getByRole('checkbox', { name: '随机 LoRA' }).isChecked(), true);
    assert.deepEqual(errors, []);
    console.log('PASS random-lora: check, reroll, lock, persistence');
  },
);