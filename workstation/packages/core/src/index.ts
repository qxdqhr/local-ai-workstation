/**
 * `@ws/core` 的入口。
 *
 * 只导出「两个壳都会用到、且不会互相撞名」的东西：配置与路径。具体能力
 * （作业队列、服务启停、漫画流水线）请按子路径取，例如 `@ws/core/comic`，
 * 免得一个 `export *` 把同名的 `render` / `types` 混在一起。
 */

export * from './config.ts';
export * from './paths.ts';
export * from './doctor.ts';
