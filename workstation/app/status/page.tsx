import type { Metadata } from "next";
import Launcher from "@/components/launcher";

export const metadata: Metadata = {
  title: "服务监听 · Local_AI 工作站",
};

/**
 * 原有的启动器 / 服务监听页。
 * 内容与之前挂在根路由时一致，只是搬到了 /status。
 */
export default function StatusPage() {
  return <Launcher />;
}
