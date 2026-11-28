"use client";
import { WorkstationRuntimeContext } from '../hub/runtime';
import { ComicCharacters } from './comic-characters';
import { ProjectModelPicker } from './project-model-picker';
import { LoraConfig } from './lora-config';
import { draftKey, readDraft, useDraftPersistence } from '../shared/drafts/draft-store';
import { useWorkspaceRoute } from '../app/route-context';
import { parseRoute, viewUrl, writeViewUrl } from '../app/route-state';
import { useComicRefresh } from './use-comic-refresh';
import { useComicActions } from './use-comic-actions';
import ComfyGuard from './comfy-guard';
import { useComicProject } from './use-comic-project';
import { useComicSubscription } from './use-comic-subscription';
import { comicEditorReducer } from './comic-editor-reducer';
import type { Detail, Job, DriftReport, RunView } from './comic-contracts';

import { api } from '../api';
import { invalidate } from '../shared/api/request';
import { comicClient } from '../shared/api/domain-clients';
import { Link } from '../shell';
import { Dialog, Button } from '../primitives';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ComicSpec, ValidationReport } from '@ws/core/comic';
import { DialogueDefaultsFields, randomSeed } from "./comic-fields.tsx";
import type { Dialogue } from "./comic-fields.tsx";
import ComicActions from "./comic-actions.tsx";
import { PanelDetail, PanelOverview } from "./comic-panels.tsx";
import type { CompiledState, PanelState } from "./comic-panels.tsx";
import { ContactTab, PagesTab } from "./comic-pages.tsx";
import type { PageState } from "./comic-pages.tsx";
import { CreateRunsForm, ViewSwitcher, runLabel } from "./comic-runs.tsx";
import type { RunSummary } from "./comic-runs.tsx";
import ProgressStrip from "./comic-progress.tsx";

import ComicMatrix from './comic-matrix.tsx';
import { ComicLayout } from './comic-layout.tsx';
import ComicQueue from './comic-queue.tsx';
import { ComicLeftTabs } from './comic-left-tabs';
import { composeFingerprint } from './compose-fingerprint.ts';
import { sameView } from './view-match.ts';

/**
 * ComfyUI 没在监听时，在左栏顶部给一个直接拉起的按钮。
 * 每 15 秒复查一次，起来了就自己消失。
 */
// ---------------------------------------------------------------- 接口类型

type Tab = "panels" | "pages" | "contact" | "matrix" | "layout";
/** 左栏内部分区。与右栏的 Tab 各自独立 */
type LeftTab = "group" | "settings" | "lora" | "persona" | "actions";

const PHASE_LABEL: Record<string, string> = {
  start: "开始",
  submitted: "已提交",
  done: "完成",
  skipped: "跳过",
  failed: "失败",
  log: "日志",
};

// ---------------------------------------------------------------- 工作台

/**
 * 单部漫画的工作台（挂在 /comic/[name]）。
 *
 * 支持两层视图：
 *   - **基准**（`?run=` 为空）：项目的原始 spec
 *   - **变体组**（`?run=<组名>`）：按风格各建一份快照，图/成品/导出都在自己的目录里
 *
 * 视图切换走 URL 查询参数，而不是组件内部 state：刷新和分享链接都能回到同一组，
 * 浏览器的前进/后退也自然可用。
 */
