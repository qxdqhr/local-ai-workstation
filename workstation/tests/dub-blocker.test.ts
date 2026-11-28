/**
 * 「显卡被谁占着」这个错误要能被界面认出来。运行：node tests/dub-blocker.test.ts
 *
 * 背景：有声漫画点「试听这句」时，如果显卡被别的服务占着，以前只在左边卡片里写一句
 * error，按钮闪回原样 —— 用户看到的是「什么都没发生」。现在失败要带结构化信息，
 * 界面才能在点击的位置给出「停掉它，让出显卡再试听」。
 *
 * 这里钉住两件事：GpuBusyError 能被识别出来（连服务 id 和显示名），以及
 * **别的错误不会被误认成显卡被占**（那会给用户一个莫名其妙的「停掉 X」按钮）。
 */
import { GpuBusyError, blockerOfError, failureOf } from "../packages/core/src/services.ts";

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
    console.log(`  ✗ ${name}  期望 ${e}，实际 ${a}`);
  }
}

const busy = new GpuBusyError({
  serviceId: "comfyui",
  label: "ComfyUI",
  kind: "external",
  message: "ComfyUI 已在运行，但不是工作站启动的。请先在服务台停止它。",
});

console.log("显卡被占 → 交给界面的是「谁」和「叫什么」");
check("识别出服务 id 与显示名", blockerOfError(busy), { id: "comfyui", label: "ComfyUI" });
check("错误信息原样保留", busy.message, "ComfyUI 已在运行，但不是工作站启动的。请先在服务台停止它。");
check("instanceof Error（作业的 catch 走的是这条路）", busy instanceof Error, true);
check("名字是 GpuBusyError（日志里好认）", busy.name, "GpuBusyError");

console.log("\n别的错误不能被误认");
check("普通 Error → null", blockerOfError(new Error("参考音文件不存在")), null);
check("字符串 → null", blockerOfError("炸了"), null);
check("null → null", blockerOfError(null), null);
check(
  "长得像、但不是这个类 → null",
  blockerOfError({ name: "GpuBusyError", blocker: { serviceId: "comfyui", label: "ComfyUI" } }),
  null,
);

console.log("\npinned（被「打开原页面」占着）也算，只是 kind 不同");
const pinned = new GpuBusyError({
  serviceId: "indextts",
  label: "IndexTTS 页面",
  kind: "pinned",
  message: "IndexTTS 页面 正由「打开原页面」占用 GPU。请先在服务台停止它。",
});
check("依旧给出 id 与名字", blockerOfError(pinned), { id: "indextts", label: "IndexTTS 页面" });

console.log("\nHTTP 映射：显卡被占是 409，别的错误是 400");
check("显卡被占 → 409", failureOf(busy).status, 409);
check("409 带上 code 与完整 blocker", failureOf(busy).body, {
  ok: false,
  error: busy.message,
  code: "gpu_busy",
  blocker: {
    serviceId: "comfyui",
    label: "ComfyUI",
    kind: "external",
    message: busy.message,
  },
});
check("普通错误 → 400", failureOf(new Error("端口没起来")).status, 400);
check("普通错误不带 blocker", failureOf(new Error("端口没起来")).body, { ok: false, error: "端口没起来" });

console.log(`\n通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
