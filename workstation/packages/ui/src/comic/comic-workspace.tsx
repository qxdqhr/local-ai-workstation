"use client";

import { api } from '../api';
import { Link } from '../shell';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComicSpec, ValidationReport } from '@ws/core/comic';
import { randomSeed } from "./comic-fields.tsx";
import type { Dialogue } from "./comic-fields.tsx";
import ComicActions from "./comic-actions.tsx";
import { PanelDetail, PanelOverview } from "./comic-panels.tsx";
import type { CompiledState, PanelState } from "./comic-panels.tsx";
import { ContactTab, PagesTab } from "./comic-pages.tsx";
import type { PageState } from "./comic-pages.tsx";
import { CreateRunsForm, ViewSwitcher, runLabel } from "./comic-runs.tsx";
import type { RunSummary } from "./comic-runs.tsx";
import ProgressStrip from "./comic-progress.tsx";
import ValidationPanel from './comic-validate.tsx';
import ComicMatrix from './comic-matrix.tsx';
import ComicQueue from './comic-queue.tsx';
import { composeFingerprint } from './compose-fingerprint.ts';
import { sameView } from './view-match.ts';

// ---------------------------------------------------------------- 接口类型

interface PackageOption {
  characters: string[];
  styles: string[];
  /** 风格 tag -> 风格串原文。界面用它做保存前的实时预览 */
  styleStrings: Record<string, string>;
  negatives: string[];
  canvas: { width: number; height: number };
  sampling: { steps: number; cfg: number; sampler_name: string; scheduler: string };
  persona: { positive: string; negative: string; source: string };
  lora: {
    available: { name: string; label?: string; kind?: string; trigger?: string; note?: string }[];
    active: { name: string; strength_model: number; strength_clip: number }[];
  };
}

interface JobEvent {
  at: string;
  phase: string;
  panelId?: string;
  index?: number;
  total?: number;
  message?: string;
  seconds?: number;
  error?: string;
}

interface Job {
  id: string;
  project: string;
  /** 这一次作业实际作用的那一份 spec（基准目录，或某一组自己的目录）。
   *  用来判断作业属不属于当前视图 —— 各分组的格 id 是同名的，不能只看 id。 */
  specPath: string;
  action: string;
  status: "running" | "succeeded" | "failed" | "cancelled";
  progress: { done: number; total: number };
  events: JobEvent[];
  error?: string;
  result?: {
    generated?: number;
    failed?: number;
    seconds?: number;
    pages?: number;
    failedPanels?: { panel: string; error?: string }[];
  };
}

interface DriftPanel {
  panel: string;
  seed: string;
  hairPct: number;
  hue: number | null;
  concentration: number;
}

interface DriftReport {
  panels: DriftPanel[];
  compared: string[];
  hairHueCircularSd: number | null;
  concentration: number | null;
  distinctSeeds: number;
  verdict: string;
  thresholdDeg: number;
}

interface Detail {
  project: string;
  /** 当前视图：run=null 表示基准项目 */
  view: { project: string; run: string | null; label: string; dir: string };
  runs: RunView[];
  /** 跨组矩阵：每格在每组里的图（只含有图的）。空串 runId = 基准 */
  matrix?: { panelId: string; runId: string; image: string; thumb: string; mtimeMs: number }[];
  /** 基准确认用的封面（基准不在 runs 里，服务端单独给） */
  baseCover?: { image: string; thumb: string } | null;
  /** 基准项目的真实计数，独立于 ?run=。界面用它渲染「基准」那张卡。 */
  base?: {
    title: string;
    styleTag: string;
    panelCount: number;
    generated: number;
    /** 出过图的具体格 id —— 待办队列说「还差哪几格」靠它 */
    generatedIds?: string[];
    composed: number;
  } | null;
  spec: ComicSpec;
  /** 落版参数（layout.json）。只被「保存后要不要自动拼页」的指纹用 */
  layout?: unknown;
  validation: ValidationReport;
  compiled: CompiledState[];
  options: PackageOption;
  panels: PanelState[];
  pages: PageState[];
  /**
   * 成品页是否过期 —— **服务端算的**，界面不要自己比 mtime。
   * kind="panels" 是分格图更新过（重跑）；kind="spec" 是 comic.json 改过
   * （对白框位置/大小、页标题、分页），后者只影响拼页，不碰分格图。
   */
  pagesStale?: boolean;
  pagesStaleReason?: string | null;
  pagesStaleKind?: "panels" | "spec" | null;
  contactSheet: string | null;
  contactSheetThumb: string | null;
  env: { comfyOnline: boolean };
  runningJob: Job | null;
}

type RunView = RunSummary;

