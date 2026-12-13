/** visual = 生图提示词；outline = 剧情大纲；character = 角色外貌串（编译人设段）。 */
export type PromptUsage = 'visual' | 'outline' | 'character';

/** Global, user-owned library. Generation pipelines never read this contract. */
export interface PromptContent {
  name: string;
  text: string;
  polarity: 'positive' | 'negative';
  /** 缺省或未写时按 visual 处理（读时兜底，不必强制写回所有条目）。 */
  usage?: PromptUsage;
  categories: { work: string[]; character: string[]; plot: string[]; style: string[] };
  tags: string[];
  note: string;
  source: string;
  constraints: { baseModel?: string; lora?: string; trigger?: string; triggerSource?: string; fingerprint?: string };
}

/** 读时解析用途：显式字段优先，否则按 source 推断，最后默认 visual。 */
export function resolveUsage(entry: Pick<PromptContent, 'usage' | 'source'>): PromptUsage {
  if (entry.usage === 'outline' || entry.usage === 'visual' || entry.usage === 'character') return entry.usage;
  if (/^comic:[^:]+:script-plot:/.test(entry.source)) return 'outline';
  return 'visual';
}
export interface PromptVersion extends PromptContent {
  revision: number;
  updatedAt: string;
}
export interface PromptEntry extends PromptVersion {
  id: string;
  createdAt: string;
  state: 'draft' | 'published';
  locked: boolean;
  archived: boolean;
  published?: PromptVersion;
  importKey?: string;
}
export interface CopyRecord {
  id: string;
  entryId: string;
  revision: number;
  at: string;
  destination: string;
  format: 'text' | 'snapshot';
  version: 'published' | 'draft';
  snapshot: PromptVersion;
  warningAcknowledged: boolean;
}
export interface PromptLibrary {
  schemaVersion: 1;
  revision: number;
  entries: PromptEntry[];
  copies: CopyRecord[];
}
export interface LibraryView { library: PromptLibrary; etag: string }
export interface PromptFilter {
  q?: string; work?: string[]; character?: string[]; plot?: string[]; style?: string[]; tags?: string[]; archived?: boolean;
}

type RawCategories = { work?: string[]; character?: string[]; plot?: string[]; style?: string[] };

/** 读时兜底：老条目缺 style 按空数组处理，不必强制写回全部。 */
export function resolveCategories(categories: RawCategories): PromptContent['categories'] {
  return {
    work: categories.work ?? [],
    character: categories.character ?? [],
    plot: categories.plot ?? [],
    style: categories.style ?? [],
  };
}
export type PromptCommand =
  | { action: 'create'; content: PromptContent; importKey?: string }
  | { action: 'save'; id: string; content: PromptContent }
  | { action: 'publish' | 'draft' | 'archive' | 'restore' | 'delete'; id: string }
  | { action: 'lock'; id: string; locked: boolean }
  | { action: 'import'; includePersona: boolean; sourceEtag: string }
  | { action: 'rollback'; backup: string }
  | { action: 'copy'; id: string; version: 'published' | 'draft'; revision: number; destination: string; format: 'text' | 'snapshot'; warningAcknowledged: boolean };