export default function ComicWorkspace({ project }: { project: string }) {
  const runtime = useContext(WorkstationRuntimeContext);
  const workspaceRoute = useWorkspaceRoute();
  const [draft, setDraft] = useState<ComicSpec | null>(null);
  const [dirty, setDirty] = useState(false);
  const [drift, setDrift] = useState<DriftReport | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedPanels, setSelectedPanels] = useState<string[]>([]);
  /*
   * 当前 tab 用 `?tab=` 深链，和 `?run=` / `?panel=` 一致：
   * 刷新、分享、写进笔记都能回到同一个视图；也让「跨组矩阵」这种
   * 藏在 tab 后面的功能可以被直接打开。
   */
  const [tab, setTabState] = useState<Tab>(() => {
    if (typeof window === "undefined") return "panels";
    const t = new URLSearchParams(parseRoute(workspaceRoute).search).get("tab");
    return t === "pages" || t === "contact" || t === "matrix" ? t : "panels";
  });

  /** 切 tab 并同步进 URL（用 replaceState：tab 之间移动不该堆历史）。 */
  function setTab(next: Tab) {
    setTabState(next);
    const url = viewUrl();
    if (next === "panels") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    writeViewUrl(url, true);
  }
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  /*
   * 左栏分区，默认「风格分组」—— 回到页面第一件要决定的事是「动哪一组」。
   * 与右栏 tab 各自独立：左边管「这一组按什么画」，右边管「画了什么」。
   */
  const [leftTab, setLeftTab] = useState<LeftTab>("group");
  const leftTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  /** 当前视图：null = 基准 */
  const [currentRun, setCurrentRun] = useState<string | null>(null);
  const [creatingRuns, setCreatingRuns] = useState(false);

  /*
   * tab 栏的元数据。抽出来是为了能 map 渲染 ——
   * 三个 tab 的 aria-controls 必须指向真实存在的 tabpanel，
   * 而漫游 tabindex / 方向键也需要一个有序的 key 列表。
   */
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  /*
   * `?panel=pXX` 的深链目标。
   *
   * 读 URL 的 effect 先跑，但「进项目」那个 effect 是**异步**的
   * （里面 await loadDetail），所以它 setOpenPanel(null) 会把深链冲掉。
   * 用一个 ref 把目标暂存下来，等数据到位后再落到它上面。
   */
  const pendingDeepLink = useRef<string | null>(null);

  /** 左右方向键在 tab 之间移动（ARIA APG 的 tabs 模式）。Home/End 跳到首尾。 */
  function onTabKeyDown(e: React.KeyboardEvent) {
    const order: Tab[] = ["layout", "panels", "pages", "contact", "matrix"];
    const i = order.indexOf(tab);
    let next: Tab | null = null;
    if (e.key === "ArrowRight") next = order[(i + 1) % order.length];
    else if (e.key === "ArrowLeft") next = order[(i - 1 + order.length) % order.length];
    else if (e.key === "Home") next = order[0];
    else if (e.key === "End") next = order[order.length - 1];
    if (!next) return;
    e.preventDefault();
    setTab(next);
    // 连同焦点一起移过去：漫游 tabindex 下只有选中的那个在 Tab 序列里
    tabRefs.current[next]?.focus();
  }

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const savingRef = useRef(false);
  /* 供 popstate 处理器回滚 URL 用：那个回调只在挂载时注册一次，
     直接闭包捕获 currentRun 会永远拿到初始值。 */
  const currentRunRef = useRef<string | null>(currentRun);
  currentRunRef.current = currentRun;

  // 从 URL 读当前视图。用 replaceState 而不是 router.push：
  // 切组是「同一个工作台换个数据源」，不该往历史栈里塞一堆条目。
  useEffect(() => {
    const params = new URLSearchParams(parseRoute(workspaceRoute).search);
    setCurrentRun(params.get('run') || null);
    const nextTab = params.get('tab');
    setTabState(nextTab === 'pages' || nextTab === 'layout' || nextTab === 'contact' || nextTab === 'matrix' ? nextTab : 'panels');
    const panel = params.get('panel');
    pendingDeepLink.current = panel;
    setOpenPanel(panel);
  }, [workspaceRoute]);

  /** 带着当前视图的查询串，所有接口调用都拼这个。 */
  const runQuery = currentRun ? `?run=${encodeURIComponent(currentRun)}` : "";

  // ------------------------------------------------------------ 读数据

  const { detail, setDetail, job, setJob, loadDetail } = useComicProject(project, runQuery);

  /*
   * 分辨率对账（2026-11-25）：拼页是「缩放贴格」，比例不对不会报错、只会悄悄裁掉，
   * 所以把「文件实际尺寸 vs 排版要求尺寸」不符的格挑出来，在分格/成品图上方顶着横幅，
   * 引导用户按排版尺寸重出。
   */
  const sizeMismatch = (detail?.panels ?? []).filter((panel) => panel.sizeIssue);
  const [regenSizesBusy, setRegenSizesBusy] = useState(false);

  const jobId = job?.id;
  const jobStatus = job?.status;
  const recoveryKey = draftKey('comic', project, currentRun ?? '');
  const draftScope = useRef('');
  const foreignDraft = useRef(false);
  useDraftPersistence(recoveryKey, draft, dirty, detail?.spec ?? null, draftScope.current === recoveryKey && !foreignDraft.current,
    () => { foreignDraft.current = true; setNotice('Draft changed in another window. Local recovery writes are paused; reload before saving.'); });



  // 进项目 / 切组
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadDetail();
        if (cancelled) return;
        const restored = readDraft<ComicSpec>(recoveryKey, next.spec, (value): value is ComicSpec =>
          Boolean(value && typeof value === 'object' && Array.isArray((value as ComicSpec).panels)));
        foreignDraft.current = restored.conflict;
        draftScope.current = recoveryKey;
        setDraft(restored.value);
        setDirty(restored.recovered);
        setNotice(restored.conflict ? 'Recovered draft differs from the current server version. Review before saving.' : restored.recovered ? 'Recovered local draft.' : '');
        /*
         * 重置跟「哪一格」有关的界面状态，避免指到别的组的分格。
         * 但如果 URL 里带了 `?panel=pXX`，就落回那一格 ——
         * 这个 effect 是异步的，会晚于读 URL 的那个 effect 执行，
         * 所以深链必须在这里恢复，否则会被这行 null 冲掉。
         */
        setOpenPanel(pendingDeepLink.current);
        pendingDeepLink.current = null;
        setSelectedPanels([]);
        setDrift(null);
        setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDetail]);
  // 轮询：有作业在跑就快一点；正在编辑时不覆盖草稿
  useComicRefresh({ project, loadDetail, jobStatus, dirtyRef, savingRef, setDraft,
    onConflict: () => setNotice('Project changed in another view. Save or reload your draft before continuing.'),
  });


  // ------------------------------------------------------------ 写数据

  /**
   * 采用 / 删除历史版本。
   *
   * 采用是把这个归档复制回 `panels/<格id>.png` —— 当前版路径不变，
   * 所以落版/导出/缩略图自然跟上，不用刷新别的状态（loadDetail 会拿到新 mtime 指纹）。
   */
  async function takeAction(action: "promoteTake" | "removeTake", panelId: string, takeId: string) {
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, panelId, takeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "操作失败");
      setNotice(
        action === "promoteTake"
          ? `已把 ${panelId} 换回历史版本（种子 ${takeId.split("-seed")[1]?.replace(".png", "") ?? "?"}）。上一版也留在历史里。`
          : `已删除 ${panelId} 的一个历史版本。`,
      );
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  /**
   * 解除某一格在 fixes.json 里的锁定。
   *
   * `compile.ts` 的取值顺序是 `fixes[格].seed ?? 格.seed ?? 全篇.seed`，
   * 所以被锁的格在界面上改种子是静默无效的 —— 必须有一条解锁路径。
   */
  async function clearFix(panelId: string) {
    try {
      const res = await fetch(
        api(`/comic/${encodeURIComponent(project)}${runQuery ? `${runQuery}&` : "?"}clearFix=${encodeURIComponent(panelId)}`),
        { method: "PUT" },
      );
      if (!res.ok) throw new Error((await res.json()).error ?? "解除锁定失败");
      setNotice(`已解除 ${panelId} 在 fixes.json 里的锁定，现在改这一格的种子会生效`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  /**
   * 界面上「保存」按钮走这条：存完再按需要自动拼一次页。
   *
   * 为什么必须自动拼：对白框的位置/大小、页标题、分页**只影响拼页**，
   * 不碰分格图 —— 所以「改完框、保存」之后成品页和导出里拿到的
   * 都还是改动之前那一版，界面上却一点提示都没有（用户的原话：
   * 「我调整了台词框的位置和大小但是成品图没有展示」）。
   * 拼页是纯 CPU、秒级、不占 GPU，自动补上这一步的代价可以忽略。
   *
   * 只在「这一视图本来就有成品页」且「改动确实影响拼页」时才拼：
   * 没拼过页的项目不该因为一次保存就突然多出 8 张成品图；
   * 改剧情提示词（只影响出图）也不该白白重写一遍 pages/。
   */
  const { saveFromButton, save, run, cancel } = useComicActions({
    project, currentRun, dirty, draft, detail, job, jobStatus, savingRef, foreignDraft, loadDetail,
    setDirty, setBusy, setError, setNotice, setJob, setDetail, setDrift, setTab,
  });

  /*
   * 唯一的「停」。
   *
   * critique 第 5 轮：界面上曾有两个按钮都调同一个 `cancel()`
   * （进度条的「取消当前作业」和横幅的「取消它」），而下方 validate-panel 的注释
   * 还声称已经把「三个不同叫法」合并掉了 —— 并没有。
   * 更糟的是：**取消作业不会停队列**，而用户无从判断。
   * 所以合并成一个语义：停就全停 —— 取消正在跑的作业，并清空队列，
   * 让「下一组不会再开始」是确定的，而不是要用户去猜。
   */
  async function stopAll() {
    if (queue.length) setQueue([]);
    setQueueRunning(null);
    await cancel();
  }

  // 作业进度：SSE，拿不到就退回轮询。依赖只取 id/status 两个原始值。
  useComicSubscription(job, setJob, loadDetail);


  // ------------------------------------------------------------ 编辑

  function editPanel(panelId: string, patch: Partial<PanelState>) {
    setDraft((prev) => comicEditorReducer(prev, { type: 'panel', panelId, patch }));
    setDirty(true);
  }

  // ------------------------------------------------------------ 派生

  const panels = detail?.panels ?? [];
  const compiledById = useMemo(
    () => new Map((detail?.compiled ?? []).map((c) => [c.id, c])),
    [detail?.compiled],
  );
  const draftPanel = draft?.panels.find((p) => p.id === openPanel) ?? null;
  const panelState = panels.find((p) => p.id === openPanel) ?? null;
  const running = jobStatus === "running";
  const generatedCount = panels.filter((p) => p.generated).length;
  const persona = detail?.options.persona;

  /*
   * 每格的实时状态：从作业事件流里推出来。
   *
   * 「活的联络表」靠这个把「正在生成的那一格」和「失败的那一格」标在卡片上 ——
   * 原来失败格和从没跑过的格都显示「待生成」，完全分不出来（critique 的情感谷 2）。
   *
   * 事件语义（runner.ts 发出）：
   *   start     这一格开始
   *   submitted ComfyUI 接了，正在采样
   *   done      采样完成（落盘还要一点时间）
   *   failed    这一格失败
   *   skipped   已有图，跳过
   * 注意 failed 可能出现在 start 之后，按时间顺序走一遍即可。
   *
   * ⚠️ 必须按「作业所属的那一份 spec」过滤：job 是**全局**的（一个漫画作业在跑时，
   * 换到别的分组也会看到它），而各分组的格 id 是**同名**的（都是 p01…p04）。
   * 不过滤的话，在 A 组跑完的 `完成` 角标会挂在 B 组的同名格上 —— 那是假的。
   *
   * 比较时要去掉结尾的 comic.json：job.specPath 是**文件**路径
   * （…\ktn_test\comic.json），而 detail.view.dir 是**目录**（…\ktn_test）。
   * 两个字符串直接比永远不相等。归一化逻辑在 view-match.ts，有测试。
   */
  const jobInThisView = Boolean(job && detail && sameView(job.specPath, detail.view.dir));

  const panelRuntime = useMemo(() => {
    const map = new Map<string, "queued" | "running" | "done" | "failed" | "skipped">();
    if (!jobInThisView) return map;
    for (const e of job?.events ?? []) {
      if (!e.panelId) continue;
      const phase = e.phase;
      if (phase === "start") map.set(e.panelId, "queued");
      else if (phase === "submitted") map.set(e.panelId, "running");
      else if (phase === "done") map.set(e.panelId, "done");
      else if (phase === "failed") map.set(e.panelId, "failed");
      else if (phase === "skipped") map.set(e.panelId, "skipped");
    }
    return map;
  }, [job?.events, jobInThisView]);

  /**
   * 进度与 ETA。
   *
   * 8 分钟是产品里最贵的一段等待，而原来屏幕上只有「4/8 格已出图」一行字，
   * 面板还可能被滚出视野（critique #1，得分 1）。
   * 这里用「本作业里已完成的格的实际耗时」算均值，没有就退回 60s 这个实测值。
   */
  const progress = useMemo(() => {
    const total = jobInThisView ? job?.progress.total || 0 : 0;
    const done = jobInThisView ? job?.progress.done || 0 : 0;
    const inViewEvents = jobInThisView ? job?.events ?? [] : [];
    const finished = inViewEvents.filter((e) => e.phase === "done" && typeof e.seconds === "number");
    const avg = finished.length
      ? finished.reduce((s, e) => s + (e.seconds ?? 0), 0) / finished.length
      : 60;
    const remaining = Math.max(0, total - done);
    const etaSec = remaining * avg;
    // 当前正在跑的那一格：最后一个 submitted 且后面没有 done/failed 的
    let current: string | undefined;
    for (const e of inViewEvents) {
      if (e.phase === "submitted") current = e.panelId;
      else if ((e.phase === "done" || e.phase === "failed") && e.panelId === current) current = undefined;
    }
    return { total, done, avg, etaSec, current };
  }, [job?.events, job?.progress.done, job?.progress.total, jobInThisView]);

  /*
   * 基准卡的统计：**用服务端单独给的 `detail.base`，不要拿当前视图顶上。**
   *
   * 原来这里是从 `detail` 现推的（注释还写着「视觉上够用」）—— 那是错的：
   * `detail` 是**当前视图**，站在变体组里时基准卡片就显示成那一组的数字。
   * 而这条卡片条是判断「哪一组还落后」的唯一依据，一个格子说假话就会让人
   * 多跑一次 55 秒/格的生成（critique 的 P1）。
   *
   * 服务端的 `base` 用 countSpecDir 与变体组共用同一套数法，不随 `?run=` 变化。
   * 兜底仍然指向基准语义（不是当前视图语义）。
   */
  const baseStats = {
    title: detail?.base?.title ?? detail?.spec.title ?? project,
    styleTag: detail?.base?.styleTag ?? detail?.spec.style_tag ?? "",
    panelCount: detail?.base?.panelCount ?? draft?.panels.length ?? 0,
    generated: detail?.base?.generated ?? 0,
    composed: detail?.base?.composed ?? 0,
  };

  /*
   * 成品页是否过期：有分格图比**最早**的成品页还新，说明重跑过分格而页没重拼。
   * 用最早的那一页当基准 —— 只要有任何一页落后于任何一格，就该重拼。
   *
   * 抽成变量是因为**两个地方都要用它**：左栏的主操作（过期时改成「重新拼页」，
   * 并劝用户先别导出），以及「成品图」tab 里的导出按钮（同屏再给一个强调导出
   * 就是两个相反建议，critique 的 P1）。同一份判断只能有一个来源。
   */
  /*
   * 跨组排队：把「还缺图」的组按顺序跑完。
   *
   * 为什么需要它：实测 3 个空组 = 12 格 ≈ 12 分钟，而用户必须
   * 「切组 → 生成 → 等 4 分钟 → 再切组」，因为第二份作业会被 409 挡掉
   * （ComfyUI 只有一个队列）。队列组件已经把 backlog 和总耗时算出来了，
   * 却只能看着它、手动执行 —— critique 唯一剩下的 P1。
   *
   * 为什么是**链式复用每一组自己的作业**，而不是一个跨组大作业：
   * 跨组生成会静默换掉那一格的风格段，那是语义变更，所以「生成」必须留在组内发起。
   * 这里只是替用户按顺序点「切到 A、生成 A、切到 B、生成 B……」。
   *
   * ⚠️ 依赖这个标签页开着：作业在服务端跑，但「下一组什么时候开始」是前端驱动的。
   * 所以队列状态存 localStorage，中途关掉再回来会提示还剩几组并允许续跑，
   * 而不是假装它会在后台自己完成。
   */
  const [queue, setQueue] = useState<string[]>([]);
  const [queueDone, setQueueDone] = useState<string[]>([]);
  /** 队列当前正在跑的那一组（空串=基准），只用于显示与播报 */
  const [queueRunning, setQueueRunning] = useState<string | null>(null);
  const queueInitRef = useRef(false);
  /** 已经为哪个组合发过作业（防止 effect 重跑时重复提交） */
  const kickedRef = useRef<string | null>(null);

  // 恢复未跑完的队列
  useEffect(() => {
    if (queueInitRef.current) return;
    queueInitRef.current = true;
    try {
      const raw = window.localStorage.getItem(`comic.queue.${project}`);
      if (raw) setQueue(JSON.parse(raw) as string[]);
    } catch {
      /* 读不出来就当没有队列 */
    }
  }, [project]);

  // 持久化
  useEffect(() => {
    if (!queueInitRef.current) return;
    try {
      window.localStorage.setItem(`comic.queue.${project}`, JSON.stringify(queue));
    } catch {
      /* 存不进去也不影响本次会话 */
    }
  }, [queue, project]);

  /*
   * 一个作业跑完 → 启动下一组。
   *
   * 判据用「作业 id 变了且新作业不是在跑」而不是「刚才在跑现在不在跑」：
   * 这样刷新页面后第一次拉到已完成的作业也不会误触发。
   */
  /*
   * 队列推进。两种情况都要管：
   *
   *   a) **刚排队、当前没有作业** → 立刻开跑第一组。
   *      最早的版本只处理了 (b)，于是按了「依次跑完」之后队列填好了、
   *      「排队中 · 还剩 3 组」也显示了，但**一格都没跑** —— 因为它在等一个
   *      永远不会出现的「上一个作业结束」事件。这是实机点按钮才发现的。
   *   b) **当前作业结束** → 推进到下一组。
   *
   * `kickedRef` 记住已经为哪个组合发过作业，避免 effect 重跑时重复提交。
   */
  useEffect(() => {
    if (!queue.length) {
      kickedRef.current = null;
      return;
    }
    if (jobStatus === "running") return;
    const head = queue[0];
    if (kickedRef.current === head) return;
    kickedRef.current = head;

    const [next, ...rest] = queue;
    setQueue(rest);
    setQueueDone((prev) => (prev.includes(next) ? prev : [...prev, next]));
    // 记下来，供 live 区告知「正在跑哪一组」
    setQueueRunning(next || "__base__");
    // 切到那一组再生成：作业必须落在该组自己的目录里
    switchView(next || null);
    // switchView 会改 URL 与 currentRun；作业请求要用新的 run，
    // 所以等这一帧的 state 落地再发。
    window.setTimeout(() => {
      void run("generate", { force: false });
    }, 0);
    // 依赖有意只放 queue 与 jobStatus：currentRun/run 由 switchView 触发更新，
    // 放进依赖会让本 effect 在切换后重跑、把队列一次推进两格。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, jobStatus]);

  /*
   * 成品页过期与否：**用服务端算的结论**。
   *
   * 早先这里是前端自己比 mtime，而且只比「分格图 vs 成品页」——
   * 于是「改了台词框位置/大小、保存」之后成品页明明已经过期，界面却说没事，
   * 拼页按钮不变、导出照样给旧包。单看 mtime 也想不全（对白框只影响拼页，
   * 不碰分格图），所以判据跟着 pagesStale() 走，只有一处实现。
   */
  const pagesStaleNow = Boolean(detail?.pagesStale);

  /*
   * 待办队列：哪些组还缺哪几格。
   *
   * 基准 + 每个变体组各算一次「spec 里有、盘上没有」的格。
   * 数据来自服务端的 `generatedIds`（真实扫盘结果），不是估算。
   * 基准也要算 —— 它同样可能缺图，而原来界面上完全看不出这一点。
   */
  const queueEntries = useMemo(() => {
    if (!detail) return [];
    const panelIds = draft?.panels.map((p) => p.id) ?? [];
    const out: {
      runId: string;
      label: string;
      styleTag: string;
      missing: string[];
      total: number;
    }[] = [];
    const consider = (runId: string, label: string, styleTag: string, ids: string[], total: number) => {
      const have = new Set(ids);
      const missing = panelIds.filter((id) => !have.has(id));
      if (missing.length) out.push({ runId, label, styleTag, missing, total });
    };
    consider(
      "",
      "基准",
      detail.base?.styleTag ?? detail.spec.style_tag,
      detail.base?.generatedIds ?? [],
      detail.base?.panelCount ?? panelIds.length,
    );
    for (const r of detail.runs) {
      consider(
        r.id,
        runLabel(r.id, r.createdAt, r.styleTag).name,
        r.styleTag,
        r.generatedIds ?? [],
        r.panelCount,
      );
    }
    // 缺得多的排前面：那是最该整组跑一次的
    return out.sort((a, b) => b.missing.length - a.missing.length);
  }, [detail, draft?.panels]);

  // 作业在跑时把进度写进浏览器标签标题。
  // 8 分钟的等待里你一定会切到别的标签去做别的事 —— 这样不回来也能看到进度。
  //
  // 注意这里拆成两个 effect：
  //   1) 只负责「把标题设成当前该有的样子」，没有 cleanup。
  //      早先把 `return () => { document.title = base }` 写在一起，
  //      于是每次依赖变化（进度 +1）都会先被清回裸标题、再设成进度标题 ——
  //      标签栏会闪一下。清回原值只在**卸载**时做一次就够了。
  //   2) 卸载时把标题还原。
  useEffect(() => {
    const base = detail?.spec.title ?? project;
    if (jobStatus === "running" && progress.total > 0) {
      document.title = `⏳ ${progress.done}/${progress.total} · ${base}`;
    } else {
      document.title = base;
    }
  }, [jobStatus, progress.done, progress.total, detail?.spec.title, project]);

  useEffect(() => {
    return () => {
      document.title = "Local_AI 工作站";
    };
  }, []);

  // ------------------------------------------------------------ 视图切换

  /**
   * 切视图：更新 URL + 重新拉数据。
   *
   * 用 pushState 而不是 replaceState：critique 指出「浏览器后退键会直接退出工作台」，
   * 而文档 §5.0.9 却声称前进/后退可用。用 pushState 后，后退 = 回到上一组，
   * 与文档一致，也不再丢上下文。
   *
   * 有未保存编辑时先确认 —— 切组会重新拉 spec 覆盖草稿（P0-2 的另一半）。
   */
  /**
   * 打开/关闭某一格的详细编辑，并把 `?panel=` 同步进 URL。
   *
   * 同步进 URL 才有「深链」的价值：可以把它存下来或发给未来的自己，
   * 打开就直接落在这一格；后退也能退回概览而不是退出工作台。
   * 用 replaceState：在格与格之间移动属于同一屏内的导航，不该堆历史。
   */
  function openPanelAt(panelId: string | null) {
    setOpenPanel(panelId);
    const url = viewUrl();
    if (panelId) url.searchParams.set("panel", panelId);
    else url.searchParams.delete("panel");
    writeViewUrl(url, true);
  }

  async function setDefaultView() {
    setBusy("set-default");
    setError("");
    try {
      const { defaultRun } = await comicClient.setDefaultRun(project, currentRun);
      setDetail(previous => previous ? { ...previous, defaultRun } : previous);
      invalidate("dub", project);
      invalidate("animate", project);
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy("");
    }
  }

  function switchView(run: string | null) {
    if (run === currentRun) return;
    if (dirty && !window.confirm("当前有未保存的编辑。切换分组会丢弃它们，继续？")) return;
    const url = viewUrl();
    if (run) url.searchParams.set("run", run);
    else url.searchParams.delete("run");
    // 换组时退到概览：panel 是上一组的格子，留着会指到一个不属于这一组的 id
    url.searchParams.delete("panel");
    writeViewUrl(url);
    // 主动清掉脏标记：确认过要丢弃了，否则新视图的首次拉取会被 dirtyRef 挡住
    setDirty(false);
    dirtyRef.current = false;
    setOpenPanel(null);
    setCurrentRun(run);
  }

  // 浏览器后退/前进时同步回 URL 里的视图（配合上面的 pushState）


  // 带未保存编辑关页面/刷新时，给浏览器原生提示（P0-2 的最后一道闸）
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  /** 建完组后自动切到第一组，省一次点击。 */
  async function afterCreateRuns(runIds: string[]) {
    setCreatingRuns(false);
    try {
      const next = await loadDetail();
      setDetail(next);
      setNotice(`已建 ${runIds.length} 组`);
    } catch {
      /* 拉不到就等下一次轮询 */
    }
    if (runIds[0]) switchView(runIds[0]);
  }

  /** 删掉当前这一组，然后切回基准。调用方负责先做两步确认。 */
  async function removeRun() {
    if (!currentRun) return;
    setBusy("delete-run");
    setError("");
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/runs/${encodeURIComponent(currentRun)}`),
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "删除失败");
      setNotice(`已删除组 ${currentRun}`);
      setDirty(false);
      switchView(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }


  /*
   * 设定块与人设块的折叠状态。
   *
   * 解决的问题（用户原话）：「项目设定和人设提示词，我总是要下面看一眼、
   * 滚动到上面、再滚回来」。这两块一个在页面顶部、一个在中间，
   * 而你要改的剧情在下面 —— 每次参照都得来回滚。
   *
   * 为什么是「折叠 + 粘性摘要」而不是「做成第二个悬浮框」：
   *   这两块的用途是**参考**（改剧情时瞥一眼人设），而浮层的本质是**遮挡**。
   *   而且操作区已经是左栏里的一个卡片，再来一条同权重的浮层会互相抢注意力；
   *   人设段折行后约 350px 高，塞进浮层会被挤成内部滚动区
   *   （正是上一轮刚修掉的毛病）。
   *   参照物应该是常显的薄条，而不是盖在内容上的框。
   *
   * 默认**收起**：这两块是「设一次、之后基本不动」的，收起来能让分格网格
   * 进入首屏。用户显式展开过就以用户的为准（存 localStorage）。
   */
  /*
   * 折叠 state（showSettings / showPersona）与 revealBlock 已删除。
   * 这两块现在各自是左栏的一个子 tab：「进了 tab 就该看到内容」，
   * 折叠没有意义；而「跳过去」就是点子 tab 本身。
   * 留着会变成点了没反应的死控件，也会让 localStorage 里多两个没人读的键。
   */

  /** 展开某一块并滚过去（点粘性摘要时用）。 */
  /* 左栏分区的键盘漫游已随 tab 条一起搬到 comic-left-tabs.tsx（AUDIT-004）。 */

  /*
   * 旧版遗留检测：早先 createProject 会把全篇种子抄进每一格。
   * 判据是「全篇有种子，且每一格自己也都写着同一个值」——
   * 正常状态下各格应该是 undefined（继承）。
   * 只提示、不自动改文件：改你的 comic.json 必须经你点一下。
   */
  const specSeed = draft?.seed;
  const seedCleanupPanels = (draft?.panels ?? [])
    .filter((p) => specSeed != null && specSeed !== "" && p.seed != null && String(p.seed) === String(specSeed))
    .map((p) => p.id);
  const needsSeedCleanup = seedCleanupPanels.length > 1;

  /** 清掉各格与全篇相同的种子，让它回到「继承」。 */
  async function cleanupSeeds() {
    if (!draft) return;
    setBusy("cleanup");
    setError("");
    try {
      const next = structuredClone(draft);
      for (const panel of next.panels) {
        if (specSeed != null && specSeed !== "" && panel.seed != null && String(panel.seed) === String(specSeed)) {
          delete panel.seed;
        }
      }
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "清理失败");
      setDraft(next);
      setDirty(false);
      setNotice(`已清理 ${seedCleanupPanels.length} 格的重复种子，改为继承全篇`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }

  /*
   * tab 栏的元数据。抽出来才能 map 渲染 —— 三个 tab 的 aria-controls
   * 必须指向真实存在的 tabpanel，漫游 tabindex 也需要有序的 key 列表。
   * 计数放进 sr-only 而不是可访问名里，否则屏幕阅读器会把「分格 8」
   * 整串念成按钮名。
   *
   * 用 `?.` 是因为这里在 detail 的窄化之外；没数据时给 0，
   * 反正那个分支下 tab 栏也不会渲染。
   */
  /*
   * 左栏分区的键。与右栏 TABS 同一个写法，但两者互不相干：
   * 左边管「这一组按什么画」，右边管「画了什么」。
   */
  // Both fixed pane headers share a single visual treatment; panels keep their own scroll.
  const paneTabClass = 'rounded-none! active:translate-y-0! group relative inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-0 border-b-2 border-transparent bg-transparent px-2 text-sm text-ws-dim hover:bg-ws-raised hover:text-ws-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ws-brand aria-selected:border-ws-text aria-selected:bg-ws-raised aria-selected:font-semibold aria-selected:text-ws-text';
  const paneCountClass = 'text-xs font-normal tabular-nums text-ws-dim';
  const TABS: { key: Tab; label: string; count: string; srCount: string }[] = [
    {
      key: "layout",
      label: "排版",
      count: `${detail?.pages.length ?? 0} 页`,
      srCount: `（${detail?.pages.length ?? 0} 页，可改每页格数与版式）`,
    },
    {
      key: "panels",
      label: "分格",
      count: String(draft?.panels.length ?? 0),
      srCount: `（共 ${draft?.panels.length ?? 0} 格）`,
    },
    {
      key: "pages",
      label: "成品图",
      count: `${detail?.pages.filter((p) => p.image).length ?? 0}/${detail?.pages.length ?? 0}`,
      srCount: `（${detail?.pages.filter((p) => p.image).length ?? 0} / ${detail?.pages.length ?? 0} 页已拼）`,
    },
    {
      key: "contact",
      label: "联络表",
      count: detail?.contactSheet ? "有" : "无",
      srCount: detail?.contactSheet ? "（已生成）" : "（还没生成）",
    },
    {
      key: "matrix",
      label: "跨组矩阵",
      count: `${detail?.runs.length ? detail.runs.length + 1 : 1} 组`,
      srCount: `（基准 + ${detail?.runs.length ?? 0} 个变体组，共 ${(detail?.runs.length ?? 0) + 1} 组）`,
    },
  ];

  /*
   * 删除「这一组」的两步确认状态。
   *
   * 原来这里用的是 `window.confirm` —— 同一个界面里破坏性操作有三种不同写法：
   * 原生 confirm（删组）、内联确认（删历史版本，见 comic-panels 的 TakesStrip）、
   * 以及完全没有确认（覆盖分格图）。critique 把这条列为一致性问题（P2）。
   * 内联确认是这里最好的那个：不阻塞、样式统一、还能写清后果。
   */
  const [confirmDeleteRun, setConfirmDeleteRun] = useState(false);

  const renderActions = (part: 'primary' | 'advanced') => (detail && draft ? (
              <ComicActions part={part} currentGroup={currentRun ? `当前组：${runLabel(currentRun, undefined, currentRun).name}` : "当前组：基准"}
                state={{
                  comfyOnline: runtime?.services?.find(service => service.id === "comfyui")?.ready ?? detail.env?.comfyOnline ?? false,
                  running,
                  dirty,
                  busy,
                  selectedCount: selectedPanels.length,
                  panelCount: draft.panels.length,
                  generatedCount,
                  pagesDone: detail.pages.filter((p) => p.image).length,
                  pagesTotal: detail.pages.length,
                  /*
                   * 页是否过期：由服务端 pagesStale() 判定，两条判据 ——
                   * 分格图比成品页新（重跑过），或 comic.json 比成品页新
                   * （改过对白框/标题/分页）。后者只影响拼页，不碰分格图。
                   */
                  pagesStale: pagesStaleNow,
                  report: detail.validation,
                  /* 实测每格耗时：主操作按钮用它写出「约 N 分钟」 */
                  secondsPerPanel: progress.avg > 0 ? progress.avg : 0,
                }}
                onSave={() => void saveFromButton()}
                onGenerate={() => void run("generate", { only: selectedPanels, force: false })}
                onRerun={(reshuffle) =>
                  void run("generate", { only: selectedPanels, force: true, reshuffleSeed: reshuffle })
                }
                onCompose={() => void run("compose")}
                onContact={() => void run("contact")}
                onGotoPages={() => setTab("pages")}
                onCancel={() => void cancel()}
              />
          ) : null);

  return (
    <div className="comic-shell grid-cols-[clamp(360px,28vw,440px)_minmax(0,1fr)] gap-x-5">
      {/*
        公共头部：项目名 / 变体组标记 / 角色·风格·采样参数 / 返回链接。
        两栏共用一条标题行，不放进任何一栏 —— 放进右栏会让它在左栏之上不成立，
        放进左栏又会被左栏自己的滚动带走。
      */}
      <header className="comic-head">
        <div className="w-full min-w-0">
          <div className="flex items-center justify-between gap-4"><h1 className="min-w-0 break-words">
            {detail?.spec.title ?? project}
            {currentRun ? <span className="ml-3 inline-flex items-center text-xs font-normal text-ws-warn">变体组</span> : null}
          </h1><Link href="/comic" className="shrink-0 text-sm">← 漫画列表</Link></div>
          {/*
            头部在数据回来之前就要显示（它是两栏的公共标题行），
            所以这里全部用可选链 —— 参数那行读不到就先不显示。
          */}
          {detail ? (
            <p className="max-w-[100ch] truncate text-xs text-ws-dim" title={`${project} · ${(detail.spec.characterMode === 'cast-v1' ? (detail.spec.characters ?? []).map(c => c.name).join('、') || '未添加角色' : detail.spec.character_tag)} · ${detail.spec.style_tag} · ${detail.spec.modelVersion || '全局默认'} · ${detail.options.canvas.width}×${detail.options.canvas.height} · ${detail.options.sampling.steps} 步 / cfg ${detail.options.sampling.cfg} · ${detail.options.sampling.sampler_name}`}>
              {project}
              {currentRun ? ` / ${currentRun}` : "（基准）"} · 角色 {detail.spec.characterMode === 'cast-v1' ? (detail.spec.characters ?? []).map(c => c.name).join('、') || '未添加角色' : detail.spec.character_tag} · 风格{" "}
              {detail.spec.style_tag} · 底模 {detail.spec.modelVersion || '全局默认'} · {detail.options.canvas.width}×{detail.options.canvas.height} ·{" "}
              {detail.options.sampling.steps} 步 / cfg {detail.options.sampling.cfg} ·{" "}
              {detail.options.sampling.sampler_name}
            </p>
          ) : (
            <p className="text-ws-dim">{project}</p>
          )}
        </div>
        {renderActions('primary')}
      </header>

      {/* aria-live：屏幕阅读器要能听到通知与错误，否则这些反馈对它们完全静默 */}
      {error ? (
        <p className="text-ws-bad" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="text-ws-dim" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}
        {!detail || !draft ? (
          <section className="comic-main">
            <p className="text-ws-dim">{error ? error : "读取项目…"}</p>
          </section>
        ) : (
          <>

            {/*
              左栏 = 元数据：风格分组（在哪一组）、项目设定、LoRA、人设提示词、操作。
              右栏 = 活：进度/校验/日志 + 分格·成品图·联络表·跨组矩阵。

              为什么要分：分组是「在哪一组」，设定与人设是「这一组按什么画」，
              两者都是**元数据**；而分格网格是正在做的事。原来它们上下堆在一起，
              改剧情时人设会被滚出视野，得来回滚。左栏 sticky 常显就没这个问题了。
            */}
            <div className="ws-left flex min-h-0 flex-col overflow-hidden bg-ws-surface">
<ComicLeftTabs current={leftTab} onChange={setLeftTab} loraCount={draft.loras?.length ?? 0} />
<div className="comic-pane-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3 [scrollbar-gutter:stable]">

            {/*
              左栏内部横向 tab。
              操作条与待办队列在 tab **上方**常驻 —— 前者是最常用的动作（出图/拼页），
              后者回答「现在还缺哪几组」。它们不该为了切换子 tab 而消失。
              下面四块里，前三块是**原有块**，只各套了一层 tabpanel 外壳，没有复制 DOM。
              操作条原来是左栏最底部的一块，要滚到底才够得着，现在提到最上面。
            */}
            {/* 主操作在共同头部常驻；高级重跑与检查留在操作面板。 */}

{/*
              待办队列：还差哪几格要出图，一屏说完。
              放在最顶上 —— 它回答的是「现在该动哪一组」，
              是每次回到这个页面第一个要决定的事（critique 方向）。
            */}
            <ComfyGuard />

            {leftTab === 'group' || leftTab === 'actions' ? <ComicQueue
              entries={queueEntries}
              secondsPerPanel={progress.avg > 0 ? progress.avg : 55}
              onOpen={(runId) => switchView(runId || null)}
              queued={queue}
              done={queueDone}
              runningLabel={
                queueRunning
                  ? queueRunning === "__base__"
                    ? "基准"
                    : runLabel(queueRunning, undefined, queueRunning).name
                  : null
              }
              onQueueAll={() => setQueue(queueEntries.map((e) => e.runId))}
              onClearQueue={() => setQueue([])}
            /> : null}

            {/* 子 tab 栏。键盘左右键可切换 —— 见 onLeftTabKeyDown */}


            <div
              className="min-h-[200px] left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "group"}
              aria-labelledby={"lefttab-" + "group"}
              hidden={leftTab !== "group"}
            >
<div className="grid gap-4 py-3">
                <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
                  <strong>风格分组</strong>
                  <span className="flex flex-wrap items-center gap-2">
                    <button onClick={() => setCreatingRuns((v) => !v)}>{creatingRuns ? "收起" : "＋ 按 LoRA 组合建组"}</button>
                    <span className="text-xs text-ws-dim">
                      {detail.runs.length} 个变体组
                    </span>
                  </span>
                </div>
                <ViewSwitcher
                  views={detail.runs}
                  base={baseStats}
                  baseCover={detail.baseCover ?? null}
                  current={currentRun}
                  onSelect={switchView}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span>下游默认组：{detail.defaultRun ? runLabel(detail.defaultRun, detail.runs.find(run => run.id === detail.defaultRun)?.createdAt, detail.defaultRun).name : "基准"}</span>
                  <button disabled={(detail.defaultRun ?? null) === currentRun || Boolean(busy)} onClick={() => void setDefaultView()}>设当前组为配音和动画默认组</button>
                </div>
                {creatingRuns ? (
                  <Dialog open={creatingRuns} title="按 LoRA 组合建组" onClose={() => setCreatingRuns(false)} footer={<Button onClick={() => setCreatingRuns(false)}>取消</Button>}><div className="max-h-[65vh] overflow-y-auto pr-1"><CreateRunsForm
                    project={project}
                    styles={detail.options.styles}
                    sourceRun={currentRun}
                    onCreated={(ids) => void afterCreateRuns(ids)}
                    onClose={() => setCreatingRuns(false)}
                  /></div></Dialog>
                ) : null}
                {currentRun ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {/*
                      两步内联确认，与「删历史版本」用同一套模式。
                      原先是 window.confirm —— 阻塞、样式不属于这个界面、
                      而且同一个页面里破坏性操作有三种不同写法。
                    */}
                    {confirmDeleteRun ? (
                      <>
                        <button
                          className="btn-danger"
                          disabled={Boolean(busy)}
                          onClick={() => {
                            setConfirmDeleteRun(false);
                            void removeRun();
                          }}
                        >
                          确认删除「{currentRun}」
                        </button>
                        <button disabled={Boolean(busy)} onClick={() => setConfirmDeleteRun(false)}>
                          取消
                        </button>
                        <span className="text-ws-dim">
                          这一组的分格图、成品页、导出会一起删除，无法恢复。
                        </span>
                      </>
                    ) : (
                      <>
                        <button
                          className="btn-danger"
                          disabled={Boolean(busy)}
                          onClick={() => setConfirmDeleteRun(true)}
                        >
                          删除这一组
                        </button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>

              {/*
                常显的配置摘要条（sticky）。
                这是「滚动来回看」的替代品：两块收起后，你仍然随时看得到
                当前用的是什么角色/风格/负向，以及人设是「词库默认」还是「已覆盖」。
                点任一项就展开对应块并滚过去。
              */}
            </div>
            <div
              className="min-h-[200px] left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "settings"}
              aria-labelledby={"lefttab-" + "settings"}
              hidden={leftTab !== "settings"}
            >
<div className="grid gap-4 py-3 [&_label]:grid [&_label]:content-start [&_label]:gap-1.5 settings-block" id="block-settings">
                {currentRun ? (
                  <button type="button" onClick={() => switchView(null)}>去基准组修改项目对白默认样式</button>
                ) : (
                  <DialogueDefaultsFields value={draft.dialogueDefaults ?? {}} onChange={dialogueDefaults => {
                    setDraft(prev => prev ? { ...prev, dialogueDefaults } : prev);
                    setDirty(true);
                  }} />
                )}
                <header>
                  {/* 标题本身是折叠开关：整行可点，命中区域够大 */}
                  {/*
                    不再是折叠开关：这一块现在自己就是一个子 tab，
                    「进去就该看到内容」，折起来没有意义。
                    留着按钮会变成点了没反应的死控件。
                  */}
                  <span className="text-xs leading-relaxed text-ws-dim">
                    保存后用于后续生成；已有图片需手动重跑。
                  </span>
                </header>

                <div id="block-settings-body" className="grid gap-4">
                <ProjectModelPicker value={draft.modelVersion ?? detail.spec.modelVersion ?? ''} loras={[...(draft.loras??[]), ...(draft.characterMode === 'cast-v1' && draft.loraPolicy !== 'group-only' ? (draft.characters??[]).flatMap(c=>c.loras??[]) : [])]} onChange={modelVersion=>{setDraft(prev=>prev?{...prev,modelVersion}:prev);setDirty(true);}} />
                <div className="grid grid-cols-2 items-start gap-4 [&_input]:min-w-0 [&_input]:w-full [&_select]:min-w-0 [&_select]:w-full">
                  <label>
                    显示标题
                    <input
                      value={draft.title ?? ""}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, title: e.target.value } : prev));
                        setDirty(true);
                      }}
                    />
                  </label>
                  <label>
                    <span>负向预设</span>
                    <select
                      aria-label="负向预设"
                      value={draft.negative_tag}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, negative_tag: e.target.value } : prev));
                        setDirty(true);
                      }}
                    >
                      {detail.options.negatives.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <span className="text-xs text-ws-dim" title={draft.negative?.trim() || detail.options.persona.negative?.trim() || '未被覆盖的分格使用所选预设'}>
                      当前来源：{draft.negative?.trim() ? '全篇负向（覆盖预设）' : detail.options.persona.negative?.trim() ? '词库默认（覆盖预设）' : `预设 ${draft.negative_tag}`}
                    </span>
                  </label>
                </div>

                <div className={`grid items-start gap-4 [&_select]:w-full ${draft.characterMode === 'cast-v1' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  {draft.characterMode !== 'cast-v1' ? (                  <label>
                    角色 tag
                    <select
                      value={draft.character_tag}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, character_tag: e.target.value } : prev));
                        setDirty(true);
                      }}
                    >
                      {detail.options.characters.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>) : null}
                  <label>
                    画面描述预设
                    <select
                      value={draft.style_tag}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, style_tag: e.target.value } : prev));
                        setDirty(true);
                      }}
                    >
                      {detail.options.styles.filter(s=>s !== "comic_page" || s === draft.style_tag).map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* 风格串是一长串英文词，整行铺满会到 120+ 字符 —— 眼睛会丢行。
                    限宽到可读行长（detector 的 line-length 规则）。 */}
                {/*
                  风格串读 **draft.style_tag**，不是 compiled。
                  原来读 compiled 是「按已保存的 tag 编译出来的」，所以改下拉框时
                  这个串纹丝不动 —— 它显示的是上一次保存的真相。
                  风格是全篇属性，与哪一格无关，所以这里也不需要看 panel。
                */}
                <details open className="border-b border-ws-border pb-3 text-xs text-ws-dim">
                  <summary className="cursor-pointer py-1">预览画面描述提示词</summary>
                  <p className="mt-2 break-words font-ws-mono leading-relaxed">{detail.options.styleStrings[draft.style_tag] ?? "（这个词库里没有）"}</p>
                </details>

                {draft.style_tag === "comic_page" ? (
                  <p className="m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-sm leading-[1.55]">
                    注意：<code>comic_page</code> 是「让模型画一整页四格」的风格，与本流程
                    「一格一图 + 程序拼页」相冲 —— 模型会自己排版，格数每次都不一样。建议改用{" "}
                    <code>comic_panel</code>。
                  </p>
                ) : null}
                </div>
              </div>

              {/*
                旧版遗留提醒：**不受折叠影响**。
                它是一条要你动手的警告，不是常驻参考 —— 折起来等于把它藏了。
              */}
              {needsSeedCleanup ? (
                <div className="border border-ws-warn/45 bg-ws-warn/10 p-3">
                  <header className="flex flex-wrap items-baseline gap-2">
                    <strong>这个项目带着旧版遗留</strong>
                    <span className="inline-flex items-center text-xs text-ws-warn">建议清理</span>
                  </header>
                  <p className="text-ws-dim">
                    旧版新建项目时会把全篇种子抄进每一格（{seedCleanupPanels.join("、")}），
                    导致「留空 = 继承全篇」失效：改全篇种子带不动它们，而且同种子 + 同提示词会出一样的图。
                    清理后这些格改为继承全篇种子；要让每格拿到不同种子，用操作区的「重跑 / 换种子」。
                  </p>
                  <button className="btn-strong" disabled={Boolean(busy)} onClick={() => void cleanupSeeds()}>
                    清理各格重复的种子
                  </button>
                </div>
              ) : null}
            </div>
            <div
              className="min-h-[200px] left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "lora"}
              aria-labelledby={"lefttab-" + "lora"}
              hidden={leftTab !== "lora"}
            >
              <LoraConfig value={draft.loras ?? []} modelVersion={draft.modelVersion ?? detail.spec.modelVersion ?? ''} source={draft.loraPreset} onChange={(loras,loraPreset)=>{setDraft(prev=>prev?{...prev,loras,loraPreset}:prev);setDirty(true);}} />
            </div>
            <div
              className="min-h-[200px] left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "persona"}
              aria-labelledby={"lefttab-" + "persona"}
              hidden={leftTab !== "persona"}
            >
