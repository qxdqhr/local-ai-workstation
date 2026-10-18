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

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// ../ui/src/api.ts
var DEFAULT_BASE = "/api";
var base = DEFAULT_BASE;
function setApiBase(next) {
  const trimmed = String(next ?? "").replace(/\/+$/, "");
  base = trimmed === "" || trimmed === "/" ? DEFAULT_BASE : trimmed;
}

// ../ui/src/primitives.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}
function Button({ tone = "default", busy = false, disabled, className, children, ...rest }) {
  const inactive = disabled || busy;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      disabled: inactive,
      className: cx(
        "ws-btn",
        tone === "primary" && "ws-btn-primary",
        tone === "danger" && "ws-btn-danger",
        inactive ? "cursor-default text-ws-dim" : "cursor-pointer",
        className
      ),
      ...rest,
      children
    }
  );
}
function Card({ title, actions, status, className, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: cx("ws-card min-w-0", className), children: [
    title ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "ws-eyebrow justify-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "flex items-center", children: [
        status === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "span",
          {
            "aria-hidden": "true",
            className: cx(
              "mr-1.5 inline-block size-[7px] rounded-full",
              status ? "bg-ws-ok" : "bg-ws-bad"
            )
          }
        ),
        title
      ] }),
      actions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "normal-case tracking-normal", children: actions }) : null
    ] }) : null,
    children
  ] });
}
function Pill({ state, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cx("ws-pill", state === "on" && "ws-pill-on", state === "off" && "ws-pill-off"), children });
}

// ../ui/src/shell.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
var defaultNavigate = (href) => {
  if (typeof window !== "undefined") window.location.assign(href);
};
var defaultRefresh = () => {
  if (typeof window !== "undefined") window.location.reload();
};
var ShellContext = (0, import_react2.createContext)({ navigate: defaultNavigate, refresh: defaultRefresh });
function ShellProvider({
  navigate,
  refresh,
  children
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    ShellContext.Provider,
    {
      value: { navigate: navigate ?? defaultNavigate, refresh: refresh ?? defaultRefresh },
      children
    }
  );
}

