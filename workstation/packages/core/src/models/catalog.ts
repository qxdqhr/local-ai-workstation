/**
 * 可下载权重目录。源文件在 `scripts/comic/catalog.json`，实际落盘在 `<root>/models/...`。
 *
 * 这里只做“看目录 + 看本机有没有”，不碰网络；下载器在 downloader.ts。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot } from "../config.ts";

export interface CatalogItem {
  id: string;
  label: string;
  kind: string;
  /** 相对 `<root>/models/` 的目标路径 */
  target: string;
  bytes: number;
  sha256: string;
  urls: string[];
  source?: string;
  license?: string;
  features?: string[];
  required?: boolean;
  note?: string;
}

export type CatalogStatus = "installed" | "partial" | "missing";

export interface CatalogView extends CatalogItem {
  status: CatalogStatus;
  targetPath: string;
  actualBytes: number;
}

export function catalogFile(): string {
  return path.join(localAiRoot(), "scripts", "comic", "catalog.json");
}

export function modelsRoot(): string {
  return path.join(localAiRoot(), "models");
}

export function loadCatalog(): CatalogItem[] {
  try {
    const raw = JSON.parse(fs.readFileSync(catalogFile(), "utf8")) as { items?: unknown };
    if (!Array.isArray(raw.items)) return [];
    return raw.items
      .filter((item): item is CatalogItem => {
        if (!item || typeof item !== "object") return false;
        const value = item as Record<string, unknown>;
        return (
          typeof value.id === "string" &&
          typeof value.label === "string" &&
          typeof value.target === "string" &&
          Array.isArray(value.urls)
        );
      })
      .map((item) => ({
        ...item,
        bytes: Number(item.bytes) || 0,
        sha256: String(item.sha256 ?? ""),
        urls: item.urls.map(String),
      }));
  } catch {
    return [];
  }
}

/** 防止 catalog 里的 `..` 把文件写到 models 外面。 */
export function targetPath(item: CatalogItem): string {
  const root = path.resolve(modelsRoot());
  const target = path.resolve(root, item.target);
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error(`catalog 目标越界：${item.target}`);
  }
  return target;
}

export function catalogView(): CatalogView[] {
  return loadCatalog().map((item) => {
    let target = "";
    try {
      target = targetPath(item);
    } catch {
      return { ...item, status: "missing" as const, targetPath: "", actualBytes: 0 };
    }
    let actualBytes = 0;
    let status: CatalogStatus = "missing";
    if (fs.existsSync(target)) {
      try {
        actualBytes = fs.statSync(target).size;
        status = actualBytes === item.bytes || (item.bytes <= 0 && actualBytes > 0) ? "installed" : "partial";
      } catch {
        status = "missing";
      }
    } else if (fs.existsSync(`${target}.part`)) {
      status = "partial";
      try {
        actualBytes = fs.statSync(`${target}.part`).size;
      } catch {
        actualBytes = 0;
      }
    }
    return { ...item, status, targetPath: target, actualBytes };
  });
}

export function itemById(id: string): CatalogItem | null {
  return loadCatalog().find((item) => item.id === id) ?? null;
}