<ComicCharacters spec={draft} defaultPositive={detail.options.persona.positive} defaultLoras={detail.options.lora.active} projectCharacters={detail.options.projectCharacters} characterPositive={detail.options.characterStrings?.[draft.character_tag]} onChange={next => { setDraft(next); setDirty(true); }} />
            </div>
            <div
              className="min-h-[200px] left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "actions"}
              aria-labelledby={"lefttab-" + "actions"}
              hidden={leftTab !== "actions"}
            >
{renderActions('advanced')}
            </div>


</div>
</div>
            {/* 右栏：干活的地方。进度、校验、日志、分格/成品图/联络表/矩阵 */}
            <section className="comic-main ws-right flex min-h-0 flex-col overflow-hidden bg-ws-surface">
<div className="comic-pane-tabs flex-none border-b border-ws-border bg-ws-surface px-2">
<div className="flex min-h-11 min-w-0 flex-nowrap overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="漫画工作台视图" onKeyDown={onTabKeyDown}>
              {/*
                每件事都为了满足 tablist 的约定：
                - 三个 tab 的 aria-controls 必须指向**真实存在**的面板，
                  所以下面把三个 tabpanel 全渲染出来，非当前的用 hidden 收掉。
                  （原来只渲染当前那个，另两个 aria-controls 是悬空 IDREF。）
                - 漫游 tabindex：只有选中的 tab 在 Tab 序列里，其余 tabIndex={-1}，
                  用左右方向键在 tab 之间移动（见 onTabKeyDown）。
              */}
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={`tab-${t.key}`}
                  aria-selected={tab === t.key}
                  aria-controls={`tabpanel-${t.key}`}
                  tabIndex={tab === t.key ? 0 : -1}
                  className={paneTabClass}
                  onClick={() => setTab(t.key)}
                  ref={(el) => {
                    tabRefs.current[t.key] = el;
                  }}
                >
                  {t.label}{" "}
                  <span className={paneCountClass} aria-hidden="true">
                    {t.count}
                  </span>
                  <span className="sr-only">{t.srCount}</span>
                </button>
              ))}
            </div>
