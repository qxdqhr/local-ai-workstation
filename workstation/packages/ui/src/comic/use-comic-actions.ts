import { clearDraft, draftKey } from '../shared/drafts/draft-store';
import { useRef } from 'react';
import { type Dispatch, type SetStateAction, type MutableRefObject } from 'react';
import type { ComicSpec } from '@ws/core/comic';
import type { Detail, Job, DriftReport } from './comic-contracts';
import { comicClient } from '../shared/api/domain-clients';
import { composeFingerprint } from './compose-fingerprint';
type Setter<T> = Dispatch<SetStateAction<T>>;
interface Inputs {
  project: string; currentRun: string | null; dirty: boolean; draft: ComicSpec | null;
  detail: Detail | null; job: Job | null; jobStatus: Job['status'] | undefined;
  savingRef: MutableRefObject<boolean>; foreignDraft: MutableRefObject<boolean>; loadDetail: () => Promise<Detail>;
  setDirty: Setter<boolean>; setBusy: Setter<string>; setError: Setter<string>; setNotice: Setter<string>;
  setJob: Setter<Job | null>; setDetail: Setter<Detail | null>; setDrift: Setter<DriftReport | null>;
  setTab: (tab: 'panels' | 'pages' | 'contact' | 'matrix') => void;
}
export function useComicActions({ project, currentRun, dirty, draft, detail, job, jobStatus, savingRef, foreignDraft, loadDetail, setDirty, setBusy, setError, setNotice, setJob, setDetail, setDrift, setTab }: Inputs) {
  const latestDraft = useRef(draft); latestDraft.current = draft;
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
    if (foreignDraft.current) {
      setError('草稿在另一窗口发生变化。请保留当前内容并重新读取后再保存。');
      return false;
    }
    setBusy("save");
    setError("");
    savingRef.current = true;
    try {
      await comicClient.save(project, currentRun, draft);
      if (latestDraft.current === draft && !foreignDraft.current) {
        setDirty(false);
        clearDraft(draftKey('comic', project, currentRun ?? ''));
      }
      setNotice(`已保存 ${new Date().toLocaleTimeString()}`);
      await loadDetail();
      if (latestDraft.current !== draft || foreignDraft.current) {
        setNotice('More edits arrived while saving. Save again before generating.');
        return false;
      }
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
      /*
       * 出图自检（2026-11-23）：纯色背景 / 发色漂移 的自动重跑。
       * 以前只有 CLI 的 --flat-retry / --drift-retry 有，UI 得手动重画。
       * 开关存 localStorage，界面上的复选框与「排队跑多组」的自动提交都读同一份。
       */
      const withChecks: Record<string, unknown> = { ...extra };
      if (action === "generate") {
        if (window.localStorage.getItem("comic.gen.flat-retry") === "1") withChecks.flatRetry = true;
        if (window.localStorage.getItem("comic.gen.drift-retry") === "1") withChecks.driftRetry = true;
      }
      const data = await comicClient.generate(project, currentRun, action, withChecks);
      if (action === "compose") setTab("pages");
      if (action === "contact") setTab("contact");
      if (data.job) setJob(data.job as Job);
      if (data.validation) setDetail((prev) => (prev ? { ...prev, validation: data.validation! } : prev));
      if (data.drift) setDrift(data.drift as DriftReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }

  async function cancel() {
    if (!job) return;
    await comicClient.cancel(job.id);
  }

  return { saveFromButton, save, run, cancel };
}
