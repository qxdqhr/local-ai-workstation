import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ws = process.env.LOCAL_AI_HOME
  ? path.join(process.env.LOCAL_AI_HOME, 'workstation')
  : path.resolve(import.meta.dirname, '..');
const host = await import(pathToFileURL(path.join(ws, 'packages/plugin/dist/host.js')).href);

const tools = [];
host.apply(
  {
    effect: (f) => {
      f();
      return () => {};
    },
    webServer: { register: () => () => {} },
    tools: {
      register: (d) => {
        tools.push(d);
        return () => {};
      },
    },
  },
  { root: 'D:\\Local_AI', workstation: ws, manageProcesses: false },
);

const jobTool = tools.find((t) => t.name === 'ws_job');
const started = await jobTool.execute({ action: 'start', type: 'image', positive: 'test', width: 512, height: 512 });
const id = started?.job?.id ?? started?.id;
console.log('started', JSON.stringify(started).slice(0, 400));


const expected = path.join('D:\\Local_AI\\projects\\simple\\jobs', id);
console.log('projects\\simple\\jobs 下有:', fs.existsSync(expected));
console.log('projects/simple 下有:', fs.existsSync(path.join('D:\\Local_AI\\projects\\simple\\jobs', id)));

await jobTool.execute({ action: 'cancel', id });

// 收尾：删掉记录与目录，别留垃圾
const rec = path.join('D:\\Local_AI\\workstation\\data\\jobs', id + '.json');
if (fs.existsSync(rec)) fs.unlinkSync(rec);
if (fs.existsSync(expected)) fs.rmSync(expected, { recursive: true, force: true });
console.log('已清理测试作业');