</div>
<div className="comic-pane-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3 [scrollbar-gutter:stable]">

            {/*
              进度条：8 分钟等待期间唯一「一直看得见」的东西。
              放在 job 卡片之前并且是 sticky 的 —— 作业卡片会被滚走，这条不会。
              只在作业属于当前这一组时显示；作业是全局的，换组后不该拿 A 组的进度冒充 B 组。
            */}
            {jobInThisView && job && (jobStatus === "running" || progress.total > 0) ? (
              <ProgressStrip
                job={job}
                progress={progress}
                onCancel={() => void stopAll()}
              />
            ) : null}

            {/*
              作业跑在**别的**分组里时，明确说出来。
              否则你换到另一组会看到「没有作业」却不知道 CPU/GPU 正忙着，
              点生成还会被 409 挡住。
            */}
            {job && !jobInThisView && jobStatus === "running" ? (
              <div className="validate-panel">
                <div className="vp-head">
                  <span className="inline-flex items-center text-xs text-ws-warn">别处有作业在跑</span>
                  <span className="text-ws-dim">
                    {job.project} 正在跑「{job.action}」，所以这一组暂时不能提交新作业。
                  </span>
                  {/*
                    和进度条那个是**同一个动作**，所以用同一个词「停止」，
                    不再叫「取消它」—— 两个名字会让人以为是两件事。
                    它同时清空排队，免得用户以为还有下一组会自动开始。
                  */}
                  <button
                    className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-xs text-ws-brand hover:border-ws-brand"
                    onClick={() => void stopAll()}
                    title="停掉正在跑的作业；排队的组也不会再自动开始"
                  >
                    停止
                  </button>
                </div>
              </div>
            ) : null}

            {/*
              校验结果：可点条目 + warnings 折叠。
              原来只显示错误数量，warnings 完全不渲染（critique #9 只给 1 分）。
            */}
            {detail.validation.errors.length ? <div role="alert" className="grid gap-2 border-b border-ws-border pb-3 text-xs text-ws-bad">{detail.validation.errors.map((message, index) => <span key={index}>{message}</span>)}</div> : null}

            {job ? <JobPanel job={job} /> : null}


            {/*
              用 role=tablist/tab + aria-selected。
              原来只是三个 <button>，屏幕阅读器会把「分格 8」整个念成按钮名，
              也读不出「哪个是当前选中的」。计数移到 aria-label 之外，避免混进可访问名。
            */}


            {/*
              三个 tabpanel 全部渲染，非当前的用 hidden 收掉。
              只渲染当前那个会让另外两个 tab 的 aria-controls 变成悬空 IDREF
              （critique 第二轮 B 在真实 DOM 里数出来的：3 个 aria-controls
              里有 2 个解析不到）。hidden 同时让读屏和 Tab 都跳过它。
            */}
            {sizeMismatch.length ? (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded border border-ws-warn bg-ws-raised p-2 text-sm">
                <span className="text-ws-warn">{sizeMismatch.length} 格分辨率和排版要求不符，拼页时会被裁或放大：</span>
                <span className="text-xs text-ws-dim">
                  {sizeMismatch
                    .slice(0, 6)
                    .map(
                      (panel) =>
                        `${panel.id} ${panel.actual?.width}×${panel.actual?.height} → ${panel.canvas?.width}×${panel.canvas?.height}`,
                    )
                    .join('，')}
                  {sizeMismatch.length > 6 ? ` …共 ${sizeMismatch.length} 格` : ''}
                </span>
                <Button
                  busy={regenSizesBusy}
                  disabled={regenSizesBusy}
                  onClick={async () => {
                    setRegenSizesBusy(true);
                    try {
                      await comicClient.generate(project, currentRun, 'generate', {
                        only: sizeMismatch.map((panel) => panel.id),
                        force: true,
                      });
                      await loadDetail();
                    } finally {
                      setRegenSizesBusy(false);
                    }
                  }}
                >
                  {regenSizesBusy ? '已提交…' : `按排版尺寸重出这 ${sizeMismatch.length} 格`}
                </Button>
              </div>
            ) : null}

            <div
              className="min-h-[200px]"
              role="tabpanel"
              id="tabpanel-panels"
              aria-labelledby="tab-panels"
              hidden={tab !== "panels"}
            >
              {draftPanel && panelState ? (
                <PanelDetail
                  /*
                   * 这里必须用「草稿 + 服务端只读字段」合并出来的 panel，
                   * 不能直接传服务端的 panelState。
                   *
                   * 之前的 bug：onEdit 写的是 draft，而 PanelDetail 读的是
                   * panelState（服务端快照）。于是输入框的 value 永远停在旧值上，
                   * React 每敲一个字都把它压回去 —— 表现为「画面描述无法编辑」，
                   * 接着校验一直报「还没填画面描述」，也就出不了图。
                   */
                  panel={{
                    ...draftPanel,
                    title: draftPanel.title ?? "",
                    dialogue: draftPanel.dialogue ?? [],
                    dialogueDefaults: draftPanel.dialogueDefaults,
                    unfilled: Boolean(draftPanel.unfilled),
                    persona: draftPanel.persona ?? "",
                    negative: draftPanel.negative ?? "",
                    generated: panelState.generated,
                    bytes: panelState.bytes,
                    mtime: panelState.mtime,
                    mtimeMs: panelState.mtimeMs,
                    image: panelState.image,
                    thumb: panelState.thumb,
                    fixed: panelState.fixed,
                    /* 历史版本是只读的服务端数据，draft 里没有，必须显式带上 */
                    takes: panelState.takes,
                    seed: draftPanel.seed ?? null,
                    /* 生成方式：本格覆盖来自 draft，解析后的生效值来自服务端 */
                    mode: draftPanel.mode ?? null,
                    reference_panel: draftPanel.reference_panel ?? "",
                    denoise: draftPanel.denoise ?? null,
                    resolvedMode: panelState.resolvedMode,
                    resolvedDenoise: panelState.resolvedDenoise,
                    lora_scale: draftPanel.lora_scale ?? null,
                  }}
                  compiled={compiledById.get(panelState.id)}
                  projectDialogueDefaults={draft.dialogueDefaults}
                  index={draft.panels.findIndex((p) => p.id === openPanel)}
                  total={draft.panels.length}
                  persona={persona}
                  /* 真实气泡预览要按「当前组」的 spec/layout 画，所以把视图带下去 */
                  project={project}
                  run={currentRun}
                  characters={draft.characterMode === 'cast-v1' ? draft.characters ?? [] : undefined}
                  onEdit={(patch) => editPanel(panelState.id, patch)}
                  legacyLoraActive={draft.loraPolicy !== 'group-only' && ((draft.characters??[]).some(c=>c.loras?.some(l=>l.enabled!==false)) || (draftPanel.lora_scale!=null && draftPanel.lora_scale!==1))}
                  onSeed={(value) => editPanel(panelState.id, { seed: value })}
                  onSeedRandom={() => {
                    /*
                     * 随机换种子时顺手解除 fixes.json 锁定。
                     * 否则这个按钮看起来是坏的：fixes.json 优先级更高，
                     * 写进 comic.json 的新随机种子根本不生效。
                     */
                    if (panelState.fixed?.seed != null) void clearFix(panelState.id);
                    editPanel(panelState.id, { seed: String(randomSeed()) });
                  }}
                  onClearFix={() => void clearFix(panelState.id)}
                  onAdoptTake={(takeId) => void takeAction("promoteTake", panelState.id, takeId)}
                  onRemoveTake={(takeId) => void takeAction("removeTake", panelState.id, takeId)}
                  onDialogue={(next: Dialogue[]) => editPanel(panelState.id, { dialogue: next })}
                  onPrev={() => {
                    const i = draft.panels.findIndex((p) => p.id === openPanel);
                    if (i > 0) openPanelAt(draft.panels[i - 1].id);
                  }}
                  onNext={() => {
                    const i = draft.panels.findIndex((p) => p.id === openPanel);
                    if (i >= 0 && i < draft.panels.length - 1) openPanelAt(draft.panels[i + 1].id);
                  }}
                  onBack={() => openPanelAt(null)}
                  onRerunOne={() =>
                    // 与概览页那个 ↻ 完全同一个调用：换新种子 + 强制重画，
                    // 旧图由 runner 先归档进 .takes
                    void run("generate", { only: [panelState.id], force: true, reshuffleSeed: true })
                  }
                  busy={Boolean(busy)}
                />
              ) : (
                <PanelOverview
                  characters={draft.characterMode === 'cast-v1' ? draft.characters ?? [] : undefined}
                  panels={panels}
                  compiled={detail.compiled}
                  selected={selectedPanels}
                  onToggle={(id) =>
                    setSelectedPanels((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                    )
                  }
                  onOpen={openPanelAt}
                  onSelectAll={() => setSelectedPanels(draft.panels.map((p) => p.id))}
                  onClearSelection={() => setSelectedPanels([])}
                  runtime={panelRuntime}
                  busy={running || Boolean(busy)}
                  onRerunOne={(id) =>
                    void run("generate", { only: [id], force: true, reshuffleSeed: true })
                  }
                  onAdoptTake={(panelId, takeId) => void takeAction("promoteTake", panelId, takeId)}
                />
              )}
            </div>


            <div
              className="min-h-[200px]"
              role="tabpanel"
              id="tabpanel-pages"
              aria-labelledby="tab-pages"
              hidden={tab !== "pages"}
            >
              <PagesTab
                pages={detail.pages}
                project={project}
                run={currentRun}
                pagesStale={pagesStaleNow}
                staleReason={detail.pagesStaleReason ?? null}
                onCompose={() => void run("compose")}
                composeDisabled={running || !!busy || generatedCount < draft.panels.length}
              />
            </div>

            <div
              className="min-h-[200px]"
              role="tabpanel"
              id="tabpanel-layout"
              aria-labelledby="tab-layout"
              hidden={tab !== "layout"}
            >
              {/*
                排版（2026-11-23）：出图分辨率是按格子反推的，所以版式必须先定。
                以前只能跑 CLI plan-pages，现在这里能改。
              */}
              <ComicLayout project={project} run={currentRun} onApplied={() => void loadDetail()} />
            </div>

            <div
              className="min-h-[200px]"
              role="tabpanel"
              id="tabpanel-contact"
              aria-labelledby="tab-contact"
              hidden={tab !== "contact"}
            >
              <ContactTab thumb={detail.contactSheetThumb} full={detail.contactSheet} onContact={() => void run("contact")} disabled={running || !!busy || !generatedCount} />
            </div>

            <div
              className="min-h-[200px]"
              role="tabpanel"
              id="tabpanel-matrix"
              aria-labelledby="tab-matrix"
              hidden={tab !== "matrix"}
            >
              <ComicMatrix
                columns={[
                  {
                    runId: "",
                    label: "基准",
                    style: baseStats.styleTag,
                    generated: baseStats.generated,
                    total: baseStats.panelCount,
                  },
                  ...detail.runs.map((r) => ({
                    runId: r.id,
                    label: runLabel(r.id, r.createdAt, r.styleTag).name,
                    style: r.styleTag,
                    generated: r.generated,
                    total: r.panelCount,
                  })),
                ]}
                panelIds={draft.panels.map((p) => p.id)}
                cells={detail.matrix ?? []}
                currentRun={currentRun ?? ""}
                onPrepare={step => { setLeftTab(step === 'group' ? 'group' : 'actions'); if (step === 'group') setCreatingRuns(true); }}
                onOpen={(runId, panelId) => {
                  // 跳到那一组的这一格：换视图 + 打开该格（只读对比，不在原地改写）
                  if ((runId || null) !== currentRun) switchView(runId || null);
                  setTab("panels");
                  openPanelAt(panelId);
                }}
              />
            </div>

</div>
</section>
          </>
        )}
    </div>
  );
}

