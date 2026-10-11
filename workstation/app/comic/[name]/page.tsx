import type { Metadata } from "next";
import ComicWorkspace from "@/components/comic-workspace";

export const dynamic = "force-dynamic";

/**
 * /comic/<项目名> —— 单部漫画的工作台。
 *
 * 项目名从路由段来，workspace 只按它去拉数据；
 * 合法性由服务端的 assertProjectDir 兜底（白名单校验，防目录穿越），
 * 所以这里不做额外判断，读不到就显示错误。
 */
export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  return { title: `${decodeURIComponent(name)} · 漫画工作台` };
}

export default async function ComicProjectPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <ComicWorkspace project={decodeURIComponent(name)} />;
}
