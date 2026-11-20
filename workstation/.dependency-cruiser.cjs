/**
 * 包边界。退出码非 0 即失败（error 级违规）。
 *
 * 已知合法跨层：
 *   ui → packages/core/src/script/logic.ts（值，纯函数）
 *   ui → @ws/core/comic、@ws/core/dub/types（仅类型）
 */

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: 'ui-not-to-server', severity: 'error', from: { path: '(^|/)packages/ui/src/' }, to: { path: '(^|/)packages/(server|web)/' } },
    { name: 'server-not-to-shell', severity: 'error', from: { path: '(^|/)packages/server/src/' }, to: { path: '(^|/)packages/(ui|plugin|web)/' } },
    { name: 'plugin-client-not-to-host', severity: 'error', from: { path: '(^|/)packages/plugin/src/client/' }, to: { path: '(^|/)packages/plugin/src/host/' } },
    { name: 'plugin-host-not-to-client', severity: 'error', from: { path: '(^|/)packages/plugin/src/host/' }, to: { path: '(^|/)packages/plugin/src/client/' } },
    { name: 'ui-not-to-plugin', severity: 'error', from: { path: '(^|/)packages/ui/src/' }, to: { path: '(^|/)packages/plugin/' } },
    { name: 'plugin-client-not-to-node', severity: 'error', from: { path: '(^|/)packages/plugin/src/client/' }, to: { dependencyTypes: ['core'] } },
    {
      name: 'core-not-to-view',
      severity: 'error',
      comment: '引擎不许依赖视图或宿主',
      from: { path: '(^|/)packages/core/src/' },
      to: { path: '(^|/)packages/(ui|plugin|server|web)/' },
    },
    {
      name: 'view-not-to-node',
      severity: 'error',
      comment: '视图不许碰 node: 协议或 Node 内建模块',
      from: { path: '(^|/)packages/ui/src/' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'view-to-core-type-only',
      severity: 'error',
      comment: '视图引用引擎只允许 type-only；logic.ts 纯函数例外',
      from: { path: '(^|/)packages/ui/src/' },
      to: {
        path: '(^|/)packages/core/src/',
        pathNot: '(^|/)packages/core/src/script/logic\\.ts$',
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'framework-only-in-web',
      severity: 'error',
      comment: 'Next 和 React DOM 仅属于 Web 外壳及旧插件独立窗口入口',
      from: {
        path: '(^|/)packages/',
        pathNot: '(^|/)packages/(web/|plugin/src/client/window\\.tsx$)',
      },
      to: { path: '(^|/)(next|react-dom)(/|$)' },
    },
  ],
  options: {
    exclude: { path: '(^|/)(\\.next|\\.runtime|dist|\\.build)/' },
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.json'],
    },
  },
};