// .build/styles.ts
var STYLESHEET = '/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */\n@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){*,:before,:after,::backdrop{--tw-rotate-x:initial;--tw-rotate-y:initial;--tw-rotate-z:initial;--tw-skew-x:initial;--tw-skew-y:initial;--tw-border-style:solid;--tw-leading:initial;--tw-font-weight:initial;--tw-tracking:initial;--tw-shadow:0 0 #0000;--tw-shadow-color:initial;--tw-shadow-alpha:100%;--tw-inset-shadow:0 0 #0000;--tw-inset-shadow-color:initial;--tw-inset-shadow-alpha:100%;--tw-ring-color:initial;--tw-ring-shadow:0 0 #0000;--tw-inset-ring-color:initial;--tw-inset-ring-shadow:0 0 #0000;--tw-ring-inset:initial;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-offset-shadow:0 0 #0000;--tw-outline-style:solid;--tw-blur:initial;--tw-brightness:initial;--tw-contrast:initial;--tw-grayscale:initial;--tw-hue-rotate:initial;--tw-invert:initial;--tw-opacity:initial;--tw-saturate:initial;--tw-sepia:initial;--tw-drop-shadow:initial;--tw-drop-shadow-color:initial;--tw-drop-shadow-alpha:100%;--tw-drop-shadow-size:initial}}}@layer theme{.ws-app{--color-black:#000;--spacing:.25rem;--font-weight-semibold:600;--tracking-normal:0em;--leading-relaxed:1.625;--radius-lg:.5rem;--radius-xl:.75rem;--default-transition-duration:.15s;--default-transition-timing-function:cubic-bezier(.4, 0, .2, 1);--color-ws-bg:var(--dsw-alias-bg-base);--color-ws-surface:var(--dsw-alias-bg-layer-1);--color-ws-border:var(--dsw-alias-border-l1);--color-ws-border-strong:var(--dsw-alias-border-l2);--color-ws-text:var(--dsw-alias-label-primary);--color-ws-dim:var(--dsw-alias-label-secondary);--color-ws-idle:var(--dsw-alias-state-idle-primary);--color-ws-ok:var(--dsw-alias-state-success-primary);--color-ws-bad:var(--dsw-alias-state-error-primary);--color-ws-warn:var(--dsw-alias-state-warn-primary);--color-ws-brand:var(--dsw-alias-brand-primary);--font-ws-sans:"Segoe UI", "Microsoft YaHei", sans-serif;--font-ws-mono:Consolas, "Cascadia Mono", monospace}}@layer base{.ws-app{color:var(--color-ws-text);background:var(--color-ws-bg);font-family:var(--font-ws-sans);-webkit-font-smoothing:antialiased}.ws-app *,.ws-app :before,.ws-app :after{box-sizing:border-box}.ws-app :focus-visible{outline:2px solid var(--color-ws-brand);outline-offset:2px}}@layer components{.ws-card{border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);background-color:var(--color-ws-surface);padding-inline:calc(var(--spacing) * 3.5);padding-block:calc(var(--spacing) * 3);border-radius:10px}.ws-btn{appearance:none;justify-content:center;align-items:center;gap:calc(var(--spacing) * 1.5);border-radius:var(--radius-lg);border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);padding-inline:calc(var(--spacing) * 3.5);color:var(--color-ws-text);background-color:#0000;padding-block:7px;font-size:12.5px;display:inline-flex}.ws-btn-primary{border-color:var(--color-ws-brand);color:var(--color-ws-brand)}.ws-btn-danger{border-color:var(--color-ws-bad);color:var(--color-ws-bad)}.ws-field{box-sizing:border-box;appearance:none;border-radius:var(--radius-lg);border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);background-color:var(--color-ws-bg);width:100%;padding-inline:calc(var(--spacing) * 2.5);padding-block:calc(var(--spacing) * 1.5);font-family:var(--font-ws-mono);color:var(--color-ws-text);font-size:12.5px}.ws-eyebrow{margin-bottom:calc(var(--spacing) * 2);--tw-font-weight:var(--font-weight-semibold);font-size:11px;font-weight:var(--font-weight-semibold);--tw-tracking:.08em;letter-spacing:.08em;color:var(--color-ws-dim);text-transform:uppercase;align-items:center;display:flex}.ws-pill{border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);padding-inline:calc(var(--spacing) * 2);color:var(--color-ws-dim);border-radius:3.40282e38px;align-items:center;padding-block:1px;font-size:11px;display:inline-flex}.ws-pill-on{border-color:var(--color-ws-ok);color:var(--color-ws-ok)}.ws-pill-off{border-color:var(--color-ws-idle);color:var(--color-ws-idle)}}@layer utilities{.collapse{visibility:collapse}.invisible{visibility:hidden}.visible{visibility:visible}.sr-only{clip-path:inset(50%);white-space:nowrap;border-width:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.fixed{position:fixed}.relative{position:relative}.static{position:static}.sticky{position:sticky}.inset-0{inset:0}.z-50{z-index:50}.m-0{margin:0}.mx-auto{margin-inline:auto}.mt-0\\.5{margin-top:calc(var(--spacing) * .5)}.mt-1{margin-top:var(--spacing)}.mt-1\\.5{margin-top:calc(var(--spacing) * 1.5)}.mt-2{margin-top:calc(var(--spacing) * 2)}.mt-3{margin-top:calc(var(--spacing) * 3)}.mt-4{margin-top:calc(var(--spacing) * 4)}.mt-10{margin-top:calc(var(--spacing) * 10)}.mr-1\\.5{margin-right:calc(var(--spacing) * 1.5)}.-mb-px{margin-bottom:-1px}.mb-0{margin-bottom:0}.mb-3{margin-bottom:calc(var(--spacing) * 3)}.mb-4{margin-bottom:calc(var(--spacing) * 4)}.mb-6{margin-bottom:calc(var(--spacing) * 6)}.ml-1\\.5{margin-left:calc(var(--spacing) * 1.5)}.ml-auto{margin-left:auto}.box-border{box-sizing:border-box}.block{display:block}.flex{display:flex}.grid{display:grid}.hidden{display:none}.inline{display:inline}.inline-block{display:inline-block}.table{display:table}.size-3\\.5{width:calc(var(--spacing) * 3.5);height:calc(var(--spacing) * 3.5)}.size-\\[7px\\]{width:7px;height:7px}.h-full{height:100%}.max-h-48{max-height:calc(var(--spacing) * 48)}.min-h-screen{min-height:100vh}.w-\\[54px\\]{width:54px}.w-\\[60px\\]{width:60px}.w-\\[140px\\]{width:140px}.w-full{width:100%}.max-w-\\[560px\\]{max-width:560px}.max-w-\\[1100px\\]{max-width:1100px}.min-w-0{min-width:0}.flex-1{flex:1}.flex-none{flex:none}.grow{flex-grow:1}.transform{transform:var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,)}.cursor-default{cursor:default}.cursor-pointer{cursor:pointer}.resize{resize:both}.list-none{list-style-type:none}.\\[grid-template-columns\\:repeat\\(auto-fit\\,minmax\\(260px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.\\[grid-template-columns\\:repeat\\(auto-fit\\,minmax\\(320px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}.flex-col{flex-direction:column}.flex-wrap{flex-wrap:wrap}.items-baseline{align-items:baseline}.items-center{align-items:center}.items-start{align-items:flex-start}.justify-between{justify-content:space-between}.justify-center{justify-content:center}.justify-end{justify-content:flex-end}.gap-1{gap:var(--spacing)}.gap-1\\.5{gap:calc(var(--spacing) * 1.5)}.gap-2{gap:calc(var(--spacing) * 2)}.gap-3{gap:calc(var(--spacing) * 3)}.gap-3\\.5{gap:calc(var(--spacing) * 3.5)}.gap-4{gap:calc(var(--spacing) * 4)}.truncate{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.overflow-auto{overflow:auto}.rounded-\\[10px\\]{border-radius:10px}.rounded-full{border-radius:3.40282e38px}.rounded-lg{border-radius:var(--radius-lg)}.rounded-xl{border-radius:var(--radius-xl)}.border{border-style:var(--tw-border-style);border-width:1px}.border-b{border-bottom-style:var(--tw-border-style);border-bottom-width:1px}.border-b-2{border-bottom-style:var(--tw-border-style);border-bottom-width:2px}.border-transparent{border-color:#0000}.border-ws-bad{border-color:var(--color-ws-bad)}.border-ws-border{border-color:var(--color-ws-border)}.border-ws-brand{border-color:var(--color-ws-brand)}.border-ws-ok{border-color:var(--color-ws-ok)}.border-ws-warn{border-color:var(--color-ws-warn)}.bg-black\\/45{background-color:#00000073}@supports (color:color-mix(in lab, red, red)){.bg-black\\/45{background-color:color-mix(in oklab, var(--color-black) 45%, transparent)}}.bg-ws-bad{background-color:var(--color-ws-bad)}.bg-ws-bg{background-color:var(--color-ws-bg)}.bg-ws-ok{background-color:var(--color-ws-ok)}.bg-ws-surface{background-color:var(--color-ws-surface)}.p-0{padding:0}.p-5{padding:calc(var(--spacing) * 5)}.p-6{padding:calc(var(--spacing) * 6)}.px-2{padding-inline:calc(var(--spacing) * 2)}.px-3{padding-inline:calc(var(--spacing) * 3)}.px-8{padding-inline:calc(var(--spacing) * 8)}.py-1\\.5{padding-block:calc(var(--spacing) * 1.5)}.py-2{padding-block:calc(var(--spacing) * 2)}.py-2\\.5{padding-block:calc(var(--spacing) * 2.5)}.pt-7{padding-top:calc(var(--spacing) * 7)}.pt-9{padding-top:calc(var(--spacing) * 9)}.pb-10{padding-bottom:calc(var(--spacing) * 10)}.pb-16{padding-bottom:calc(var(--spacing) * 16)}.font-ws-mono{font-family:var(--font-ws-mono)}.font-ws-sans{font-family:var(--font-ws-sans)}.text-\\[11\\.5px\\]{font-size:11.5px}.text-\\[11px\\]{font-size:11px}.text-\\[12\\.5px\\]{font-size:12.5px}.text-\\[12px\\]{font-size:12px}.text-\\[13\\.5px\\]{font-size:13.5px}.text-\\[15px\\]{font-size:15px}.text-\\[20px\\]{font-size:20px}.text-\\[26px\\]{font-size:26px}.leading-relaxed{--tw-leading:var(--leading-relaxed);line-height:var(--leading-relaxed)}.font-semibold{--tw-font-weight:var(--font-weight-semibold);font-weight:var(--font-weight-semibold)}.tracking-normal{--tw-tracking:var(--tracking-normal);letter-spacing:var(--tracking-normal)}.whitespace-pre-wrap{white-space:pre-wrap}.text-ws-bad{color:var(--color-ws-bad)}.text-ws-brand{color:var(--color-ws-brand)}.text-ws-dim{color:var(--color-ws-dim)}.text-ws-text{color:var(--color-ws-text)}.text-ws-warn{color:var(--color-ws-warn)}.normal-case{text-transform:none}.no-underline{text-decoration-line:none}.accent-\\[var\\(--color-ws-brand\\)\\]{accent-color:var(--color-ws-brand)}.ring{--tw-ring-shadow:var(--tw-ring-inset,) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color,currentcolor);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.outline{outline-style:var(--tw-outline-style);outline-width:1px}.filter{filter:var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,)}.transition-colors{transition-property:color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,--tw-gradient-from,--tw-gradient-via,--tw-gradient-to;transition-timing-function:var(--tw-ease,var(--default-transition-timing-function));transition-duration:var(--tw-duration,var(--default-transition-duration))}.outline-none{--tw-outline-style:none;outline-style:none}.last\\:border-b-0:last-child{border-bottom-style:var(--tw-border-style);border-bottom-width:0}@media (hover:hover){.hover\\:border-ws-border-strong:hover{border-color:var(--color-ws-border-strong)}}.\\[\\&_strong\\]\\:text-ws-text strong{color:var(--color-ws-text)}}@property --tw-rotate-x{syntax:"*";inherits:false}@property --tw-rotate-y{syntax:"*";inherits:false}@property --tw-rotate-z{syntax:"*";inherits:false}@property --tw-skew-x{syntax:"*";inherits:false}@property --tw-skew-y{syntax:"*";inherits:false}@property --tw-border-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-leading{syntax:"*";inherits:false}@property --tw-font-weight{syntax:"*";inherits:false}@property --tw-tracking{syntax:"*";inherits:false}@property --tw-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-shadow-color{syntax:"*";inherits:false}@property --tw-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-inset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-shadow-color{syntax:"*";inherits:false}@property --tw-inset-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-ring-color{syntax:"*";inherits:false}@property --tw-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-ring-color{syntax:"*";inherits:false}@property --tw-inset-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-ring-inset{syntax:"*";inherits:false}@property --tw-ring-offset-width{syntax:"<length>";inherits:false;initial-value:0}@property --tw-ring-offset-color{syntax:"*";inherits:false;initial-value:#fff}@property --tw-ring-offset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-outline-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-blur{syntax:"*";inherits:false}@property --tw-brightness{syntax:"*";inherits:false}@property --tw-contrast{syntax:"*";inherits:false}@property --tw-grayscale{syntax:"*";inherits:false}@property --tw-hue-rotate{syntax:"*";inherits:false}@property --tw-invert{syntax:"*";inherits:false}@property --tw-opacity{syntax:"*";inherits:false}@property --tw-saturate{syntax:"*";inherits:false}@property --tw-sepia{syntax:"*";inherits:false}@property --tw-drop-shadow{syntax:"*";inherits:false}@property --tw-drop-shadow-color{syntax:"*";inherits:false}@property --tw-drop-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-drop-shadow-size{syntax:"*";inherits:false}';