// ---------------------------------------------------------------- 子组件

function JobPanel({ job }: { job: Job }) {
  const tail = job.events.slice(-40);
  return (
    <div className="border-t border-ws-border pt-3">
      <header className="flex flex-wrap items-baseline gap-2">
        <strong>
          作业 {job.action} · {job.project}
        </strong>
        <span className={job.status === "running" ? "text-xs text-ws-warn" : job.status === "succeeded" ? "text-xs text-ws-ok" : "text-xs text-ws-bad"}>
          {job.status === "running"
            ? `进行中 ${job.progress.done}/${job.progress.total || "?"}`
            : job.status === "succeeded"
              ? "完成"
              : job.status === "cancelled"
                ? "已取消"
                : job.status === "cancelling" ? "正在取消，等待远端停止" : job.status === "unknown" ? "执行状态未知" : "失败"}
        </span>
      </header>
      {job.error ? <p className="text-ws-bad">{job.error}</p> : null}
      {job.result ? (
        <p className="text-ws-dim">
          {job.result.generated != null ? `新生成 ${job.result.generated} 格 · 失败 ${job.result.failed ?? 0} 格 · ` : ""}
          {job.result.pages != null ? `${job.result.pages} 页 · ` : ""}
          {job.result.seconds != null ? `${job.result.seconds}s` : ""}
        </p>
      ) : null}
      <pre className="m-0 max-h-[280px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-raised text-ws-text border border-ws-border px-2.5 py-2.5 font-ws-mono text-xs">
        {tail
          .map((e) => {
            const head = e.panelId ? `[${e.index}/${e.total}] ${e.panelId}` : "";
            const phase = PHASE_LABEL[e.phase] ?? e.phase;
            return `${head} ${phase}${e.seconds != null ? ` ${e.seconds}s` : ""} ${e.message ?? e.error ?? ""}`.trim();
          })
          .join("\n")}
      </pre>
      {/*
        这里不再重复放「取消」按钮。
        进度条（ProgressStrip）现在是常驻的、sticky 的，而且**只有它**该承担
        「取消当前作业」这一个动作 —— 同一屏里三个不同叫法的取消按钮
        （取消 / 取消当前作业 / 取消它）会让人不确定它们是不是同一件事。
      */}
    </div>
  );
}
