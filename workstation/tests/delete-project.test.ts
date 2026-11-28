import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { configureCore, resetCoreConfig } from "../packages/core/src/config.ts";
import { deleteProject } from "../packages/core/src/projects/delete.ts";

function withTempProject(run: (name: string, root: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ws-del-"));
  // 环境变量优先级高于 configureCore：测试里必须摘掉，否则会去真项目目录里找（2026-11-19）
  const prevHome = process.env.LOCAL_AI_HOME;
  delete process.env.LOCAL_AI_HOME;
  resetCoreConfig();
  configureCore({ root: dir });
  fs.mkdirSync(path.join(dir, "projects", "comic"), { recursive: true });
  const name = "demo-proj";
  const root = path.join(dir, "projects", "comic", name);
  fs.mkdirSync(root, { recursive: true });
  try {
    run(name, root);
  } finally {
    resetCoreConfig();
    if (prevHome === undefined) delete process.env.LOCAL_AI_HOME;
    else process.env.LOCAL_AI_HOME = prevHome;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("deleteProject script: 无依赖可删 script.json", () => {
  withTempProject((name, root) => {
    fs.writeFileSync(path.join(root, "script.json"), "{}\n", "utf8");
    const result = deleteProject("script", name);
    assert.equal(result.ok, true);
    assert.equal(fs.existsSync(path.join(root, "script.json")), false);
  });
});

test("deleteProject script: 有 comic 依赖被拒绝", () => {
  withTempProject((name, root) => {
    fs.writeFileSync(path.join(root, "script.json"), "{}\n", "utf8");
    fs.writeFileSync(path.join(root, "comic.json"), "{}\n", "utf8");
    const result = deleteProject("script", name);
    assert.equal(result.ok, false);
    assert.ok(result.blockedBy?.some((b) => b.startsWith("comic:")));
  });
});

test("deleteProject dub: 有 animate 依赖被拒绝", () => {
  withTempProject((name, root) => {
    fs.mkdirSync(path.join(root, "comic.json").replace("comic.json", "animate"), { recursive: true });
    fs.writeFileSync(path.join(root, "comic.json"), "{}\n", "utf8");
    fs.writeFileSync(path.join(root, "animate", "animate.mp4"), "", "utf8");
    fs.mkdirSync(path.join(root, "dub"), { recursive: true });
    fs.writeFileSync(path.join(root, "dub", "dub.json"), "{}\n", "utf8");
    const result = deleteProject("dub", name);
    assert.equal(result.ok, false);
    assert.ok(result.blockedBy?.some((b) => b.startsWith("animate:")));
  });
});

test("deleteProject comic: dub+animate 双依赖被拒绝", () => {
  withTempProject((name, root) => {
    fs.writeFileSync(path.join(root, "comic.json"), "{}\n", "utf8");
    fs.mkdirSync(path.join(root, "dub"), { recursive: true });
    fs.writeFileSync(path.join(root, "dub", "dub.json"), "{}\n", "utf8");
    fs.mkdirSync(path.join(root, "animate"), { recursive: true });
    fs.writeFileSync(path.join(root, "animate", "animate.mp4"), "", "utf8");
    const result = deleteProject("comic", name);
    assert.equal(result.ok, false);
    assert.equal(result.blockedBy?.length, 2);
  });
});

test("deleteProject dub: 级联删除同项目配音及动画", () => {
  withTempProject((name, root) => {
    for (const dir of ["dub", "animate"]) fs.mkdirSync(path.join(root, dir));
    for (const file of ["script.json", "comic.json", "dub/dub.json", "animate.json", "animate/animate.mp4"]) {
      fs.writeFileSync(path.join(root, file), "{}");
    }
    assert.equal(deleteProject("dub", name, { cascade: true }).ok, true);
    assert.equal(fs.existsSync(path.join(root, "dub")), false);
    assert.equal(fs.existsSync(path.join(root, "animate")), false);
    assert.equal(fs.existsSync(path.join(root, "animate.json")), false);
    assert.equal(fs.existsSync(path.join(root, "script.json")), true);
    assert.equal(fs.existsSync(path.join(root, "comic.json")), true);
  });
});