type Tab = "panels" | "pages" | "contact" | "matrix";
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
  const [detail, setDetail] = useState<Detail | null>(null);
  const [draft, setDraft] = useState<ComicSpec | null>(null);
  const [dirty, setDirty] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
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
    const t = new URLSearchParams(window.location.search).get("tab");
    return t === "pages" || t === "contact" || t === "matrix" ? t : "panels";
  });

  /** 切 tab 并同步进 URL（用 replaceState：tab 之间移动不该堆历史）。 */
  function setTab(next: Tab) {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "panels") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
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
    const order: Tab[] = ["panels", "pages", "contact", "matrix"];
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
  const jobRef = useRef<Job | null>(null);
  jobRef.current = job;
  const jobId = job?.id;
  const jobStatus = job?.status;

  // 从 URL 读当前视图。用 replaceState 而不是 router.push：
  // 切组是「同一个工作台换个数据源」，不该往历史栈里塞一堆条目。
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const run = params.get("run");
    setCurrentRun(run && run.trim() ? run : null);
    /*
     * `?panel=p03` 直接打开某一格的详细编辑。
     * 有了它就能把「这一格」发给未来的自己（或写进笔记），
     * 也省掉「进去 → 找到格子 → 点进去」这三步。
     */
    const panel = params.get("panel");
    if (panel && panel.trim()) {
      // 交给「进项目」那个 effect 在数据到位后落点，避免被它的 reset 冲掉
      pendingDeepLink.current = panel.trim();
    }
  }, []);

  /** 带着当前视图的查询串，所有接口调用都拼这个。 */
  const runQuery = currentRun ? `?run=${encodeURIComponent(currentRun)}` : "";

  // ------------------------------------------------------------ 读数据

  const loadDetail = useCallback(async () => {
    const res = await fetch(api(`/comic/${encodeURIComponent(project)}/detail${runQuery}`), {
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "读取项目失败");
    const next = data as Detail;
    setDetail(next);
    // 本地正有一个在跑的作业时，别用 detail 里的旧快照盖掉它 —— 进度归 SSE 管
    if (jobRef.current?.status !== "running") setJob(next.runningJob ?? null);
    return next;
  }, [project, runQuery]);

  // 进项目 / 切组
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadDetail();
        if (cancelled) return;
        setDraft(structuredClone(next.spec));
        setDirty(false);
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
        setNotice("");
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
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const pull = async () => {
      /*
       * 关键：dirty 必须在**发请求之前**读一次并记下来。
       *
       * 早先是在 await 之后才读 dirtyRef.current —— 那么「请求在飞的时候用户敲了一个字」
       * 就不在判断里，回来后旧的服务端快照会把刚敲的字覆盖掉，而且毫无提示。
       * 这是 critique 的 P0-2。
       *
       * 现在两头都要干净：请求开始时干净、返回时仍然干净，才允许用服务端快照替换草稿。
       */
      const cleanAtRequest = !dirtyRef.current && !savingRef.current;
      try {
        const next = await loadDetail();
        if (stop || !cleanAtRequest) return;
        if (dirtyRef.current || savingRef.current) return; // 期间被编辑过 → 丢弃这次快照
        if (next.spec) {
          setDraft((prev) =>
            prev && JSON.stringify(prev) === JSON.stringify(next.spec) ? prev : structuredClone(next.spec),
          );
        }
      } catch {
        /* 轮询失败不打扰用户 */
      }
      if (!stop) timer = setTimeout(pull, jobStatus === "running" ? 1500 : 5000);
    };
    timer = setTimeout(pull, jobStatus === "running" ? 1500 : 5000);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [loadDetail, jobStatus]);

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
  async function saveFromButton(): Promise<void> {
    const before = composeFingerprint(detail?.spec, detail?.layout);
    const hadPages = Boolean(detail?.pages.some((page) => page.image));
    const ok = await save();
    if (!ok) return;
    const after = composeFingerprint(draft, detail?.layout);
    if (!hadPages || before === after) return;
    if (jobStatus === "running") {
      // 作业在跑时 jobs 接口会 409。不要把它变成一个红色报错 ——
      // 对白已经存下来了，只提醒用户作业结束后补一次拼页。
      setNotice("对白已保存。有作业正在跑，等它结束再点一次「拼页」，成品才会跟上。");
      return;
    }
    await run("compose");
  }

  /**
   * 保存。**返回是否成功** —— 调用方必须看这个返回值。
   *
   * critique 第二轮抓到的问题：原来它在 catch 里只 setError 就正常返回，
   * 而 run() 是「await save() 然后直接提交作业」。于是保存失败时用户会同时看到
   * 「保存失败」和一个已经跑起来的作业 —— 而那个作业用的是**磁盘上的旧 spec**，
   * 正好是「作业前自动保存」想避免的事，只是反了过来。
   */
  async function save(): Promise<boolean> {
    if (!draft) return false;
    setBusy("save");
    setError("");
    savingRef.current = true;
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "保存失败");
      setDirty(false);
      setNotice(`已保存 ${new Date().toLocaleTimeString()}`);
      await loadDetail();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      savingRef.current = false;
      setBusy("");
    }
  }

  /**
   * 提交一个作业。未保存的编辑会先落盘 ——
   * 否则「改了描述就点生成」出的还是旧提示词。
   */
  async function run(action: string, extra: Record<string, unknown> = {}) {
    setError("");
    setNotice("");
    try {
      if (dirty) {
        setBusy("save");
        // 保存失败就**不要**提交作业：否则作业跑的是磁盘上的旧 spec，
        // 而用户以为用的是自己刚改的内容。
        const ok = await save();
        if (!ok) {
          setNotice("");
          return;
        }
      }
      setBusy(action);
      const res = await fetch(api("/comic/jobs"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 带上 run，作业才会落在这一组自己的目录里
        body: JSON.stringify({ project, run: currentRun, action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `${action} 失败`);
      // 拼页/联络表会覆盖图片文件，成功后就切到对应 tab 让人直接看到结果
      if (action === "compose") setTab("pages");
      if (action === "contact") setTab("contact");
      if (data.job) setJob(data.job as Job);
      if (data.validation) setDetail((prev) => (prev ? { ...prev, validation: data.validation } : prev));
      if (data.drift) setDrift(data.drift as DriftReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }

  async function cancel() {
    if (!job) return;
    await fetch(api(`/comic/jobs/${job.id}`), { method: "DELETE" });
  }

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
  useEffect(() => {
    if (!jobId || jobStatus !== "running") return;
    let stop = false;
    const source = new EventSource(api(`/comic/jobs/${jobId}/stream`));
    source.addEventListener("job", (event) => {
      const next = JSON.parse((event as MessageEvent).data) as Job;
      if (!stop) setJob(next);
    });
    source.addEventListener("end", () => {
      source.close();
      if (!stop) void loadDetail();
    });
    source.onerror = () => {
      source.close();
      if (stop) return;
      void (async () => {
        const res = await fetch(api(`/comic/jobs/${jobId}`), { cache: "no-store" });
        if (res.ok) setJob((await res.json()).job as Job);
      })();
    };
    return () => {
      stop = true;
      source.close();
    };
  }, [jobId, jobStatus, loadDetail]);

  // ------------------------------------------------------------ 编辑

  function editPanel(panelId: string, patch: Partial<PanelState>) {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      const target = next.panels.find((p) => p.id === panelId);
      if (!target) return prev;
      if (patch.scene !== undefined) {
        target.scene = patch.scene;
        if (patch.scene.trim()) target.unfilled = false;
      }
      if (patch.title !== undefined) target.title = patch.title;
      if (patch.dialogue !== undefined) target.dialogue = patch.dialogue;
      if (patch.persona !== undefined) {
        // 空串 = 不留覆盖，回到词库默认人设
        target.persona = patch.persona.trim() ? patch.persona : undefined;
      }
      if (patch.negative !== undefined) {
        target.negative = patch.negative.trim() ? patch.negative : undefined;
      }
      if (patch.seed !== undefined) {
        target.seed = patch.seed === null || patch.seed === "" ? undefined : patch.seed;
      }
      return next;
    });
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

  /*
   * 角色设定图的登记表单。refPath 是本机路径 —— 不走 multipart 上传，
   * 因为这是本地桌面工具（启动器本来就读本机路径），
   * 少一层上传界面，也不会把大图塞进请求体。
   */
  /*
   * 设定图走浏览器文件选择。
   *
   * 不能用「本机路径输入框」：浏览器出于安全**不会**给出 file 输入的完整路径
   * （value 是 fakepath），所以界面这边只能拿到文件本身，必须走 multipart。
   * keep 一份 previewUrl 是本地 objectURL，只用于登记前的预览。
   */
  const [refFile, setRefFile] = useState<File | null>(null);
  const [refPreview, setRefPreview] = useState("");
  const [refId, setRefId] = useState("");
  const [refMsg, setRefMsg] = useState("");

  /** 由文件名推导引用名（与服务端同一套规则，让界面能预告最终名字） */
  function deriveRefId(filename: string): string {
    const stem = filename.replace(/\.[^.]+$/, "");
    const cleaned = stem
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32);
    return cleaned || "ref";
  }

  /** 选中文件：校验类型/大小，生成预览，并预告引用名 */
  function pickRefFile(f: File | null) {
    setRefMsg("");
    if (refPreview) URL.revokeObjectURL(refPreview);
    if (!f) {
      setRefFile(null);
      setRefPreview("");
      return;
    }
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) {
      setRefFile(null);
      setRefPreview("");
      setRefMsg(`不支持的类型 ${f.type || "（未知）"}，只接受 PNG / JPEG / WebP`);
      return;
    }
    if (f.size > 32 * 1024 * 1024) {
      setRefFile(null);
      setRefPreview("");
      setRefMsg(`文件 ${(f.size / 1024 / 1024).toFixed(1)} MB 超过 32 MB 上限`);
      return;
    }
    setRefFile(f);
    setRefPreview(URL.createObjectURL(f));
    setRefId((prev) => prev || deriveRefId(f.name));
  }

  /** 登记一张设定图：把文件传给服务端，它拷进项目 references/ 并写进 spec */
  async function addReference() {
    if (!refFile) return;
    setRefMsg("");
    try {
      const fd = new FormData();
      fd.append("image", refFile);
      if (refId.trim()) fd.append("id", refId.trim());
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/reference`), {
        method: "POST",
        body: fd, // 不要手写 Content-Type，浏览器要自己带 boundary
      });
      const data = (await res.json()) as {
        error?: string;
        reference?: { id: string };
        staged?: boolean;
        stageError?: string;
      };
      if (!res.ok) {
        setRefMsg(data.error ?? `登记失败（HTTP ${res.status}）`);
        return;
      }
      if (refPreview) URL.revokeObjectURL(refPreview);
      setRefFile(null);
      setRefPreview("");
      setRefId("");
      setRefMsg(
        data.staged
          ? `已登记 ${data.reference?.id}，并已推送到 ComfyUI，现在就能当参考用`
          : // 不谎报成功：项目内登记好了，但 ComfyUI 没收到，
            // 出图时会走 runner 的上传兜底，这里如实说明
            `已登记 ${data.reference?.id}。但推送到 ComfyUI 失败（${
              data.stageError ?? "未知原因"
            }），出图时会再试；若持续失败请检查 ComfyUI 是否在运行`,
      );
      await loadDetail();
    } catch (e) {
      setRefMsg(e instanceof Error ? e.message : String(e));
    }
  }

  /**
   * 设置某一页的统一参考。
   * 写进 draft.pages[].reference —— 与 spec 一起保存，所以不会丢。
   */
  function setPageRef(pageNo: number, value: string) {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            pages: (prev.pages ?? []).map((x) =>
              x.page === pageNo ? { ...x, reference: value || undefined } : x,
            ),
          }
        : prev,
    );
    setDirty(true);
  }

  /** 移除设定图（项目内的那份图片也删掉） */
  async function removeReference(id: string) {
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/reference?id=${encodeURIComponent(id)}`),
        { method: "DELETE" },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setRefMsg(data.error ?? `移除失败（HTTP ${res.status}）`);
        return;
      }
      setRefMsg(`已移除 ${id}`);
      await loadDetail();
    } catch (e) {
      setRefMsg(e instanceof Error ? e.message : String(e));
    }
  }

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
    const url = new URL(window.location.href);
    if (panelId) url.searchParams.set("panel", panelId);
    else url.searchParams.delete("panel");
    window.history.replaceState(null, "", url);
  }

  function switchView(run: string | null) {
    if (run === currentRun) return;
    if (dirty && !window.confirm("当前有未保存的编辑。切换分组会丢弃它们，继续？")) return;
    const url = new URL(window.location.href);
    if (run) url.searchParams.set("run", run);
    else url.searchParams.delete("run");
    // 换组时退到概览：panel 是上一组的格子，留着会指到一个不属于这一组的 id
    url.searchParams.delete("panel");
    window.history.pushState(null, "", url);
    // 主动清掉脏标记：确认过要丢弃了，否则新视图的首次拉取会被 dirtyRef 挡住
    setDirty(false);
    dirtyRef.current = false;
    setOpenPanel(null);
    setCurrentRun(run);
  }

  // 浏览器后退/前进时同步回 URL 里的视图（配合上面的 pushState）
  useEffect(() => {
    const onPop = () => {
      const run = new URLSearchParams(window.location.search).get("run");
      /*
       * 后退也要问一句。
       *
       * 这是 critique 第二轮抓到的漏洞：switchView 会弹确认，但**后退键不会** ——
       * 你可以在确认框里选「取消」，然后按后退，草稿被无声丢掉。
       * beforeunload 对同文档的 history 跳转不生效，所以这里必须自己拦。
       *
       * 用户拒绝时把 URL 推回去（否则地址栏和界面状态会不一致）。
       */
      if (dirtyRef.current && !window.confirm("当前有未保存的编辑。后退会丢弃它们，继续？")) {
        const back = new URL(window.location.href);
        const wanted = new URLSearchParams(window.location.search).get("run");
        if (currentRunRef.current) back.searchParams.set("run", currentRunRef.current);
        else back.searchParams.delete("run");
        if (wanted !== currentRunRef.current) window.history.pushState(null, "", back);
        return;
      }
      setDirty(false);
      dirtyRef.current = false;
      setCurrentRun(run && run.trim() ? run : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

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

  /** 全篇人设框显示的是「当前真正生效的文本」：spec 有就用 spec，否则用词库默认。 */
  const personaPositive = draft?.persona?.trim() ? (draft.persona ?? "") : (persona?.positive ?? "");
  const personaNegative = draft?.negative?.trim() ? (draft.negative ?? "") : (persona?.negative ?? "");
  const positiveOverridden = Boolean(draft?.persona?.trim());
  const negativeOverridden = Boolean(draft?.negative?.trim());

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
  /** 左栏子 tab 的键盘漫游（左右方向键），与右栏 onTabKeyDown 同一套做法 */
  function onLeftTabKeyDown(e: React.KeyboardEvent) {
    const keys = LEFT_TABS.map((t) => t.key);
    const i = keys.indexOf(leftTab);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % keys.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + keys.length) % keys.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = keys.length - 1;
    else return;
    e.preventDefault();
    const k = keys[next];
    setLeftTab(k);
    leftTabRefs.current[k]?.focus();
  }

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
  const LEFT_TABS: { key: LeftTab; label: string }[] = [
    { key: "group", label: "风格分组" },
    { key: "settings", label: "项目设定" },
    { key: "lora", label: "LoRA" },
    { key: "persona", label: "人设提示词" },
    { key: "actions", label: "操作" },
  ];
  const TABS: { key: Tab; label: string; count: string; srCount: string }[] = [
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

  return (
    <div className="comic-shell">
      {/*
        公共头部：项目名 / 变体组标记 / 角色·风格·采样参数 / 返回链接。
        两栏共用一条标题行，不放进任何一栏 —— 放进右栏会让它在左栏之上不成立，
        放进左栏又会被左栏自己的滚动带走。
      */}
      <header className="comic-head">
        <div>
          <h1>
            {detail?.spec.title ?? project}
            {currentRun ? <span className="pill wait spaced">变体组</span> : null}
          </h1>
          {/*
            头部在数据回来之前就要显示（它是两栏的公共标题行），
            所以这里全部用可选链 —— 参数那行读不到就先不显示。
          */}
          {detail ? (
            <p className="muted">
              {project}
              {currentRun ? ` / ${currentRun}` : "（基准）"} · 角色 {detail.spec.character_tag} · 风格{" "}
              {detail.spec.style_tag} · {detail.options.canvas.width}×{detail.options.canvas.height} ·{" "}
              {detail.options.sampling.steps} 步 / cfg {detail.options.sampling.cfg} ·{" "}
              {detail.options.sampling.sampler_name}
            </p>
          ) : (
            <p className="muted">{project}</p>
          )}
        </div>
        <span className="row">
          <Link href="/comic">← 漫画列表</Link>
          <Link href="/">首页</Link>
        </span>
      </header>

      {/* aria-live：屏幕阅读器要能听到通知与错误，否则这些反馈对它们完全静默 */}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="muted" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}
        {!detail || !draft ? (
          <section className="comic-main">
            <p className="muted">{error ? error : "读取项目…"}</p>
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
            <div className="ws-left">
            {/*
              左栏内部横向 tab。
              操作条与待办队列在 tab **上方**常驻 —— 前者是最常用的动作（出图/拼页），
              后者回答「现在还缺哪几组」。它们不该为了切换子 tab 而消失。
              下面四块里，前三块是**原有块**，只各套了一层 tabpanel 外壳，没有复制 DOM。
              操作条原来是左栏最底部的一块，要滚到底才够得着，现在提到最上面。
            */}
            {/*
              操作条与设置面板由 ComicActions 一并渲染（它返回的是
              「常驻条 + 面板」两段的 fragment），整体放在「操作」子 tab 里。
              这里**不能再渲染一份** —— 那会让同一个动作出现两个按钮。
            */}

{/*
              待办队列：还差哪几格要出图，一屏说完。
              放在最顶上 —— 它回答的是「现在该动哪一组」，
              是每次回到这个页面第一个要决定的事（critique 方向）。
            */}
            <ComicQueue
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
            />

            {/* 子 tab 栏。键盘左右键可切换 —— 见 onLeftTabKeyDown */}
            <div className="tabs left-tabs" role="tablist" aria-label="左栏分区" onKeyDown={onLeftTabKeyDown}>
              {LEFT_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={"lefttab-" + t.key}
                  aria-selected={leftTab === t.key}
                  aria-controls={"leftpanel-" + t.key}
                  tabIndex={leftTab === t.key ? 0 : -1}
                  className={leftTab === t.key ? "active" : ""}
                  onClick={() => setLeftTab(t.key)}
                  ref={(el) => { leftTabRefs.current[t.key] = el; }}
                >
                  {t.label}
                  {t.key === "lora" && (draft.loras?.length ?? 0) > 0 ? (
                    <span className="lora-tabcount">{draft.loras!.length}</span>
                  ) : null}
                </button>
              ))}
            </div>

            <div
              className="tab-body left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "group"}
              aria-labelledby={"lefttab-" + "group"}
              hidden={leftTab !== "group"}
            >
<div className="view-block">
                <div className="row between baseline">
                  <strong>风格分组</strong>
                  <span className="row">
                    <button onClick={() => setCreatingRuns((v) => !v)}>{creatingRuns ? "收起" : "＋ 按风格建组"}</button>
                    <span className="muted">
                      共 {detail.runs.length} 组 · 各组图/成品/导出互相隔离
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
                {creatingRuns ? (
                  <CreateRunsForm
                    project={project}
                    styles={detail.options.styles}
                    onCreated={(ids) => void afterCreateRuns(ids)}
                    onClose={() => setCreatingRuns(false)}
                  />
                ) : null}
                {currentRun ? (
                  <div className="row">
                    {/*
                      两步内联确认，与「删历史版本」用同一套模式。
                      原先是 window.confirm —— 阻塞、样式不属于这个界面、
                      而且同一个页面里破坏性操作有三种不同写法。
                    */}
                    {confirmDeleteRun ? (
                      <>
                        <button
                          className="danger"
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
                        <span className="muted">
                          这一组的分格图、成品页、导出会一起删除，无法恢复。
                        </span>
                      </>
                    ) : (
                      <>
                        <button
                          className="danger"
                          disabled={Boolean(busy)}
                          onClick={() => setConfirmDeleteRun(true)}
                        >
                          删除这一组
                        </button>
                        <span className="muted">整组删掉：它的分格图、成品页、导出都会一起删除。</span>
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
              className="tab-body left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "settings"}
              aria-labelledby={"lefttab-" + "settings"}
              hidden={leftTab !== "settings"}
            >
<div className="card settings-block" id="block-settings">
                <header>
                  {/* 标题本身是折叠开关：整行可点，命中区域够大 */}
                  {/*
                    不再是折叠开关：这一块现在自己就是一个子 tab，
                    「进去就该看到内容」，折起来没有意义。
                    留着按钮会变成点了没反应的死控件。
                  */}
                  <strong>项目设定</strong>
                  <span className="muted">
                    改角色/风格会改变<strong>还没出图</strong>的格的提示词；已经出好的图不会自动重画
                  </span>
                </header>

                <div id="block-settings-body" className="block-body">
                <div className="two">
                  <label>
                    标题（只影响界面显示）
                    <input
                      value={draft.title ?? ""}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, title: e.target.value } : prev));
                        setDirty(true);
                      }}
                    />
                  </label>
                  <label>
                    负向 tag（词库预设；全篇负向框留空时生效）
                    <select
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
                  </label>
                </div>

                <div className="two">
                  <label>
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
                  </label>
                  <label>
                    风格 tag
                    <select
                      value={draft.style_tag}
                      onChange={(e) => {
                        setDraft((prev) => (prev ? { ...prev, style_tag: e.target.value } : prev));
                        setDirty(true);
                      }}
                    >
                      {detail.options.styles.map((s) => (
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
                <p className="muted style-string">
                  当前风格串（<strong>编辑态</strong>，切换即变）：
                  <code>{detail.options.styleStrings[draft.style_tag] ?? "（这个词库里没有）"}</code>
                </p>
                <p className="muted">
                  注意：这里只是预览。真正的提示词要<strong>保存之后</strong>才会更新，
                  已出图的格也不会自动重画。
                </p>

                {/*
                  生成方式。默认 t2i —— 与接图生图之前的行为完全一致。
                  图生图不是「另一种出图质量」，而是**换 latent 来源**：
                  以某张已出的图为起点重画，靠 denoise 决定改多少。
                  所以它天然是逐格的（「拿 p01 当参考」），这里只给全篇默认，
                  单格覆盖在每一格的详情里。
                */}
                <div className="two">
                  <label>
                    生成方式
                    <select
                      value={draft.generation?.mode ?? "t2i"}
                      onChange={(e) => {
                        const mode = e.target.value as "t2i" | "img2img";
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                generation: {
                                  ...prev.generation,
                                  mode,
                                  // 从 t2i 切到 img2img 时落一个起点值，免得留空
                                  denoise: prev.generation?.denoise ?? 0.55,
                                },
                              }
                            : prev,
                        );
                        setDirty(true);
                      }}
                    >
                      <option value="t2i">文生图（默认）</option>
                      <option value="img2img">图生图（参考已有图重画）</option>
                    </select>
                  </label>

                  {(draft.generation?.mode ?? "t2i") === "img2img" ? (
                    <label>
                      改动幅度 denoise
                      <span className="row denoise-row">
                        <input
                          type="range"
                          min={0.1}
                          max={0.9}
                          step={0.05}
                          value={draft.generation?.denoise ?? 0.55}
                          onChange={(e) => {
                            const denoise = Number(e.target.value);
                            setDraft((prev) =>
                              prev ? { ...prev, generation: { ...prev.generation, denoise } } : prev,
                            );
                            setDirty(true);
                          }}
                        />
                        <code>{(draft.generation?.denoise ?? 0.55).toFixed(2)}</code>
                      </span>
                    </label>
                  ) : (
                    <p className="muted">
                      逐格出图，靠种子与提示词控制。要「以某张图为基础重画」再切到图生图。
                    </p>
                  )}
                </div>

                {(draft.generation?.mode ?? "t2i") === "img2img" ? (
                  <p className="muted">
                    <strong>低</strong>（约 0.3）＝ 基本保留原图，会连瑕疵一起继承；
                    <strong>高</strong>（约 0.8）＝ 趋近文生图，参考的作用接近消失。
                    参考图默认取<strong>这一格自己已有的图</strong>（等于「把这张重画一遍」）；
                    想让某格锚定另一格（例如 p02 参考 p01 保持连贯），在该格详情里指定。
                    还没有图的格必须先出一次图，否则图生图无处可依。
                  </p>
                ) : null}

                {/*
                  角色设定图。存在的理由：img2img 默认只能参考「项目里已出图的格」，
                  于是新项目第一格无处可参考、全篇也没法锚同一张脸。
                  登记后参考值写 "ref:<id>"，第一格也能图生图。
                */}
                <fieldset className="ref-box">
                  <legend>角色设定图（可复用参考）</legend>
                  <p className="muted">
                    把外部图片（立绘、设定图、手绘草图）登记进项目，就能在
                    <strong>图生图</strong>里当参考 —— 包括<strong>第一格</strong>，
                    以及全篇锚定同一张脸。
                  </p>

                  {(draft.references ?? []).length ? (
                    <ul className="ref-list">
                      {(draft.references ?? []).map((r) => (
                        <li key={r.id}>
                          <code>ref:{r.id}</code>
                          <span>{r.label || r.id}</span>
                          <span className="muted">{r.file}</span>
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void removeReference(r.id)}
                            title={`从项目里移除设定图 ${r.id}（项目内的那份图片也删掉）`}
                          >
                            移除
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">还没有登记设定图。</p>
                  )}

                  <div className="two">
                    <label>
                      选择图片
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => pickRefFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    <label>
                      引用名
                      <input
                        value={refId}
                        onChange={(e) => setRefId(e.target.value)}
                        placeholder="saki（选中图片后自动填）"
                        spellCheck={false}
                      />
                    </label>
                  </div>
                  {/*
                    两个条件都写上，而不是只判 refFile。
                    refPreview 只在 pickRefFile 成功时与 refFile 一起设置，
                    所以实际上二者同生共死；但把不变量写在条件里，
                    「src 不会是空」这件事就是代码里看得到的，而不是靠推理 ——
                    检测器的 broken-image 规则正是盯这一点。
                  */}
                  {refFile && refPreview ? (
                    <div className="ref-picked">
                      {/*
                        本地 objectURL 预览。这里用原生图片标签而不是 next/image：
                        这个地址是 blob: 临时对象，next/image 的优化器拿不到它；
                        图就在本机内存里，也没有 LCP/带宽问题。
                        （注释里不要写出标签字面量 —— 检测器的 broken-image 规则
                        是拿正则扫原文的，不排除注释，会被这段文字误伤。）
                      */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={refPreview} alt={`待登记的设定图 ${refFile.name}`} />
                      <span className="muted">
                        {refFile.name} · {(refFile.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  ) : null}
                  <div className="row">
                    <button
                      type="button"
                      disabled={Boolean(busy) || !refFile}
                      onClick={() => void addReference()}
                    >
                      登记这张设定图
                    </button>
                    {refMsg ? <span className="muted">{refMsg}</span> : null}
                  </div>
                </fieldset>

                {draft.style_tag === "comic_page" ? (
                  <p className="warn-line">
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
                <div className="card">
                  <header>
                    <strong>这个项目带着旧版遗留</strong>
                    <span className="pill wait">建议清理</span>
                  </header>
                  <p className="muted">
                    旧版新建项目时会把全篇种子抄进每一格（{seedCleanupPanels.join("、")}），
                    导致「留空 = 继承全篇」失效：改全篇种子带不动它们，而且同种子 + 同提示词会出一样的图。
                    清理后这些格改为继承全篇种子；要让每格拿到不同种子，用操作区的「重跑 / 换种子」。
                  </p>
                  <button className="primary" disabled={Boolean(busy)} onClick={() => void cleanupSeeds()}>
                    清理各格重复的种子
                  </button>
                </div>
              ) : null}
            </div>
            <div
              className="tab-body left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "lora"}
              aria-labelledby={"lefttab-" + "lora"}
              hidden={leftTab !== "lora"}
            >
              <div className="card settings-block">
                <header>
                  <strong>LoRA</strong>
                  <span className="muted">
                    可同时勾多条，按勾选顺序叠加。保存后才会进下一次出图
                  </span>
                </header>
                <div className="block-body">
                  {(draft.loras?.length ?? 0) > 0 ? (
                    <p className="muted">
                      当前 {draft.loras!.length} 条：
                      {draft.loras!
                        .map((l) => {
                          const label =
                            detail.options.lora.available.find((o) => o.name === l.name)?.label || l.name;
                          return `${label} ${l.strength_model.toFixed(2)}`;
                        })
                        .join("、")}
                    </p>
                  ) : (
                    <p className="muted">当前没有挂任何 LoRA，出图只用底模和提示词。</p>
                  )}
                  {detail.options.lora.available.length === 0 ? (
                    <p className="muted">
                      词库里还没有声明可选的 LoRA。把 <code>.safetensors</code> 放进{" "}
                      <code>models/comfyui/loras/</code> 后，在{" "}
                      <code>scripts/comic/promptlib.json</code> 的{" "}
                      <code>lora.available</code> 里登记文件名即可出现在这里。
                    </p>
                  ) : (
                    (["style", "character", "other"] as const).map((kind) => {
                      const title = kind === "style" ? "画风" : kind === "character" ? "角色" : "其他";
                      const items = detail.options.lora.available.filter((opt) =>
                        kind === "other" ? opt.kind !== "style" && opt.kind !== "character" : opt.kind === kind,
                      );
                      if (items.length === 0) return null;
                      return (
                        <div key={kind} className="lora-group">
                          <strong>{title}</strong>
                          {items.map((opt) => {
                            const on = (draft.loras ?? []).find((l) => l.name === opt.name);
                            return (
                              <div key={opt.name} className="lora-row">
                                <label className="lora-on">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(on)}
                                    onChange={(e) => {
                                      const cur = draft.loras ?? [];
                                      const next = e.target.checked
                                        ? [...cur, { name: opt.name, strength_model: 0.8, strength_clip: 0.8 }]
                                        : cur.filter((l) => l.name !== opt.name);
                                      setDraft((prev) => (prev ? { ...prev, loras: next } : prev));
                                      setDirty(true);
                                    }}
                                  />
                                  <span>{opt.label || opt.name}</span>
                                </label>
                                {on ? (
                                  <span className="row lora-strength">
                                    <input
                                      type="range"
                                      min={0}
                                      max={1.2}
                                      step={0.05}
                                      aria-label={`${opt.label || opt.name} 强度`}
                                      value={on.strength_model}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        const cur = draft.loras ?? [];
                                        setDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                loras: cur.map((l) =>
                                                  l.name === opt.name
                                                    ? { ...l, strength_model: v, strength_clip: v }
                                                    : l,
                                                ),
                                              }
                                            : prev,
                                        );
                                        setDirty(true);
                                      }}
                                    />
                                    <code>{on.strength_model.toFixed(2)}</code>
                                  </span>
                                ) : null}
                                {opt.trigger ? (
                                  <span className="muted lora-trigger">
                                    触发词 <code>{opt.trigger}</code>（自动加进人设段最前面）
                                  </span>
                                ) : null}
                                {opt.note ? <span className="muted lora-note">{opt.note}</span> : null}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })
                  )}
                  <p className="muted">
                    逐格只有<strong>强度缩放</strong>，不能逐格换 LoRA。单格缩放在该格详情里。
                  </p>
                </div>
              </div>
            </div>
            <div
              className="tab-body left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "persona"}
              aria-labelledby={"lefttab-" + "persona"}
              hidden={leftTab !== "persona"}
            >
<div className="card prompt-block" id="block-persona">
                <header>
<strong>人设提示词（全篇）</strong>
                  <span className="muted">
                    每一格都会把它拼在最前面，后面才接这一格的剧情段和风格段
                  </span>
                </header>

                <div id="block-persona-body" className="block-body">
                <p className="muted">
                  拼装规则：<code>人设段 + 剧情段 + 风格段</code>。人设段就是下面这个框，
                  剧情段在每格的「画面/剧情」里改 —— <strong>出图的差异全部来自剧情段</strong>。
                  默认人设取自 <code>promptlib.json</code> 的 <code>_persona</code>
                  （即 ComfyUI <code>基本图片生成.json</code> 两个 CLIPTextEncode 节点的内容）。
                </p>

                <label>
                  全篇人设段{" "}
                  {positiveOverridden ? (
                    <span className="pill wait">已覆盖默认</span>
                  ) : (
                    <span className="pill off">用词库默认</span>
                  )}
                  <textarea
                    rows={5}
                    value={personaPositive}
                    onChange={(e) => {
                      setDraft((prev) => (prev ? { ...prev, persona: e.target.value } : prev));
                      setDirty(true);
                    }}
                    placeholder="留空即用词库默认"
                  />
                </label>

                <label>
                  全篇负向提示词{" "}
                  {negativeOverridden ? (
                    <span className="pill wait">已覆盖默认</span>
                  ) : (
                    <span className="pill off">用词库默认</span>
                  )}
                  <textarea
                    rows={3}
                    value={personaNegative}
                    onChange={(e) => {
                      setDraft((prev) => (prev ? { ...prev, negative: e.target.value } : prev));
                      setDirty(true);
                    }}
                    placeholder="留空即用词库默认"
                  />
                </label>

                <div className="row">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => (prev ? { ...prev, persona: undefined, negative: undefined } : prev));
                      setDirty(true);
                    }}
                    disabled={!positiveOverridden && !negativeOverridden}
                  >
                    恢复成词库默认
                  </button>
                  <button
                    type="button"
                    disabled
                    title="下一步：把这里换成可复用的提示词库组件（标签选择 / 词条引用 / 预设）"
                  >
                    从提示词库插入（下一步）
                  </button>
                </div>
                </div>
              </div>
            </div>
            <div
              className="tab-body left-tabbody"
              role="tabpanel"
              id={"leftpanel-" + "actions"}
              aria-labelledby={"lefttab-" + "actions"}
              hidden={leftTab !== "actions"}
            >
{detail && draft ? (
              <ComicActions
                state={{
                  comfyOnline: detail.env.comfyOnline,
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
                onValidate={() => void run("validate")}
                onDrift={() => void run("drift")}
                onGotoPages={() => setTab("pages")}
                onCancel={() => void cancel()}
              />
          ) : null}
            </div>

            </div>
            {/* 右栏：干活的地方。进度、校验、日志、分格/成品图/联络表/矩阵 */}
            <section className="comic-main ws-right">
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
                  <span className="pill wait">别处有作业在跑</span>
                  <span className="muted">
                    {job.project} 正在跑「{job.action}」，所以这一组暂时不能提交新作业。
                  </span>
                  {/*
                    和进度条那个是**同一个动作**，所以用同一个词「停止」，
                    不再叫「取消它」—— 两个名字会让人以为是两件事。
                    它同时清空排队，免得用户以为还有下一组会自动开始。
                  */}
                  <button
                    className="vp-jump"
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
            <ValidationPanel
              report={detail.validation}
              onJump={(id) => {
                setTab("panels");
                setOpenPanel(id);
              }}
            />

            {job ? <JobPanel job={job} /> : null}
            {drift ? <DriftPanel report={drift} /> : null}

            {/*
              用 role=tablist/tab + aria-selected。
              原来只是三个 <button>，屏幕阅读器会把「分格 8」整个念成按钮名，
              也读不出「哪个是当前选中的」。计数移到 aria-label 之外，避免混进可访问名。
            */}
             <div className="tabs" role="tablist" aria-label="漫画工作台视图" onKeyDown={onTabKeyDown}>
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
                  className={tab === t.key ? "active" : ""}
                  onClick={() => setTab(t.key)}
                  ref={(el) => {
                    tabRefs.current[t.key] = el;
                  }}
                >
                  {t.label}{" "}
                  <span className="muted" aria-hidden="true">
                    {t.count}
                  </span>
                  <span className="sr-only">{t.srCount}</span>
                </button>
              ))}
            </div>

            {/*
              三个 tabpanel 全部渲染，非当前的用 hidden 收掉。
              只渲染当前那个会让另外两个 tab 的 aria-controls 变成悬空 IDREF
              （critique 第二轮 B 在真实 DOM 里数出来的：3 个 aria-controls
              里有 2 个解析不到）。hidden 同时让读屏和 Tab 都跳过它。
            */}
            <div
              className="tab-body"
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
                  index={draft.panels.findIndex((p) => p.id === openPanel)}
                  total={draft.panels.length}
                  persona={persona}
                  /* 真实气泡预览要按「当前组」的 spec/layout 画，所以把视图带下去 */
                  project={project}
                  run={currentRun}
                  refOptions={detail.panels
                    .filter((p) => p.generated)
                    .map((p) => ({ id: p.id, title: p.title ?? "" }))}
                  refList={(draft.references ?? []).map((r) => ({
                    id: r.id,
                    label: r.label ?? r.id,
                  }))}
                  pageRef={(() => {
                    /*
                     * 「本页统一参考」：先找出这一格属于哪一页。
                     * 找不到页就不渲染那一栏（而不是显示一个空壳下拉）。
                     */
                    const pg = (draft.pages ?? []).find((x) =>
                      (x.panels ?? []).includes(panelState.id),
                    );
                    if (!pg) return undefined;
                    return {
                      page: `第 ${pg.page} 页`,
                      panels: pg.panels ?? [],
                      value: pg.reference ?? "",
                      onChange: (v: string) => setPageRef(pg.page, v),
                    };
                  })()}
                  onEdit={(patch) => editPanel(panelState.id, patch)}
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
              className="tab-body"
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
              />
            </div>

            <div
              className="tab-body"
              role="tabpanel"
              id="tabpanel-contact"
              aria-labelledby="tab-contact"
              hidden={tab !== "contact"}
            >
              <ContactTab thumb={detail.contactSheetThumb} full={detail.contactSheet} />
            </div>

            <div
              className="tab-body"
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
                onOpen={(runId, panelId) => {
                  // 跳到那一组的这一格：换视图 + 打开该格（只读对比，不在原地改写）
                  if ((runId || null) !== currentRun) switchView(runId || null);
                  setTab("panels");
                  openPanelAt(panelId);
                }}
              />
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
    <div className="card">
      <header>
        <strong>
          作业 {job.action} · {job.project}
        </strong>
        <span className={job.status === "running" ? "pill wait" : job.status === "succeeded" ? "pill on" : "pill bad"}>
          {job.status === "running"
            ? `进行中 ${job.progress.done}/${job.progress.total || "?"}`
            : job.status === "succeeded"
              ? "完成"
              : job.status === "cancelled"
                ? "已取消"
                : "失败"}
        </span>
      </header>
      {job.error ? <p className="error">{job.error}</p> : null}
      {job.result ? (
        <p className="muted">
          {job.result.generated != null ? `新生成 ${job.result.generated} 格 · 失败 ${job.result.failed ?? 0} 格 · ` : ""}
          {job.result.pages != null ? `${job.result.pages} 页 · ` : ""}
          {job.result.seconds != null ? `${job.result.seconds}s` : ""}
        </p>
      ) : null}
      <pre className="log">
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

function DriftPanel({ report }: { report: DriftReport }) {
  return (
    <div className="card">
      <header>
        <strong>配色漂移</strong>
        <span className={report.verdict === "一致" ? "pill on" : report.verdict === "有漂移" ? "pill bad" : "pill off"}>
          {report.verdict}
        </span>
      </header>
      <p className="muted">
        红棕发像素的色相圆统计，只在发像素占比够高的格之间比较。判据：圆标准差 ≤ {report.thresholdDeg}° 为一致。
        {report.hairHueCircularSd != null ? ` 本次 ${report.hairHueCircularSd}°，集中度 R=${report.concentration}。` : ""}
        {report.distinctSeeds > 1 ? ` 用了 ${report.distinctSeeds} 个种子，独立种子的格最可能漂。` : ""}
      </p>
      <table>
        <thead>
          <tr>
            <th>格</th>
            <th>种子</th>
            <th>发像素%</th>
            <th>色相</th>
            <th>集中度</th>
          </tr>
        </thead>
        <tbody>
          {report.panels.map((p) => (
            <tr key={p.panel}>
              <td>{p.panel}</td>
              <td className="muted">{p.seed}</td>
              <td>{p.hairPct.toFixed(2)}</td>
              <td>{p.hue == null ? "—" : `${p.hue}°`}</td>
              <td>{p.concentration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">色相紧只说明配色一致；发型结构、脸型、比例不在指标内，那部分靠人眼看联络表。</p>
    </div>
  );
}
