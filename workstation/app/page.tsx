import Link from "next/link";
import { listProjects } from "@/lib/comic";
import { dubHomeSummary } from "@/lib/dub";
import { listProjects as listLive2dProjects } from "@/lib/live2d";
import { listScripts } from "@/lib/script";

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
  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  let dubSpeakers = 0;
  let dubRefMissing = 0;
  let scriptCount = 0;
  let scriptHanded = 0;
  let liveCount = 0;
  let liveExported = 0;
  try {
    const scripts = listScripts();
    scriptCount = scripts.length;
    scriptHanded = scripts.filter((script) => script.handedOff).length;
  } catch {
    scriptCount = -1;
  }
  try {
    const dub = dubHomeSummary();
    dubSpeakers = dub.speakerCount;
    dubRefMissing = dub.refMissing.length;
  } catch {
    dubRefMissing = -1;
  }
  try {
    const live = listLive2dProjects();
    liveCount = live.length;
    liveExported = live.filter((project) => project.exported).length;
  } catch {
    liveCount = -1;
  }

  return (
    <div className="desk">
      <h1>Local_AI 工作站</h1>
      <p className="lead">本机 AI 工具的入口。权重在 models/，程序在 tools/，两边不混放。</p>

      <div className="grid hub">
        <Link className="card hub-card" href="/script">
          <header>
            <strong>漫画脚本</strong>
            <span className="pill off">写稿</span>
          </header>
          <p className="muted">
            先确认主题、大纲、每页剧情和每格提示词，再把稿交接成漫画项目。不出图，不写对白。
          </p>
          <p className="hub-stat">
            {scriptCount < 0 ? (
              <>读不到脚本列表。</>
            ) : scriptCount ? (
              <>
                <strong>{scriptCount}</strong> 份稿 · 已交接 <strong>{scriptHanded}</strong>
              </>
            ) : (
              <>还没有脚本，进去开一个题。</>
            )}
          </p>
        </Link>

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

        <Link className="card hub-card" href="/dub">
          <header>
            <strong>有声漫画</strong>
            <span className="pill off">GPT-SoVITS</span>
          </header>
          <p className="muted">
            给已有漫画的每条气泡指定说话人，用训好的权重念成 1080×1920 的竖屏视频。
          </p>
          <p className="hub-stat">
            {dubRefMissing < 0 ? (
              <>读不到角色库。</>
            ) : (
              <>
                <strong>{dubSpeakers}</strong> 个说话人
                {dubRefMissing ? " · 推理配置还缺固定参考音" : ""}
              </>
            )}
          </p>
        </Link>

        <Link className="card hub-card" href="/live2d">
          <header>
            <strong>Live2D</strong>
            <span className="pill off">PSD2Live</span>
          </header>
          <p className="muted">
            用 ComfyUI 逐层画出 Q 版全身，合成 PSD，再导出可播放的模型包。标准半身留到下一期。
          </p>
          <p className="hub-stat">
            {liveCount < 0 ? (
              <>读不到 Live2D 项目。</>
            ) : liveCount ? (
              <>
                <strong>{liveCount}</strong> 个项目 · 已导出 <strong>{liveExported}</strong>
              </>
            ) : (
              <>还没有 Live2D 项目，进去建一个 Q 版。</>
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

      {recent.length ? (
        <>
          <h2>手头的漫画</h2>
          <ul className="work-list">
            {recent.map((project) => (
              <li key={project.name}>
                <Link href={`/dub/${encodeURIComponent(project.name)}`}>{project.title}</Link>
                <span className="muted">
                  {project.pageCount} 页 · 已出图 {project.generated}/{project.panelCount}
                </span>
                <Link href={`/comic/${encodeURIComponent(project.name)}`} aria-label={`${project.title}，改画`}>
                  改画
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2>流程文档</h2>
      <ul className="doc-list">
        <li>
          <span>漫画脚本</span>
          <code>docs/漫画脚本.md</code>
        </li>
        <li>
          <span>漫画</span>
          <code>docs/角色漫画生成流程.md</code>
        </li>
        <li>
          <span>有声漫画</span>
          <code>docs/有声漫画构建.md</code>
        </li>
        <li>
          <span>念稿</span>
          <code>docs/角色IndexTTS念稿流程.md</code>
        </li>
        <li>
          <span>翻唱</span>
          <code>docs/角色AI翻唱流程.md</code>
        </li>
        <li>
          <span>工作站规格</span>
          <code>docs/AI工作站构建.md</code>
        </li>
      </ul>
    </div>
  );
}
