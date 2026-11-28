import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { browserFixture } from './browser-fixture.mjs';

const css = execFileSync(
  process.execPath,
  ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'packages/plugin/src/client/styles.css', '--minify'],
  { encoding: 'utf8' },
);

const fixtureLib = {
  picks: {
    character: { id: 'c1', revision: 1, name: 'demo_char' },
    plot: { id: 'p1', revision: 1, name: 'demo_plot' },
    work: { id: 'w1', revision: 1, name: 'idolmaster' },
  },
  positive: 'char text, plot text, idolmaster',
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
      if (url.includes('/models') || url.includes('/lora')) {
        return route.fulfill({ json: { items: [], current: '' } });
      }
      if (url.includes('/prompts/random-pick')) {
        pickCall++;
        const alt = pickCall > 1
          ? { ...fixtureLib, positive: 'other char, other plot, vocaloid', picks: { ...fixtureLib.picks, plot: { id: 'p2', revision: 1, name: 'other_plot' } } }
          : fixtureLib;
        return route.fulfill({ json: alt });
      }
      return route.fulfill({ json: { ok: true } });
    });
    await page.addStyleTag({ content: css });
    await page.getByLabel('随机组合提示词').check();
    const textarea = page.locator('#ws-job-positive');
    await textarea.waitFor();
    await page.waitForFunction(() => document.querySelector('#ws-job-positive')?.value?.includes('char text'));
    const first = await textarea.inputValue();
    assert.ok(first.includes('char text'));
    await page.getByRole('button', { name: '换一组' }).click();
    await page.waitForFunction((prev) => document.querySelector('#ws-job-positive')?.value !== prev, first);
    const second = await textarea.inputValue();
    assert.notEqual(first, second);
    await page.getByLabel('锁定角色').check();
    const lockedName = await page.locator('text=角色：demo_char').textContent();
    await page.getByRole('button', { name: '换一组' }).click();
    await page.waitForTimeout(100);
    assert.match(await page.locator('p').filter({ hasText: '角色：demo_char' }).first().textContent(), /demo_char/);
    await page.reload();
    await page.getByLabel('随机组合提示词').waitFor();
    assert.equal(await page.getByLabel('随机组合提示词').isChecked(), true);
    assert.deepEqual(errors, []);
    console.log('PASS random-prompt: fill on check, reroll changes text, lock keeps character, persistence');
  },
);