window.__ModuleLoader__.load({
  id: "@local/local-ai-workstation",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/plugin/src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// packages/plugin/.build/styles.ts
var STYLESHEET = '/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */\n@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){*,:before,:after,::backdrop{--tw-rotate-x:initial;--tw-rotate-y:initial;--tw-rotate-z:initial;--tw-skew-x:initial;--tw-skew-y:initial;--tw-border-style:solid;--tw-leading:initial;--tw-font-weight:initial;--tw-shadow:0 0 #0000;--tw-shadow-color:initial;--tw-shadow-alpha:100%;--tw-inset-shadow:0 0 #0000;--tw-inset-shadow-color:initial;--tw-inset-shadow-alpha:100%;--tw-ring-color:initial;--tw-ring-shadow:0 0 #0000;--tw-inset-ring-color:initial;--tw-inset-ring-shadow:0 0 #0000;--tw-ring-inset:initial;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-offset-shadow:0 0 #0000;--tw-outline-style:solid;--tw-blur:initial;--tw-brightness:initial;--tw-contrast:initial;--tw-grayscale:initial;--tw-hue-rotate:initial;--tw-invert:initial;--tw-opacity:initial;--tw-saturate:initial;--tw-sepia:initial;--tw-drop-shadow:initial;--tw-drop-shadow-color:initial;--tw-drop-shadow-alpha:100%;--tw-drop-shadow-size:initial;--tw-tracking:initial}}}@layer theme{.ws-app{--spacing:.25rem;--font-weight-semibold:600;--leading-relaxed:1.625;--radius-lg:.5rem;--color-ws-bg:var(--dsw-alias-bg-base);--color-ws-surface:var(--dsw-alias-bg-layer-1);--color-ws-border:var(--dsw-alias-border-l1);--color-ws-text:var(--dsw-alias-label-primary);--color-ws-dim:var(--dsw-alias-label-secondary);--color-ws-ok:var(--dsw-alias-state-success-primary);--color-ws-bad:var(--dsw-alias-state-error-primary);--font-ws-sans:"Segoe UI", "Microsoft YaHei", sans-serif;--font-ws-mono:Consolas, "Cascadia Mono", monospace}}@layer base;@layer components{.ws-card{border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);background-color:var(--color-ws-surface);padding-inline:calc(var(--spacing) * 3.5);padding-block:calc(var(--spacing) * 3);border-radius:10px}.ws-btn{appearance:none;border-radius:var(--radius-lg);border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);padding-inline:calc(var(--spacing) * 3.5);color:var(--color-ws-text);background-color:#0000;padding-block:7px;font-size:12.5px}.ws-eyebrow{margin-bottom:calc(var(--spacing) * 2);--tw-font-weight:var(--font-weight-semibold);font-size:11px;font-weight:var(--font-weight-semibold);--tw-tracking:.08em;letter-spacing:.08em;color:var(--color-ws-dim);text-transform:uppercase;align-items:center;display:flex}}@layer utilities{.collapse{visibility:collapse}.invisible{visibility:hidden}.visible{visibility:visible}.sr-only{clip-path:inset(50%);white-space:nowrap;border-width:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.fixed{position:fixed}.static{position:static}.sticky{position:sticky}.m-0{margin:0}.mt-1{margin-top:var(--spacing)}.mt-1\\.5{margin-top:calc(var(--spacing) * 1.5)}.mt-4{margin-top:calc(var(--spacing) * 4)}.mr-1\\.5{margin-right:calc(var(--spacing) * 1.5)}.mb-0{margin-bottom:0}.mb-4{margin-bottom:calc(var(--spacing) * 4)}.box-border{box-sizing:border-box}.block{display:block}.flex{display:flex}.grid{display:grid}.hidden{display:none}.inline{display:inline}.inline-block{display:inline-block}.table{display:table}.size-\\[7px\\]{width:7px;height:7px}.h-full{height:100%}.w-\\[132px\\]{width:132px}.max-w-\\[620px\\]{max-width:620px}.min-w-0{min-width:0}.flex-none{flex:none}.grow{flex-grow:1}.transform{transform:var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,)}.cursor-default{cursor:default}.cursor-pointer{cursor:pointer}.resize{resize:both}.grid-cols-\\[repeat\\(auto-fit\\,minmax\\(280px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}.items-start{align-items:flex-start}.justify-between{justify-content:space-between}.gap-2\\.5{gap:calc(var(--spacing) * 2.5)}.gap-3\\.5{gap:calc(var(--spacing) * 3.5)}.gap-4{gap:calc(var(--spacing) * 4)}.truncate{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.overflow-auto{overflow:auto}.rounded-full{border-radius:3.40282e38px}.rounded-lg{border-radius:var(--radius-lg)}.border{border-style:var(--tw-border-style);border-width:1px}.border-ws-bad{border-color:var(--color-ws-bad)}.bg-ws-bad{background-color:var(--color-ws-bad)}.bg-ws-bg{background-color:var(--color-ws-bg)}.bg-ws-ok{background-color:var(--color-ws-ok)}.px-3{padding-inline:calc(var(--spacing) * 3)}.px-8{padding-inline:calc(var(--spacing) * 8)}.py-2\\.5{padding-block:calc(var(--spacing) * 2.5)}.py-\\[3px\\]{padding-block:3px}.pt-7{padding-top:calc(var(--spacing) * 7)}.pb-10{padding-bottom:calc(var(--spacing) * 10)}.font-ws-mono{font-family:var(--font-ws-mono)}.font-ws-sans{font-family:var(--font-ws-sans)}.text-\\[11\\.5px\\]{font-size:11.5px}.text-\\[12\\.5px\\]{font-size:12.5px}.text-\\[12px\\]{font-size:12px}.text-\\[13px\\]{font-size:13px}.text-\\[20px\\]{font-size:20px}.leading-relaxed{--tw-leading:var(--leading-relaxed);line-height:var(--leading-relaxed)}.font-semibold{--tw-font-weight:var(--font-weight-semibold);font-weight:var(--font-weight-semibold)}.text-ws-bad{color:var(--color-ws-bad)}.text-ws-dim{color:var(--color-ws-dim)}.text-ws-text{color:var(--color-ws-text)}.ring{--tw-ring-shadow:var(--tw-ring-inset,) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color,currentcolor);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.outline{outline-style:var(--tw-outline-style);outline-width:1px}.filter{filter:var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,)}}@property --tw-rotate-x{syntax:"*";inherits:false}@property --tw-rotate-y{syntax:"*";inherits:false}@property --tw-rotate-z{syntax:"*";inherits:false}@property --tw-skew-x{syntax:"*";inherits:false}@property --tw-skew-y{syntax:"*";inherits:false}@property --tw-border-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-leading{syntax:"*";inherits:false}@property --tw-font-weight{syntax:"*";inherits:false}@property --tw-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-shadow-color{syntax:"*";inherits:false}@property --tw-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-inset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-shadow-color{syntax:"*";inherits:false}@property --tw-inset-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-ring-color{syntax:"*";inherits:false}@property --tw-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-ring-color{syntax:"*";inherits:false}@property --tw-inset-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-ring-inset{syntax:"*";inherits:false}@property --tw-ring-offset-width{syntax:"<length>";inherits:false;initial-value:0}@property --tw-ring-offset-color{syntax:"*";inherits:false;initial-value:#fff}@property --tw-ring-offset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-outline-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-blur{syntax:"*";inherits:false}@property --tw-brightness{syntax:"*";inherits:false}@property --tw-contrast{syntax:"*";inherits:false}@property --tw-grayscale{syntax:"*";inherits:false}@property --tw-hue-rotate{syntax:"*";inherits:false}@property --tw-invert{syntax:"*";inherits:false}@property --tw-opacity{syntax:"*";inherits:false}@property --tw-saturate{syntax:"*";inherits:false}@property --tw-sepia{syntax:"*";inherits:false}@property --tw-drop-shadow{syntax:"*";inherits:false}@property --tw-drop-shadow-color{syntax:"*";inherits:false}@property --tw-drop-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-drop-shadow-size{syntax:"*";inherits:false}@property --tw-tracking{syntax:"*";inherits:false}';

// packages/plugin/src/client/panel.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var API = "/dsh-local/ws";
var BUILD_STAMP = "b2 \xB7 tailwind 4.3 \xB7 no-preflight";
function PanelIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      viewBox: "0 0 16 16",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.3,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "1.6", y: "2.4", width: "12.8", height: "11.2", rx: "1.8" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" })
      ]
    }
  );
}
function Dot({ ok }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: ok ? "mr-1.5 inline-block size-[7px] rounded-full bg-ws-ok" : "mr-1.5 inline-block size-[7px] rounded-full bg-ws-bad" });
}
function Fact({ label, value }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex min-w-0 gap-2.5 py-[3px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-[132px] flex-none text-[12px] text-ws-dim", children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "min-w-0 truncate font-ws-mono text-[12.5px] text-ws-text", title: String(value), children: value })
  ] });
}
function Section({ title, ok, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "ws-card min-w-0", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "ws-eyebrow", children: [
      ok === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dot, { ok }),
      title
    ] }),
    children
  ] });
}
function Panel({ t: t2 }) {
  const [ping, setPing] = (0, import_react.useState)(null);
  const [diag, setDiag] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(true);
  const probe = (0, import_react.useCallback)(async () => {
    setBusy(true);
    setError("");
    try {
      const [pingRes, diagRes] = await Promise.all([
        fetch(`${API}/ping`, { cache: "no-store" }),
        fetch(`${API}/diag`, { cache: "no-store" })
      ]);
      if (!pingRes.ok) throw new Error(`ping \u2192 HTTP ${pingRes.status}`);
      if (!diagRes.ok) throw new Error(`diag \u2192 HTTP ${diagRes.status}`);
      setPing(await pingRes.json());
      setDiag(await diagRes.json());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);
  (0, import_react.useEffect)(() => {
    void probe();
  }, [probe]);
  const fsOk = Boolean(diag?.fs);
  const spawnOk = Boolean(diag?.spawn?.ok);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      "data-ws-build": "b2",
      className: "ws-app box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "mb-4 flex items-start justify-between gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "m-0 text-[20px] font-semibold", children: t2("panel.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-1.5 mb-0 text-[11.5px] font-ws-mono text-ws-dim", children: BUILD_STAMP }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "mt-1 mb-0 max-w-[620px] text-[13px] leading-relaxed text-ws-dim", children: t2("panel.lead") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => void probe(),
              disabled: busy,
              className: busy ? "ws-btn flex-none cursor-default text-ws-dim" : "ws-btn flex-none cursor-pointer",
              children: busy ? t2("panel.probing") : t2("panel.refresh")
            }
          )
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad", children: [
          t2("panel.error"),
          ": ",
          error
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, { title: t2("panel.host"), ok: Boolean(ping?.ok), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.ping"), value: ping ? "ok" : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.node"), value: ping ? ping.node : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.pid"), value: ping ? ping.pid : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.platform"), value: ping ? `${ping.platform}/${ping.arch}` : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.uptime"), value: ping ? `${ping.uptimeSeconds} ${t2("unit.seconds")}` : "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, { title: t2("panel.fs"), ok: diag ? fsOk : void 0, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("fact.cwd"), value: diag ? diag.fs.cwd : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: "workstation/", value: diag ? String(diag.fs.isLocalAiRoot) : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: "docs/", value: diag ? String(diag.fs.docs) : "\u2014" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Section, { title: t2("panel.spawn"), ok: diag ? spawnOk : void 0, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: t2("state.ok"), value: diag ? String(diag.spawn.ok) : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: "code", value: diag ? String(diag.spawn.code ?? "\u2014") : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fact, { label: "stdout", value: diag ? String(diag.spawn.stdout ?? diag.spawn.reason ?? "\u2014") : "\u2014" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "mt-4 mb-0 text-[11.5px] text-ws-dim", children: [
          t2("fact.route"),
          ": GET ",
          API,
          "/ping \xB7 GET ",
          API,
          "/diag"
        ] })
      ]
    }
  );
}