// src/client/panel.tsx
var import_react3 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
var API = "/dsh-local/ws";
var BUILD_STAMP = "b5 \xB7 \u670D\u52A1\u542F\u505C + \u4F5C\u4E1A";
function PanelIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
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
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("rect", { x: "1.6", y: "2.4", width: "12.8", height: "11.2", rx: "1.8" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" })
      ]
    }
  );
}
function Row({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "flex items-baseline gap-3 border-b border-ws-border py-1.5 text-[12.5px] last:border-b-0", children });
}
function occupancy(service) {
  if (!service.listening) return null;
  if (service.pinned) return "\u6253\u5F00\u539F\u9875\u9762\u5360\u7528 GPU\uFF0C\u522B\u7684\u670D\u52A1\u8981\u7B49\u5B83\u505C\u4E0B";
  if (!service.owned) return "\u5916\u90E8\u8FDB\u7A0B\u5728\u542C\uFF0C\u542F\u52A8\u522B\u7684 GPU \u670D\u52A1\u524D\u8981\u5148\u505C\u6389\u5B83";
  return null;
}
function ServiceLine({
  service,
  pending,
  onAct
}) {
  const state = service.listening ? service.pinned ? "\u5360\u7528\u4E2D" : "\u5728\u542C" : "\u505C\u6B62";
  const hint = occupancy(service);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "border-b border-ws-border py-1.5 last:border-b-0", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-baseline gap-3 text-[12.5px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "w-[140px] flex-none truncate text-ws-text", children: service.label }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "w-[54px] flex-none font-ws-mono text-[11.5px] text-ws-dim", children: service.port }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pill, { state: service.listening ? "on" : "off", children: state }),
      service.owned ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "text-[11px] text-ws-dim", children: "\u672C\u63D2\u4EF6\u542F\u52A8" }) : null
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mt-1 mb-0 text-[11.5px] text-ws-warn", children: hint }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mt-1.5 flex gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { disabled: service.listening || pending, onClick: () => onAct(service.id, "start"), children: pending ? "\u8FDB\u884C\u4E2D" : "\u542F\u52A8" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { disabled: !service.listening || pending, onClick: () => onAct(service.id, "stop"), children: "\u505C\u6B62" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { disabled: !service.url || pending, onClick: () => onAct(service.id, "open"), children: "\u6253\u5F00" })
    ] })
  ] });
}
function JobLine({ job, onLog }) {
  const tone = job.status === "failed" ? "off" : job.status === "running" ? "on" : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Row, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "min-w-0 flex-1 truncate font-ws-mono text-[11.5px] text-ws-dim", title: job.id, children: job.id }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "w-[60px] flex-none text-[11.5px] text-ws-dim", children: job.type }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pill, { state: tone, children: job.status }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "flex-none text-[11.5px] text-ws-brand", onClick: () => onLog(job.id), children: "\u65E5\u5FD7" })
  ] });
}
function Panel({ t: t2 }) {
  const [services, setServices] = (0, import_react3.useState)(null);
  const [jobs, setJobs] = (0, import_react3.useState)(null);
  const [error, setError] = (0, import_react3.useState)("");
  const [blocker, setBlocker] = (0, import_react3.useState)(null);
  const [pendingId, setPendingId] = (0, import_react3.useState)("");
  const [log, setLog] = (0, import_react3.useState)(null);
  const [busy, setBusy] = (0, import_react3.useState)(true);
  const load = (0, import_react3.useCallback)(async () => {
    setBusy(true);
    setError("");
    try {
      const [servicesRes, jobsRes] = await Promise.all([
        fetch(`${API}/services`, { cache: "no-store" }),
        fetch(`${API}/jobs?limit=10`, { cache: "no-store" })
      ]);
      if (!servicesRes.ok) throw new Error(`services \u2192 HTTP ${servicesRes.status}`);
      if (!jobsRes.ok) throw new Error(`jobs \u2192 HTTP ${jobsRes.status}`);
      setServices(await servicesRes.json());
      setJobs(await jobsRes.json());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);
  (0, import_react3.useEffect)(() => {
    void load();
  }, [load]);
  const act = (0, import_react3.useCallback)(async (id, action) => {
    setPendingId(id);
    setError("");
    setBlocker(null);
    try {
      const response = await fetch(`${API}/services/${encodeURIComponent(id)}/${action}`, { method: "POST" });
      const data = await response.json();
      if (!response.ok || data.ok === false) {
        setError(data.error || `HTTP ${response.status}`);
        if (data.code === "gpu_busy" && data.blocker) setBlocker(data.blocker);
        return;
      }
      if (action === "open" && data.url) window.open(data.url, "_blank", "noopener");
      if (data.services && services) setServices({ ...services, services: data.services });
      else await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setPendingId("");
    }
  }, [load, services]);
  const openLog = (0, import_react3.useCallback)(async (id) => {
    setError("");
    try {
      const response = await fetch(`${API}/jobs/${encodeURIComponent(id)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || `HTTP ${response.status}`);
        return;
      }
      setLog({ id, text: data.log?.trim() ? data.log : "\uFF08\u8FD9\u4EFD\u4F5C\u4E1A\u8FD8\u6CA1\u6709\u65E5\u5FD7\uFF09" });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, []);
  const running = services?.services.filter((item) => item.listening).length ?? 0;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      "data-ws-build": "b5",
      className: "ws-app box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "mb-4 flex items-start justify-between gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("h1", { className: "m-0 flex items-center gap-2 text-[20px] font-semibold", children: [
              t2("panel.title"),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pill, { state: running > 0 ? "on" : "off", children: running > 0 ? `${running} \u4E2A\u5728\u8DD1` : "\u5168\u90E8\u505C\u6B62" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "mt-1.5 mb-0 font-ws-mono text-[11.5px] text-ws-dim", children: BUILD_STAMP }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "mt-1 mb-0 text-[11.5px] text-ws-dim", children: [
              "\u5F15\u64CE\u6839\u76EE\u5F55\uFF1A",
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "font-ws-mono", children: services?.root ?? "\u2014" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: () => void load(), busy, className: "flex-none", children: busy ? t2("panel.probing") : t2("panel.refresh") })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad", children: [
          t2("panel.error"),
          ": ",
          error,
          blocker ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Button, { className: "mt-2", onClick: () => void act(blocker.serviceId, "stop"), children: [
            "\u505C\u6389 ",
            blocker.label
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card, { title: "\u670D\u52A1", status: running > 0, children: services?.services.length ? services.services.map((service) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            ServiceLine,
            {
              service,
              pending: pendingId === service.id,
              onAct: (id, action) => void act(id, action)
            },
            service.id
          )) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u6CA1\u6709\u670D\u52A1\u8BB0\u5F55\u3002" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Card, { title: "\u4F5C\u4E1A", children: [
            jobs?.jobs.length ? jobs.jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(JobLine, { job, onLog: (id) => void openLog(id) }, job.id)) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u8FD8\u6CA1\u6709\u4F5C\u4E1A\u3002" }),
            log ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("pre", { className: "mt-2 mb-0 max-h-48 overflow-auto whitespace-pre-wrap font-ws-mono text-[11px] text-ws-dim", children: [
              log.id,
              "\n",
              log.text
            ] }) : null
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "mt-4 mb-0 text-[11.5px] text-ws-dim", children: [
          t2("fact.route"),
          ": POST ",
          API,
          "/services/<id>/start|stop|open \xB7 POST ",
          API,
          "/jobs \xB7 POST ",
          API,
          "/jobs/<id>/cancel"
        ] })
      ]
    }
  );
}

// src/client/index.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var NS = "local-ai-workstation";
var PANEL_ID = "local-ai-workstation";
var STYLE_ID = `${PANEL_ID}:stylesheet`;
var API_PREFIX = "/dsh-local/ws";
function navigateInPanel(href) {
  console.info("[local-ai-workstation] navigate", href);
}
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
  "state.live": "\u5728\u7EBF",
  "state.idle": "\u5F85\u547D",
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
  "state.live": "live",
  "state.idle": "idle",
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
      () => slots.register({ name: "main", key: PANEL_ID }, () => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ShellProvider, { navigate: navigateInPanel, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Panel, { t }) }))
    )
  );
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}
var inject = ["slots", "locale"];
function apply(ctx) {
  setApiBase(API_PREFIX);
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
  const disposePanels = registerPanels(ctx);
  ctx.effect(() => disposePanels, "local-ai-workstation: panels");
}

    return module.exports;
  },
});
