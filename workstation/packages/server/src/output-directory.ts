import fs from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

export function findOutputDirectory(
  candidates: string[],
  rootDirectory: string,
  isDirectory: (directory: string) => boolean = directory => {
    try { return fs.statSync(directory).isDirectory(); } catch { return false; }
  },
): string | null {
  const root = resolve(rootDirectory);
  const inside = (directory: string) => {
    const rel = relative(root, directory);
    return !isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`);
  };
  const paths = candidates.filter(Boolean).map(candidate => resolve(candidate)).filter(inside);
  // Prefer any real output directory over another candidate's fallback ancestor.
  for (const directory of paths) if (isDirectory(directory)) return directory;
  for (const directory of paths) {
    let current = directory;
    while (inside(current)) {
      if (isDirectory(current)) return current;
      if (current === root) break;
      const parent = dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }
  return null;
}
