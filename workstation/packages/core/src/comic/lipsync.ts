/**
 * 口型同步（P4）：能力探测 + 接入点。
 *
 * 现实约束（2026-11-22 调研）：
 * - ComfyUI-LatentSync 节点基线显存 4GB、官方推荐 8GB，我们 4070 8GB 能跑；
 *   但需要额外装节点 + 下载 LatentSync 权重（约 1.5GB），并自备工作流 JSON。
 * - 现有渲染器（tools/comic-motion/make_motion.py）一次只吃一张静态图，
 *   没法把「口型视频」塞进某一格 —— 要先在 P4 里把格子图替换成 lip-sync 片段。
 *
 * 所以这一版做的是**接入前的能力探测**：装了就跑（由上层决定），没装就明确跳过，
 * 绝不静默当成"已经做了口型"。
 */
import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from "../config.ts";

export interface LipsyncStatus {
  available: boolean;
  nodeDir: string;
  reason: string;
}

/** 检查 ComfyUI 的 LatentSync 节点与权重是否就位。 */
export function lipsyncStatus(): LipsyncStatus {
  const root = localAiRoot();
  const nodeDir = path.join(root, 'tools', 'ComfyUI', 'custom_nodes', 'ComfyUI-LatentSync');
  if (!fs.existsSync(nodeDir)) {
    return { available: false, nodeDir, reason: '未安装 ComfyUI-LatentSync（custom_nodes 下没有）' };
  }
  const ckpt = path.join(root, 'models', 'latentsync');
  if (!fs.existsSync(ckpt)) {
    return { available: false, nodeDir, reason: `节点在，但缺权重目录 ${ckpt}` };
  }
  return { available: true, nodeDir, reason: '节点与权重就位（工作流需按项目配置）' };
}

/** 安装指引（打印到日志，别让下一个人再查一遍）。 */
export function lipsyncInstallHint(): string {
  return [
    '口型安装步骤：',
    '1) git clone https://github.com/jiafuzeng/comfyui-LatentSync tools/ComfyUI/custom_nodes/ComfyUI-LatentSync',
    '2) 在 ComfyUI 的 python 里 pip install -r requirements.txt',
    '3) 下载 latentsync 权重到 models/latentsync/（latentsync_unet.pt + whisper/tiny.pt）',
    '4) 重启 ComfyUI，本模块的 lipsyncStatus() 会转为 available',
  ].join('\n');
}
