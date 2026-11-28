/**
 * 插件客户端的外壳件。
 *
 * 服务台原来的面板内容（服务列表 / 作业 / 提交表单）已经并入概览多路线板；
 * 单次作业单独成页签，这里只保留侧栏图标、本地化接口和构建戳。
 */

export const BUILD_STAMP = 'b15 · 独立窗口';

export interface Translate {
  (key: string): string;
}

/** 侧栏图标：只画字形，按钮、标签、选中态由外壳负责。 */
export function PanelIcon({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="1.6" y="2.4" width="12.8" height="11.2" rx="1.8" />
      <path d="M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" />
    </svg>
  );
}
