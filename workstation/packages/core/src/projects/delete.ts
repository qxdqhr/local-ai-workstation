/**
 * 项目删除与依赖级联：animate → dub → comic → script。
 */

import fs from "node:fs";
import path from "node:path";
import { comicProjectDir } from "../comic/paths.ts";
import { assertSafeName } from "../comic/project.ts";

export type ProjectKind = "script" | "comic" | "dub" | "animate";

export interface DeleteProjectResult {
  ok: boolean;
  blockedBy?: string[];
}

function projectRoot(name: string): string {
  return comicProjectDir(assertSafeName(name, "项目名"));
}

export function hasScript(name: string): boolean {
  return fs.existsSync(path.join(projectRoot(name), "script.json"));
}

export function hasComic(name: string): boolean {
  return fs.existsSync(path.join(projectRoot(name), "comic.json"));
}

function dubRoot(name: string): string {
  return path.join(projectRoot(name), "dub");
}

export function hasDub(name: string): boolean {
  const dir = dubRoot(name);
  if (!fs.existsSync(dir)) return false;
  if (fs.existsSync(path.join(dir, "dub.json"))) return true;
  const lines = path.join(dir, "lines");
  if (fs.existsSync(lines) && fs.readdirSync(lines).some((n) => n.endsWith(".wav"))) return true;
  return ["video_bubble.mp4", "video_subtitle.mp4"].some((f) => fs.existsSync(path.join(dir, f)));
}

export function hasAnimate(name: string): boolean {
  const root = projectRoot(name);
  const animateDir = path.join(root, "animate");
  if (fs.existsSync(path.join(animateDir, "animate.mp4"))) return true;
  if (fs.existsSync(path.join(root, "animate.json"))) return true;
  if (fs.existsSync(animateDir) && fs.readdirSync(animateDir).length > 0) return true;
  return false;
}

export function listProjectBlockers(name: string): string[] {
  const blocked: string[] = [];
  if (hasAnimate(name)) blocked.push(`animate: ${name}/animate/`);
  if (hasDub(name)) blocked.push(`dub: ${name}/dub/`);
  if (hasComic(name)) blocked.push(`comic: ${name}/comic.json`);
  return blocked;
}

export function deleteProject(
  kind: ProjectKind,
  name: string,
  opts: { force?: boolean; cascade?: boolean } = {},
): DeleteProjectResult {
  const safe = assertSafeName(name, "项目名");
  const root = projectRoot(safe);
  if (fs.existsSync(root)) {
    const expected = path.join(fs.realpathSync(path.dirname(root)), safe);
    if (path.relative(expected, fs.realpathSync(root)) !== "") {
      throw new Error("项目目录指向其他位置，无法删除");
    }
  }

  if (opts.cascade) {
    if (kind === "script" && hasComic(safe)) {
      // 漫画及剧本共享项目目录，删除漫画目录时会一并删除剧本及下游产物。
      return deleteProject("comic", safe, { force: true });
    }
    if (kind === "dub" || (kind === "script" && hasAnimate(safe))) {
      deleteProject("animate", safe);
    }
    if (kind === "script" && hasDub(safe)) deleteProject("dub", safe);
    return deleteProject(kind, safe, { force: true });
  }

  if (kind === "animate") {
    const animateDir = path.join(root, "animate");
    const animateJson = path.join(root, "animate.json");
    if (fs.existsSync(animateDir)) fs.rmSync(animateDir, { recursive: true, force: true });
    if (fs.existsSync(animateJson)) fs.rmSync(animateJson, { force: true });
    return { ok: true };
  }

  if (kind === "dub") {
    if (hasAnimate(safe) && !opts.force) {
      return { ok: false, blockedBy: listProjectBlockers(safe).filter((b) => b.startsWith("animate:")) };
    }
    const dir = dubRoot(safe);
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
    return { ok: true };
  }

  if (kind === "comic") {
    const blocked: string[] = [];
    if (hasAnimate(safe)) blocked.push(`animate: ${safe}/animate/`);
    if (hasDub(safe)) blocked.push(`dub: ${safe}/dub/`);
    if (blocked.length && !opts.force) return { ok: false, blockedBy: blocked };
    if (!fs.existsSync(root)) return { ok: true };
    fs.rmSync(root, { recursive: true, force: true });
    return { ok: true };
  }

  if (kind === "script") {
    const blocked = listProjectBlockers(safe);
    if (blocked.length && !opts.force) return { ok: false, blockedBy: blocked };
    const scriptFile = path.join(root, "script.json");
    if (fs.existsSync(scriptFile)) fs.rmSync(scriptFile, { force: true });
    return { ok: true };
  }

  return { ok: false, blockedBy: [`unknown kind: ${kind}`] };
}
