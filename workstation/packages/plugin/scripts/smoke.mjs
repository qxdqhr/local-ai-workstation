import { execFileSync } from 'node:child_process';
/**
 * 两个半身的冒烟测试：不启动 DSH，直接在 Node 里把产物跑一遍。
 *
 *   node packages/plugin/scripts/smoke.mjs
 *
 * 覆盖：
 *   host   —— dist/host.js 能 import、导出 apply/inject、注册前缀路由、/ping 返回 JSON
 *   client —— dist/client.js 能被“模块加载器”接住、factory 能执行、样式只插一次、
 *             两个槽位注册的参数正确
 *
 * 这是每次改完构建都要跑的闸门；它抓不到“渲染出来难看”，但能抓到“装上去是空白”。
 */

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = resolve(here, '..');
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));

execFileSync(process.execPath, [resolve(here, '../../../tests/lora-management-smoke.mjs')], { stdio: 'inherit' });

const failures = [];
function check(name, condition, detail) {
  if (condition) {
    console.log(`  ok    ${name}`);
    return;
  }
  failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
}

/* ------------------------------------------------------------------ host */

console.log('\n[smoke] host half');

const host = await import(pathToFileURL(join(pkgDir, 'dist/host.js')).href);
check('导出 apply', typeof host.apply === 'function');
check('导出 inject 且含 webServer', Array.isArray(host.inject) && host.inject.includes('webServer'));
check('导出 inject 且含 tools', Array.isArray(host.inject) && host.inject.includes('tools'));
check('导出 Config', typeof host.Config === 'function');
check('Config 默认 root', host.Config({}).root === 'D:\\Local_AI');
check('Config 接受覆盖', host.Config({ root: 'D:\\elsewhere' }).root === 'D:\\elsewhere');

let route = null;
const registeredTools = [];
const hostCtx = {
  effect: (factory) => {
    const dispose = factory();
    return () => dispose?.();
  },
  webServer: {
    register: (registered) => {
      route = registered;
      return () => {};
    },
  },
  tools: {
    register: (definition) => {
      registeredTools.push(definition);
      return () => {};
    },
  },
};
host.apply(hostCtx, { manageProcesses: false });

check('注册了 prefix 路由', route?.kind === 'prefix', JSON.stringify(route?.kind));
check('路由挂在 /dsh-local/ws', route?.path === '/dsh-local/ws', route?.path);

function fakeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(text) {
      this.body = text ?? '';
    },
    on() {},
  };
}

const pingRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/ping', socket: { remoteAddress: '127.0.0.1' } }, pingRes);
let pingBody = null;
try {
  pingBody = JSON.parse(pingRes.body);
} catch {
  /* 留给下面的断言报错 */
}
check('/ping 返回 200', pingRes.statusCode === 200, String(pingRes.statusCode));
check('/ping 返回 JSON ok', pingBody?.ok === true, pingRes.body.slice(0, 120));
check('/ping 带上插件名', pingBody?.plugin === pkg.name, pingBody?.plugin);

const blockedRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/ping', socket: { remoteAddress: '10.0.0.9' } }, blockedRes);
check('非 loopback 被拒', blockedRes.statusCode === 403, String(blockedRes.statusCode));

/* ------------------------------- 真实引擎路由（@ws/core 已打进 dist/host.js） */

