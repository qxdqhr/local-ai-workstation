import fs from 'node:fs';
import path from 'node:path';
import { FMW_REMIX_GUIDE } from './guide.ts';
import { kongAudioDir, reaperExe, remixDownloadDir, remixProjectsDir } from './paths.ts';

export interface RemixArchiveStatus {
  name: string;
  path: string;
  present: boolean;
  sizeBytes: number | null;
}

export interface RemixProjectEntry {
  name: string;
  relPath: string;
  absPath: string;
  mtime: string;
  sizeBytes: number;
}

export interface RemixEnvStatus {
  reaper: { installed: boolean; path: string };
  kongAudio: { installed: boolean; path: string; executables: string[] };
  archives: RemixArchiveStatus[];
  projects: RemixProjectEntry[];
  guide: typeof FMW_REMIX_GUIDE;
}

const ARCHIVE_NAMES = ['KA_Instant_China.zip', 'KA_Essential_China.zip'] as const;

function listExecutables(dir: string, depth = 2): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  const walk = (current: string, level: number) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const abs = path.join(current, entry.name);
      if (entry.isFile() && /\.(exe|msi)$/i.test(entry.name)) out.push(abs);
      else if (entry.isDirectory() && level > 0) walk(abs, level - 1);
    }
  };
  walk(dir, depth);
  return out.sort();
}

function walkRpp(root: string, dir: string, out: RemixProjectEntry[]) {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkRpp(root, abs, out);
      continue;
    }
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.rpp')) continue;
    let stat: fs.Stats;
    try {
      stat = fs.statSync(abs);
    } catch {
      continue;
    }
    out.push({
      name: entry.name,
      relPath: path.relative(root, abs).split(path.sep).join('/'),
      absPath: abs,
      mtime: stat.mtime.toISOString(),
      sizeBytes: stat.size,
    });
  }
}

export function listRemixProjects(): RemixProjectEntry[] {
  const root = remixProjectsDir();
  const items: RemixProjectEntry[] = [];
  if (fs.existsSync(root)) walkRpp(root, root, items);
  items.sort((a, b) => b.mtime.localeCompare(a.mtime));
  return items;
}

export function remixEnvStatus(): RemixEnvStatus {
  const reaperPath = reaperExe();
  const kongPath = kongAudioDir();
  const dl = remixDownloadDir();
  const archives: RemixArchiveStatus[] = ARCHIVE_NAMES.map((name) => {
    const file = path.join(dl, name);
    const present = fs.existsSync(file);
    return {
      name,
      path: file,
      present,
      sizeBytes: present ? fs.statSync(file).size : null,
    };
  });
  const kongExecs = listExecutables(kongPath);
  return {
    reaper: { installed: fs.existsSync(reaperPath), path: reaperPath },
    kongAudio: { installed: kongExecs.length > 0, path: kongPath, executables: kongExecs },
    archives,
    projects: listRemixProjects(),
    guide: FMW_REMIX_GUIDE,
  };
}