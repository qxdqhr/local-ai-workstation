export type PublishProvider = 'bilibili';

export type PublishStatus =
  | 'draft'
  | 'uploading'
  | 'submitted'
  | 'reviewing'
  | 'published'
  | 'rejected'
  | 'failed';

export type PublishVisibility = 'public' | 'private';

export interface PublishRecord {
  id: string;
  provider: PublishProvider;
  videoPath: string;
  projectName: string;
  title: string;
  tags: string[];
  desc: string;
  coverPath: string;
  visibility: PublishVisibility;
  status: PublishStatus;
  bvid: string;
  error: string;
  attempts: number;
  dryRun?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublishSettings {
  dailyLimit: number;
  retries: number;
  defaultVisibility: PublishVisibility;
  tags: string[];
  aiDeclare: boolean;
  statusPoll: boolean;
  pollMinutes: number;
}

export const DEFAULT_PUBLISH_SETTINGS: PublishSettings = {
  dailyLimit: 5,
  retries: 2,
  defaultVisibility: 'public',
  tags: ['学园偶像大师', 'AI漫画', '短漫'],
  aiDeclare: true,
  statusPoll: true,
  pollMinutes: 10,
};

export const FIXED_TAGS = ['学园偶像大师', 'AI漫画', '短漫'] as const;