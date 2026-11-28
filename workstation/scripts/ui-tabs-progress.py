from pathlib import Path

ui = Path(r"D:\Local_AI\workstation\packages\ui\src")


def edit(path: Path, old: str, new: str) -> None:
    text = path.read_text(encoding="utf-8")
    if old not in text:
        print(f"!! 未命中 {path.name}: {old[:60]!r}")
        return
    path.write_text(text.replace(old, new, 1), encoding="utf-8")
    print(f"OK {path.name}")


# ---------------- 1) tab 名称与顺序 ----------------
tabs = ui / "tabs.ts"
edit(
    tabs,
    "export const SECTION_KEYS = ['hub', 'comic', 'script', 'dub', 'animate', 'models', 'jobs', 'settings'] as const;",
    "export const SECTION_KEYS = ['hub', 'jobs', 'script', 'comic', 'dub', 'animate', 'models', 'settings'] as const;",
)
edit(
    tabs,
    """export const SECTION_DEFS: readonly SectionDef[] = [
  { key: 'hub', label: '概览', root: '/' },
  { key: 'comic', label: '漫画', root: '/comic' },
  { key: 'script', label: '脚本', root: '/script' },
  { key: 'dub', label: '有声', root: '/dub' },
  { key: 'animate', label: '动画', root: '/animate' },
  { key: 'models', label: '模型', root: '/models' },
  { key: 'jobs', label: '单次作业', root: '/jobs' },
  { key: 'settings', label: '设置', root: '/settings' },
];""",
    """export const SECTION_DEFS: readonly SectionDef[] = [
  { key: 'hub', label: '概览', root: '/' },
  { key: 'jobs', label: '单次生成', root: '/jobs' },
  { key: 'script', label: '脚本构建', root: '/script' },
  { key: 'comic', label: '漫画构建', root: '/comic' },
  { key: 'dub', label: '有声漫画', root: '/dub' },
  { key: 'animate', label: '动画生成', root: '/animate' },
  { key: 'models', label: '模型管理', root: '/models' },
  { key: 'settings', label: '工作站设置', root: '/settings' },
];""",
)

# ---------------- 2) 动画页布局 ----------------
proj = ui / "animate/animate-project.tsx"
edit(
    proj,
    '    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">',
    '    <div className="mx-auto grid w-full max-w-[1680px] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,460px)]">',
)

# ---------------- 3) 日志默认收起 + 进度条 ----------------
edit(
    proj,
    '  const [log, setLog] = useState("");',
    '  const [log, setLog] = useState("");\n  const [showLog, setShowLog] = useState(false);',
)

edit(
    proj,
    """        {log ? <pre className="dub-log">{log}</pre> : null}""",
    """        <div className="stack" style={{ gap: 6 }}>
          <div className="row between" style={{ alignItems: "center" }}>
            <label className="row" style={{ gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={showLog} onChange={(event) => setShowLog(event.target.checked)} />
              显示日志
            </label>
            <span className="muted">{progressPercent(log, job?.status)}%</span>
          </div>
          <progress
            value={progressPercent(log, job?.status)}
            max={100}
            style={{ width: "100%", height: 8, accentColor: "var(--accent)" }}
          />
          {showLog && log ? <pre className="dub-log">{log}</pre> : null}
        </div>""",
)

# 进度解析函数：放在组件外面（文件顶部的工具函数区）
anchor = "function mediaSrc("
if anchor not in proj.read_text(encoding="utf-8"):
    anchor = "export default function AnimateProject("
helper = '''/**
 * 从作业日志里估进度：运镜逐格推进占大头，后面按阶段跳。
 * 没有日志时用作业状态兜底，避免进度条一直停在 0。
 */
function progressPercent(log: string, status?: string): number {
  if (status === "succeeded") return 100;
  if (!log) return status === "running" || status === "queued" ? 3 : 0;
  const text = log;
  const done = /补帧完成|已写出 animate\\.mp4|混入背景音乐/.test(text);
  if (done) return 98;
  const panels = [...text.matchAll(/第\\s*(\\d+)\\/(\\d+)\\s*格/g)];
  let percent = 3;
  if (panels.length) {
    const last = panels[panels.length - 1];
    const i = Number(last[1]);
    const total = Number(last[2]) || 1;
    percent = 5 + Math.round((Math.min(i, total) / total) * 55);
  }
  if (/拼接画面/.test(text)) percent = Math.max(percent, 65);
  if (/准备音轨|合入 AAC 音轨/.test(text)) percent = Math.max(percent, 72);
  if (/烧录字幕/.test(text)) percent = Math.max(percent, 80);
  if (/补帧：/.test(text)) percent = Math.max(percent, 88);
  if (/混入背景音乐/.test(text)) percent = Math.max(percent, 95);
  return Math.min(percent, 99);
}

'''
text = proj.read_text(encoding="utf-8")
marker = 'export default function AnimateProject('
if marker in text and 'function progressPercent' not in text:
    text = text.replace(marker, helper + marker, 1)
    proj.write_text(text, encoding="utf-8")
    print("OK progressPercent 插入")
elif 'function progressPercent' in text:
    print("progressPercent 已存在")
else:
    print("!! 插入点未找到")