const servicesRes = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/services', socket: { remoteAddress: '127.0.0.1' } },
  servicesRes,
);
let servicesBody = null;
try {
  servicesBody = JSON.parse(servicesRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/services 返回 200', servicesRes.statusCode === 200, `${servicesRes.statusCode} ${servicesRes.body.slice(0, 160)}`);
check('/services 带上 root', typeof servicesBody?.root === 'string' && servicesBody.root.length > 0, servicesBody?.root);
check(
  '/services 返回 6 个服务',
  Array.isArray(servicesBody?.services) && servicesBody.services.length === 6,
  String(servicesBody?.services?.length),
);
check(
  '/services 每条都有 id/port/listening',
  Array.isArray(servicesBody?.services) &&
    servicesBody.services.every((item) => typeof item.id === 'string' && typeof item.port === 'number' && typeof item.listening === 'boolean'),
);

const jobsRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/jobs?limit=5', socket: { remoteAddress: '127.0.0.1' } }, jobsRes);
let jobsBody = null;
try {
  jobsBody = JSON.parse(jobsRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/jobs 返回 200', jobsRes.statusCode === 200, `${jobsRes.statusCode} ${jobsRes.body.slice(0, 160)}`);
check('/jobs 返回数组', Array.isArray(jobsBody?.jobs), typeof jobsBody?.jobs);

const missingRes = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/jobs/no-such-job', socket: { remoteAddress: '127.0.0.1' } },
  missingRes,
);
check('未知作业返回 404', missingRes.statusCode === 404, String(missingRes.statusCode));

/* ------------------------------------------------ 漫画脚本（M3 第一步） */

const scriptsRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/script', socket: { remoteAddress: '127.0.0.1' } }, scriptsRes);
let scriptsBody = null;
try {
  scriptsBody = JSON.parse(scriptsRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/script 返回 200', scriptsRes.statusCode === 200, `${scriptsRes.statusCode} ${scriptsRes.body.slice(0, 160)}`);
check('/script 返回 scripts 数组', Array.isArray(scriptsBody?.scripts), typeof scriptsBody?.scripts);
check('/script 带上 options', Boolean(scriptsBody?.options && typeof scriptsBody.options === 'object'), typeof scriptsBody?.options);

const missingScript = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/script/no-such-script', socket: { remoteAddress: '127.0.0.1' } },
  missingScript,
);
check('未知脚本返回 404', missingScript.statusCode === 404, String(missingScript.statusCode));

/* ------------------------------------------------------ 有声漫画（M3 第二步） */

const dubRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/dub', socket: { remoteAddress: '127.0.0.1' } }, dubRes);
let dubBody = null;
try {
  dubBody = JSON.parse(dubRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/dub 返回 200', dubRes.statusCode === 200, `${dubRes.statusCode} ${dubRes.body.slice(0, 160)}`);
check('/dub 带 summary', Boolean(dubBody?.summary && typeof dubBody.summary === 'object'));
check('/dub 带 projects 数组', Array.isArray(dubBody?.projects), typeof dubBody?.projects);

const dubJobMissing = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/dub/jobs/nope', socket: { remoteAddress: '127.0.0.1' } },
  dubJobMissing,
);
check('未知配音作业返回 404', dubJobMissing.statusCode === 404, String(dubJobMissing.statusCode));

const mocapRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/mocap', socket: { remoteAddress: '127.0.0.1' } }, mocapRes);
let mocapBody = null;
try {
  mocapBody = JSON.parse(mocapRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/mocap 返回 200', mocapRes.statusCode === 200, `${mocapRes.statusCode} ${mocapRes.body.slice(0, 160)}`);
check('/mocap 带 data', Boolean(mocapBody?.ok && mocapBody?.data && typeof mocapBody.data === 'object'));
check('/mocap data.limits', Boolean(mocapBody?.data?.limits?.message));

const remixRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/remix', socket: { remoteAddress: '127.0.0.1' } }, remixRes);
let remixBody = null;
try {
  remixBody = JSON.parse(remixRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/remix 返回 200', remixRes.statusCode === 200, `${remixRes.statusCode} ${remixRes.body.slice(0, 160)}`);
check('/remix 带 data.guide', Boolean(remixBody?.ok && remixBody?.data?.guide?.bpm === 132));

const mediaMissingJob = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/media?job=nope&kind=output&name=x', socket: { remoteAddress: '127.0.0.1' } },
  mediaMissingJob,
);
check('缺作业的 /media 返回 400', mediaMissingJob.statusCode === 400, String(mediaMissingJob.statusCode));

const mediaMissingParams = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/media', socket: { remoteAddress: '127.0.0.1' } },
  mediaMissingParams,
);
check('缺参数的 /media 返回 400', mediaMissingParams.statusCode === 400, String(mediaMissingParams.statusCode));

const mediaExternal = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/media/external', socket: { remoteAddress: '127.0.0.1' } },
  mediaExternal,
);
let mediaExternalBody = null;
try {
  mediaExternalBody = JSON.parse(mediaExternal.body);
} catch {
  /* 下面断言会报错 */
}
check(
  '/media/external 返回 200 且 items 是数组',
  mediaExternal.statusCode === 200 && Array.isArray(mediaExternalBody?.items),
  `${mediaExternal.statusCode} ${String(mediaExternal.body).slice(0, 160)}`,
);

const mediaExternalBad = fakeRes();
await route.handler(
  {
    method: 'GET',
    url: '/dsh-local/ws/media/external/file?path=..%2F..%2Fwindows%2Fwin.ini',
    socket: { remoteAddress: '127.0.0.1' },
  },
  mediaExternalBad,
);
check(
  '/media/external/file 越界路径返回 400',
  mediaExternalBad.statusCode === 400,
  String(mediaExternalBad.statusCode),
);

const voicesRes = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/voices', socket: { remoteAddress: '127.0.0.1' } },
  voicesRes,
);
let voicesBody = null;
try {
  voicesBody = JSON.parse(voicesRes.body);
} catch {
  /* 下面断言会报错 */
}
check(
  '/voices 返回 200 且 voices 是数组',
  voicesRes.statusCode === 200 && Array.isArray(voicesBody?.voices),
  `${voicesRes.statusCode} ${String(voicesRes.body).slice(0, 160)}`,
);

const notFoundRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/nope', socket: { remoteAddress: '127.0.0.1' } }, notFoundRes);
check('未知路由返回 404', notFoundRes.statusCode === 404, String(notFoundRes.statusCode));

/* 写路径只打拒绝分支：start/stop 会动本机进程，未知类型会 boot 队列。 */

const unknownService = fakeRes();
await route.handler(
  { method: 'POST', url: '/dsh-local/ws/services/no-such/start', socket: { remoteAddress: '127.0.0.1' } },
  unknownService,
);
check('未知服务启停返回 404', unknownService.statusCode === 404, `${unknownService.statusCode} ${unknownService.body.slice(0, 120)}`);

const badJob = fakeRes();
await route.handler(
  { method: 'POST', url: '/dsh-local/ws/jobs', socket: { remoteAddress: '127.0.0.1' }, body: { type: 'nope' } },
  badJob,
);
let badJobBody = null;
try {
  badJobBody = JSON.parse(badJob.body);
} catch {
  /* 下面断言会报错 */
}
check('未知作业类型返回 400', badJob.statusCode === 400, `${badJob.statusCode} ${badJob.body.slice(0, 120)}`);
check('未知作业类型不创建作业', badJobBody?.ok === false && badJobBody?.job == null);

function jobRecordCount() {
  try {
    return readdirSync(join(pkgDir, '..', '..', 'data', 'jobs')).filter((name) => name.endsWith('.json')).length;
  } catch {
    return 0;
  }
}

const jobsBeforeModel = jobRecordCount();
const modelForm = new FormData();
modelForm.set('type', 'model');
const modelWeb = new Request('http://127.0.0.1/dsh-local/ws/jobs', { method: 'POST', body: modelForm });
const modelHeaders = {};
modelWeb.headers.forEach((value, key) => {
  modelHeaders[key] = value;
});
const modelUpload = fakeRes();
await route.handler(
  {
    method: 'POST',
    url: '/dsh-local/ws/jobs',
    headers: modelHeaders,
    body: Buffer.from(await modelWeb.arrayBuffer()),
    socket: { remoteAddress: '127.0.0.1' },
  },
  modelUpload,
);
let modelUploadBody = null;
try {
  modelUploadBody = JSON.parse(modelUpload.body);
} catch {
  /* 下面断言会报错 */
}
check(
  'multipart 建模缺图返回 400',
  modelUpload.statusCode === 400 && String(modelUploadBody?.error ?? '').includes('请上传图片') && jobRecordCount() === jobsBeforeModel,
  `${modelUpload.statusCode} ${String(modelUpload.body).slice(0, 160)}`,
);

const modelMissingPath = fakeRes();
await route.handler(
  {
    method: 'POST',
    url: '/dsh-local/ws/jobs',
    socket: { remoteAddress: '127.0.0.1' },
    body: { type: 'model', image: 'D:\\no-such-model-image.png' },
  },
  modelMissingPath,
);
let modelMissingBody = null;
try {
  modelMissingBody = JSON.parse(modelMissingPath.body);
} catch {
  /* 下面断言会报错 */
}
check(
  'JSON 建模路径不存在返回 400 且不落作业',
  modelMissingPath.statusCode === 400 && String(modelMissingBody?.error ?? '').includes('找不到图片') && jobRecordCount() === jobsBeforeModel,
  `${modelMissingPath.statusCode} ${String(modelMissingPath.body).slice(0, 160)}`,
);

const missingCancel = fakeRes();
await route.handler(
  { method: 'POST', url: '/dsh-local/ws/jobs/no-such-job/cancel', socket: { remoteAddress: '127.0.0.1' } },
  missingCancel,
);
check('取消未知作业返回 404', missingCancel.statusCode === 404, String(missingCancel.statusCode));

const missingContinue = fakeRes();
await route.handler(
  {
    method: 'POST',
    url: '/dsh-local/ws/jobs/no-such-job/continue',
    socket: { remoteAddress: '127.0.0.1' },
    body: { keep: [], restore: [], ref: null },
  },
  missingContinue,
);
check('续跑未知作业返回 404', missingContinue.statusCode === 404, String(missingContinue.statusCode));

const serviceTool = registeredTools.find((tool) => tool.name === 'ws_service');
const jobTool = registeredTools.find((tool) => tool.name === 'ws_job');
const comicTool = registeredTools.find((tool) => tool.name === 'ws_comic');
check('注册了 ws_service', Boolean(serviceTool));
check('注册了 ws_job', Boolean(jobTool));
check('注册了 ws_comic', Boolean(comicTool));
const listed = await serviceTool.execute({ action: 'list' });
check('ws_service list 返回 6 个服务', Array.isArray(listed?.services) && listed.services.length === 6, String(listed?.services?.length));
const refused = await serviceTool.execute({ action: 'start' });
check('ws_service start 缺 id 被拒绝', refused?.ok === false);

const comicRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/comic', socket: { remoteAddress: '127.0.0.1' } }, comicRes);
let comicBody = null;
try {
  comicBody = JSON.parse(comicRes.body);
} catch {
  /* 下面断言会报错 */
}
check('/comic 返回 200', comicRes.statusCode === 200, `${comicRes.statusCode} ${comicRes.body.slice(0, 160)}`);
check('/comic 返回项目数组', Array.isArray(comicBody?.projects), typeof comicBody?.projects);

const comicMissing = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/comic/no-such-project-zz/detail', socket: { remoteAddress: '127.0.0.1' } },
  comicMissing,
);
check('未知漫画项目详情返回 404', comicMissing.statusCode === 404, String(comicMissing.statusCode));

const comicJobs = fakeRes();
await route.handler(
  { method: 'GET', url: '/dsh-local/ws/comic/jobs', socket: { remoteAddress: '127.0.0.1' } },
  comicJobs,
);
let comicJobsBody = null;
try {
  comicJobsBody = JSON.parse(comicJobs.body);
} catch {
  /* 下面断言会报错 */
}
check('/comic/jobs 返回数组', comicJobs.statusCode === 200 && Array.isArray(comicJobsBody?.jobs), comicJobs.body.slice(0, 120));

const firstProject = comicBody?.projects?.[0]?.name;
if (typeof firstProject === 'string' && firstProject) {
  const detailRes = fakeRes();
  await route.handler(
    {
      method: 'GET',
      url: `/dsh-local/ws/comic/${encodeURIComponent(firstProject)}/detail`,
      socket: { remoteAddress: '127.0.0.1' },
    },
    detailRes,
  );
  check(
    '项目详情的图片地址不走 /api/comic',
    detailRes.statusCode === 200 && !detailRes.body.includes('/api/comic/'),
    `${detailRes.statusCode} ${detailRes.body.slice(0, 120)}`,
  );
}
const comicListed = await comicTool.execute({ action: 'list' });
check('ws_comic list 返回项目数组', Array.isArray(comicListed?.projects));

const modelsRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/models', socket: { remoteAddress: '127.0.0.1' } }, modelsRes);
let modelsBody = null;
try {
  modelsBody = JSON.parse(modelsRes.body);
} catch {
  /* 下面断言会报错 */
}
check(
  '/models 返回 200 且 items 非空',
  modelsRes.statusCode === 200 && Array.isArray(modelsBody?.items) && modelsBody.items.length > 0,
  `${modelsRes.statusCode} ${modelsRes.body.slice(0, 160)}`,
);
check('/models 的 issues 是数组', Array.isArray(modelsBody?.issues), typeof modelsBody?.issues);

const lorasRes = fakeRes();
await route.handler({ method: 'GET', url: '/dsh-local/ws/loras', socket: { remoteAddress: '127.0.0.1' } }, lorasRes);
let lorasBody = null;
try {
  lorasBody = JSON.parse(lorasRes.body);
} catch {
  /* 下面断言会报错 */
}
check(
  '/loras 返回 200 且 items 非空',
  lorasRes.statusCode === 200 && Array.isArray(lorasBody?.items) && lorasBody.items.length > 0,
  `${lorasRes.statusCode} ${lorasRes.body.slice(0, 160)}`,
);

/* ---------------------------------------------------------------- client */

console.log('\n[smoke] client half');

const clientSource = readFileSync(join(pkgDir, 'dist/client.js'), 'utf8');

let captured = null;
const styleTags = [];
/** 一个够真的 style 标签仓库：querySelector 要能查到已插入的那一个。 */
const styleRegistry = new Map();
const documentStub = {
  querySelector: (selector) => {
    const match = /data-plugin-css="([^"]+)"/.exec(selector);
    return match ? styleRegistry.get(match[1]) ?? null : null;
  },
  createElement: () => {
    const tag = {
      attrs: {},
      textContent: '',
      setAttribute(name, value) {
        this.attrs[name] = value;
        if (name === 'data-plugin-css') styleRegistry.set(value, this);
      },
      remove() {
        for (const [key, value] of styleRegistry) {
          if (value === this) styleRegistry.delete(key);
        }
      },
    };
    return tag;
  },
  head: {
    appendChild: (tag) => {
      styleTags.push(tag);
    },
  },
};

const sandbox = {
  window: {
    __ModuleLoader__: {
      load: (definition) => {
        captured = definition;
      },
    },
  },
  document: documentStub,
  console,
  setTimeout,
  clearTimeout,
  // client 里 shared/api/request 顶层会 new EventTarget()；vm 沙箱默认不带这些全局
  EventTarget,
  CustomEvent,
  fetch: () => {
    throw new Error('冒烟测试不应发请求');
  },
};
vm.createContext(sandbox);
vm.runInContext(clientSource, sandbox, { filename: 'dist/client.js' });

check('调用了 __ModuleLoader__.load', captured !== null);
check('模块 id 等于包名', captured?.id === pkg.name, captured?.id);
check('factory 是函数', typeof captured?.factory === 'function');

const ReactStub = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  createContext: (value) => ({ _value: value, Provider: ({ children }) => children }),
  useContext: (context) => context?._value,
  useState: (initial) => [initial, () => {}],
  useEffect: () => {},
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  useRef: (initial) => ({ current: initial }),
  Fragment: 'Fragment',
};
const jsxRuntime = {
  jsx: (type, props) => ({ type, props }),
  jsxs: (type, props) => ({ type, props }),
  Fragment: 'Fragment',
};
const fakeRequire = (name) => {
  if (name === 'react') return ReactStub;
  if (name === 'react/jsx-runtime') return jsxRuntime;
  throw new Error(`客户端半 require 了不在模块表里的包：${name}`);
};

const plugin = captured.factory(fakeRequire);
check('返回插件对象', typeof plugin?.apply === 'function');
check('声明 slots / locale 依赖', Array.isArray(plugin?.inject) && plugin.inject.includes('slots') && plugin.inject.includes('locale'));

const registrations = [];
let styleInserts = 0;
let inEffect = false;
const clientCtx = {
  effect: (factory) => {
    inEffect = true;
    try {
      const dispose = factory();
      return () => dispose?.();
    } finally {
      inEffect = false;
    }
  },
  locale: {
    register: () => () => {},
    bind: () => (key) => key,
  },
  slots: {
    inject: (_key, callback) => {
      callback();
      return () => {};
    },
    register: (options, component) => {
      registrations.push({ options, component, inEffect });
      return () => {};
    },
  },
};

plugin.apply(clientCtx);
styleInserts = styleTags.length;

const sidebar = registrations.find((entry) => entry.options.name === 'sidebar.panellist');
const main = registrations.find((entry) => entry.options.name === 'main');
check('注册了 sidebar.panellist', Boolean(sidebar), JSON.stringify(registrations.map((r) => r.options.name)));
check('侧栏 id 与 main key 一致', sidebar?.options.id === main?.options.key, `${sidebar?.options.id} vs ${main?.options.key}`);
check('侧栏有 order 与本地化 label', typeof sidebar?.options.order === 'number' && typeof sidebar?.options.label === 'function');
check(
  '槽位注册发生在 apply 里，不在 effect 回调里',
  registrations.length > 0 && registrations.every((entry) => entry.inEffect === false),
);

check('注入了一次样式表', styleInserts === 1, String(styleInserts));
check('样式表里带 token', (styleTags[0]?.textContent ?? '').includes('--color-ws-bg'));
check('样式表没有 preflight 重置', !(styleTags[0]?.textContent ?? '').includes('*,::before,::after'));

/* 再跑一次 apply，样式不应重复插入 */
plugin.apply(clientCtx);
check('重复 apply 不重复插入样式', styleTags.length === 1, String(styleTags.length));

/* ---------------------------------------------------------------- result */

if (failures.length > 0) {
  console.error(`\n[smoke] ${failures.length} 项失败：\n  - ${failures.join('\n  - ')}\n`);
  process.exit(1);
}
console.log('\n[smoke] 全部通过\n');
