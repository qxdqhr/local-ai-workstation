import { Link, Pill } from "@ws/ui";
import type { ReactNode } from "react";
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

/** 一张工具卡。链接包住整张卡，和旧站的 `.hub-card` 行为一致。 */
function HubCard({
  href,
  title,
  tag,
  tagState = "off",
  children,
  stat,
}: {
  href: string;
  title: string;
  tag: ReactNode;
  tagState?: "on" | "off";
  children: ReactNode;
  stat: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="ws-card block no-underline transition-colors hover:border-ws-border-strong"
    >
      <header className="flex items-baseline justify-between gap-3">
        <strong className="text-[15px] font-semibold">{title}</strong>
        <Pill state={tagState}>{tag}</Pill>
      </header>
      <p className="mt-2 mb-3 text-[12.5px] leading-relaxed text-ws-dim">{children}</p>
      <p className="m-0 text-[12px] text-ws-dim [&_strong]:text-ws-text">{stat}</p>
    </Link>
  );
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
    <div className="ws-app mx-auto min-h-screen max-w-[1100px] bg-ws-bg px-8 pt-9 pb-16 font-ws-sans text-ws-text">
      <h1 className="m-0 text-[26px] font-semibold">Local_AI 工作站</h1>
      <p className="mt-2 mb-6 text-[13.5px] text-ws-dim">
        本机 AI 工具的入口。权重在 models/，程序在 tools/，两边不混放。
      </p>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
        <HubCard
          href="/script"
          title="漫画脚本"
          tag="写稿"
          stat={
            scriptCount < 0 ? (
              <>读不到脚本列表。</>
            ) : scriptCount ? (
              <>
                <strong>{scriptCount}</strong> 份稿 · 已交接 <strong>{scriptHanded}</strong>
              </>
            ) : (
              <>还没有脚本，进去开一个题。</>
            )
          }
        >
          先确认主题、大纲、每页剧情和每格提示词，再把稿交接成漫画项目。不出图，不写对白。
        </HubCard>

        <HubCard
          href="/comic"
          title="漫画构建"
          tag="ComfyUI"
          stat={
            projects.length ? (
              <>
                <strong>{projects.length}</strong> 个漫画项目 · 已出图 <strong>{generated}</strong>/{panels} 格 ·
                成品 <strong>{composed}</strong> 页
              </>
            ) : (
              <>还没有漫画项目，进去新建一个。</>
            )
          }
        >
          用 Anima 底模逐格出图，再拼页叠中文对白。分格脚本与提示词都是可校验的 JSON。
        </HubCard>

        <HubCard
          href="/dub"
          title="有声漫画"
          tag="GPT-SoVITS"
          stat={
            dubRefMissing < 0 ? (
              <>读不到角色库。</>
            ) : (
              <>
                <strong>{dubSpeakers}</strong> 个说话人
                {dubRefMissing ? " · 推理配置还缺固定参考音" : ""}
              </>
            )
          }
        >
          给已有漫画的每条气泡指定说话人，用训好的权重念成 1080×1920 的竖屏视频。
        </HubCard>

        <HubCard
          href="/live2d"
          title="Live2D"
          tag="PSD2Live"
          stat={
            liveCount < 0 ? (
              <>读不到 Live2D 项目。</>
            ) : liveCount ? (
              <>
                <strong>{liveCount}</strong> 个项目 · 已导出 <strong>{liveExported}</strong>
              </>
            ) : (
              <>还没有 Live2D 项目，进去建一个 Q 版。</>
            )
          }
        >
          用 ComfyUI 逐层画出 Q 版全身，合成 PSD，再导出可播放的模型包。标准半身留到下一期。
        </HubCard>

        <HubCard
          href="/status"
          title="服务监听"
          tag={running ? `${running} 个在跑` : "全部停止"}
          tagState={running ? "on" : "off"}
          stat={
            servicesError ? (
              <span className="text-ws-bad">读不到服务状态：{servicesError}</span>
            ) : services.length ? (
              /* 端口胶囊用 flex + gap 排：横竖两个方向都有缝，不靠单个胶囊的 margin。 */
              <span className="flex flex-wrap gap-1.5">
                {services.map((s) => (
                  <Pill key={s.id} state={s.running ? "on" : "off"}>
                    {s.name}:{s.port}
                  </Pill>
                ))}
              </span>
            ) : (
              <>还没有服务记录。</>
            )
          }
        >
          启停 ComfyUI、IndexTTS、RVC、UVR5、GPT-SoVITS，改端口，看日志。GPU 作业互斥在这里体现。
        </HubCard>
      </div>

      {recent.length ? (
        <>
          <h2 className="mt-10 mb-3 text-[15px] font-semibold">手头的漫画</h2>
          <ul className="m-0 list-none p-0">
            {recent.map((project) => (
              <li
                key={project.name}
                className="flex items-baseline gap-3 border-b border-ws-border py-2 text-[12.5px]"
              >
                <Link href={`/dub/${encodeURIComponent(project.name)}`} className="text-ws-text">
                  {project.title}
                </Link>
                <span className="text-ws-dim">
                  {project.pageCount} 页 · 已出图 {project.generated}/{project.panelCount}
                </span>
                <Link
                  href={`/comic/${encodeURIComponent(project.name)}`}
                  aria-label={`${project.title}，改画`}
                  className="ml-auto text-ws-brand"
                >
                  改画
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2 className="mt-10 mb-3 text-[15px] font-semibold">流程文档</h2>
      <ul className="m-0 list-none p-0">
        {[
          ["漫画脚本", "docs/漫画脚本.md"],
          ["漫画", "docs/角色漫画生成流程.md"],
          ["有声漫画", "docs/有声漫画构建.md"],
          ["念稿", "docs/角色IndexTTS念稿流程.md"],
          ["翻唱", "docs/角色AI翻唱流程.md"],
          ["工作站规格", "docs/AI工作站构建.md"],
        ].map(([label, path]) => (
          <li
            key={path}
            className="flex items-baseline gap-3 border-b border-ws-border py-2 text-[12.5px]"
          >
            <span>{label}</span>
            <code className="ml-auto font-ws-mono text-[11.5px] text-ws-dim">{path}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}
