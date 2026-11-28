import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from '../config.ts';

export interface ResearchCard {
  id: string;
  source: string;
  url: string;
  title: string;
  date?: string;
  category: string;
  tags?: string[];
  state: 'pending' | 'used' | 'expired';
  collectedAt?: string;
  usedAt?: string;
}

export interface ResearchPoolSnapshot {
  updatedAt?: string;
  pending: number;
  total: number;
  recent: ResearchCard[];
}

function poolFile(): string {
  return path.join(localAiRoot(), 'work', 'comic-daily', 'research-topics.json');
}

function isResearchCard(raw: unknown): raw is ResearchCard {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const row = raw as Record<string, unknown>;
  return typeof row.id === 'string'
    && typeof row.source === 'string'
    && typeof row.url === 'string'
    && typeof row.title === 'string'
    && typeof row.category === 'string'
    && typeof row.state === 'string';
}

/** 读取外部选题池快照（只读）。 */
export function readResearchPool(): ResearchPoolSnapshot {
  const file = poolFile();
  if (!fs.existsSync(file)) {
    return { pending: 0, total: 0, recent: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      updatedAt?: string;
      cards?: unknown[];
    };
    const cards = (Array.isArray(parsed.cards) ? parsed.cards : []).filter(isResearchCard);
    const pendingCards = cards.filter((card) => card.state === 'pending');
    return {
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
      pending: pendingCards.length,
      total: cards.length,
      recent: pendingCards.slice(0, 5),
    };
  } catch {
    return { pending: 0, total: 0, recent: [] };
  }
}