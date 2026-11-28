import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from '../config.ts';
import { FIXED_TAGS } from './types.ts';

export interface PublishMeta {
  projectName: string;
  title: string;
  tags: string[];
  desc: string;
  coverPath: string;
}

interface ScriptJson {
  title?: string;
  theme?: string;
  source?: { title?: string; kind?: string; url?: string };
}

const CJK_RE = /[\u4e00-\u9fff]/g;

const FIXED_TAG_SET = new Set<string>(FIXED_TAGS);

/** 从热点标题抽取 2~3 个标签，不与固定标签重复。
 *
 * 2026-11-19 修：原来按「连续汉字 2~4 字滑窗」硬切，切出「戏行业会」「行业会崩」
 * 这种半截词，平台上很难看。改成按标点/空格先切段，只取完整的 2~6 字段，
 * 并剔除明显的虚词片段与数字。
 */
export function extractHotTags(sourceTitle: string, fixed: string[] = [...FIXED_TAGS]): string[] {
  const fixedSet = new Set(fixed);
  const segments = sourceTitle
    .split(/[\s,，。、：:；;！!？?（）()【】\[\]「」『』·|/\\—\-~～]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const BAD_HEAD = ['的', '了', '是', '在', '和', '与', '也', '都', '就', '又', '把', '被', '让', '给'];
  const candidates: string[] = [];
  const push = (word: string) => {
    const w = word.trim();
    if (w.length < 2 || w.length > 6) return;
    if (/^\d+$/.test(w)) return;
    if (BAD_HEAD.includes(w[0])) return;
    if (fixedSet.has(w) || candidates.includes(w)) return;
    candidates.push(w);
  };

  for (const seg of segments) {
    // 段内取「中日文/字母数字」连续块，整块优先
    const blocks = seg.match(/[\u4e00-\u9fffA-Za-z0-9]+/g) ?? [];
    for (const block of blocks) {
      if (block.length >= 2 && block.length <= 6) {
        push(block);
        continue;
      }
      // 超过 6 字的整句（热点标题常无标点）：宁可不给标签，也不要切出「戏行业会」这种半截词
      if (/^[A-Za-z0-9]{2,6}$/.test(block)) push(block);
    }
  }

  // 去掉互相包含的近似标签（「游戏行业」与「游戏行业会」只留短的）
  const pruned = candidates.filter(
    (word, index) =>
      !candidates.some((other, otherIndex) => otherIndex !== index && other !== word && other.includes(word)),
  );

  const fallback = ['热点', '漫画'];
  const picked = [...pruned, ...fallback].filter((t) => t && !fixedSet.has(t));
  const unique = [...new Set(picked)];
  return unique.slice(0, 3);
}

function resolveProjectFromVideo(videoPath: string): { projectName: string; projectDir: string } | null {
  const abs = path.resolve(videoPath);
  const root = path.resolve(localAiRoot());
  const rel = path.relative(root, abs);
  const parts = rel.split(path.sep);
  const comicIdx = parts.indexOf('comic');
  if (comicIdx < 0 || comicIdx + 1 >= parts.length) return null;
  const projectName = parts[comicIdx + 1]!;
  const projectDir = path.join(root, 'projects', 'comic', projectName);
  if (!fs.existsSync(projectDir)) return null;
  return { projectName, projectDir };
}

function readScript(projectDir: string): ScriptJson {
  const file = path.join(projectDir, 'script.json');
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as ScriptJson;
  } catch {
    return {};
  }
}

export function buildMeta(videoPath: string): PublishMeta {
  const resolved = resolveProjectFromVideo(videoPath);
  const projectName = resolved?.projectName ?? '';
  const projectDir = resolved?.projectDir ?? '';
  const script = projectDir ? readScript(projectDir) : {};

  const title = typeof script.title === 'string' && script.title.trim() ? script.title.trim() : path.basename(videoPath, path.extname(videoPath));
  const theme = typeof script.theme === 'string' ? script.theme.trim() : '';
  const sourceTitle = typeof script.source?.title === 'string' ? script.source.title.trim() : '';

  const descParts = [theme];
  if (sourceTitle) descParts.push(`素材来源：${sourceTitle}`);
  descParts.push('本片由 AI 生成');
  const desc = descParts.filter(Boolean).join('\n\n');

  const hotTags = sourceTitle ? extractHotTags(sourceTitle) : [];
  const tags = [...FIXED_TAGS, ...hotTags.filter((t) => !FIXED_TAG_SET.has(t))];

  const cover = projectDir ? path.join(projectDir, 'pages', 'page_01.png') : '';
  const coverPath = cover && fs.existsSync(cover) ? cover : '';

  return { projectName, title, tags, desc, coverPath };
}