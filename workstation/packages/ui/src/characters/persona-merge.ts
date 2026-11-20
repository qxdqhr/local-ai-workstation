/** 按逗号分段合并 persona，去掉空白与重复片段（大小写不敏感）。 */
export function mergePersonaSegments(current: string, additions: string[]): string {
  const seen = new Set<string>();
  const parts: string[] = [];
  const push = (segment: string) => {
    const trimmed = segment.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    parts.push(trimmed);
  };
  for (const segment of current.split(',')) push(segment);
  for (const text of additions) for (const segment of text.split(',')) push(segment);
  return parts.join(', ');
}