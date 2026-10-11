import Link from "next/link";
import { listProjects } from "@/lib/comic";

export const dynamic = "force-dynamic";

interface ServiceItem {
  id: string;
  name: string;
  port: number;
  running: boolean;
}

/** 根路由 = 多工具导航。每个工具一张卡，带一点当前状态，不做成第二套控制台。 */
export default async function HomePage() {
  const projects = listProjects();
  const panels = projects.reduce((sum, p) => sum + p.panelCount, 0);
  const generated = projects.reduce((sum, p) => sum + p.generated, 0);
  const composed = projects.reduce((sum, p) => sum + p.composed, 0);

  let services: ServiceItem[] = [];
  let servicesError = "";
  try {
    const { launcherStatus } = await import("@/lib/launcher");
    services = (await launcherStatus()) as ServiceItem[];
  } catch (err) {
    servicesError = err instanceof Error ? err.message : String(err);
  }
  const running = services.filter((s) => s.running).length;

  return (
    <>
      <h1>Local_AI 工作站</h1>
      <p className="lead">本机 AI 工具的入口。权重在 models/，程序在 tools/，两边不混放。</p>

      <div className="grid hub">
        <Link className="card hub-card" href="/comic">
          <header>
            <strong>漫画构建</strong>
            <span className="pill off">ComfyUI</span>
          </header>
          <p className="muted">
            用 Anima 底模逐格出图，再拼页叠中文对白。分格脚本与提示词都是可校验的 JSON。
          </p>
          <p className="hub-stat">
            {projects.length ? (
              <>
                <strong>{projects.length}</strong> 个漫画项目 · 已出图 <strong>{generated}</strong>/{panels} 格 ·
                成品 <strong>{composed}</strong> 页
              </>
            ) : (
              <>还没有漫画项目，进去新建一个。</>
            )}
          </p>
        </Link>

        <Link className="card hub-card" href="/status">
          <header>
            <strong>服务监听</strong>
            <span className={running ? "pill on" : "pill off"}>
              {running ? `${running} 个在跑` : "全部停止"}
            </span>
          </header>
          <p className="muted">
            启停 ComfyUI、IndexTTS、RVC、UVR5、GPT-SoVITS，改端口，看日志。GPU 作业互斥在这里体现。
          </p>
          <p className="hub-stat">
            {servicesError ? (
              <span className="error">读不到服务状态：{servicesError}</span>
            ) : services.length ? (
              /*
               * 用 flex + gap 排这些端口胶囊，不要靠每个胶囊自己的 marginRight。
               *
               * 之前只在行内加了 marginRight: 6：横向有缝、**纵向没有**，
               * 而这里 6 个胶囊会折成三行 —— 上下两行的边框直接贴在一起，
               * 视觉上像互相遮住（detector 的 text-occlusion 量到 39% / 33% 覆盖）。
               * gap 同时管横竖两个方向，顺带把那 6 处内联样式也去掉了。
               */
              <span className="pill-row">
                {services.map((s) => (
                  <span key={s.id} className={s.running ? "pill on" : "pill off"}>
                    {s.name}:{s.port}
                  </span>
                ))}
              </span>
            ) : (
              <>还没有服务记录。</>
            )}
          </p>
        </Link>
      </div>

      <h2>流程文档</h2>
      <p className="muted">
        漫画：<code>docs/角色漫画生成流程.md</code> · 念稿：<code>docs/角色IndexTTS念稿流程.md</code> · 翻唱：
        <code>docs/角色AI翻唱流程.md</code> · 工作站规格：<code>docs/AI工作站构建.md</code>
      </p>
    </>
  );
}
