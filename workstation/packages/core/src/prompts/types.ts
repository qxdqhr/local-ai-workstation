/** Global, user-owned library. Generation pipelines never read this contract. */
export interface PromptContent {
  name: string;
  text: string;
  polarity: 'positive' | 'negative';
  categories: { work: string[]; character: string[]; plot: string[] };
  tags: string[];
  note: string;
  source: string;
  constraints: { baseModel?: string; lora?: string; trigger?: string; triggerSource?: string; fingerprint?: string };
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
  q?: string; work?: string[]; character?: string[]; plot?: string[]; tags?: string[]; archived?: boolean;
}
export type PromptCommand =
  | { action: 'create'; content: PromptContent }
  | { action: 'save'; id: string; content: PromptContent }
  | { action: 'publish' | 'draft' | 'archive' | 'restore'; id: string }
  | { action: 'lock'; id: string; locked: boolean }
  | { action: 'import'; includePersona: boolean; sourceEtag: string }
  | { action: 'rollback'; backup: string }
  | { action: 'copy'; id: string; version: 'published' | 'draft'; revision: number; destination: string; format: 'text' | 'snapshot'; warningAcknowledged: boolean };
