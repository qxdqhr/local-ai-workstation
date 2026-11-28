"use client";

/**
 * 作业产物的缩略图 / 下载链接 / 产物行（AUDIT-004）。
 *
 * 从 `jobs.tsx`（原本 1365 行）里拆出来的第一块：这一组只关心「产物怎么显示」，
 * 不碰作业状态、不碰随机 LoRA 面板，独立成文件后 jobs.tsx 只剩列表与筛选。
 */

import { useState } from 'react';
import { api } from '../api';
import type { LightboxImage } from '../image-lightbox';

function mediaSrc(jobId: string, name: string): string {
  return api('/media?job=' + encodeURIComponent(jobId) + '&kind=output&name=' + encodeURIComponent(name));
}

export function isImageName(name: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(name);
}

const isVideo = (name: string) => /\.(mp4|webm|m4v|mov)$/i.test(name);

export function previewArtifact(jobId: string, name: string): LightboxImage | null {
  if (/[\\/]/.test(name) || name.includes('..') || !(isImageName(name) || isVideo(name))) return null;
  return { src: mediaSrc(jobId, name), alt: name, video: isVideo(name) };
}

export function artifactNames(output?: { files?: unknown; file?: unknown }): string[] {
  const files = Array.isArray(output?.files) ? output.files.filter((name): name is string => typeof name === 'string' && Boolean(name)) : [];
  if (typeof output?.file === 'string' && output.file && !files.includes(output.file)) return [...files, output.file];
  return files;
}

export function OutputThumb({
  jobId,
  name,
  size = 40,
  onView,
}: {
  jobId: string;
  name: string;
  size?: number;
  /** 点缩略图直接开全屏看图，不再走「打开文件」（2026-11-19） */
  onView?: (image: LightboxImage) => void;
}) {
  const [failed, setFailed] = useState(false);
  // The existing media API accepts a basename. Nested outputs remain available
  // through the job's output-directory action without issuing invalid requests.
  if (/[\\/]/.test(name) || name.includes('..')) return <span className="break-all text-ws-dim">{name}</span>;
  const preview = previewArtifact(jobId, name);
  if (preview?.video && onView) return (
    <span className="flex flex-wrap items-center gap-2">
      <button type="button" className="text-ws-brand hover:underline" onClick={() => onView(preview)}>预览视频</button>
      <OutputLink jobId={jobId} name={name} />
    </span>
  );
  if (!isImageName(name)) return <OutputLink jobId={jobId} name={name} />;
  if (failed) return <span className="text-ws-dim">{name}</span>;
  const src = mediaSrc(jobId, name);
  const thumb = (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className="rounded-sm object-cover"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
  if (!onView) return thumb;
  return (
    <button
      type="button"
      className="block cursor-zoom-in border-0 bg-transparent p-0 leading-none"
      title={`查看 ${name}`}
      onClick={() => preview && onView(preview)}
    >
      {thumb}
    </button>
  );
}

export function OutputLink({ jobId, name }: { jobId: string; name: string }) {
  return (
    <a className="text-ws-brand" href={mediaSrc(jobId, name)} download={name}>
      {name}
    </a>
  );
}

export function JobArtifacts({
  job,
  size = 40,
  fallback = null,
  onView,
}: {
  job: { id: string; output?: { files?: unknown; file?: unknown } };
  size?: number;
  fallback?: React.ReactNode;
  onView?: (image: LightboxImage) => void;
}) {
  const files = artifactNames(job.output);
  if (!files.length) return <>{fallback}</>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {files.slice(0, 6).map((name) => (
        <OutputThumb key={name} jobId={job.id} name={name} size={size} onView={onView} />
      ))}
      {files.length > 6 ? <span className="text-xs text-ws-dim">+{files.length - 6}</span> : null}
    </div>
  );
}