// packages/plugin/src/client/index.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var NS = "local-ai-workstation";
var PANEL_ID = "local-ai-workstation";
var STYLE_ID = `${PANEL_ID}:stylesheet`;
var zh = {
  "entry.label": "\u5DE5\u4F5C\u7AD9",
  "panel.title": "Local_AI \u5DE5\u4F5C\u7AD9",
  "panel.lead": "\u672C\u673A AI \u5DE5\u5177\u7684\u5165\u53E3\u3002\u8FD9\u4E00\u7248\u53EA\u9A8C\u8BC1 Host \u901A\u8DEF\u4E0E Tailwind \u6784\u5EFA\u94FE\uFF0C\u4E1A\u52A1\u9762\u677F\u5728 M1 \u4E4B\u540E\u63A5\u8FDB\u6765\u3002",
  "panel.refresh": "\u91CD\u65B0\u63A2\u6D4B",
  "panel.probing": "\u63A2\u6D4B\u4E2D\u2026",
  "panel.host": "\u5BBF\u4E3B",
  "panel.fs": "\u6587\u4EF6\u7CFB\u7EDF",
  "panel.spawn": "\u5B50\u8FDB\u7A0B",
  "panel.error": "\u63A2\u6D4B\u5931\u8D25",
  "fact.node": "Node",
  "fact.pid": "PID",
  "fact.platform": "\u5E73\u53F0",
  "fact.uptime": "\u5DF2\u8FD0\u884C",
  "fact.cwd": "\u5DE5\u4F5C\u76EE\u5F55",
  "fact.ping": "ping",
  "fact.route": "\u8DEF\u7531",
  "state.ok": "\u53EF\u7528",
  "unit.seconds": "\u79D2"
};
var en = {
  "entry.label": "Workstation",
  "panel.title": "Local_AI Workstation",
  "panel.lead": "Entry point for the local AI tools. This build only proves the Host bridge and the Tailwind pipeline; feature panels land after M1.",
  "panel.refresh": "Probe again",
  "panel.probing": "Probing\u2026",
  "panel.host": "Host",
  "panel.fs": "Filesystem",
  "panel.spawn": "Subprocess",
  "panel.error": "Probe failed",
  "fact.node": "Node",
  "fact.pid": "PID",
  "fact.platform": "Platform",
  "fact.uptime": "Uptime",
  "fact.cwd": "Working directory",
  "fact.ping": "ping",
  "fact.route": "Route",
  "state.ok": "available",
  "unit.seconds": "s"
};
var translate = (key) => key;
var t = (key) => {
  try {
    return translate(key) ?? key;
  } catch {
    return key;
  }
};
function installStyles() {
  if (typeof document === "undefined") return () => {
  };
  const selector = `style[data-plugin-css="${STYLE_ID}"]`;
  if (document.querySelector(selector) !== null) return () => {
  };
  const tag = document.createElement("style");
  tag.setAttribute("data-plugin-css", STYLE_ID);
  tag.textContent = STYLESHEET;
  document.head.appendChild(tag);
  return () => {
    tag.remove();
  };
}
function registerPanels(ctx) {
  const slots = ctx.slots;
  const disposers = [];
  disposers.push(
    slots.inject(
      "sidebar.panellist",
      () => slots.register(
        { name: "sidebar.panellist", id: PANEL_ID, order: 30, label: () => t("entry.label") },
        PanelIcon
      )
    )
  );
  disposers.push(
    slots.inject(
      "main",
      () => slots.register({ name: "main", key: PANEL_ID }, () => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Panel, { t }))
    )
  );
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}
var inject = ["slots", "locale"];
function apply(ctx) {
  ctx.effect(installStyles, "local-ai-workstation: stylesheet");
  ctx.effect(() => {
    try {
      return ctx.locale.register(NS, { zh, en });
    } catch {
      return () => {
      };
    }
  }, "local-ai-workstation: dictionaries");
  try {
    translate = ctx.locale.bind(NS);
  } catch {
  }
  ctx.effect(() => registerPanels(ctx), "local-ai-workstation: panels");
}

    return module.exports;
  },
});
