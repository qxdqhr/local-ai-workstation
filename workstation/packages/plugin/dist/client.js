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

// packages/ui/src/api.ts
var DEFAULT_BASE = "/api";
var base = DEFAULT_BASE;
function setApiBase(next) {
  const trimmed = String(next ?? "").replace(/\/+$/, "");
  base = trimmed === "" || trimmed === "/" ? DEFAULT_BASE : trimmed;
}
function getApiBase() {
  return base;
}
function api(path) {
  if (typeof path !== "string" || !path.startsWith("/")) {
    throw new Error(`api() \u53EA\u63A5\u53D7\u4EE5 / \u5F00\u5934\u7684\u8DEF\u5F84\uFF0C\u6536\u5230\uFF1A${String(path)}`);
  }
  return `${base}${path}`;
}
function routeMissingMessage(body) {
  if (!body || typeof body !== "object") return null;
  const error = body.error;
  if (error === "not found") return "\u5BBF\u4E3B\u8FD8\u6CA1\u52A0\u8F7D\u8FD9\u6761\u8DEF\u7531\uFF0C\u91CD\u542F DSH \u540E\u518D\u8BD5";
  return null;
}

// packages/ui/src/primitives.tsx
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
        "box-border inline-flex appearance-none items-center justify-center gap-1.5 rounded-lg border bg-transparent px-3.5 py-[7px] text-[12.5px] transition-colors",
        "enabled:hover:border-ws-border-strong enabled:hover:bg-ws-raised",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand",
        tone === "default" && "border-ws-border",
        tone === "primary" && "border-ws-brand",
        tone === "danger" && "border-ws-bad",
        inactive ? "cursor-default text-ws-dim" : cx("cursor-pointer", tone === "danger" ? "text-ws-bad" : tone === "primary" ? "text-ws-brand" : "text-ws-text"),
        className
      ),
      ...rest,
      children
    }
  );
}
var fieldClass = "box-border w-full appearance-none rounded-lg border border-ws-border bg-ws-bg px-2.5 py-1.5 font-ws-mono text-[12.5px] text-ws-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ws-brand";
function Input({ className, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: cx(fieldClass, className), ...rest });
}
function Textarea({ className, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: cx(fieldClass, "font-ws-sans leading-relaxed", className), ...rest });
}
function Select({ className, children, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: cx(fieldClass, "cursor-pointer", className), ...rest, children });
}
function Checkbox({
  label,
  className,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: cx("flex cursor-pointer items-center gap-2 text-[12.5px] text-ws-text", className), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", className: "size-3.5 accent-[var(--color-ws-brand)]", ...rest }),
    label
  ] });
}
function Field({ label, htmlFor, hint, error, children }) {
  const generated = (0, import_react.useId)();
  const control = import_react.Children.only(children);
  if (!(0, import_react.isValidElement)(control)) {
    throw new Error("Field requires one form control");
  }
  const id = htmlFor ?? control.props.id ?? `ws-field-${generated}`;
  const hintId = hint ? `${id}-hint` : void 0;
  const errorId = error ? `${id}-error` : void 0;
  const describedBy = [control.props["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") || void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col gap-1.5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: id, className: "text-ws-dim", children: label }),
    (0, import_react.cloneElement)(control, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : control.props["aria-invalid"] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { id: errorId, className: "m-0 text-ws-bad", children: error }) : null,
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { id: hintId, className: "m-0 text-ws-dim", children: hint }) : null
  ] });
}
function Card({ title, actions, status, className, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: cx("box-border min-w-0 rounded-[10px] border border-ws-border bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-ws-surface)_96%,var(--color-ws-brand)_4%),var(--color-ws-surface))] px-3.5 py-3 shadow-ws-card", className), children: [
    title ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "mb-2 flex items-center justify-between font-semibold uppercase tracking-[0.08em] text-ws-dim", children: [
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
var TabsContext = (0, import_react.createContext)(null);
function TabsScope({ value, children }) {
  const id = (0, import_react.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabsContext.Provider, { value: { id, value }, children });
}
function TabPanel({ tab, children, className }) {
  const scope = (0, import_react.useContext)(TabsContext);
  if (!scope) throw new Error("TabPanel requires TabsScope");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "tabpanel", id: scope.id + "-panel-" + tab, "aria-labelledby": scope.id + "-" + tab, hidden: scope.value !== tab, tabIndex: 0, className, children });
}
function Tabs({ items, value, onChange, label }) {
  const generated = (0, import_react.useId)();
  const scope = (0, import_react.useContext)(TabsContext);
  const id = scope?.id ?? generated;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "tablist", "aria-label": label, className: "ws-tabbar", onKeyDown: (event) => {
    const current = items.findIndex((item) => item.key === value);
    const next = event.key === "ArrowRight" ? (current + 1) % items.length : event.key === "ArrowLeft" ? (current - 1 + items.length) % items.length : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : -1;
    if (next < 0 || !items[next]) return;
    event.preventDefault();
    onChange(items[next].key);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }, children: items.map((item) => {
    const active = item.key === value;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        role: "tab",
        id: `${id}-${item.key}`,
        "aria-selected": active,
        "aria-controls": `${id}-panel-${item.key}`,
        tabIndex: active ? 0 : -1,
        onClick: () => onChange(item.key),
        className: active ? "ws-tab is-active" : "ws-tab",
        children: [
          item.label,
          typeof item.count === "number" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ws-tab-count", children: item.count }) : null
        ]
      },
      item.key
    );
  }) });
}
function Dialog({ open, title, onClose, children, footer }) {
  const panel = (0, import_react.useRef)(null);
  const close = (0, import_react.useRef)(onClose);
  close.current = onClose;
  (0, import_react.useEffect)(() => {
    if (!open) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(panel.current?.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
    ) ?? []).filter((element) => element.tabIndex >= 0 && !element.closest("[hidden], [inert]") && element.getClientRects().length > 0);
    const focusFirst = () => (focusable()[0] ?? panel.current)?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
      }
      if (event.key === "Tab") {
        const elements = focusable();
        const index = elements.indexOf(document.activeElement);
        if (!elements.length || index < 0 || (event.shiftKey ? index === 0 : index === elements.length - 1)) {
          event.preventDefault();
          (event.shiftKey ? elements.at(-1) ?? panel.current : elements[0] ?? panel.current)?.focus();
        }
      }
    };
    const onFocus = (event) => {
      if (!panel.current?.contains(event.target)) focusFirst();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocus);
    focusFirst();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocus);
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);
  if (!open) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      className: "fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6",
      onMouseDown: (event) => {
        if (event.target === event.currentTarget) onClose();
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          ref: panel,
          tabIndex: -1,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title,
          className: "w-full max-w-[560px] rounded-xl border border-ws-border bg-ws-surface p-5 outline-none",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "m-0 font-semibold text-ws-text", children: title }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-3 text-ws-text", children }),
            footer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-4 flex justify-end gap-2", children: footer }) : null
          ]
        }
      )
    }
  );
}
function Pill({ state, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "span",
    {
      className: cx(
        "box-border inline-flex items-center rounded-full border border-ws-border px-2 py-px text-[11px] text-ws-dim",
        state === "on" && "border-[color-mix(in_srgb,var(--color-ws-ok)_55%,var(--color-ws-dim))] text-[color-mix(in_srgb,var(--color-ws-ok)_55%,var(--color-ws-text))]",
        state === "off" && "border-ws-border text-ws-dim"
      ),
      children
    }
  );
}

// packages/ui/src/tabs.ts
var SECTION_KEYS = ["hub", "jobs", "script", "comic", "dub", "animate", "cloud", "models", "settings", "prompts"];
var SECTION_DEFS = [
  { key: "hub", label: "\u6982\u89C8", root: "/" },
  { key: "jobs", label: "\u5355\u6B21\u751F\u6210", root: "/jobs" },
  { key: "script", label: "\u811A\u672C\u6784\u5EFA", root: "/script" },
  { key: "comic", label: "\u6F2B\u753B\u6784\u5EFA", root: "/comic" },
  { key: "dub", label: "\u6709\u58F0\u6F2B\u753B", root: "/dub" },
  { key: "animate", label: "\u52A8\u753B\u751F\u6210", root: "/animate" },
  { key: "cloud", label: "\u4E91\u7AEF\u751F\u6210", root: "/cloud" },
  { key: "models", label: "\u6A21\u578B\u7BA1\u7406", root: "/models" },
  { key: "settings", label: "\u5DE5\u4F5C\u7AD9\u8BBE\u7F6E", root: "/settings" },
  { key: "prompts", label: "\u63D0\u793A\u8BCD", root: "/prompts" }
];
var SECTION_BY_KEY = Object.fromEntries(
  SECTION_DEFS.map((def) => [def.key, def])
);
function normalizePath(input) {
  const raw = String(input ?? "").split("#")[0]?.split("?")[0]?.trim() ?? "";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  const trimmed = withSlash.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}
function sectionForPath(path) {
  const head = normalizePath(path).split("/")[1] ?? "";
  switch (head) {
    case "comic":
      return "comic";
    case "script":
      return "script";
    case "dub":
      return "dub";
    case "animate":
      return "animate";
    case "cloud":
      return "cloud";
    case "models":
      return "models";
    case "jobs":
      return "jobs";
    case "settings":
      return "settings";
    case "prompts":
      return "prompts";
    default:
      return "hub";
  }
}
function initialTabState() {
  const paths = Object.fromEntries(SECTION_DEFS.map((def) => [def.key, def.root]));
  const visited = Object.fromEntries(SECTION_DEFS.map((def) => [def.key, def.key === "hub"]));
  return { active: "hub", paths, visited };
}
function navigateTab(state, href) {
  const path = normalizePath(href);
  const section = sectionForPath(path);
  if (state.visited[section] && state.paths[section] === path) {
    return state.active === section ? state : { ...state, active: section };
  }
  return {
    ...state,
    active: section,
    paths: { ...state.paths, [section]: path },
    visited: { ...state.visited, [section]: true }
  };
}
function activateSectionTab(state, section) {
  if (state.active === section) return state;
  return {
    ...state,
    active: section,
    visited: { ...state.visited, [section]: true }
  };
}
function tabReducer(state, action) {
  switch (action.type) {
    case "navigate":
      return navigateTab(state, action.href);
    case "activate":
      return activateSectionTab(state, action.section);
    default:
      return state;
  }
}

// packages/ui/src/app/route-state.ts
function parseRoute(input) {
  try {
    const raw = input.startsWith("#/ws") ? input.slice(4) || "/" : input;
    if (!raw.startsWith("/") || raw.startsWith("//")) throw Error();
    const url = new URL(raw, "https://workstation.invalid");
    const parts = url.pathname.split("/").filter(Boolean);
    const def = SECTION_DEFS.find((item) => item.root === "/" + (parts[0] ?? ""));
    if (!parts.length) return { href: "/" + url.search, section: "hub", name: "", search: url.search };
    if (!def || parts.length > 2) throw Error();
    if (parts.length === 2 && !["comic", "script", "dub", "animate"].includes(def.key)) throw Error();
    const name = parts[1] ? decodeURIComponent(parts[1]) : "";
    if (name.includes("/") || name.includes("\\") || name === "." || name === "..") throw Error();
    const pathname = def.root + (name ? "/" + encodeURIComponent(name) : "");
    return { href: pathname + url.search, section: def.key, name, search: url.search };
  } catch {
    return { href: "/", section: "hub", name: "", search: "" };
  }
}
var routeHref = (href) => "#/ws" + parseRoute(href).href;
function routeReducer(state, action) {
  if (action.type === "activate") return tabReducer(state, action);
  const route = parseRoute(action.href);
  const next = tabReducer(state, { type: "navigate", href: route.href });
  return { ...next, paths: { ...next.paths, [route.section]: route.href } };
}
function restoreRouteState() {
  let state = initialTabState();
  if (typeof window === "undefined") return state;
  try {
    const stored = JSON.parse(sessionStorage.getItem("ws:routes:v1") || "null");
    const previousRoute = localStorage.getItem("ws:last-route:v1");
    if (!stored && !window.location.hash.startsWith("#/ws") && previousRoute) {
      state = routeReducer(state, { type: "navigate", href: previousRoute });
    }
    for (const def of SECTION_DEFS) {
      const href = stored?.paths?.[def.key];
      if (typeof href === "string" && parseRoute(href).section === def.key) state.paths[def.key] = parseRoute(href).href;
    }
    if (!window.location.hash.startsWith("#/ws") && stored?.active && SECTION_DEFS.some((d) => d.key === stored.active)) {
      state = routeReducer(state, { type: "navigate", href: state.paths[stored.active] });
    }
  } catch {
  }
  if (window.location.hash.startsWith("#/ws")) state = routeReducer(state, { type: "navigate", href: parseRoute(window.location.hash).href });
  return state;
}
function viewUrl() {
  const route = window.location.hash.startsWith("#/ws") ? parseRoute(window.location.hash).href : "/" + window.location.search;
  return new URL(route, "https://workstation.invalid");
}
function writeViewUrl(url, replace = false) {
  window.history[replace ? "replaceState" : "pushState"](null, "", routeHref(url.pathname + url.search));
  window.dispatchEvent(new Event("ws:route"));
}

// packages/ui/src/shell.tsx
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
function useShell() {
  return (0, import_react2.useContext)(ShellContext);
}
function Link({ href, onClick, children, ...rest }) {
  const { navigate } = useShell();
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "a",
    {
      href: href.startsWith("/") ? routeHref(href) : href,
      onClick: (event) => {
        onClick?.(event);
        if (event.defaultPrevented || rest.target && rest.target !== "_self" || rest.download !== void 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (!href.startsWith("/")) return;
        event.preventDefault();
        navigate(href);
      },
      ...rest,
      children
    }
  );
}

// packages/ui/src/shared/api/use-domain-resource.ts
var import_react4 = require("react");

// packages/ui/src/app/section-active.ts
var import_react3 = require("react");
var SectionActiveContext = (0, import_react3.createContext)(true);
var useSectionActive = () => (0, import_react3.useContext)(SectionActiveContext);

// packages/ui/src/shared/api/request.ts
var ApiError = class extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
    this.name = "ApiError";
  }
};
var errorMessage = (error) => error instanceof Error ? error.message : String(error);
var isCancelled = (error) => error instanceof Error && error.name === "AbortError";
async function request(path, init = {}) {
  const response = await fetch(api(path), { cache: "no-store", ...init });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : void 0;
  } catch {
    throw new ApiError(`Invalid JSON (HTTP ${response.status})`, response.status, void 0);
  }
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body ? String(body.error) : `HTTP ${response.status}`;
    throw new ApiError(routeMissingMessage(body) || message, response.status, body);
  }
  return body;
}
var events = new EventTarget();
var channelKey = "ws:invalidate:v1";
function invalidate(domain, project) {
  const detail = { domain, project, version: `${Date.now()}-${Math.random()}` };
  events.dispatchEvent(new CustomEvent("invalidate", { detail }));
  try {
    localStorage.setItem(channelKey, JSON.stringify(detail));
  } catch {
  }
}
function onInvalidated(domain, listener, project) {
  const matches = (detail) => detail.domain === domain && (!project || !detail.project || detail.project === project);
  const local = (event) => {
    if (matches(event.detail)) listener();
  };
  const remote = (event) => {
    if (event.key !== channelKey || !event.newValue) return;
    try {
      if (matches(JSON.parse(event.newValue))) listener();
    } catch {
    }
  };
  events.addEventListener("invalidate", local);
  window.addEventListener("storage", remote);
  return () => {
    events.removeEventListener("invalidate", local);
    window.removeEventListener("storage", remote);
  };
}
async function mutate(domain, path, body, method = "PUT", project) {
  const result = await request(path, { method, headers: { "content-type": "application/json" }, body: body === void 0 ? void 0 : JSON.stringify(body) });
  if (result && typeof result === "object" && "ok" in result && result.ok === false) {
    throw new ApiError("error" in result ? String(result.error) : "Request rejected", 200, result);
  }
  invalidate(domain, project);
  return result;
}

// packages/ui/src/shared/api/use-domain-resource.ts
function useDomainResource(load2, domain, project, pollMs = 0) {
  const active = useSectionActive();
  const [data, setData] = (0, import_react4.useState)(null);
  const [error, setError] = (0, import_react4.useState)("");
  const [loading, setLoading] = (0, import_react4.useState)(false);
  const serial = (0, import_react4.useRef)(0);
  const [revision, setRevision] = (0, import_react4.useState)(0);
  (0, import_react4.useEffect)(() => {
    if (!active) return;
    let controller = null;
    let timer;
    const refresh = async () => {
      clearTimeout(timer);
      setLoading(true);
      controller?.abort();
      const requestController = new AbortController();
      controller = requestController;
      const current = ++serial.current;
      try {
        const next = await load2(requestController.signal);
        if (!requestController.signal.aborted && current === serial.current) {
          setData(next);
          setError("");
        }
      } catch (problem) {
        if (!isCancelled(problem) && current === serial.current) setError(errorMessage(problem));
      } finally {
        if (current === serial.current) setLoading(false);
        if (pollMs > 0 && !requestController.signal.aborted && current === serial.current) timer = setTimeout(() => void refresh(), pollMs);
      }
    };
    void refresh();
    const unsubscribe = onInvalidated(domain, () => void refresh(), project);
    return () => {
      ++serial.current;
      clearTimeout(timer);
      controller?.abort();
      unsubscribe();
    };
  }, [active, load2, domain, project, pollMs, revision]);
  return { data, error, loading, refresh: () => setRevision((value) => value + 1) };
}

// packages/ui/src/shared/api/models-client.ts
var modelsClient = {
  list: (signal) => request("/models", { signal }),
  use: (id) => mutate("models", "/models", { action: "use", id }, "POST")
};

// packages/ui/src/shared/api/lora-catalog-client.ts
var endpoint = (name) => `/loras/${encodeURIComponent(name)}`;
async function json(path, method, body) {
  return (await request(path, { method, headers: { "content-type": "application/json" }, body: body === void 0 ? void 0 : JSON.stringify(body) })).data;
}
var loraCatalogClient = {
  list: async (signal) => (await request("/loras", { signal })).items ?? [],
  save: (name, body) => json(name === null ? "/loras" : endpoint(name), name === null ? "POST" : "PATCH", body),
  remove: (name, purge = false) => json(endpoint(name) + `?purge=${purge}`, "DELETE"),
  scan: () => json("/loras/import-local", "POST", { scan: true }),
  importLocal: (names) => json("/loras/import-local", "POST", { names }),
  preview: async (name, file) => {
    const body = new FormData();
    if (file) body.set("file", file);
    else body.set("remove", "true");
    return (await request(endpoint(name) + "/preview", { method: "POST", body })).data;
  }
};

// packages/ui/src/shared/ui/page-feedback.tsx
var import_react5 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
function PageError({ children, task = "\u64CD\u4F5C\u672A\u5B8C\u6210", recovery = "\u8BF7\u68C0\u67E5\u8BE6\u60C5\u4E2D\u7684\u5B57\u6BB5\u3001\u8DEF\u5F84\u6216\u4EFB\u52A1\u72B6\u6001\uFF0C\u4FEE\u6B63\u540E\u5728\u672C\u9875\u91CD\u65B0\u6267\u884C\uFF1B\u8BFB\u53D6\u4ECD\u5931\u8D25\u65F6\u68C0\u67E5\u5BF9\u5E94\u670D\u52A1\u8FDE\u63A5\u3002", onRetry }) {
  const details = (0, import_react5.useRef)(null);
  const [copy, setCopy] = (0, import_react5.useState)("");
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { role: "alert", className: "grid gap-2 text-ws-bad", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: task }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: recovery }),
    onRetry ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onRetry, children: "\u91CD\u8BD5\u8BFB\u53D6" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("summary", { children: "\u9519\u8BEF\u8BE6\u60C5" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { ref: details, children }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: () => {
        void navigator.clipboard.writeText(details.current?.textContent ?? "").then(() => setCopy("\u5DF2\u590D\u5236\u8BE6\u60C5"), () => setCopy("\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u9009\u4E2D\u8BE6\u60C5\u624B\u52A8\u590D\u5236"));
      }, children: "\u590D\u5236\u8BE6\u60C5" }),
      copy ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { role: "status", children: copy }) : null
    ] })
  ] });
}
function PageLoading({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "status", className: "text-ws-dim", children });
}
function PageEmpty({ children, title, action }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "grid gap-2 text-ws-dim", children: [
    title ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { className: "text-ws-text", children: title }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children }),
    action ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: action }) : null
  ] });
}

// packages/ui/src/comic/project-model-picker.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function ProjectModelPicker({ value, loras, onChange }) {
  const models = useDomainResource(modelsClient.list, "models");
  const catalog = useDomainResource(loraCatalogClient.list, "models");
  const selected = models.data?.items?.find((m) => m.id === value);
  const incompatible = loras.filter((l) => l.enabled !== false).filter((l) => {
    const a = catalog.data?.find((a2) => a2.name === l.name);
    return a && !a.baseModels.includes("*") && !a.baseModels.includes(value);
  });
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "grid gap-2 rounded-lg border border-ws-border p-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: "\u4F5C\u7528\u8303\u56F4\uFF1A\u4EC5\u5F53\u524D\u9879\u76EE / \u5F53\u524D\u98CE\u683C\u7EC4\u5E95\u6A21" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Select, { "aria-label": "\u9879\u76EE\u5E95\u6A21", value, onChange: (e) => onChange(e.target.value), children: [
      !models.data?.items?.some((m) => m.id === value) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value, children: value || "\u6CBF\u7528\u5168\u5C40\u9ED8\u8BA4" }) : null,
      models.data?.items?.map((m) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("option", { value: m.id, children: [
        m.label || m.id,
        " \xB7 ",
        m.id
      ] }, m.id))
    ] }),
    selected ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: "text-ws-dim", children: [
      "\u6743\u91CD\uFF1A",
      selected.checkpoint,
      " \xB7 \u63A8\u8350 ",
      selected.sampling?.steps,
      " \u6B65 / CFG ",
      selected.sampling?.cfg
    ] }) : null,
    selected?.files && Object.values(selected.files).some((v) => !v) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(PageError, { children: "\u8BE5\u5E95\u6A21\u6240\u9700\u6587\u4EF6\u5C1A\u672A\u9F50\u5168\uFF0C\u8BF7\u5230\u6A21\u578B\u7BA1\u7406\u68C0\u67E5\u3002" }) : null,
    models.error || catalog.error ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(PageError, { children: models.error || catalog.error }) : null,
    incompatible.length ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(PageError, { children: [
      "\u4EE5\u4E0B LoRA \u672A\u58F0\u660E\u517C\u5BB9\u5F53\u524D\u5E95\u6A21\uFF0C\u8BF7\u8C03\u6574\u7EC4\u5408\uFF1A",
      incompatible.map((l) => l.name).join("\u3001")
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "text-ws-dim", children: "\u4FDD\u5B58\u540E\u7528\u4E8E\u5F53\u524D\u9879\u76EE\u6216\u5206\u7EC4\u7684\u540E\u7EED\u751F\u6210\uFF0C\u4E0D\u66F4\u6539\u5168\u5C40\u9ED8\u8BA4\u3001\u5176\u4ED6\u5206\u7EC4\u548C\u5DF2\u6709\u56FE\u7247\u3002\u6A21\u578B\u9884\u8BBE\u4F1A\u5F71\u54CD\u91C7\u6837\u4E0E\u753B\u5E03\u9ED8\u8BA4\u503C\uFF1B\u8BF7\u5728\u4FDD\u5B58\u540E\u6838\u5BF9\u53C2\u6570\u518D\u751F\u6210\u3002" })
  ] });
}

// packages/ui/src/app/route-context.ts
var import_react6 = require("react");
var RouteContext = (0, import_react6.createContext)("/");
var useWorkspaceRoute = () => (0, import_react6.useContext)(RouteContext);

// packages/ui/src/app/model-route.ts
function modelOrigin(href) {
  const route = parseRoute(href);
  const query = new URLSearchParams(route.search);
  const candidate = query.get("returnTo");
  const back = candidate ? parseRoute(candidate) : null;
  const returnTo = back?.section === "comic" ? back.href : "/comic";
  return { project: query.get("project") || (back?.section === "comic" ? back.name : ""), run: query.get("run") || "", returnTo };
}
function modelPresetsHref(href) {
  const route = parseRoute(href);
  const query = new URLSearchParams(route.search);
  if (route.section === "models") {
    query.set("tab", "presets");
  } else {
    query.set("tab", "presets");
    query.set("returnTo", route.section === "comic" ? route.href : "/comic");
    if (route.section === "comic" && route.name) query.set("project", route.name);
  }
  return "/models?" + query.toString();
}

// packages/ui/src/comic/lora-config.tsx
var import_react7 = require("react");

// packages/ui/src/shared/api/lora-presets-client.ts
var loraPresetsClient = {
  list: async (signal) => (await request("/lora-presets", { signal })).items,
  save: async (body) => {
    const result = await request("/lora-presets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    invalidate("models");
    return result.item;
  }
};

// packages/ui/src/comic/lora-config.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function LoraConfig({ value, modelVersion, source, onChange, manageLink = true, scope = "project" }) {
  const shell = useShell();
  const route = useWorkspaceRoute();
  const catalog = useDomainResource(loraCatalogClient.list, "models");
  const presets = useDomainResource(loraPresetsClient.list, "models");
  const [query, setQuery] = (0, import_react7.useState)("");
  const [kind, setKind] = (0, import_react7.useState)("all");
  const [adding, setAdding] = (0, import_react7.useState)(false);
  const [name, setName] = (0, import_react7.useState)("");
  const [error, setError] = (0, import_react7.useState)("");
  const [busy, setBusy] = (0, import_react7.useState)(false);
  const [candidate, setCandidate] = (0, import_react7.useState)(null);
  const original = presets.data?.find((p) => p.id === source?.id);
  const changed2 = original && JSON.stringify(original.loras) !== JSON.stringify(value);
  function patch(index, next) {
    onChange(value.map((l, i) => i === index ? { ...l, ...next } : l), source);
  }
  async function save(update = false) {
    setBusy(true);
    setError("");
    try {
      const p = await loraPresetsClient.save({ name: update ? original?.name : name, modelVersion, loras: value, ...update && original ? { id: original.id, revision: original.revision, note: original.note } : {} });
      onChange(value, { id: p.id, name: p.name, revision: p.revision });
      setName("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid gap-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-ws-dim", children: [
      "\u4F5C\u7528\u8303\u56F4\uFF1A",
      scope === "global" ? "\u5168\u5C40\u516C\u5171\u7EC4\u5408\uFF1B\u4FDD\u5B58\u4E0D\u4F1A\u81EA\u52A8\u4FEE\u6539\u5DF2\u6709\u9879\u76EE\u3002" : "\u4EC5\u5F53\u524D\u9879\u76EE / \u5F53\u524D\u98CE\u683C\u7EC4\uFF1B\u4E0D\u66F4\u6539\u516C\u5171\u7EC4\u5408\u548C\u5176\u4ED6\u9879\u76EE\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-ws-dim", children: [
      source ? "\u6765\u6E90\uFF1A" + source.name + " \xB7 v" + source.revision + (original ? original.revision > source.revision ? " \xB7 \u6765\u6E90\u6709\u66F4\u65B0" : changed2 ? " \xB7 \u5DF2\u81EA\u5B9A\u4E49" : "" : presets.loading ? " \xB7 \u6765\u6E90\u8BFB\u53D6\u4E2D" : presets.error ? " \xB7 \u6765\u6E90\u8BFB\u53D6\u5931\u8D25" : presets.data ? " \xB7 \u6765\u6E90\u5DF2\u5220\u9664" : " \xB7 \u6765\u6E90\u5C1A\u672A\u8BFB\u53D6") : scope === "global" ? "\u516C\u5171\u7EC4\u5408\u914D\u7F6E" : "\u9879\u76EE\u81EA\u5B9A\u4E49\u914D\u7F6E",
      "\u3002\u914D\u7F6E\u4FDD\u5B58\u540E\u7528\u4E8E\u4E0B\u4E00\u6B21\u751F\u6210\u3002"
    ] }),
    manageLink ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => shell.navigate(modelPresetsHref(route)), children: "\u7BA1\u7406 LoRA \u7EC4\u5408 \u2192" }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: error }) : null,
    catalog.loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageLoading, { children: "\u8BFB\u53D6 LoRA \u8D44\u4EA7\u2026" }) : null,
    presets.loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageLoading, { children: "\u8BFB\u53D6 LoRA \u7EC4\u5408\u2026" }) : null,
    catalog.error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(PageError, { children: [
        catalog.error,
        catalog.data ? "\uFF08\u663E\u793A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u8D44\u4EA7\uFF09" : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: catalog.refresh, children: "\u91CD\u8BD5\u8D44\u4EA7" })
    ] }) : null,
    presets.error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(PageError, { children: [
        presets.error,
        presets.data ? "\uFF08\u663E\u793A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u7EC4\u5408\uFF09" : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: presets.refresh, children: "\u91CD\u8BD5\u7EC4\u5408" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { "aria-label": "\u9009\u62E9 LoRA \u7EC4\u5408", value: "", onChange: (e) => setCandidate(presets.data?.find((p) => p.id === e.target.value) ?? null), children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "", children: "\u9009\u62E9\u7EC4\u5408\uFF0C\u67E5\u770B\u53D8\u5316\u2026" }),
      presets.data?.map((p) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("option", { value: p.id, children: [
        p.name,
        " \xB7 ",
        p.loras.length,
        " \u9879 \xB7 ",
        p.modelVersion
      ] }, p.id))
    ] }),
    candidate ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Card, { title: "\u5E94\u7528 " + candidate.name, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u5F53\u524D ",
        value.length,
        " \u9879 \u2192 \u7EC4\u5408 ",
        candidate.loras.length,
        " \u9879\uFF1B\u4FDD\u7559\u753B\u9762\u63CF\u8FF0\u9884\u8BBE\u548C\u79CD\u5B50\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u65B0\u589E\uFF1A",
        candidate.loras.filter((l) => !value.some((v) => v.name === l.name)).map((l) => l.name).join("\u3001") || "\u65E0"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u79FB\u9664\uFF1A",
        value.filter((l) => !candidate.loras.some((v) => v.name === l.name)).map((l) => l.name).join("\u3001") || "\u65E0"
      ] }),
      candidate.loras.map((l) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        l.name,
        " \xB7 Model ",
        l.strength_model,
        " / CLIP ",
        l.strength_clip
      ] }, l.name)),
      candidate.modelVersion !== modelVersion || candidate.issues?.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: candidate.modelVersion !== modelVersion ? "\u7EC4\u5408\u5E95\u6A21\u4E0E\u5F53\u524D\u5E95\u6A21\u4E0D\u540C" : candidate.issues?.join("\uFF1B") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { tone: "primary", disabled: candidate.modelVersion !== modelVersion || !!candidate.issues?.length, onClick: () => {
        onChange(structuredClone(candidate.loras), { id: candidate.id, name: candidate.name, revision: candidate.revision });
        setCandidate(null);
      }, children: "\u66FF\u6362\u5F53\u524D\u914D\u7F6E" }),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setCandidate(null), children: "\u53D6\u6D88" })
    ] }) : null,
    value.length ? value.map((l, index) => {
      const asset = catalog.data?.find((a) => a.name === l.name);
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Card, { title: asset?.label || l.name, children: [
        !catalog.loading && !catalog.error && catalog.data ? !asset?.present ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: "\u6587\u4EF6\u7F3A\u5931" }) : !asset.baseModels.includes("*") && !asset.baseModels.includes(modelVersion) ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: "\u5E95\u6A21\u4E0D\u517C\u5BB9" }) : null : null,
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
            "Model",
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "number", min: -4, max: 4, step: 0.05, value: l.strength_model, onChange: (e) => patch(index, { strength_model: Number(e.target.value) }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
            "CLIP",
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "number", min: -4, max: 4, step: 0.05, value: l.strength_clip, onChange: (e) => patch(index, { strength_clip: Number(e.target.value) }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { disabled: !index, onClick: () => {
            const next = [...value];
            [next[index - 1], next[index]] = [next[index], next[index - 1]];
            onChange(next, source);
          }, children: "\u4E0A\u79FB" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { tone: "danger", onClick: () => onChange(value.filter((_, i) => i !== index), source), children: "\u79FB\u9664" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { type: "checkbox", checked: l.enabled !== false, onChange: (e) => patch(index, { enabled: e.target.checked }) }),
          "\u542F\u7528"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
          "\u89E6\u53D1\u8BCD",
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { value: l.trigger ?? asset?.trigger ?? "", onChange: (e) => patch(index, { trigger: e.target.value }) })
        ] })
      ] }, l.name);
    }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u672A\u4F7F\u7528 LoRA\uFF0C\u4EC5\u7528\u5E95\u6A21\u548C\u63D0\u793A\u8BCD\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setAdding(!adding), children: adding ? "\u6536\u8D77\u8D44\u4EA7\u9009\u62E9" : "\u6DFB\u52A0 LoRA" }),
    adding ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Dialog, { open: adding, title: "\u6DFB\u52A0 LoRA", onClose: () => setAdding(false), footer: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setAdding(false), children: "\u5B8C\u6210\u9009\u62E9" }), children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { "aria-label": "\u641C\u7D22 LoRA", placeholder: "\u641C\u7D22\u540D\u79F0\u3001\u6807\u7B7E\u3001\u89E6\u53D1\u8BCD", value: query, onChange: (e) => setQuery(e.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { "aria-label": "LoRA \u5206\u7C7B", value: kind, onChange: (e) => setKind(e.target.value), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "all", children: "\u5168\u90E8\u5206\u7C7B" }),
        ["style", "character", "detail", "slider", "other"].map((k) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { children: k }, k))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u4EC5\u5C55\u793A\u6587\u4EF6\u5B58\u5728\u4E14\u517C\u5BB9\u5F53\u524D\u5E95\u6A21\u7684\u8D44\u4EA7\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "grid max-h-80 gap-2 overflow-auto", children: catalog.data?.filter((a) => a.present && (a.baseModels.includes("*") || a.baseModels.includes(modelVersion)) && (kind === "all" || a.kind === kind) && [a.name, a.label, a.trigger, a.note].join(" ").toLowerCase().includes(query.toLowerCase())).map((a) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Button, { disabled: value.some((l) => l.name === a.name), onClick: () => onChange([...value, { name: a.name, trigger: a.trigger ?? "", enabled: true, strength_model: a.strengthHint?.model ?? 0.8, strength_clip: a.strengthHint?.clip ?? 0.8 }], source), children: [
        a.preview ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { loading: "lazy", className: "h-16 w-16 rounded object-cover", alt: "", src: api("/loras/preview/" + encodeURIComponent(a.name)) }) : null,
        a.label || a.name,
        value.some((l) => l.name === a.name) ? " \xB7 \u5DF2\u9009" : ""
      ] }, a.name)) })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { placeholder: "\u65B0\u7EC4\u5408\u540D\u79F0", value: name, onChange: (e) => setName(e.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { busy, disabled: !name.trim(), onClick: () => void save(), children: "\u53E6\u5B58\u4E3A\u7EC4\u5408" })
    ] })
  ] });
}
function LoraPresetsPage() {
  const models = useDomainResource(modelsClient.list, "models");
  const shell = useShell();
  const route = useWorkspaceRoute();
  const origin = modelOrigin(route);
  const resource = useDomainResource(loraPresetsClient.list, "models");
  const [selected, setSelected] = (0, import_react7.useState)(null);
  const [error, setError] = (0, import_react7.useState)("");
  const [busy, setBusy] = (0, import_react7.useState)(false);
  async function save() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      setSelected(await loraPresetsClient.save(selected));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid gap-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setSelected({ id: "", revision: 0, name: "\u65B0\u7EC4\u5408", modelVersion: models.data?.current ?? "", note: "", loras: [] }), children: "\u65B0\u5EFA\u7EC4\u5408" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => shell.navigate(origin.returnTo), children: origin.project ? "\u8FD4\u56DE\u6F2B\u753B\u9879\u76EE\uFF1A" + origin.project : "\u8FD4\u56DE\u6F2B\u753B\u5217\u8868" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u5728\u6F2B\u753B\u7684 LoRA \u9875\u5C06\u5F53\u524D\u642D\u914D\u53E6\u5B58\u4E3A\u7EC4\u5408\uFF1B\u8FD9\u91CC\u7EF4\u62A4\u516C\u5171\u7EC4\u5408\u3002\u66F4\u65B0\u4E0D\u4F1A\u81EA\u52A8\u4FEE\u6539\u5DF2\u6709\u9879\u76EE\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: error }) : null,
    resource.loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageLoading, { children: "\u8BFB\u53D6 LoRA \u7EC4\u5408\u2026" }) : null,
    resource.error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(PageError, { children: [
        resource.error,
        resource.data ? "\uFF08\u663E\u793A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u7EC4\u5408\uFF09" : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: resource.refresh, children: "\u91CD\u8BD5\u7EC4\u5408" })
    ] }) : null,
    resource.data?.map((p) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Card, { title: p.name, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        p.modelVersion,
        " \xB7 ",
        p.loras.length,
        " \u9879 \xB7 v",
        p.revision
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: p.note }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u5F15\u7528\uFF1A",
        p.usedBy?.join("\u3001") || "\u5C1A\u65E0\u9879\u76EE\u4F7F\u7528"
      ] }),
      p.issues?.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageError, { children: p.issues.join("\uFF1B") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setSelected(structuredClone(p)), children: "\u7F16\u8F91\u7EC4\u5408" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setSelected({ ...structuredClone(p), id: "", revision: 0, name: p.name + " \u526F\u672C" }), children: "\u590D\u5236\u7EC4\u5408" })
    ] }, p.id)),
    !resource.loading && !resource.error && resource.data?.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u7EC4\u5408", action: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setSelected({ id: "", revision: 0, name: "\u65B0\u7EC4\u5408", modelVersion: models.data?.current ?? "", note: "", loras: [] }), children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u7EC4\u5408" }), children: "\u9009\u62E9\u5E95\u6A21\u4E0E LoRA \u540E\u4FDD\u5B58\uFF0C\u9879\u76EE\u53EF\u6309\u9700\u9009\u7528\u5FEB\u7167\u3002" }) : null,
    selected ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Card, { title: "\u7F16\u8F91\u516C\u5171\u7EC4\u5408", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { "aria-label": "\u7EC4\u5408\u5E95\u6A21\u7248\u672C", value: selected.modelVersion, onChange: (e) => setSelected({ ...selected, modelVersion: e.target.value }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "", children: "\u9009\u62E9\u5E95\u6A21\u7248\u672C" }),
        models.data?.items?.map((m) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: m.id, children: m.label || m.id }, m.id))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { "aria-label": "\u7EC4\u5408\u540D\u79F0", value: selected.name, onChange: (e) => setSelected({ ...selected, name: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Textarea, { "aria-label": "\u7EC4\u5408\u8BF4\u660E", value: selected.note, onChange: (e) => setSelected({ ...selected, note: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(LoraConfig, { scope: "global", manageLink: false, value: selected.loras, modelVersion: selected.modelVersion, onChange: (loras) => setSelected({ ...selected, loras }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { busy, onClick: () => void save(), children: "\u4FDD\u5B58\u516C\u5171\u7EC4\u5408" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: () => setSelected(null), children: "\u5173\u95ED" })
    ] }) : null
  ] });
}

// packages/ui/src/shared/drafts/draft-store.ts
var import_react8 = require("react");
var writer = Math.random().toString(36).slice(2);
var draftKey = (domain, project, view = "") => `ws:draft:v1:${getApiBase()}:${domain}:${encodeURIComponent(project)}:${encodeURIComponent(view)}`;
function readDraft(key, server, validate) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved?.version === 1 && validate(saved.value)) {
      return { value: saved.value, recovered: true, conflict: saved.base !== JSON.stringify(server) };
    }
  } catch {
  }
  return { value: server, recovered: false, conflict: false };
}
function clearDraft(key) {
  try {
    localStorage.removeItem(key);
  } catch {
  }
}
function useDraftPersistence(key, value, dirty, base2, enabled, onConflict) {
  const callback = (0, import_react8.useRef)(onConflict);
  callback.current = onConflict;
  const blocked = (0, import_react8.useRef)(false);
  (0, import_react8.useEffect)(() => {
    blocked.current = false;
  }, [key]);
  (0, import_react8.useEffect)(() => {
    if (!enabled || !dirty || blocked.current) return;
    try {
      const prior = JSON.parse(localStorage.getItem(key) || "null");
      const baseline = prior?.version === 1 && typeof prior.base === "string" ? prior.base : JSON.stringify(base2);
      const record = { version: 1, writer, base: baseline, value, at: Date.now() };
      localStorage.setItem(key, JSON.stringify(record));
    } catch {
    }
  }, [key, value, dirty, base2, enabled]);
  (0, import_react8.useEffect)(() => {
    const changed2 = (event) => {
      if (event.key !== key) return;
      try {
        const next = event.newValue ? JSON.parse(event.newValue) : null;
        if (next?.writer === writer) return;
      } catch {
        return;
      }
      blocked.current = true;
      callback.current();
    };
    window.addEventListener("storage", changed2);
    return () => window.removeEventListener("storage", changed2);
  }, [key]);
}

// packages/ui/src/comic/use-comic-refresh.ts
var import_react9 = require("react");
function useComicRefresh({ project, loadDetail, jobStatus, dirtyRef, savingRef, setDraft, onConflict }) {
  const active = useSectionActive();
  (0, import_react9.useEffect)(() => {
    if (!active) return;
    let stopped = false;
    let inFlight = false;
    let timer;
    const pull = async () => {
      if (inFlight || stopped) return;
      inFlight = true;
      const clean = !dirtyRef.current && !savingRef.current;
      try {
        const next = await loadDetail();
        if (!stopped && clean && !dirtyRef.current && !savingRef.current) {
          setDraft((prev) => JSON.stringify(prev) === JSON.stringify(next.spec) ? prev : structuredClone(next.spec));
        }
      } catch (error) {
        if (!isCancelled(error)) {
        }
      } finally {
        inFlight = false;
        if (!stopped) timer = setTimeout(pull, jobStatus === "running" ? 1500 : 5e3);
      }
    };
    const unsubscribe = onInvalidated("comic", () => {
      if (dirtyRef.current) onConflict();
      else {
        clearTimeout(timer);
        void pull();
      }
    }, project);
    const offModels = onInvalidated("models", () => {
      clearTimeout(timer);
      void pull();
    });
    void pull();
    return () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
      offModels();
    };
  }, [active, project, loadDetail, jobStatus, dirtyRef, savingRef, setDraft]);
}

// packages/ui/src/comic/use-comic-actions.ts
var import_react10 = require("react");

// packages/ui/src/shared/api/domain-clients.ts
var namePath = (domain, name) => `/${domain}/${encodeURIComponent(name)}`;
var runQuery = (run) => run ? `?run=${encodeURIComponent(run)}` : "";
var comicClient = {
  list: (signal) => request("/comic", { signal }),
  detail: (name, run, signal) => request(`${namePath("comic", name)}/detail${runQuery(run)}`, { signal }),
  save: (name, run, spec) => mutate("comic", namePath("comic", name) + runQuery(run), { spec }, "PUT", name),
  generate: (name, run, action, extra) => mutate("comic", "/comic/jobs", { project: name, run, action, ...extra }, "POST", name),
  cancel: (id) => mutate("comic", `/comic/jobs/${encodeURIComponent(id)}`, void 0, "DELETE")
};
var scriptClient = {
  detail: (name, signal) => request(namePath("script", name), { signal }),
  list: (signal) => request("/script", { signal })
};
var dubClient = { detail: (name, signal) => request(namePath("dub", name), { signal }) };
var animateClient = { detail: (name, signal) => request(`${namePath("comic", name)}/animate`, { signal }) };

// packages/ui/src/comic/compose-fingerprint.ts
function bubble(b) {
  return [
    b.kind ?? "speech",
    b.at ?? null,
    b.size ?? null,
    b.tail ?? null,
    b.tail_from ?? null,
    b.tail_width ?? null,
    Boolean(b.no_tail),
    Boolean(b.no_fill),
    b.text ?? "",
    b.zh ?? ""
  ];
}
function composeFingerprint(spec, layout = null) {
  if (!spec) return "";
  const panels = (spec.panels ?? []).map((p) => [p.id ?? "", (p.dialogue ?? []).map(bubble)]);
  const pages = (spec.pages ?? []).map((p) => [
    p.page ?? 0,
    p.caption ?? "",
    p.panels ?? [],
    // 页级追加的气泡：键的顺序不该影响结论，所以按键名排一遍
    Object.keys(p.dialogue ?? {}).sort().map((k) => [k, (p.dialogue?.[k] ?? []).map(bubble)])
  ]);
  return JSON.stringify({ panels, pages, layout: layout ?? null });
}

// packages/ui/src/comic/use-comic-actions.ts
function useComicActions({ project, currentRun, dirty, draft, detail, job, jobStatus, savingRef, foreignDraft, loadDetail, setDirty, setBusy, setError, setNotice, setJob, setDetail, setDrift, setTab }) {
  const latestDraft = (0, import_react10.useRef)(draft);
  latestDraft.current = draft;
  async function saveFromButton() {
    const before = composeFingerprint(detail?.spec, detail?.layout);
    const hadPages = Boolean(detail?.pages.some((page) => page.image));
    const ok = await save();
    if (!ok) return;
    const after = composeFingerprint(draft, detail?.layout);
    if (!hadPages || before === after) return;
    if (jobStatus === "running") {
      setNotice("\u5BF9\u767D\u5DF2\u4FDD\u5B58\u3002\u6709\u4F5C\u4E1A\u6B63\u5728\u8DD1\uFF0C\u7B49\u5B83\u7ED3\u675F\u518D\u70B9\u4E00\u6B21\u300C\u62FC\u9875\u300D\uFF0C\u6210\u54C1\u624D\u4F1A\u8DDF\u4E0A\u3002");
      return;
    }
    await run("compose");
  }
  async function save() {
    if (!draft) return false;
    if (foreignDraft.current) {
      setError("\u8349\u7A3F\u5728\u53E6\u4E00\u7A97\u53E3\u53D1\u751F\u53D8\u5316\u3002\u8BF7\u4FDD\u7559\u5F53\u524D\u5185\u5BB9\u5E76\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u4FDD\u5B58\u3002");
      return false;
    }
    setBusy("save");
    setError("");
    savingRef.current = true;
    try {
      await comicClient.save(project, currentRun, draft);
      if (latestDraft.current === draft && !foreignDraft.current) {
        setDirty(false);
        clearDraft(draftKey("comic", project, currentRun ?? ""));
      }
      setNotice(`\u5DF2\u4FDD\u5B58 ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}`);
      await loadDetail();
      if (latestDraft.current !== draft || foreignDraft.current) {
        setNotice("More edits arrived while saving. Save again before generating.");
        return false;
      }
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      savingRef.current = false;
      setBusy("");
    }
  }
  async function run(action, extra = {}) {
    setError("");
    setNotice("");
    try {
      if (dirty) {
        setBusy("save");
        const ok = await save();
        if (!ok) {
          setNotice("");
          return;
        }
      }
      setBusy(action);
      const data = await comicClient.generate(project, currentRun, action, extra);
      if (action === "compose") setTab("pages");
      if (action === "contact") setTab("contact");
      if (data.job) setJob(data.job);
      if (data.validation) setDetail((prev) => prev ? { ...prev, validation: data.validation } : prev);
      if (data.drift) setDrift(data.drift);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }
  async function cancel() {
    if (!job) return;
    await comicClient.cancel(job.id);
  }
  return { saveFromButton, save, run, cancel };
}

// packages/ui/src/hub/runtime.ts
var import_react11 = require("react");
var import_react12 = require("react");
function useWorkstationRuntime() {
  const [services, setServices] = (0, import_react12.useState)(null);
  const [jobs, setJobs] = (0, import_react12.useState)(null);
  const [error, setError] = (0, import_react12.useState)("");
  const [blocker, setBlocker] = (0, import_react12.useState)(null);
  const [pending, setPending] = (0, import_react12.useState)(null);
  const [log, setLog] = (0, import_react12.useState)(null);
  const [busy, setBusy] = (0, import_react12.useState)(true);
  const load2 = (0, import_react12.useCallback)(async () => {
    setBusy(true);
    setError("");
    try {
      const [servicesRes, jobsRes] = await Promise.all([
        fetch(api("/services"), { cache: "no-store" }),
        fetch(api("/jobs?limit=10"), { cache: "no-store" })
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
  (0, import_react12.useEffect)(() => {
    void load2();
  }, [load2]);
  const act = (0, import_react12.useCallback)(
    async (id, action) => {
      setPending({ id, action });
      setError("");
      setBlocker(null);
      try {
        const response = await fetch(api(`/services/${encodeURIComponent(id)}/${action}`), { method: "POST" });
        const data = await response.json();
        if (!response.ok || data.ok === false) {
          setError(data.error || `HTTP ${response.status}`);
          if (data.code === "gpu_busy" && data.blocker) setBlocker(data.blocker);
          return data.error || `HTTP ${response.status}`;
        }
        if (action === "open" && data.url) window.open(data.url, "_blank", "noopener");
        if (Array.isArray(data.services)) {
          setServices((current) => current ? { ...current, services: data.services } : current);
        } else {
          await load2();
        }
      } catch (problem) {
        const message = problem instanceof Error ? problem.message : String(problem);
        setError(message);
        return message;
      } finally {
        setPending(null);
      }
    },
    [load2]
  );
  const openLog = (0, import_react12.useCallback)(async (id) => {
    setError("");
    try {
      const response = await fetch(api(`/jobs/${encodeURIComponent(id)}`), { cache: "no-store" });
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
  return {
    services: services?.services ?? null,
    root: services?.root ?? null,
    jobs,
    error,
    blocker,
    pending,
    log,
    busy,
    running,
    load: load2,
    act,
    openLog
  };
}
var WorkstationRuntimeContext = (0, import_react11.createContext)(null);
function useSharedWorkstationRuntime() {
  const runtime = (0, import_react11.useContext)(WorkstationRuntimeContext);
  if (!runtime) throw new Error("\u5DE5\u4F5C\u7AD9\u8FD0\u884C\u72B6\u6001\u672A\u521D\u59CB\u5316");
  return runtime;
}

// packages/ui/src/hub/runtime-notice.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function RuntimeNotice({ runtime }) {
  if (!runtime.error) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "mb-4 flex flex-wrap items-center gap-y-2 rounded-lg border border-ws-bad px-3 py-2.5 text-ws-bad", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "min-w-0", children: runtime.error }),
    runtime.blocker ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Button, { className: "flex-none", onClick: () => void runtime.act(runtime.blocker.serviceId, "stop"), children: [
      "\u505C\u6389 ",
      runtime.blocker.label
    ] }) : null
  ] });
}

// packages/ui/src/comic/comfy-guard.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function ComfyGuard() {
  const runtime = useSharedWorkstationRuntime();
  const comfy = runtime.services?.find((service) => service.id === "comfyui");
  const starting = runtime.pending?.id === "comfyui" && runtime.pending.action === "start";
  if (comfy?.listening && !starting && !runtime.error) return null;
  if (!comfy && !runtime.error) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(RuntimeNotice, { runtime }),
    !comfy?.listening || starting ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "flex flex-wrap items-center gap-2 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-[12px]", role: "status", "aria-live": "polite", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: starting ? "ComfyUI \u6B63\u5728\u542F\u52A8\uFF0C\u8BF7\u7A0D\u5019\u2026" : "ComfyUI \u6CA1\u5728\u8FD0\u884C\uFF0C\u51FA\u56FE\u4F1A\u5931\u8D25\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { busy: starting, disabled: runtime.pending !== null, onClick: () => void runtime.act("comfyui", "start"), children: starting ? "\u542F\u52A8\u4E2D\u2026" : "\u542F\u52A8 ComfyUI" })
    ] }) : null
  ] });
}

// packages/ui/src/comic/use-comic-project.ts
var import_react13 = require("react");
function useComicProject(project, runQuery2) {
  const [detail, setDetail] = (0, import_react13.useState)(null);
  const [job, setJob] = (0, import_react13.useState)(null);
  const scope = project + runQuery2;
  const scopeRef = (0, import_react13.useRef)(scope);
  scopeRef.current = scope;
  const jobRef = (0, import_react13.useRef)(job);
  jobRef.current = job;
  const loadDetail = (0, import_react13.useCallback)(async () => {
    const next = await comicClient.detail(project, new URLSearchParams(runQuery2).get("run"));
    if (scopeRef.current !== scope) throw new DOMException("Superseded project read", "AbortError");
    setDetail(next);
    if (jobRef.current?.status !== "running" && jobRef.current?.status !== "cancelling") setJob(next.runningJob ?? null);
    return next;
  }, [project, runQuery2]);
  return { detail, setDetail, job, setJob, loadDetail };
}

// packages/ui/src/comic/use-comic-subscription.ts
var import_react14 = require("react");
function useComicSubscription(job, setJob, loadDetail) {
  const active = useSectionActive();
  const jobId = job?.id;
  const jobStatus = job?.status;
  (0, import_react14.useEffect)(() => {
    if (!active || !jobId || jobStatus !== "running" && jobStatus !== "cancelling") return;
    let stop = false;
    const source = new EventSource(api(`/comic/jobs/${jobId}/stream`));
    source.addEventListener("job", (event) => {
      const next = JSON.parse(event.data);
      if (!stop) setJob(next);
    });
    source.addEventListener("end", () => {
      source.close();
      if (!stop) void loadDetail().catch(() => {
      });
    });
    source.onerror = () => {
      source.close();
      if (stop) return;
      void (async () => {
        const res = await fetch(api(`/comic/jobs/${jobId}`), { cache: "no-store" });
        if (res.ok) setJob((await res.json()).job);
      })().catch(() => {
      });
    };
    return () => {
      stop = true;
      source.close();
    };
  }, [active, jobId, jobStatus, loadDetail]);
}

// packages/ui/src/comic/comic-editor-reducer.ts
function comicEditorReducer(prev, { panelId, patch }) {
  if (!prev) return prev;
  const next = structuredClone(prev);
  const target = next.panels.find((p) => p.id === panelId);
  if (!target) return prev;
  if (patch.scene !== void 0) {
    target.scene = patch.scene;
    if (patch.scene.trim()) target.unfilled = false;
  }
  if (patch.title !== void 0) target.title = patch.title;
  if (patch.dialogue !== void 0) target.dialogue = patch.dialogue;
  if (patch.persona !== void 0) {
    target.persona = patch.persona.trim() ? patch.persona : void 0;
  }
  if (patch.negative !== void 0) {
    target.negative = patch.negative.trim() ? patch.negative : void 0;
  }
  if (patch.seed !== void 0) {
    target.seed = patch.seed === null || patch.seed === "" ? void 0 : patch.seed;
  }
  return next;
}

// packages/ui/src/comic/comic-workspace.tsx
var import_react21 = require("react");

// packages/ui/src/comic/dialogue-drag.ts
function normFromLocal(localX, localY, width, height) {
  if (!(width > 0) || !(height > 0)) return [0, 0];
  return [clamp01(localX / width), clamp01(localY / height)];
}
var MIN_BUBBLE = 0.06;
function clampAt(point, size) {
  const x = clamp01(point[0]);
  const y = clamp01(point[1]);
  const w = Number.isFinite(size[0]) ? size[0] : 0;
  const h = Number.isFinite(size[1]) ? size[1] : 0;
  return [round2(Math.min(Math.max(0, 1 - w), x)), round2(Math.min(Math.max(0, 1 - h), y))];
}
function clampPoint(point) {
  return [round2(clamp01(point[0])), round2(clamp01(point[1]))];
}
function dragResult(kind, point, size) {
  return kind === "tail" ? clampPoint(point) : clampAt(point, size);
}
function atFromCenter(center, size) {
  const w = Number.isFinite(size[0]) ? size[0] : 0;
  const h = Number.isFinite(size[1]) ? size[1] : 0;
  return clampAt([center[0] - w / 2, center[1] - h / 2], [w, h]);
}
function resizeBox(edge, pointer, at, size) {
  let x = clamp01(at[0]);
  let y = clamp01(at[1]);
  let w = Number.isFinite(size[0]) && size[0] > 0 ? size[0] : MIN_BUBBLE;
  let h = Number.isFinite(size[1]) && size[1] > 0 ? size[1] : MIN_BUBBLE;
  if (x + w > 1) w = Math.max(0, 1 - x);
  if (y + h > 1) h = Math.max(0, 1 - y);
  const right = x + w;
  const bottom = y + h;
  const px = clamp01(pointer[0]);
  const py = clamp01(pointer[1]);
  if (edge.includes("e")) w = clampSpan(px - x, 1 - x);
  if (edge.includes("w")) {
    const left = Math.max(0, Math.min(px, right - Math.min(MIN_BUBBLE, right)));
    x = left;
    w = right - left;
  }
  if (edge.includes("s")) h = clampSpan(py - y, 1 - y);
  if (edge.includes("n")) {
    const top = Math.max(0, Math.min(py, bottom - Math.min(MIN_BUBBLE, bottom)));
    y = top;
    h = bottom - top;
  }
  return { at: [round2(x), round2(y)], size: [round2(w), round2(h)] };
}
function resizeAboutCenter(at, size, dw, dh) {
  const w0 = Number.isFinite(size[0]) && size[0] > 0 ? size[0] : MIN_BUBBLE;
  const h0 = Number.isFinite(size[1]) && size[1] > 0 ? size[1] : MIN_BUBBLE;
  const cx2 = (Number.isFinite(at[0]) ? at[0] : 0) + w0 / 2;
  const cy = (Number.isFinite(at[1]) ? at[1] : 0) + h0 / 2;
  const w = clampSpan(w0 + (Number.isFinite(dw) ? dw : 0), Math.min(1, axisRoom(cx2)));
  const h = clampSpan(h0 + (Number.isFinite(dh) ? dh : 0), Math.min(1, axisRoom(cy)));
  return { at: atFromCenter([cx2, cy], [w, h]), size: [round2(w), round2(h)] };
}
function axisRoom(center) {
  if (!Number.isFinite(center)) return 1;
  return 2 * Math.min(Math.max(0, center), Math.max(0, 1 - center));
}
function clampSpan(proposed, room) {
  const cap = Number.isFinite(room) ? Math.max(0, room) : 0;
  const lo = Math.min(MIN_BUBBLE, cap);
  const p = Number.isFinite(proposed) ? proposed : lo;
  return Math.min(cap, Math.max(lo, p));
}
function clamp01(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function followTransform(prev, next, box) {
  const [ox, oy] = prev.at;
  const [ow, oh] = prev.size;
  const [nx, ny] = next.at;
  const [nw, nh] = next.size;
  if (!(ow > 0) || !(oh > 0)) return void 0;
  const dx = (nx - ox) * box.width;
  const dy = (ny - oy) * box.height;
  const sx = Math.min(20, Math.max(0.05, nw / ow));
  const sy = Math.min(20, Math.max(0.05, nh / oh));
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 2e-3 && Math.abs(sy - 1) < 2e-3) {
    return void 0;
  }
  return `translate(${round2(dx)}px, ${round2(dy)}px) scale(${round2(sx)}, ${round2(sy)})`;
}
function followOrigin(prev, box) {
  return `${prev.at[0] * box.width}px ${prev.at[1] * box.height}px`;
}

// packages/ui/src/comic/comic-fields.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function randomSeed() {
  const buf = new Uint32Array(2);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
    const hi = buf[0] & 65535;
    const lo = buf[1];
    return (hi * 2 ** 32 + lo) % 2 ** 48 || 1;
  }
  return Math.floor(Math.random() * 2 ** 48) || 1;
}
function Coord({
  label,
  value,
  onChange
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "coord", children: [
    label,
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "input",
        {
          type: "number",
          step: "0.01",
          min: "0",
          max: "1",
          value: value[0],
          onChange: (e) => onChange([Number(e.target.value), value[1]])
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "input",
        {
          type: "number",
          step: "0.01",
          min: "0",
          max: "1",
          value: value[1],
          onChange: (e) => onChange([value[0], Number(e.target.value)])
        }
      )
    ] })
  ] });
}
function DialogueEditor({
  dialogue,
  onChange
}) {
  function patch(index, next) {
    const copy = [...dialogue];
    copy[index] = { ...copy[index], ...next };
    onChange(copy);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "text-ws-dim", children: [
        "\u5BF9\u767D ",
        dialogue.length,
        " \u6761\uFF08\u843D\u7248\u65F6\u53E0\u52A0\uFF09"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "button",
        {
          onClick: () => (
            /*
               * 插入**空**对白，不要插入占位文字。
               *
               * 原来这里写的是 text: "台词" —— 而那是**真内容**：落版时会被画进漫画。
               * 加一条、忘了填，成品上就出现「台词」二字。
               * 插空串之后风险变成「空气泡」，再由 validate 的规则挡住落版，
               * 而不是让一句假台词混进成品。
               */
            onChange([...dialogue, { kind: "speech", at: [0.06, 0.05], size: [0.58, 0.18], text: "" }])
          ),
          children: "\uFF0B \u52A0\u5BF9\u767D"
        }
      )
    ] }),
    dialogue.map((bubble2, i) => {
      const [gx, gy] = bubble2.at ?? [0.06, 0.05];
      const [gw, gh] = bubble2.size ?? [0.58, 0.18];
      return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "bubble-edit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
            "select",
            {
              value: bubble2.kind ?? "speech",
              onChange: (e) => patch(i, { kind: e.target.value }),
              "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u7C7B\u578B`,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "speech", children: "\u5BF9\u8BDD" }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "thought", children: "\u5FC3\u91CC\u8BDD" }),
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "narration", children: "\u65C1\u767D" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            "input",
            {
              value: bubble2.text,
              onChange: (e) => patch(i, { text: e.target.value }),
              placeholder: "\u4E2D\u6587\u53F0\u8BCD",
              "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u4E2D\u6587\u53F0\u8BCD`
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { className: "icon", title: "\u5220\u9664\u8FD9\u6761", onClick: () => onChange(dialogue.filter((_, j) => j !== i)), children: "\xD7" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "coords", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Coord, { label: "\u4F4D\u7F6E x/y", value: bubble2.at ?? [0.06, 0.05], onChange: (v) => patch(i, { at: v }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Coord, { label: "\u5BBD\u9AD8", value: bubble2.size ?? [0.58, 0.18], onChange: (v) => patch(i, { size: v }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", title: "\u4E0D\u52FE = \u4E0D\u753B\u6C14\u6CE1\uFF0C\u6587\u5B57\u5E26\u767D\u63CF\u8FB9\u76F4\u63A5\u538B\u5728\u753B\u9762\u4E0A", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !bubble2.no_fill,
                onChange: (e) => patch(i, { no_fill: e.target.checked ? void 0 : true })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: "\u767D\u5E95" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", title: "\u4E0D\u52FE = \u8FD9\u4E00\u6761\u4E0D\u753B\u5C3E\u5DF4\uFF08\u5750\u6807\u4FDD\u7559\uFF0C\u968F\u65F6\u52FE\u56DE\u6765\uFF09", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !bubble2.no_tail,
                onChange: (e) => patch(i, { no_tail: e.target.checked ? void 0 : true })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { children: "\u5C3E\u5DF4" })
          ] }),
          bubble2.no_tail ? null : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              Coord,
              {
                label: "\u5C3E\u5DF4\u8D77\u70B9 x/y",
                value: bubble2.tail_from ?? [gx + gw / 2, gy + gh / 2],
                onChange: (v) => patch(i, { tail_from: v })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Coord, { label: "\u5C3E\u5DF4\u7EC8\u70B9 x/y", value: bubble2.tail ?? [0.5, 0.5], onChange: (v) => patch(i, { tail: v }) }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "coord", title: "\u5C3E\u5DF4\u6839\u90E8\u5BBD\u5EA6\uFF0C\u5360\u683C\u5B50\u5BBD\u5EA6\u7684\u6BD4\u4F8B\u3002600px \u5BBD\u7684\u683C\u5B50\u4E0B 0.06 = 36px\u3002\u7559\u7A7A = \u81EA\u52A8", children: [
              "\u5C3E\u5DF4\u7C97\u7EC6",
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "input",
                {
                  type: "number",
                  step: "0.005",
                  min: "0.004",
                  max: "0.5",
                  placeholder: "\u81EA\u52A8",
                  value: bubble2.tail_width ?? "",
                  onChange: (e) => {
                    const raw = e.target.value;
                    if (raw === "") {
                      patch(i, { tail_width: void 0 });
                      return;
                    }
                    const n = Number(raw);
                    if (Number.isFinite(n) && n > 0) patch(i, { tail_width: Math.min(0.5, Math.max(4e-3, n)) });
                  }
                }
              )
            ] })
          ] })
        ] }),
        bubble2.no_tail ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "text-ws-dim coord-hint", children: "\u5C3E\u5DF4\u8D77\u70B9 / \u7EC8\u70B9 / \u7C97\u7EC6\u5728\u8FD9\u6761\u5173\u6389\u5C3E\u5DF4\u65F6\u5148\u85CF\u8D77\u6765\uFF0C\u52FE\u4E0A\u300C\u5C3E\u5DF4\u300D\u5C31\u56DE\u6765\u3002" }) : !bubble2.tail_from ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "text-ws-dim coord-hint", children: "\u5C3E\u5DF4\u8D77\u70B9\u8FD8\u6CA1\u5B9A\u8FC7\uFF1A\u6210\u54C1\u4F1A\u81EA\u52A8\u8D34\u300C\u79BB\u7EC8\u70B9\u6700\u8FD1\u7684\u90A3\u6761\u8FB9\u300D\uFF0C\u56FE\u4E0A\u90A3\u4E2A\u5706\u70B9\u5C31\u662F\u5B83 \u2014\u2014 \u62D6\u4E00\u4E0B\u5C31\u56FA\u5B9A\u4E0B\u6765\u3002 \u8D77\u70B9\u5230\u7EC8\u70B9\u90A3\u6761\u865A\u7EBF\u5C31\u662F\u5C3E\u5DF4\u4E09\u89D2\u5F62\u7684\u6B63\u4E2D\u7EBF\u3002" }) : null
      ] }, i);
    }),
    !dialogue.length ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: "text-ws-dim", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u5BF9\u767D\u3002" }) : null
  ] });
}

// packages/ui/src/comic/comic-actions.tsx
var import_react15 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
var HELP = {
  save: "\u628A\u5F53\u524D\u7F16\u8F91\u5199\u56DE\u9879\u76EE\u7684 comic.json\u3002\u4E0D\u6309\u4FDD\u5B58\u5C31\u4E0D\u843D\u76D8\u3002",
  generate: "\u6309\u987A\u5E8F\u7ED9\u300C\u8FD8\u6CA1\u51FA\u56FE\u300D\u7684\u683C\u51FA\u56FE\uFF0C\u5DF2\u6709\u7684\u683C\u81EA\u52A8\u8DF3\u8FC7\u3002\u4E00\u683C\u7EA6 1 \u5206\u949F\u3002",
  rerun: "\u5F3A\u5236\u91CD\u65B0\u51FA\u56FE\uFF1A\u52FE\u4E86\u54EA\u51E0\u683C\u5C31\u91CD\u8DD1\u54EA\u51E0\u683C\uFF0C\u4E00\u683C\u6CA1\u52FE\u5C31\u5168\u90E8\u91CD\u8DD1\u3002\u6CE8\u610F\u540C\u6837\u7684\u79CD\u5B50 + \u540C\u6837\u7684\u63D0\u793A\u8BCD\u5FC5\u7136\u51FA\u4E00\u6837\u7684\u56FE \u2014\u2014 \u60F3\u770B\u5230\u4E0D\u540C\u7ED3\u679C\uFF0C\u628A\u4E0A\u9762\u7684\u300C\u6362\u65B0\u79CD\u5B50\u300D\u6253\u5F00\u3002",
  reshuffle: "\u91CD\u8DD1\u65F6\u7ED9\u6BCF\u4E00\u683C\u6362\u4E00\u4E2A\u65B0\u7684\u968F\u673A\u79CD\u5B50\uFF0C\u5E76\u5199\u56DE comic.json\uFF0C\u540C\u65F6\u8BB0\u8FDB fixes.json\uFF08\u7559\u75D5\uFF09\u3002\u79CD\u5B50\u662F\u91C7\u6837\u951A\u70B9\uFF0C\u540C\u4E00\u4E2A\u79CD\u5B50\u53EA\u4F1A\u91CD\u73B0\u540C\u4E00\u5F20\u56FE\uFF1B\u6362\u79CD\u5B50\u624D\u80FD\u6362\u6784\u56FE\u3002\u6CE8\u610F fixes.json \u7684\u4F18\u5148\u7EA7\u9AD8\u4E8E comic.json \u2014\u2014 \u5DF2\u7ECF\u8BB0\u8FDB\u53BB\u7684\u683C\uFF0C\u4E4B\u540E\u8981\u6539\u79CD\u5B50\u5F97\u6539 fixes.json\u3002",
  compose: "\u843D\u7248\u3002\u628A\u6BCF\u683C\u6309\u4E24\u683C\u4E00\u9875\u62FC\u6210\u6210\u54C1\u9875\uFF0C\u5E76\u628A\u4E2D\u6587\u5BF9\u767D\u6C14\u6CE1\u3001\u65C1\u767D\u6846\u53E0\u4E0A\u53BB\u3002\u5BF9\u767D\u7531 PIL \u7ED8\u5236\uFF0C\u4E0D\u4EA4\u7ED9\u6A21\u578B \u2014\u2014 \u5E95\u6A21\u5199\u4E2D\u6587\u5FC5\u7CCA\u3002",
  contact: "\u51FA\u8054\u7EDC\u8868\u3002\u628A\u5168\u90E8\u5206\u683C\u7F29\u7565\u56FE\u62FC\u6210\u4E00\u5F20\u603B\u89C8\u56FE\uFF0C\u7528\u6765\u4E00\u773C\u627E\u51FA\u54EA\u683C\u6784\u56FE\u5D29\u4E86\uFF0C\u597D\u51B3\u5B9A\u91CD\u8DD1\u54EA\u51E0\u683C\u3002\u4E0D\u6539\u52A8\u4EFB\u4F55\u539F\u56FE\u3002",
  validate: "\u5951\u7EA6\u6821\u9A8C\u3002\u68C0\u67E5\u4EBA\u8BBE\u6BB5/\u98CE\u683C\u6BB5\u662F\u5426\u9010\u5B57\u552F\u4E00\u3001\u5267\u60C5\u6BB5\u6709\u6CA1\u6709\u91CD\u590D\u3001\u6709\u6CA1\u6709\u6CA1\u586B\u7684\u753B\u9762\u63CF\u8FF0\u3002\u7EAF CPU\uFF0C\u79D2\u7EA7\u3002",
  drift: "\u914D\u8272\u6F02\u79FB\u5EA6\u91CF\u3002\u7EDF\u8BA1\u6BCF\u683C\u7EA2\u68D5\u53D1\u50CF\u7D20\u7684\u8272\u76F8\uFF0C\u7B97\u8DE8\u683C\u7684\u5706\u6807\u51C6\u5DEE\u3002\u53EA\u8986\u76D6\u914D\u8272\uFF0C\u8138\u578B\u6BD4\u4F8B\u4E0D\u5728\u6307\u6807\u5185\u3002\u7EAF CPU\u3002"
};
function estMinutes(secondsPerPanel, count) {
  if (!secondsPerPanel || secondsPerPanel <= 0 || count <= 0) return 0;
  return Math.max(1, Math.round(secondsPerPanel * count / 60));
}
function ComicActions({
  state,
  part = "all",
  currentGroup,
  onSave,
  onGenerate,
  onRerun,
  onCompose,
  onContact,
  onValidate,
  onDrift,
  onGotoPages,
  onCancel
}) {
  const [open, setOpen] = (0, import_react15.useState)(true);
  const [reshuffle, setReshuffle] = (0, import_react15.useState)(true);
  const [showDiagnostics, setShowDiagnostics] = (0, import_react15.useState)(false);
  const [showRerun, setShowRerun] = (0, import_react15.useState)(false);
  (0, import_react15.useEffect)(() => {
    const stored = window.localStorage.getItem("comic.actions.collapsed");
    if (stored !== null) setOpen(stored !== "1");
    setReshuffle(window.localStorage.getItem("comic.rerun.reshuffle") !== "0");
  }, []);
  const hasErrors = Boolean(state.report && state.report.errors.length);
  (0, import_react15.useEffect)(() => {
    if (hasErrors) setShowDiagnostics(true);
  }, [hasErrors]);
  function setOpenPersist(next) {
    setOpen(next);
    window.localStorage.setItem("comic.actions.collapsed", next ? "0" : "1");
  }
  function setReshufflePersist(next) {
    setReshuffle(next);
    window.localStorage.setItem("comic.rerun.reshuffle", next ? "1" : "0");
  }
  const blocked = state.running || Boolean(state.busy);
  const missing = Math.max(0, state.panelCount - state.generatedCount);
  const allPanelsDone = state.panelCount > 0 && missing === 0;
  const pagesPending = Math.max(0, state.pagesTotal - state.pagesDone);
  const pagesComposed = state.pagesTotal > 0 && pagesPending === 0;
  const primary = pagesComposed && state.pagesStale ? {
    /*
     * 页数齐了，但有分格比重拼之后更新过 —— 页是过期的。
     * 这时候不能把「导出成品」当主操作：导出的会是旧格。
     * 主操作改回「拼页」，并把原因写在按钮上（否则用户不知道为什么又要拼一次）。
     */
    key: "compose",
    /*
     * 按钮上是**该做什么**，原因放 hint。
     * 原来这里写的是「重跑后需重新拼页」—— 那是一句状态抱怨，
     * 却占着整页最响、语义为「下一步做这个」的位置（critique 的 P1）：
     * 用户看到的是「出问题了」，而不是「点我」。
     */
    label: "\u91CD\u65B0\u62FC\u9875",
    hint: "\u6709\u5206\u683C\u6BD4\u91CD\u62FC\u4E4B\u540E\u66F4\u65B0\u8FC7\uFF0C\u73B0\u5728\u5BFC\u51FA\u4F1A\u62FF\u5230\u91CD\u8DD1\u4E4B\u524D\u7684\u683C\u3002\u5148\u518D\u62FC\u4E00\u6B21\u9875\u3002",
    disabled: blocked,
    run: onCompose,
    tone: "primary"
  } : pagesComposed ? {
    key: "export",
    label: `\u5BFC\u51FA\u6210\u54C1\uFF08${state.pagesDone} \u9875\uFF09`,
    hint: "\u6210\u54C1\u9875\u5DF2\u7ECF\u9F50\u4E86\u3002\u5BFC\u51FA\u4E0D\u9700\u8981 GPU\uFF0C\u6309\u94AE\u5728\u300C\u6210\u54C1\u56FE\u300Dtab \u91CC\u3002",
    disabled: false,
    run: onGotoPages,
    tone: "primary"
  } : allPanelsDone ? {
    key: "compose",
    label: pagesPending < state.pagesTotal ? `\u62FC\u9875\uFF08\u8FD8\u5DEE ${pagesPending} \u9875\uFF09` : `\u62FC\u9875\uFF08${state.pagesTotal} \u9875\uFF09`,
    hint: HELP.compose + "\u62FC\u9875\u4E0D\u9700\u8981 GPU\uFF0CComfyUI \u5173\u7740\u4E5F\u80FD\u62FC\u3002",
    disabled: blocked,
    run: onCompose,
    tone: "primary"
  } : !state.comfyOnline ? {
    key: "offline",
    /* 同上：按钮说做什么，原因放 hint —— 不能把「服务没开」当按钮标签 */
    label: "\u542F\u52A8 ComfyUI \u540E\u51FA\u56FE",
    hint: `\u8FD8\u6709 ${missing} \u683C\u6CA1\u51FA\u56FE\uFF0C\u51FA\u56FE\u5FC5\u987B\u5148\u542F ComfyUI\u3002\u53BB\u300C\u6982\u89C8\u300D\u7684\u6D41\u7A0B\u56FE\u91CC\u628A\u5B83\u542F\u52A8\u518D\u56DE\u6765\u3002`,
    disabled: true,
    run: () => {
    },
    tone: "muted"
  } : {
    key: "generate",
    label: (state.generatedCount ? `\u751F\u6210\u7F3A\u7684 ${missing} \u683C` : `\u751F\u6210\u5168\u90E8 ${state.panelCount} \u683C`) + (estMinutes(state.secondsPerPanel, missing || state.panelCount) ? ` \xB7 \u7EA6 ${estMinutes(state.secondsPerPanel, missing || state.panelCount)} \u5206\u949F` : ""),
    hint: HELP.generate,
    disabled: blocked,
    run: onGenerate,
    tone: "primary"
  };
  const main = /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "acts-bottom", children: [
    currentGroup ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: currentGroup }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "button",
      {
        className: primary.tone === "primary" ? "btn-strong big" : "big",
        disabled: primary.disabled,
        onClick: primary.run,
        title: primary.hint,
        "aria-describedby": "act-primary-hint",
        children: primary.label
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "button",
      {
        disabled: !state.dirty || state.busy === "save",
        onClick: onSave,
        title: HELP.save,
        children: state.busy === "save" ? "\u4FDD\u5B58\u4E2D\u2026" : state.dirty ? "\u4FDD\u5B58" : "\u5DF2\u4FDD\u5B58"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { disabled: blocked, onClick: onContact, title: HELP.contact, children: "\u8054\u7EDC\u8868" }),
    state.dirty ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u672A\u4FDD\u5B58" }) : null,
    hasErrors ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad", children: [
      state.report.errors.length,
      " \u4E2A\u9519\u8BEF"
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { id: "act-primary-hint", className: "sr-only", children: primary.hint })
  ] });
  if (part === "primary") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("section", { "aria-label": "\u6F2B\u753B\u4E3B\u64CD\u4F5C", className: "comic-primary-row", children: main });
  if (!open) {
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "comic-actions collapsed", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "button",
      {
        className: "collapse-btn",
        onClick: () => setOpenPersist(true),
        title: part === "advanced" ? "\u5C55\u5F00\u9AD8\u7EA7\u64CD\u4F5C" : `\u5C55\u5F00\u64CD\u4F5C\u533A\uFF08\u5F53\u524D\uFF1A${primary.label}\uFF09`,
        children: [
          "\xAB \u64CD\u4F5C",
          part === "advanced" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: "\u9AD8\u7EA7\u64CD\u4F5C" }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "collapsed-next", children: primary.label })
        ]
      }
    ) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
    part === "all" ? main : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "comic-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "\u64CD\u4F5C" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { className: "collapse-btn", onClick: () => setOpenPersist(false), title: "\u6298\u53E0\u64CD\u4F5C\u533A", children: "\xBB" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim on-demand", children: primary.hint }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "acts-status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: state.comfyOnline ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad", children: [
          "ComfyUI ",
          state.comfyOnline ? "\u5728\u542C" : "\u6CA1\u5728\u542C"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "text-ws-dim", children: [
          state.generatedCount,
          "/",
          state.panelCount,
          " \u683C\u5DF2\u51FA\u56FE"
        ] }),
        state.selectedCount ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: [
          "\u9009\u4E2D ",
          state.selectedCount,
          " \u683C"
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid gap-[3px]", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "button",
          {
            className: "disclosure",
            onClick: () => setShowRerun((v) => !v),
            "aria-expanded": showRerun,
            children: [
              showRerun ? "\u25BE" : "\u25B8",
              " \u91CD\u8DD1 / \u6362\u79CD\u5B50"
            ]
          }
        ),
        showRerun ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid gap-[3px] rounded-lg bg-ws-surface/55 px-2 py-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: "flex flex-wrap items-center gap-2 reshuffle-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "checkbox",
                checked: reshuffle,
                onChange: (e) => setReshufflePersist(e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: "\u91CD\u8DD1\u65F6\u6362\u65B0\u79CD\u5B50" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim", children: HELP.reshuffle }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { className: "w-full text-center", disabled: !state.comfyOnline || blocked, onClick: () => onRerun(reshuffle), title: HELP.rerun, children: [
            state.selectedCount ? `\u91CD\u8DD1\u9009\u4E2D\u7684 ${state.selectedCount} \u683C` : "\u5168\u90E8\u91CD\u8DD1",
            reshuffle ? "\uFF08\u6362\u79CD\u5B50\uFF09" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim", children: HELP.rerun })
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid gap-[3px] border-t border-ws-border pt-[9px]", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "button",
          {
            className: "disclosure",
            onClick: () => setShowDiagnostics((v) => !v),
            "aria-expanded": showDiagnostics,
            children: [
              showDiagnostics ? "\u25BE" : "\u25B8",
              " \u8BCA\u65AD",
              hasErrors ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad", children: "\u6709\u9519\u8BEF" }) : null
            ]
          }
        ),
        showDiagnostics ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "grid gap-[3px] rounded-lg bg-ws-surface/55 px-2 py-1.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "acts-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { className: "flex-1 text-center", disabled: blocked, onClick: onValidate, title: HELP.validate, children: "\u6821\u9A8C" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { className: "flex-1 text-center", disabled: blocked, onClick: onDrift, title: HELP.drift, children: "\u6F02\u79FB" })
          ] }),
          state.report ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("p", { className: "m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim", children: [
            state.report.ok ? "\u5951\u7EA6\u6210\u7ACB\u3002" : `${state.report.errors.length} \u4E2A\u9519\u8BEF\uFF0C\u8BE6\u60C5\u89C1\u9875\u9762\u4E0A\u65B9\u7684\u6821\u9A8C\u9762\u677F\uFF08\u53EF\u70B9\u8DF3\u8F6C\uFF09\u3002`,
            "\u4EBA\u8BBE\u6BB5 ",
            state.report.distinctSegments.persona,
            " \xB7 \u98CE\u683C\u6BB5 ",
            state.report.distinctSegments.style,
            " \xB7 \u5267\u60C5\u6BB5 ",
            state.report.distinctSegments.scene,
            " \xB7 \u79CD\u5B50 ",
            state.report.distinctSegments.seed
          ] }) : null
        ] }) : null
      ] }),
      state.running ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "grid gap-[3px] border-t border-ws-border pt-[9px]", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { className: "w-full text-center btn-danger", onClick: onCancel, title: "\u6253\u65AD\u6B63\u5728\u8DD1\u7684\u90A3\u4E00\u683C\uFF0C\u5DF2\u51FA\u7684\u56FE\u4FDD\u7559\u3002", children: "\u53D6\u6D88\u5F53\u524D\u4F5C\u4E1A" }) }) : null
    ] })
  ] });
}

// packages/ui/src/comic/comic-panels.tsx
var import_react17 = require("react");

// packages/ui/src/image-lightbox.tsx
var import_react16 = require("react");
var import_jsx_runtime10 = require("react/jsx-runtime");
function ImageLightbox({ image, onClose }) {
  const closeRef = (0, import_react16.useRef)(null);
  (0, import_react16.useEffect)(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    "div",
    {
      className: "fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3 sm:p-8",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": `\u5168\u5C4F\u67E5\u770B\uFF1A${image.alt}`,
      onMouseDown: (event) => {
        if (event.target === event.currentTarget) onClose();
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "button",
          {
            ref: closeRef,
            type: "button",
            onClick: onClose,
            "aria-label": "\u5173\u95ED\u5168\u5C4F\u9884\u89C8",
            title: "\u5173\u95ED\uFF08Esc\uFF09",
            className: "absolute right-3 top-3 z-10 inline-flex size-10 items-center justify-center rounded-full border-ws-border bg-ws-surface text-ws-text transition-colors hover:bg-ws-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5",
            children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("svg", { viewBox: "0 0 20 20", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("path", { d: "M5 5l10 10M15 5L5 15", strokeLinecap: "round" }) })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
          "div",
          {
            className: "flex max-h-full max-w-full flex-col items-center gap-3",
            onClick: (event) => event.stopPropagation(),
            onMouseDown: (event) => event.stopPropagation(),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "img",
                {
                  src: image.src,
                  alt: image.alt,
                  className: "max-h-[min(78vh,100%)] max-w-full select-none object-contain"
                }
              ),
              image.caption ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("pre", { className: "max-h-[18vh] w-full max-w-[min(720px,92vw)] overflow-auto whitespace-pre-wrap break-words rounded border border-white/15 bg-black/60 px-3 py-2 font-ws-mono text-[11px] leading-relaxed text-white/85", children: image.caption }) : null
            ]
          }
        )
      ]
    }
  );
}

// packages/ui/src/comic/comic-panels.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function PanelOverview({
  panels,
  compiled,
  selected,
  onToggle,
  onOpen,
  onSelectAll,
  onClearSelection,
  runtime,
  busy,
  onRerunOne,
  onAdoptTake
}) {
  const byId = new Map(compiled.map((c) => [c.id, c]));
  const selectedSet = new Set(selected);
  const failed = panels.filter((p) => runtime.get(p.id) === "failed").map((p) => p.id);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { onClick: onSelectAll, children: "\u5168\u9009" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { onClick: onClearSelection, disabled: !selected.length, children: "\u6E05\u7A7A\u9009\u62E9" }),
      failed.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
        "button",
        {
          type: "button",
          className: "btn-strong",
          disabled: busy,
          onClick: () => onRerunOne(failed[0]),
          title: "\u9010\u4E2A\u91CD\u8DD1\u5931\u8D25\u7684\u683C",
          children: [
            "\u6709 ",
            failed.length,
            " \u683C\u5931\u8D25"
          ]
        }
      ) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "text-ws-dim", children: [
        panels.filter((p) => p.generated).length,
        "/",
        panels.length,
        " \u683C\u5DF2\u51FA\u56FE \xB7 \u70B9\u7F29\u7565\u56FE\u8FDB\u8BE6\u7EC6\u7F16\u8F91 \xB7 \u5361\u7247\u64CD\u4F5C\u884C\u53EF\u5355\u72EC\u91CD\u8DD1"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "grid gap-[10px] grid-cols-[repeat(auto-fill,minmax(190px,1fr))]", children: panels.map((panel, index) => {
      const c = byId.get(panel.id);
      const rt = runtime.get(panel.id);
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
        "div",
        {
          className: [
            "ov-card",
            selectedSet.has(panel.id) ? "checked" : "",
            rt ? `rt-${rt}` : ""
          ].filter(Boolean).join(" "),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
              "button",
              {
                type: "button",
                className: "ov-thumb",
                onClick: () => onOpen(panel.id),
                title: panel.thumb ? `\u6253\u5F00 ${panel.id} \u7684\u8BE6\u7EC6\u7F16\u8F91` : `\u6253\u5F00 ${panel.id} \u7684\u8BE6\u7EC6\u7F16\u8F91\uFF08\u8FD8\u6CA1\u51FA\u56FE\uFF0C\u53EF\u4EE5\u5148\u586B\u753B\u9762\u63CF\u8FF0\uFF09`,
                "aria-label": `\u6253\u5F00\u7B2C ${index + 1} \u683C\uFF08${panel.id}\uFF09\u7684\u8BE6\u7EC6\u7F16\u8F91`,
                children: [
                  panel.thumb ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("img", { alt: panel.id, src: panel.thumb, loading: "lazy" }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-ws-dim", children: "\u65E0\u56FE" }),
                  rt ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: `ov-badge ${rt}`, children: [
                    rt === "running" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "ps-spinner", "aria-hidden": "true" }) : null,
                    RUNTIME_LABEL[rt]
                  ] }) : null,
                  panel.takes?.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "ov-takes", title: `\u8FD9\u683C\u6709 ${panel.takes.length} \u4E2A\u65E7\u7248\u672C\uFF0C\u8FDB\u8BE6\u7EC6\u7F16\u8F91\u53EF\u4EE5\u6362\u56DE`, children: [
                    "\u21B6 ",
                    panel.takes.length
                  ] }) : null
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ov-meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { className: "flex flex-wrap items-center gap-[5px]", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    checked: selectedSet.has(panel.id),
                    onChange: () => onToggle(panel.id),
                    "aria-label": `\u9009\u4E2D ${panel.id}`
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: panel.id }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "text-ws-dim", children: [
                  "#",
                  index + 1
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "flex flex-wrap items-center gap-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "span",
                  {
                    className: panel.generated ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : panel.unfilled ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim",
                    children: panel.generated ? "\u5DF2\u51FA\u56FE" : panel.unfilled ? "\u672A\u586B\u5199" : "\u5F85\u751F\u6210"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ov-rerun",
                    disabled: busy || panel.unfilled,
                    onClick: () => onRerunOne(panel.id),
                    title: panel.unfilled ? "\u5148\u586B\u753B\u9762\u63CF\u8FF0" : `\u91CD\u8DD1 ${panel.id}\uFF1A\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u7EA6 1 \u5206\u949F\u3002\u5F53\u524D\u8FD9\u4E00\u7248\u4F1A\u5148\u8FDB\u5386\u53F2\uFF0C\u53EF\u4EE5\u6362\u56DE\u6765\u3002`,
                    "aria-label": `\u91CD\u8DD1 ${panel.id}\uFF0C\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u5F53\u524D\u7248\u4F1A\u5148\u5F52\u6863\u8FDB\u5386\u53F2`,
                    children: "\u21BB"
                  }
                ),
                panel.generated && panel.takes?.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ov-rerun",
                    disabled: busy,
                    onClick: () => onAdoptTake(panel.id, panel.takes[0].id),
                    title: `\u628A ${panel.id} \u6362\u56DE\u4E0A\u4E00\u7248\uFF08\u79CD\u5B50 ${panel.takes[0].seed ?? "\u672A\u77E5"}\uFF09\u3002\u5F53\u524D\u8FD9\u4E00\u7248\u4F1A\u7559\u5728\u5386\u53F2\u91CC\uFF0C\u53EF\u4EE5\u518D\u6362\u56DE\u6765\u3002`,
                    "aria-label": `\u628A ${panel.id} \u6362\u56DE\u4E0A\u4E00\u7248`,
                    children: "\u21B6"
                  }
                ) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "ov-scene", title: panel.scene, children: panel.unfilled ? "\uFF08\u8FD8\u6CA1\u586B\u753B\u9762\u63CF\u8FF0\uFF09" : panel.scene }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "text-ws-dim ov-sub", children: [
              "\u79CD\u5B50 ",
              c?.seed ?? panel.seed ?? "\u7EE7\u627F\u5168\u7BC7",
              " \xB7 \u5BF9\u767D ",
              panel.dialogue.length,
              c?.personaSource === "panel" || panel.persona ? " \xB7 \u672C\u683C\u4EBA\u8BBE\u8986\u76D6" : ""
            ] })
          ]
        },
        panel.id
      );
    }) })
  ] });
}
var RUNTIME_LABEL = {
  queued: "\u6392\u961F\u4E2D",
  running: "\u751F\u6210\u4E2D",
  done: "\u5B8C\u6210",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u5B58\u5728"
};
function TakesStrip({
  panelId,
  takes,
  onAdopt,
  onRemove
}) {
  const [confirming, setConfirming] = (0, import_react17.useState)(null);
  if (!takes.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "takes", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "takes-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: "\u5386\u53F2\u7248\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-ws-dim", children: "\u91CD\u8DD1\u524D\u7684\u65E7\u56FE\uFF0C\u6700\u591A\u7559 5 \u7248\u3002\u70B9\u300C\u91C7\u7528\u300D\u628A\u8FD9\u4E00\u7248\u6362\u56DE\u5F53\u524D\u3002" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "takes-strip", children: takes.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("figure", { className: "take", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("img", { src: t2.thumb, alt: `${panelId} \u7684\u5386\u53F2\u7248\u672C\uFF0C\u79CD\u5B50 ${t2.seed ?? "\u672A\u77E5"}`, loading: "lazy" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("figcaption", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "text-ws-dim", children: [
          "\u79CD\u5B50 ",
          t2.seed ?? "\u672A\u77E5"
        ] }),
        t2.at ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-ws-dim", children: new Date(t2.at).toLocaleString("zh-CN", { hour12: false }) }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "take-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand",
            onClick: () => onAdopt(t2.id),
            title: "\u628A\u8FD9\u4E00\u7248\u6362\u56DE\u5F53\u524D\uFF08\u65E7\u7684\u5F53\u524D\u7248\u4F1A\u7559\u5728\u5386\u53F2\u91CC\uFF09",
            children: "\u91C7\u7528"
          }
        ),
        confirming === t2.id ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand", onClick: () => onRemove(t2.id), title: "\u786E\u8BA4\u5220\u9664\u8FD9\u4E00\u7248", children: "\u786E\u8BA4\u5220" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand", onClick: () => setConfirming(null), children: "\u53D6\u6D88" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand",
            onClick: () => setConfirming(t2.id),
            title: "\u5220\u6389\u8FD9\u4E00\u7248\uFF0C\u817E\u51FA\u78C1\u76D8",
            children: "\u5220\u9664"
          }
        )
      ] })
    ] }, t2.id)) })
  ] });
}
function PanelDetail({
  panel,
  compiled,
  index,
  total,
  persona,
  refOptions,
  refList,
  pageRef,
  onEdit,
  onSeed,
  onSeedRandom,
  onClearFix,
  onAdoptTake,
  onRemoveTake,
  onDialogue,
  onPrev,
  onNext,
  onBack,
  onRerunOne,
  busy,
  project,
  run
}) {
  const ownSeed = panel.seed === null || panel.seed === void 0 ? "" : String(panel.seed);
  const [showBubbles, setShowBubbles] = (0, import_react17.useState)(true);
  const takes = panel.takes ?? [];
  const [display, setDisplay] = (0, import_react17.useState)(() => {
    if (typeof window === "undefined") return null;
    const want = new URLSearchParams(window.location.search).get("take");
    return want && takes.some((t2) => t2.id === want) ? want : null;
  });
  const [comparePane, setComparePane] = (0, import_react17.useState)(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("cmp") === "1";
  });
  const [lightbox, setLightbox] = (0, import_react17.useState)(null);
  const onDisplayChange = (takeId) => setDisplay(takeId);
  const prevPanelRef = (0, import_react17.useRef)(null);
  (0, import_react17.useEffect)(() => {
    if (prevPanelRef.current === null) {
      prevPanelRef.current = panel.id;
      return;
    }
    if (prevPanelRef.current !== panel.id) {
      prevPanelRef.current = panel.id;
      setDisplay(null);
      setComparePane(false);
      setLightbox(null);
    }
  }, [panel.id]);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: comparePane ? "detail-layout comparing" : "detail-layout", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "detail-left", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cmp-bar", children: [
        takes.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-[11.5px] text-ws-dim", children: "\u7248\u672C" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            "button",
            {
              type: "button",
              className: display === null ? "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-brand" : "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim",
              onClick: () => onDisplayChange(null),
              "aria-pressed": display === null,
              children: "\u5F53\u524D"
            }
          ),
          takes.map((t2, i) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            "button",
            {
              type: "button",
              className: display === t2.id ? "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-brand" : "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim",
              onClick: () => onDisplayChange(t2.id),
              "aria-pressed": display === t2.id,
              title: `\u7B2C ${i + 1} \u4E2A\u65E7\u7248\u672C \xB7 \u79CD\u5B50 ${t2.seed ?? "\u672A\u77E5"}${t2.at ? ` \xB7 ${new Date(t2.at).toLocaleString("zh-CN", { hour12: false })}` : ""}`,
              children: i === 0 ? "\u4E0A\u4E00\u7248" : `\u66F4\u65E9 ${i}`
            },
            t2.id
          ))
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-[11.5px] text-ws-dim", children: "\u8FD8\u6CA1\u6709\u65E7\u7248\u672C\uFF08\u6362\u79CD\u5B50\u91CD\u8DD1\u4E00\u6B21\u5C31\u4F1A\u51FA\u73B0\uFF09" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cmp-spacer" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            className: "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim rerun",
            disabled: busy || panel.unfilled,
            onClick: onRerunOne,
            title: panel.unfilled ? "\u5148\u586B\u753B\u9762\u63CF\u8FF0" : `\u91CD\u8DD1 ${panel.id}\uFF1A\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u7EA6 1 \u5206\u949F\u3002\u5F53\u524D\u8FD9\u4E00\u7248\u4F1A\u5148\u8FDB\u5386\u53F2\uFF0C\u53EF\u4EE5\u6362\u56DE\u6765\u3002`,
            "aria-label": `\u91CD\u8DD1 ${panel.id}\uFF0C\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u5F53\u524D\u7248\u4F1A\u5148\u5F52\u6863\u8FDB\u5386\u53F2`,
            children: busy ? "\u91CD\u8DD1\u4E2D\u2026" : "\u21BB \u91CD\u8DD1\u8FD9\u4E00\u683C"
          }
        ),
        takes.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            "button",
            {
              type: "button",
              className: "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim cmp-side",
              onClick: () => setComparePane((v) => !v),
              "aria-pressed": comparePane,
              title: "\u5DE6\u53F3\u5E76\u6392\u770B\u4E24\u7248\uFF08\u7A84\u5C4F\u4E0D\u53EF\u7528\uFF0C\u7528\u7248\u672C\u5207\u6362\u95EA\u5207\u66F4\u6709\u6548\uFF09",
              children: comparePane ? "\u5355\u680F" : "\u5E76\u6392"
            }
          ),
          display ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              "button",
              {
                type: "button",
                className: "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim",
                onClick: () => onDisplayChange(null),
                title: "\u770B\u56DE\u5F53\u524D\u7248",
                children: "\u770B\u5F53\u524D"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              "button",
              {
                type: "button",
                className: "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim adopt",
                onClick: () => onAdoptTake(display),
                title: "\u628A\u6B63\u5728\u770B\u7684\u8FD9\u4E00\u7248\u6362\u6210\u6B63\u5F0F\u7248\uFF08\u5F53\u524D\u7248\u4F1A\u8FDB\u5386\u53F2\uFF0C\u53EF\u518D\u6362\u56DE\uFF09",
                children: "\u7528\u8FD9\u4E00\u7248"
              }
            )
          ] }) : null
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: comparePane ? "cmp-grid" : void 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "detail-preview", children: panel.image ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          BubblePreview,
          {
            panel,
            visible: showBubbles,
            onDialogue,
            display,
            project,
            run,
            onFullscreen: setLightbox
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-ws-dim", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u56FE" }) }),
        comparePane && takes.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "detail-preview", children: panel.image ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          BubblePreview,
          {
            panel,
            visible: showBubbles,
            onDialogue: () => {
            },
            display: display ? null : takes[0].id,
            readOnly: true,
            project,
            run,
            onFullscreen: setLightbox
          }
        ) : null }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            className: showBubbles ? "toggle on" : "toggle",
            onClick: () => setShowBubbles((v) => !v),
            disabled: !panel.dialogue.length,
            "aria-pressed": showBubbles,
            title: panel.dialogue.length ? "\u5728\u56FE\u4E0A\u663E\u793A\u5BF9\u767D\u6846 \u2014\u2014 \u6210\u54C1\u91CC\u7684\u6C14\u6CE1\u5C31\u753B\u5728\u8FD9\u4E2A\u6846\u7684\u4F4D\u7F6E\u548C\u5927\u5C0F\u4E0A\u3002\u62D6\u6846\u5185\u6309\u4E2D\u5FC3\u79FB\u52A8\uFF0C\u62D6\u8FB9\u6846\u6539\u5927\u5C0F" : "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u5BF9\u767D",
            children: showBubbles ? "\u9690\u85CF\u5BF9\u767D\u4F4D\u7F6E" : "\u663E\u793A\u5BF9\u767D\u4F4D\u7F6E"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "text-ws-dim", children: [
          panel.dialogue.length,
          " \u6761"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "text-ws-dim", children: [
        "\u7B2C ",
        index + 1,
        " / ",
        total,
        " \u683C \xB7 ",
        panel.id,
        panel.bytes ? ` \xB7 ${(panel.bytes / 1024).toFixed(0)} KB` : ""
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "detail-right", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { onClick: onBack, title: "\u56DE\u6982\u89C8", children: "\u2190 \u6982\u89C8" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { onClick: onPrev, disabled: index <= 0, children: "\u4E0A\u4E00\u683C" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { onClick: onNext, disabled: index >= total - 1, children: "\u4E0B\u4E00\u683C" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: panel.generated ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : panel.unfilled ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim", children: panel.generated ? "\u5DF2\u51FA\u56FE" : panel.unfilled ? "\u672A\u586B\u5199" : "\u5F85\u751F\u6210" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u5907\u6CE8\uFF08\u4E0D\u53C2\u4E0E\u51FA\u56FE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("input", { value: panel.title, onChange: (e) => onEdit({ title: e.target.value }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u753B\u9762\u63CF\u8FF0\uFF08\u82F1\u6587\u77ED\u53E5\uFF0C\u4E00\u683C\u91CC\u53EA\u653E\u4E00\u4E2A\u955C\u5934\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "textarea",
          {
            className: panel.unfilled ? "unfilled" : "",
            rows: 3,
            value: panel.scene,
            onChange: (e) => onEdit({ scene: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("label", { htmlFor: `seed-${panel.id}`, children: "\u79CD\u5B50\uFF08\u7559\u7A7A = \u7EE7\u627F\u5168\u7BC7\uFF09" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "flex flex-wrap items-center gap-2 seed-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "input",
          {
            id: `seed-${panel.id}`,
            value: ownSeed,
            onChange: (e) => onSeed(e.target.value),
            placeholder: compiled ? `\u7EE7\u627F\u5168\u7BC7 ${compiled.seed}` : "\u7EE7\u627F\u5168\u7BC7",
            "aria-describedby": `seed-hint-${panel.id}`
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            onClick: onSeedRandom,
            title: panel.fixed?.seed != null ? "\u586B\u5165\u4E00\u4E2A\u968F\u673A\u79CD\u5B50\uFF0C\u5E76\u89E3\u9664 fixes.json \u5BF9\u8FD9\u4E00\u683C\u7684\u9501\u5B9A\uFF08\u5426\u5219\u6539\u4E86\u4E5F\u4E0D\u4F1A\u751F\u6548\uFF09" : "\u586B\u5165\u4E00\u4E2A\u968F\u673A\u79CD\u5B50",
            "aria-label": `\u7ED9 ${panel.id} \u586B\u5165\u968F\u673A\u79CD\u5B50`,
            children: "\u968F\u673A"
          }
        ),
        ownSeed ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", onClick: () => onSeed(""), title: "\u6E05\u7A7A\uFF0C\u56DE\u5230\u7EE7\u627F\u5168\u7BC7", "aria-label": `\u6E05\u7A7A ${panel.id} \u7684\u79CD\u5B50`, children: "\u6E05\u9664" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { id: `seed-hint-${panel.id}`, className: "sr-only", children: [
          "\u7559\u7A7A\u8868\u793A\u6CBF\u7528\u5168\u7BC7\u79CD\u5B50",
          compiled ? ` ${compiled.seed}` : "",
          "\uFF1B\u586B\u5165\u6570\u5B57\u5219\u8FD9\u4E00\u683C\u5355\u72EC\u4F7F\u7528\u8BE5\u79CD\u5B50\u3002"
        ] })
      ] }),
      panel.fixed?.seed != null ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-[12.5px] leading-[1.55] seed-locked", children: [
        "\u8FD9\u4E00\u683C\u7684\u79CD\u5B50\u88AB ",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("code", { children: "fixes.json" }),
        " \u9501\u5B9A\u4E3A ",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("code", { children: String(panel.fixed.seed) }),
        "\uFF0C \u4F18\u5148\u7EA7\u9AD8\u4E8E ",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("code", { children: "comic.json" }),
        " \u2014\u2014 \u5728\u8FD9\u91CC\u76F4\u63A5\u6539",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: "\u4E0D\u4F1A\u751F\u6548" }),
        "\u3002",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand", onClick: onClearFix, children: "\u89E3\u9664\u9501\u5B9A" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TakesStrip, { panelId: panel.id, takes: panel.takes ?? [], onAdopt: onAdoptTake, onRemove: onRemoveTake }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u672C\u683C\u4EBA\u8BBE\u6BB5\uFF08\u7559\u7A7A = \u7528\u5168\u7BC7\u4EBA\u8BBE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "textarea",
          {
            rows: 3,
            value: panel.persona,
            onChange: (e) => onEdit({ persona: e.target.value }),
            placeholder: persona?.positive ? `\u7559\u7A7A\u5373\u7528\u5168\u7BC7\u4EBA\u8BBE\uFF1A
${persona.positive.slice(0, 90)}\u2026` : "\u7559\u7A7A\u5373\u7528\u5168\u7BC7\u4EBA\u8BBE"
          }
        )
      ] }),
      pageRef ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u672C\u9875\u7EDF\u4E00\u53C2\u8003\uFF08",
        pageRef.page,
        "\uFF0C\u8986\u76D6 ",
        pageRef.panels.join("\u3001"),
        "\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("select", { value: pageRef.value, onChange: (e) => pageRef.onChange(e.target.value), children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u4E0D\u8BBE\uFF08\u5404\u683C\u81EA\u5DF1\u51B3\u5B9A\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("optgroup", { label: "\u53D6\u67D0\u4E00\u683C", children: pageRef.panels.map((id) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: id, children: [
            "\u53C2\u8003 ",
            id
          ] }, id)) }),
          (refList ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("optgroup", { label: "\u53D6\u89D2\u8272\u8BBE\u5B9A\u56FE", children: (refList ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: `ref:${r.id}`, children: [
            "\u53C2\u8003\u8BBE\u5B9A\u56FE ",
            r.label || r.id
          ] }, r.id)) }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "text-ws-dim", children: "\u672C\u9875\u6240\u6709\u683C\u5171\u7528\u540C\u4E00\u4E2A\u53C2\u8003\uFF1B\u67D0\u4E00\u683C\u81EA\u5DF1\u586B\u4E86 reference_panel \u5219\u4EE5\u9010\u683C\u4E3A\u51C6\u3002" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u8FD9\u4E00\u683C\u7684\u751F\u6210\u65B9\u5F0F",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
          "select",
          {
            value: panel.mode ?? "",
            onChange: (e) => {
              const v = e.target.value;
              onEdit({
                mode: v || null,
                // 本格没填过 denoise 就落一个和全篇相同的起点，免得显示成继承值却算不出来
                denoise: v === "img2img" ? panel.denoise ?? panel.resolvedDenoise ?? 0.55 : v === "inpaint" ? panel.denoise ?? 0.9 : panel.denoise
              });
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: "", children: [
                "\u8DDF\u968F\u5168\u7BC7\uFF08",
                panel.resolvedMode === "img2img" ? "\u56FE\u751F\u56FE" : panel.resolvedMode === "inpaint" ? "\u5C40\u90E8\u91CD\u753B" : panel.resolvedMode === "edit" ? "\u53C2\u8003\u7F16\u8F91" : "\u6587\u751F\u56FE",
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "t2i", children: "\u672C\u683C\uFF1A\u6587\u751F\u56FE" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "img2img", children: "\u672C\u683C\uFF1A\u56FE\u751F\u56FE\uFF08\u4FDD\u6784\u56FE\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "inpaint", children: "\u672C\u683C\uFF1A\u5C40\u90E8\u91CD\u753B\uFF08\u53EA\u6539\u906E\u7F69\u5185\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "edit", children: "\u672C\u683C\uFF1A\u53C2\u8003\u7F16\u8F91\uFF08\u4FDD\u4EBA\u7269/\u753B\u98CE\uFF09" })
            ]
          }
        )
      ] }),
      panel.mode === "inpaint" || panel.resolvedMode === "inpaint" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u906E\u7F69\uFF08\u9879\u76EE\u5185\u76F8\u5BF9\u8DEF\u5F84\uFF0C\u767D\u8272=\u91CD\u753B\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "input",
          {
            type: "text",
            value: panel.mask ?? "",
            placeholder: "masks/p01.png",
            onChange: (e) => onEdit({ mask: e.target.value })
          }
        )
      ] }) : null,
      panel.mode === "img2img" || panel.mode === "inpaint" || panel.mode === "edit" || panel.resolvedMode === "img2img" || panel.resolvedMode === "inpaint" || panel.resolvedMode === "edit" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
          "\u53C2\u8003\u56FE\u53D6\u81EA\uFF08\u7559\u7A7A = \u8FD9\u4E00\u683C\u81EA\u5DF1\u7684\u56FE\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
            "select",
            {
              value: panel.reference_panel ?? "",
              onChange: (e) => onEdit({ reference_panel: e.target.value }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u8FD9\u4E00\u683C\u81EA\u5DF1\u7684\u5F53\u524D\u56FE\uFF08\uFF1D\u628A\u8FD9\u5F20\u91CD\u753B\u4E00\u904D\uFF09" }),
                (refOptions ?? []).filter((o) => o.id !== panel.id).map((o) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: o.id, children: [
                  "\u53C2\u8003 ",
                  o.id,
                  o.title ? `\uFF08${o.title}\uFF09` : ""
                ] }, o.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
          "\u6539\u52A8\u5E45\u5EA6 denoise\uFF08",
          panel.resolvedDenoise?.toFixed(2),
          "\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            "input",
            {
              type: "range",
              min: 0.1,
              max: 0.9,
              step: 0.05,
              value: panel.denoise ?? panel.resolvedDenoise ?? 0.55,
              onChange: (e) => onEdit({ denoise: Number(e.target.value) })
            }
          )
        ] }),
        !panel.generated && !(panel.reference_panel ?? "") ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-[12.5px] leading-[1.55]", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u56FE\uFF0C\u4E5F\u6CA1\u6709\u6307\u5B9A\u53C2\u8003\u683C \u2014\u2014 \u56FE\u751F\u56FE\u65E0\u5904\u53EF\u4F9D\uFF0C\u5148\u53BB\u51FA\u56FE\u6216\u6307\u5B9A\u4E00\u4E2A\u53C2\u8003\u683C\u3002" }) : null
      ] }) : null,
      (compiled?.loras?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u672C\u683C LoRA \u5F3A\u5EA6\u7F29\u653E\uFF08",
        panel.lora_scale ?? 1,
        "\xD7\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "input",
          {
            type: "range",
            min: 0,
            max: 1.5,
            step: 0.05,
            value: panel.lora_scale ?? 1,
            onChange: (e) => onEdit({ lora_scale: Number(e.target.value) })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "text-ws-dim", children: [
          "\u5B9E\u5F97\uFF1A",
          compiled?.loras?.map((l) => `${l.label || l.name} ${l.strength_model.toFixed(2)}`).join("\u3001"),
          panel.lora_scale == null ? "\uFF08\u672A\u8986\u76D6\uFF0C\u8DDF\u968F\u5168\u7BC7\uFF09" : ""
        ] })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("label", { children: [
        "\u672C\u683C\u8D1F\u5411\u63D0\u793A\u8BCD\uFF08\u7559\u7A7A = \u7528\u5168\u7BC7\u4EBA\u8BBE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "textarea",
          {
            rows: 2,
            value: panel.negative,
            onChange: (e) => onEdit({ negative: e.target.value }),
            placeholder: "\u7559\u7A7A\u5373\u7528\u5168\u7BC7\u4EBA\u8BBE\u8D1F\u5411"
          }
        )
      ] }),
      compiled ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("details", { className: "compiled", open: true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("summary", { children: "\u8FD9\u4E00\u683C\u6700\u7EC8\u63D0\u4EA4\u7684\u63D0\u793A\u8BCD" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("p", { className: "text-ws-dim", children: [
          "\u79CD\u5B50 ",
          compiled.seed,
          " \xB7 \u4EBA\u8BBE\u6BB5\u6765\u81EA",
          compiled.personaSource === "panel" ? "\u672C\u683C\u8986\u76D6" : compiled.personaSource === "spec" ? "\u5168\u7BC7\u6846" : "\u8BCD\u5E93\u9ED8\u8BA4"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("pre", { className: "m-0 max-h-[280px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-raised text-ws-text border border-ws-border px-2.5 py-2.5 font-ws-mono text-[12px]", children: `[POSITIVE]
${compiled.persona}
+ ${compiled.scene}
+ ${compiled.style}

= ${compiled.positive}

[NEGATIVE]
${compiled.negative}` })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(DialogueBlock, { dialogue: panel.dialogue, onChange: onDialogue })
    ] }),
    lightbox ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(ImageLightbox, { image: lightbox, onClose: () => setLightbox(null) }) : null
  ] });
}
function DialogueBlock({ dialogue, onChange }) {
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "dialogue-block", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("h2", { className: "section-h", children: "\u5BF9\u767D" }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(DialogueEditor, { dialogue, onChange })
  ] });
}
var RESIZE_EDGES = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
function resizeTitle(edge) {
  const name = {
    n: "\u4E0A\u8FB9",
    s: "\u4E0B\u8FB9",
    e: "\u53F3\u8FB9",
    w: "\u5DE6\u8FB9",
    ne: "\u53F3\u4E0A\u89D2",
    nw: "\u5DE6\u4E0A\u89D2",
    se: "\u53F3\u4E0B\u89D2",
    sw: "\u5DE6\u4E0B\u89D2"
  };
  return `\u62D6${name[edge]}\u6539\u5927\u5C0F`;
}
function resizeHandleStyle(edge, bx, by, bw, bh) {
  const right = bx + bw;
  const bottom = by + bh;
  const cx2 = bx + bw / 2;
  const cy = by + bh / 2;
  const pos = {
    n: [cx2, by],
    s: [cx2, bottom],
    e: [right, cy],
    w: [bx, cy],
    ne: [right, by],
    nw: [bx, by],
    se: [right, bottom],
    sw: [bx, bottom]
  };
  const [left, top] = pos[edge];
  return { left, top };
}
function BubblePreview({
  panel,
  visible,
  onDialogue,
  display,
  readOnly = false,
  project,
  run,
  onFullscreen
}) {
  const imgRef = (0, import_react17.useRef)(null);
  const [box, setBox] = (0, import_react17.useState)({ left: 0, top: 0, width: 0, height: 0 });
  const [drag, setDrag] = (0, import_react17.useState)(null);
  const [shot, setShot] = (0, import_react17.useState)(null);
  const [shotBusy, setShotBusy] = (0, import_react17.useState)(false);
  const dlgKey = JSON.stringify(panel.dialogue);
  const shotSeq = (0, import_react17.useRef)(0);
  const panelRef = (0, import_react17.useRef)(panel);
  panelRef.current = panel;
  const loadShot = (0, import_react17.useCallback)(
    async (key) => {
      const want = ++shotSeq.current;
      setShotBusy(true);
      try {
        const res = await fetch(
          api(`/comic/${encodeURIComponent(project)}/preview${run ? `?run=${encodeURIComponent(run)}` : ""}`),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ panelId: panel.id, dialogue: panelRef.current.dialogue })
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "\u9884\u89C8\u5931\u8D25");
        if (want !== shotSeq.current) return;
        setShot({ key, shots: data.shots ?? [] });
      } catch {
      } finally {
        if (want === shotSeq.current) setShotBusy(false);
      }
    },
    // 对白不放进依赖：正文是现读 panelRef.current 的，靠 dlgKey 变化来触发重取
    [project, run, panel.id]
  );
  (0, import_react17.useEffect)(() => {
    if (!visible || box.width <= 0) return;
    if (shot?.key === dlgKey) return;
    if (drag) return;
    const timer = window.setTimeout(() => void loadShot(dlgKey), 250);
    return () => window.clearTimeout(timer);
  }, [dlgKey, visible, box.width, drag, shot?.key, loadShot]);
  (0, import_react17.useEffect)(
    () => () => {
      shotSeq.current += 1;
    },
    []
  );
  const takes = panel.takes ?? [];
  const shown = display ? takes.find((t2) => t2.id === display) ?? null : null;
  const shownImage = shown ? shown.full : panel.image;
  const measure = (0, import_react17.useCallback)(() => {
    const img = imgRef.current;
    if (!img) return;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh) return;
    const cw = img.clientWidth;
    const chh = img.clientHeight;
    const scale = Math.min(cw / nw, chh / nh);
    const w = nw * scale;
    const h = nh * scale;
    setBox({ left: (cw - w) / 2, top: (chh - h) / 2, width: w, height: h });
  }, []);
  (0, import_react17.useEffect)(() => {
    setBox({ left: 0, top: 0, width: 0, height: 0 });
    measure();
    const img = imgRef.current;
    if (!img) return;
    const observer = new ResizeObserver(measure);
    observer.observe(img);
    return () => observer.disconnect();
  }, [measure, shownImage, panel.image]);
  const clientToNorm = (0, import_react17.useCallback)(
    (clientX, clientY) => {
      const img = imgRef.current;
      if (!img || box.width <= 0 || box.height <= 0) return null;
      const rect = img.getBoundingClientRect();
      return normFromLocal(clientX - rect.left - box.left, clientY - rect.top - box.top, box.width, box.height);
    },
    [box]
  );
  function capture(event) {
    event.preventDefault();
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
    }
  }
  function boxOf(index) {
    const bubble2 = panel.dialogue[index];
    if (!bubble2) return null;
    return { at: bubble2.at ?? [0.06, 0.05], size: bubble2.size ?? [0.58, 0.18] };
  }
  function beginMove(index, event) {
    const point = clientToNorm(event.clientX, event.clientY);
    const box2 = boxOf(index);
    if (!point || !box2) return;
    capture(event);
    setDrag({ kind: "move", index, originAt: box2.at, originSize: box2.size, originPointer: point });
  }
  function beginResize(edge, index, event) {
    const box2 = boxOf(index);
    if (!box2) return;
    capture(event);
    setDrag({ kind: "resize", index, edge, originAt: box2.at, originSize: box2.size });
  }
  function beginDrag(kind, index, event) {
    capture(event);
    const bubble2 = panel.dialogue[index];
    if (!bubble2) return;
    const [gx, gy] = bubble2.at ?? [0.06, 0.05];
    const [gw, gh] = bubble2.size ?? [0.58, 0.18];
    const missing = kind === "tailFrom" ? !bubble2.tail_from : !bubble2.tail;
    if (missing) {
      const next = panel.dialogue.map((b) => ({ ...b }));
      const seed = kind === "tailFrom" ? [gx + gw / 2, gy + gh / 2] : [gx + gw / 2, Math.max(0, gy - 0.06)];
      const pt = dragResult("tail", seed, [1, 1]);
      if (kind === "tailFrom") next[index].tail_from = pt;
      else next[index].tail = pt;
      onDialogue(next);
    }
    setDrag({ kind, index });
  }
  function onPointerMove(event) {
    if (!drag) return;
    const point = clientToNorm(event.clientX, event.clientY);
    if (!point) return;
    const next = panel.dialogue.map((b) => ({ ...b }));
    const bubble2 = next[drag.index];
    if (!bubble2) return;
    if (drag.kind === "tail" || drag.kind === "tailFrom") {
      const moved = dragResult("tail", point, bubble2.size ?? [0.58, 0.18]);
      if (drag.kind === "tail") bubble2.tail = moved;
      else bubble2.tail_from = moved;
    } else if (drag.kind === "move") {
      const cx2 = drag.originAt[0] + drag.originSize[0] / 2 + (point[0] - drag.originPointer[0]);
      const cy = drag.originAt[1] + drag.originSize[1] / 2 + (point[1] - drag.originPointer[1]);
      bubble2.at = atFromCenter([cx2, cy], drag.originSize);
    } else {
      const resized = resizeBox(drag.edge, point, drag.originAt, drag.originSize);
      bubble2.at = resized.at;
      bubble2.size = resized.size;
    }
    onDialogue(next);
  }
  function nudge(kind, index, event) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step]
    };
    const d = delta[event.key];
    if (!d) return;
    event.preventDefault();
    const next = panel.dialogue.map((b) => ({ ...b }));
    const bubble2 = next[index];
    if (!bubble2) return;
    const [gx, gy] = bubble2.at ?? [0.06, 0.05];
    const [gw, gh] = bubble2.size ?? [0.58, 0.18];
    if (kind === "tail") {
      const [x, y] = bubble2.tail ?? [gx + gw / 2, Math.max(0, gy - 0.06)];
      bubble2.tail = dragResult("tail", [x + d[0], y + d[1]], [1, 1]);
    } else if (kind === "tailFrom") {
      const [x, y] = bubble2.tail_from ?? [gx + gw / 2, gy + gh / 2];
      bubble2.tail_from = dragResult("tail", [x + d[0], y + d[1]], [1, 1]);
    } else if (event.altKey) {
      const [x, y] = bubble2.at ?? [0.06, 0.05];
      const size = bubble2.size ?? [0.58, 0.18];
      const resized = resizeAboutCenter([x, y], size, d[0], d[1]);
      bubble2.at = resized.at;
      bubble2.size = resized.size;
    } else {
      const [x, y] = bubble2.at ?? [0.06, 0.05];
      bubble2.at = dragResult("box", [x + d[0], y + d[1]], bubble2.size ?? [0.58, 0.18]);
    }
    onDialogue(next);
  }
  function endDrag(event) {
    if (!drag) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
    }
    setDrag(null);
    window.setTimeout(() => void loadShot(JSON.stringify(panelRef.current.dialogue)), 0);
  }
  const overlaid = visible && box.width > 0;
  const active = drag !== null;
  const stageClass = [
    "bubble-stage",
    "group",
    active ? "dragging" : "",
    drag?.kind === "resize" ? `resize-${drag.edge}` : "",
    readOnly ? "readonly" : ""
  ].filter(Boolean).join(" ");
  const openFullscreen = () => {
    if (!shownImage || !onFullscreen) return;
    onFullscreen({
      src: shownImage,
      alt: shown ? `${panel.id} \u7684\u5386\u53F2\u7248\u672C` : panel.id
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
    "div",
    {
      className: stageClass,
      onPointerMove: readOnly ? void 0 : onPointerMove,
      onPointerUp: readOnly ? void 0 : endDrag,
      onPointerCancel: readOnly ? void 0 : endDrag,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "img",
          {
            ref: imgRef,
            alt: shown ? `${panel.id} \u7684\u5386\u53F2\u7248\u672C` : panel.id,
            src: shownImage ?? "",
            draggable: false,
            onLoad: measure,
            onClick: openFullscreen,
            className: "cursor-zoom-in"
          }
        ),
        shownImage && onFullscreen ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "button",
          {
            type: "button",
            onClick: openFullscreen,
            className: "absolute right-2 top-2 z-10 inline-flex size-8 items-center justify-center rounded-md border-ws-border bg-ws-surface text-ws-text transition-colors hover:bg-ws-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
            "aria-label": "\u5168\u5C4F\u67E5\u770B\u8FD9\u5F20\u56FE",
            title: "\u5168\u5C4F\u67E5\u770B\uFF08\u4E5F\u53EF\u4EE5\u76F4\u63A5\u70B9\u56FE\u7247\uFF09",
            children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("svg", { viewBox: "0 0 20 20", width: "15", height: "15", fill: "none", stroke: "currentColor", strokeWidth: "1.5", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M7.5 3.5H3.5v4M12.5 3.5h4v4M7.5 16.5H3.5v-4M12.5 16.5h4v-4", strokeLinecap: "round", strokeLinejoin: "round" }) })
          }
        ) : null,
        shown ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "absolute left-1.5 top-1.5 text-[11px] font-semibold", children: "\u5386\u53F2\u7248" }) : null,
        shotBusy && visible ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "absolute left-1.5 top-1.5 text-[11px] font-semibold preview-busy", children: "\u9884\u89C8\u66F4\u65B0\u4E2D\u2026" }) : null,
        overlaid ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          "div",
          {
            className: "bubble-guides",
            style: { left: box.left, top: box.top, width: box.width, height: box.height },
            children: panel.dialogue.map((bubble2, i) => {
              const [gx, gy] = bubble2.at ?? [0.06, 0.05];
              const [gw, gh] = bubble2.size ?? [0.58, 0.18];
              const bx = gx * box.width;
              const by = gy * box.height;
              const bw = gw * box.width;
              const bh = gh * box.height;
              const tail = bubble2.tail;
              const tailOff = Boolean(bubble2.no_tail);
              const from = bubble2.tail_from ?? [gx + gw / 2, gy + gh / 2];
              const fromX = from[0] * box.width;
              const fromY = from[1] * box.height;
              const hasTail = Boolean(tail);
              const effTip = tail ?? [gx + gw / 2, Math.max(0, gy - 0.06)];
              const tipX = tailOff ? null : effTip[0] * box.width;
              const tipY = tailOff ? null : effTip[1] * box.height;
              const mark = i < 26 ? String.fromCharCode(65 + i) : String(i + 1);
              const thisShot = shot?.shots.find((s) => s.index === i) ?? null;
              const shotStale = thisShot !== null && (thisShot.at[0] !== gx || thisShot.at[1] !== gy || thisShot.size[0] !== gw || thisShot.size[1] !== gh);
              const transform = shotStale ? followTransform(
                { at: thisShot.at, size: thisShot.size },
                { at: [gx, gy], size: [gw, gh] },
                box
              ) : void 0;
              const liveFrom = bubble2.tail_from ?? null;
              const lineFrom = liveFrom ? [liveFrom[0] * box.width, liveFrom[1] * box.height] : thisShot?.tail ? [thisShot.tail.base[0] * box.width, thisShot.tail.base[1] * box.height] : [fromX, fromY];
              const ts = thisShot?.tail ?? null;
              const frameOff = ts === null ? 50 : Math.max(18, ts.width * box.width * 0.6);
              const fb1x = ts ? ts.base[0] * box.width : 0;
              const fb1y = ts ? ts.base[1] * box.height : 0;
              const ftx = ts ? ts.tip[0] * box.width : 0;
              const fty = ts ? ts.tip[1] * box.height : 0;
              return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
                thisShot ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "div",
                  {
                    className: shotStale ? "bubble-shot following" : "bubble-shot",
                    style: {
                      left: 0,
                      top: 0,
                      width: box.width,
                      height: box.height,
                      // 缩放要绕「这张图里那条气泡的左上角」，不是绕整格中心
                      transformOrigin: followOrigin({ at: thisShot.at }, box),
                      transform
                    },
                    children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("img", { alt: "", src: thisShot.url, draggable: false })
                  }
                ) : null,
                !tailOff && tail && lineFrom ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("svg", { className: "bubble-tail-svg", width: box.width, height: box.height, "aria-hidden": "true", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    "line",
                    {
                      x1: lineFrom[0],
                      y1: lineFrom[1],
                      x2: tail[0] * box.width,
                      y2: tail[1] * box.height,
                      stroke: "rgba(224,164,90,0.95)",
                      strokeWidth: "2",
                      strokeDasharray: "5 4"
                    }
                  ),
                  ts && !shotStale ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      "line",
                      {
                        x1: fb1x - frameOff,
                        y1: fb1y,
                        x2: fb1x + frameOff,
                        y2: fb1y,
                        stroke: "rgba(224,164,90,0.85)",
                        strokeWidth: "2"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      "line",
                      {
                        x1: ftx - frameOff,
                        y1: fty,
                        x2: ftx + frameOff,
                        y2: fty,
                        stroke: "rgba(224,164,90,0.85)",
                        strokeWidth: "2"
                      }
                    )
                  ] }) : null
                ] }) : null,
                tipX !== null && tipY !== null ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    "span",
                    {
                      className: hasTail ? "bubble-tail-dot" : "bubble-tail-dot unset",
                      style: { left: tipX, top: tipY },
                      title: hasTail ? `\u7B2C${i + 1}\u6761\u5C3E\u5DF4\u7EC8\u70B9\uFF1A\u62D6\u52A8\uFF0C\u6216\u7528\u65B9\u5411\u952E\u5FAE\u8C03\uFF08Shift \u52A0\u5927\u6B65\u957F\uFF09` : `\u7B2C${i + 1}\u6761\u8FD8\u6CA1\u8BBE\u5C3E\u5DF4\uFF1A\u62D6\u8FD9\u4E2A\u5706\u70B9\uFF08\u6216\u6309\u65B9\u5411\u952E\uFF09\u5C31\u52A0\u4E0A\u4E00\u6761`,
                      onPointerDown: readOnly ? void 0 : (e) => beginDrag("tail", i, e),
                      tabIndex: 0,
                      "aria-roledescription": "\u5BF9\u767D\u5C3E\u5DF4\u7EC8\u70B9",
                      "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u5C3E\u5DF4\u7EC8\u70B9`,
                      "aria-describedby": `tail-hint-${i}`,
                      onKeyDown: (e) => nudge("tail", i, e),
                      children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "sr-only", id: `tail-hint-${i}`, children: [
                        "\u5F53\u524D x ",
                        tail?.[0]?.toFixed(2) ?? "0.50",
                        "\uFF0Cy ",
                        tail?.[1]?.toFixed(2) ?? "0.50",
                        "\u3002 \u65B9\u5411\u952E\u5FAE\u8C03 0.01\uFF0C\u6309\u4F4F Shift \u4E3A 0.05\u3002"
                      ] })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    "span",
                    {
                      className: liveFrom ? "bubble-tail-dot from" : "bubble-tail-dot from unset",
                      style: { left: lineFrom[0], top: lineFrom[1] },
                      title: liveFrom ? `\u7B2C${i + 1}\u6761\u5C3E\u5DF4\u8D77\u70B9\uFF1A\u5C3E\u5DF4\u4ECE\u8FD9\u513F\u51FA\u53BB\uFF08\u6C14\u6CE1\u91CC\u90A3\u622A\u4F1A\u88AB\u76D6\u4F4F\uFF09\u3002\u62D6\u52A8\uFF0C\u6216\u7528\u65B9\u5411\u952E\u5FAE\u8C03` : `\u7B2C${i + 1}\u6761\u8FD8\u6CA1\u5B9A\u8FC7\u5C3E\u5DF4\u8D77\u70B9\uFF1A\u6210\u54C1\u4F1A\u81EA\u52A8\u8D34\u79BB\u7EC8\u70B9\u6700\u8FD1\u7684\u90A3\u6761\u8FB9\uFF08\u56FE\u4E0A\u8FD9\u4E2A\u4F4D\u7F6E\u5C31\u662F\u5B83\uFF09\u3002\u62D6\u4E00\u4E0B\u5C31\u56FA\u5B9A\u4E0B\u6765`,
                      onPointerDown: readOnly ? void 0 : (e) => beginDrag("tailFrom", i, e),
                      tabIndex: 0,
                      "aria-roledescription": "\u5BF9\u767D\u5C3E\u5DF4\u8D77\u70B9",
                      "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u5C3E\u5DF4\u8D77\u70B9`,
                      "aria-describedby": `tail-from-hint-${i}`,
                      onKeyDown: (e) => nudge("tailFrom", i, e),
                      children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "sr-only", id: `tail-from-hint-${i}`, children: [
                        "\u5F53\u524D x ",
                        (lineFrom[0] / Math.max(1, box.width)).toFixed(2),
                        "\uFF0C y ",
                        (lineFrom[1] / Math.max(1, box.height)).toFixed(2),
                        "\u3002\u65B9\u5411\u952E\u5FAE\u8C03 0.01\uFF0C\u6309\u4F4F Shift \u4E3A 0.05\u3002"
                      ] })
                    }
                  )
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                  "div",
                  {
                    className: [
                      "guide-box",
                      bubble2.kind === "narration" ? "narration" : "",
                      bubble2.no_fill ? "bare" : "",
                      readOnly ? "readonly" : ""
                    ].filter(Boolean).join(" "),
                    style: { left: bx, top: by, width: bw, height: bh },
                    title: `\u7B2C${i + 1}\u6761\uFF1A\u56FE\u4E0A\u8FD9\u4E2A\u5C31\u662F\u6210\u54C1\u91CC\u7684\u6C14\u6CE1\uFF08\u670D\u52A1\u7AEF PIL \u753B\u7684\uFF09\u3002` + (bubble2.no_fill ? "\u8FD9\u6761\u5173\u6389\u4E86\u767D\u5E95\uFF1A\u6210\u54C1\u91CC\u53EA\u6709\u6587\u5B57 + \u767D\u63CF\u8FB9\uFF0C\u4E0D\u753B\u6C14\u6CE1\u3002" : "") + "\u62D6\u6846\u5185\u6309\u4E2D\u5FC3\u79FB\u52A8\uFF1B\u62D6\u8FB9\u6846\u4E0A\u7684\u65B9\u5757\u6539\u67D0\u4E00\u8FB9\uFF1B\u65B9\u5411\u952E\u79FB\u52A8\uFF0CAlt+\u65B9\u5411\u952E\u6539\u5927\u5C0F",
                    onPointerDown: readOnly ? void 0 : (e) => beginMove(i, e),
                    tabIndex: 0,
                    "aria-roledescription": "\u5BF9\u767D\u4F4D\u7F6E\u6846",
                    "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\uFF08${bubble2.kind ?? "speech"}\uFF09`,
                    "aria-describedby": `box-hint-${i}`,
                    onKeyDown: (e) => nudge("box", i, e),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "guide-mark", "aria-hidden": "true", children: mark }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "guide-center", "aria-hidden": "true" }),
                      thisShot?.clipped ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                        "span",
                        {
                          className: "guide-warn",
                          title: `\u8FD9\u6761\u53F0\u8BCD\u653E\u4E0D\u8FDB\u6846\uFF1A${Math.round(thisShot.need_h)}px \u7684\u5B57\u8981\u88C5\u5728 ${Math.round(thisShot.box_h)}px \u7684\u6846\u91CC\uFF0C\u8D85\u51FA\u7684\u90E8\u5206\u6210\u54C1\u91CC\u4E0D\u753B\u3002\u628A\u6846\u62D6\u9AD8\u4E00\u70B9\u6216\u7F29\u77ED\u53F0\u8BCD\u3002`,
                          children: "\u653E\u4E0D\u4E0B"
                        }
                      ) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "sr-only", id: `box-hint-${i}`, children: [
                        "\u5F53\u524D\u5DE6\u4E0A\u89D2 x ",
                        gx.toFixed(2),
                        "\uFF0Cy ",
                        gy.toFixed(2),
                        "\uFF0C\u5BBD ",
                        gw.toFixed(2),
                        "\uFF0C\u9AD8 ",
                        gh.toFixed(2),
                        "\u3002 \u62D6\u6846\u5185\u6309\u4E2D\u5FC3\u79FB\u52A8\u3002\u65B9\u5411\u952E\u79FB\u52A8 0.01\uFF0C\u6309\u4F4F Shift \u4E3A 0.05\u3002 Alt \u52A0\u65B9\u5411\u952E\u4EE5\u4E2D\u5FC3\u4E3A\u951A\u6539\u5BBD\u9AD8\u3002\u62D6\u8FB9\u6846\u4E0A\u7684\u65B9\u5757\u6539\u67D0\u4E00\u8FB9\u3002"
                      ] })
                    ]
                  }
                ),
                readOnly ? null : RESIZE_EDGES.map((edge) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "span",
                  {
                    className: bubble2.kind === "narration" ? `guide-handle ${edge} narration` : `guide-handle ${edge}`,
                    style: resizeHandleStyle(edge, bx, by, bw, bh),
                    title: resizeTitle(edge),
                    "aria-label": `\u7B2C ${i + 1} \u6761${resizeTitle(edge)}`,
                    onPointerDown: (e) => beginResize(edge, i, e)
                  },
                  edge
                ))
              ] }, i);
            })
          }
        ) : null
      ]
    }
  );
}

// packages/ui/src/comic/comic-pages.tsx
var import_react18 = require("react");
var import_jsx_runtime12 = require("react/jsx-runtime");
function PagesTab({
  pages,
  project,
  run,
  pagesStale = false,
  staleReason = null,
  onCompose,
  composeDisabled = false
}) {
  const done = pages.filter((p) => p.image).length;
  const [includePanels, setIncludePanels] = (0, import_react18.useState)(false);
  const [includeSpec, setIncludeSpec] = (0, import_react18.useState)(true);
  const [busy, setBusy] = (0, import_react18.useState)(false);
  const [error, setError] = (0, import_react18.useState)("");
  const [notice, setNotice] = (0, import_react18.useState)("");
  async function exportNow() {
    if (!done) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const probeQs = run ? `?run=${encodeURIComponent(run)}` : "";
      const probe = await fetch(api(`/comic/${encodeURIComponent(project)}/export${probeQs}`), {
        method: "HEAD"
      });
      if (!probe.ok) {
        setError(run ? "\u8FD9\u4E00\u7EC4\u8BFB\u4E0D\u5230\uFF0C\u65E0\u6CD5\u5BFC\u51FA" : "\u8FD9\u4E2A\u9879\u76EE\u8BFB\u4E0D\u5230\uFF0C\u65E0\u6CD5\u5BFC\u51FA");
        return;
      }
      const params = new URLSearchParams();
      if (run) params.set("run", run);
      if (includePanels) params.set("panels", "1");
      if (includeSpec) params.set("spec", "1");
      const url = api(`/comic/${encodeURIComponent(project)}/export?${params.toString()}`);
      const frame = document.createElement("iframe");
      frame.style.display = "none";
      frame.src = url;
      document.body.appendChild(frame);
      window.setTimeout(() => frame.remove(), 18e4);
      setNotice(
        `\u5DF2\u5F00\u59CB\u4E0B\u8F7D${run ? `\uFF08\u7EC4\uFF1A${run}\uFF09` : "\uFF08\u57FA\u51C6\uFF09"}\u3002zip \u4E5F\u7559\u5728${run ? "\u8FD9\u4E00\u7EC4\u7684" : "\u9879\u76EE\u7684"} exports/ \u76EE\u5F55\u91CC\u3002`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      window.setTimeout(() => setBusy(false), 1200);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 export-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u5BFC\u51FA\u6210\u54C1" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: done ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim", children: [
          done,
          "/",
          pages.length,
          " \u9875\u53EF\u5BFC\u51FA"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "text-ws-dim", children: [
        "\u6253\u5305\u6210 zip \u4E0B\u8F7D\uFF1A\u6210\u54C1\u9875 + ",
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "manifest.txt" }),
        "\uFF08\u8BB0\u7740\u89D2\u8272/\u98CE\u683C/\u79CD\u5B50/\u6BCF\u683C\u5267\u60C5\u4E0E\u5BF9\u767D\uFF0C\u8FC7\u51E0\u5929\u8FD8\u80FD\u67E5\u51FA\u8FD9\u7248\u662F\u7528\u4EC0\u4E48\u51FA\u7684\uFF09\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              type: "checkbox",
              checked: includePanels,
              onChange: (e) => setIncludePanels(e.target.checked)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: "\u8FDE\u5206\u683C\u539F\u56FE\u4E00\u8D77\u6253" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("input", { type: "checkbox", checked: includeSpec, onChange: (e) => setIncludeSpec(e.target.checked) }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: "\u8FDE comic.json / layout.json \u4E00\u8D77\u6253" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "button",
          {
            className: pagesStale ? "w-full text-center" : "btn-strong",
            disabled: !done || busy || pagesStale,
            onClick: exportNow,
            title: pagesStale ? `${staleReason ?? "\u6210\u54C1\u9875\u8FC7\u671F\u4E86"}\u3002\u73B0\u5728\u5BFC\u51FA\u4F1A\u62FF\u5230\u8FC7\u671F\u7684\u90A3\u4E00\u7248\uFF0C\u5148\u53BB\u62FC\u9875\u3002` : void 0,
            children: busy ? "\u6B63\u5728\u6253\u5305\u2026" : pagesStale ? `\u91CD\u65B0\u62FC\u9875\u540E\u518D\u5BFC\u51FA\uFF08${done} \u9875\uFF09` : `\u5BFC\u51FA\u6210\u54C1\uFF08${done} \u9875\uFF09`
          }
        ),
        pagesStale ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u5DF2\u8FC7\u671F" }) : null,
        !done ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u6210\u54C1\u9875", action: onCompose ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { disabled: composeDisabled, onClick: onCompose, children: "\u62FC\u9875" }) : void 0, children: "\u5206\u683C\u9F50\u5168\u4E14\u5F53\u524D\u4EFB\u52A1\u7ED3\u675F\u540E\u5373\u53EF\u62FC\u9875\u3002" }) : null,
        pagesStale && done ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "text-ws-dim", children: [
          staleReason ?? "\u6210\u54C1\u9875\u8FC7\u671F\u4E86",
          " \u2014\u2014 \u5148\u62FC\u9875\uFF0C\u5426\u5219\u5BFC\u51FA\u7684\u662F\u6539\u52A8\u4E4B\u524D\u90A3\u4E00\u7248\u3002"
        ] }) : null
      ] }),
      error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "text-ws-bad", role: "alert", children: error }) : null,
      notice ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "text-ws-dim", role: "status", "aria-live": "polite", children: notice }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "text-ws-dim", children: [
      "\u6210\u54C1\u9875 ",
      done,
      "/",
      pages.length,
      "\u3002\u6BCF\u9875\u662F\u300C\u4E24\u683C\u7AD6\u6392 + \u9876\u90E8\u6807\u9898\u5E26\u300D\uFF0C\u4E2D\u6587\u5BF9\u767D\u7531\u843D\u7248\u65F6\u53E0\u4E0A\u53BB\u3002 \u521A\u91CD\u8DD1\u5B8C\u5206\u683C\u7684\u8BDD\uFF0C\u8FD9\u91CC\u8981\u6309\u4E00\u6B21\u300C\u62FC\u9875\u300D\u624D\u4F1A\u66F4\u65B0\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]", children: pages.map((page) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("figure", { className: "page-fig", children: [
      page.image ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("a", { href: page.image, target: "_blank", rel: "noreferrer", title: "\u70B9\u5F00\u770B\u539F\u56FE", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { alt: page.caption || `\u7B2C${page.page}\u9875`, src: page.thumb ?? page.image, loading: "lazy" }) }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "page-empty text-ws-dim", children: [
        "\u8FD8\u6CA1\u62FC\u7B2C",
        page.page,
        "\u9875"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("figcaption", { className: "text-ws-dim", children: [
        page.caption,
        " \xB7 ",
        page.panels.join(" + "),
        page.mtime ? ` \xB7 ${new Date(page.mtime).toLocaleString()}` : ""
      ] })
    ] }, page.page)) })
  ] });
}
function ContactTab({ thumb, full, onContact, disabled = false }) {
  if (!full) {
    return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "grid gap-2", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u8054\u7EDC\u8868", action: onContact ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { disabled, onClick: onContact, children: "\u751F\u6210\u8054\u7EDC\u8868" }) : void 0, children: "\u6709\u5206\u683C\u56FE\u4E14\u5F53\u524D\u4EFB\u52A1\u7ED3\u675F\u540E\u53EF\u751F\u6210\u603B\u89C8\uFF1B\u91CD\u8DD1\u5206\u683C\u540E\u9700\u91CD\u65B0\u751F\u6210\uFF0C\u4E0D\u6539\u52A8\u539F\u56FE\u3002" }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "text-ws-dim", children: "\u5168\u90E8\u5206\u683C\u7684\u603B\u89C8\u56FE\uFF0C\u7528\u6765\u4E00\u773C\u627E\u51FA\u54EA\u683C\u6784\u56FE\u5D29\u4E86\uFF0C\u597D\u51B3\u5B9A\u91CD\u8DD1\u54EA\u51E0\u683C\u3002\u5B83\u4E0D\u6539\u52A8\u4EFB\u4F55\u539F\u56FE\u3002 \u91CD\u8DD1\u5206\u683C\u540E\u9700\u8981\u91CD\u65B0\u70B9\u300C\u8054\u7EDC\u8868\u300D\u624D\u4F1A\u66F4\u65B0\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("a", { href: full, target: "_blank", rel: "noreferrer", title: "\u70B9\u5F00\u770B\u539F\u56FE", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { className: "contact-img", alt: "\u8054\u7EDC\u8868", src: thumb ?? full }) })
  ] });
}

// packages/ui/src/comic/comic-runs.tsx
var import_react19 = require("react");
var import_jsx_runtime13 = require("react/jsx-runtime");
function runLabel(run, createdAt, fallback) {
  if (!run) return { name: fallback, when: "" };
  const m = /^(.*)-(\d{8})-(\d{6})$/.exec(run);
  if (!m) {
    const when2 = createdAt ? new Date(createdAt) : null;
    return {
      name: run,
      when: when2 && !Number.isNaN(when2.getTime()) ? when2.toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""
    };
  }
  const [, style, ymd, hms] = m;
  const when = /* @__PURE__ */ new Date(
    `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T${hms.slice(0, 2)}:${hms.slice(2, 4)}:${hms.slice(4, 6)}`
  );
  return {
    name: style,
    when: Number.isNaN(when.getTime()) ? "" : when.toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
  };
}
function ViewSwitcher({
  views,
  base: base2,
  baseCover,
  current,
  onSelect
}) {
  const cards = [
    {
      key: "__base__",
      run: null,
      ...runLabel(null, void 0, "\u57FA\u51C6"),
      style: base2.styleTag,
      panelCount: base2.panelCount,
      generated: base2.generated,
      composed: base2.composed,
      cover: baseCover ?? null
    },
    ...views.map((v) => ({
      key: v.id,
      run: v.id,
      ...runLabel(v.id, v.createdAt, v.styleTag),
      name: v.loraPreset?.name ?? v.title ?? v.id,
      style: v.loraPreset ? "LoRA " + (v.loraCount ?? 0) + " \u9879 \xB7 v" + v.loraPreset.revision : "\u9879\u76EE\u81EA\u5B9A\u4E49\u914D\u7F6E",
      panelCount: v.panelCount,
      generated: v.generated,
      composed: v.composed,
      exports: v.exports,
      cover: v.cover ?? null
    }))
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "view-strip", children: cards.map((card) => {
    const active = card.run === current;
    const full = card.panelCount > 0 && card.generated === card.panelCount;
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
      "button",
      {
        type: "button",
        className: active ? "view-card active" : "view-card",
        onClick: () => onSelect(card.run),
        "aria-current": active ? "true" : void 0,
        "aria-label": `${card.name}${card.when ? `\uFF08\u521B\u5EFA\u4E8E ${card.when}\uFF09` : ""}\uFF0C\u98CE\u683C ${card.style}\uFF0C\u5DF2\u51FA\u56FE ${card.generated}/${card.panelCount} \u683C\uFF0C\u6210\u54C1 ${card.composed} \u9875` + (active ? "\uFF0C\u5F53\u524D\u6240\u5728\u5206\u7EC4" : "") + (card.run ? `\u3002\u5B8C\u6574\u6807\u8BC6 ${card.run}` : ""),
        title: card.run ? `\u5207\u5230\u8FD9\u4E00\u7EC4\uFF1A${card.run}` : "\u5207\u56DE\u57FA\u51C6\u9879\u76EE",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: "vc-cover", children: [
            card.cover ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("img", { src: card.cover.thumb, alt: "", loading: "lazy" }) : (
              /* 没出过图的组：虚线占位，明确表示"还没跑"，而不是"跑失败了" */
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "vc-cover-empty", children: "\u672A\u51FA\u56FE" })
            ),
            active ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "vc-here", children: "\u5F53\u524D" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: "vc-body", children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: "vc-title", children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "view-name", children: card.name }),
              card.when ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "vc-when", children: card.when }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "view-style", children: card.style }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: "vc-progress", children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "vc-bar", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { style: { width: `${card.panelCount ? Math.round(card.generated / card.panelCount * 100) : 0}%` } }) }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: full ? "vc-count full" : "vc-count", children: [
                card.generated,
                "/",
                card.panelCount,
                " \u683C"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { className: "vc-meta", children: [
              card.composed > 0 ? `${card.composed} \u9875\u6210\u54C1` : "\u672A\u62FC\u9875",
              card.exports ? ` \xB7 \u5BFC\u51FA ${card.exports}` : ""
            ] })
          ] })
        ]
      },
      card.key
    );
  }) });
}
function CreateRunsForm({
  project,
  styles,
  sourceRun,
  onCreated,
  onClose
}) {
  const presets = useDomainResource(loraPresetsClient.list, "models");
  const [picked, setPicked] = (0, import_react19.useState)([]);
  const [copyCurrent, setCopyCurrent] = (0, import_react19.useState)(false);
  const [copyScenes, setCopyScenes] = (0, import_react19.useState)(true);
  const [reshuffleSeed, setReshuffleSeed] = (0, import_react19.useState)(false);
  const [busy, setBusy] = (0, import_react19.useState)(false);
  const [error, setError] = (0, import_react19.useState)("");
  function toggle(style) {
    setPicked((prev) => prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]);
  }
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/runs`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presetIds: picked, sourceRun, copyCurrent, copyScenes, reshuffleSeed })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u5EFA\u7EC4\u5931\u8D25");
      onCreated((data.runs ?? []).map((r) => r.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 create-runs", children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("strong", { children: "\u6309 LoRA \u7EC4\u5408\u5EFA\u7EC4" }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { onClick: onClose, children: "\u6536\u8D77" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("p", { className: "text-ws-dim", children: [
      "\u6BCF\u4E2A\u7EC4\u5408\u5EFA\u4E00\u7EC4\uFF1A\u5404\u81EA\u6709\u72EC\u7ACB\u7684 ",
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("code", { children: "panels/" }),
      "\u3001",
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("code", { children: "pages/" }),
      "\u3001",
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("code", { children: "exports/" }),
      "\uFF0C\u6240\u4EE5\u5404\u7EC4\u51FA\u56FE\u3001\u62FC\u9875\u3001\u5BFC\u51FA\u4E92\u4E0D\u8986\u76D6\u3002\u5EFA\u597D\u540E\u5728\u4E0B\u9762\u5207\u7EC4\u7F16\u8F91\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: "\u590D\u5236\u5F53\u524D\u7EC4\u5DF2\u4FDD\u5B58\u7684\u5267\u60C5\u3001\u5BF9\u767D\u3001\u5E03\u5C40\u3001\u753B\u9762\u63CF\u8FF0\u548C\u79CD\u5B50\uFF1B\u6BCF\u4E2A\u7EC4\u5408\u521B\u5EFA\u72EC\u7ACB\u5206\u7EC4\u3002\u82E5\u6709\u672A\u4FDD\u5B58\u7F16\u8F91\uFF0C\u8BF7\u5148\u4FDD\u5B58\u518D\u5EFA\u7EC4\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Link, { href: "/models?tab=presets", children: "\u7BA1\u7406 LoRA \u7EC4\u5408 \u2192" }),
    presets.error ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { role: "alert", children: presets.error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "grid gap-2", children: presets.data?.map((p) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { className: "run-choice", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: picked.includes(p.id), disabled: !!p.issues?.length || copyCurrent, onChange: () => toggle(p.id) }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { children: [
        p.name,
        " \xB7 ",
        p.loras.length,
        " \u9879 \xB7 ",
        p.modelVersion,
        p.issues?.length ? " \xB7 " + p.issues.join("\uFF1B") : ""
      ] })
    ] }, p.id)) }),
    !presets.data?.length ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { children: "\u5C1A\u65E0\u7EC4\u5408\uFF0C\u8BF7\u5148\u5728 LoRA \u9875\u5C06\u642D\u914D\u53E6\u5B58\u4E3A\u7EC4\u5408\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { className: "run-choice", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: copyCurrent, onChange: (e) => {
        setCopyCurrent(e.target.checked);
        setPicked([]);
      } }),
      "\u590D\u5236\u5F53\u524D\u914D\u7F6E\u5EFA\u7EC4\uFF08\u4E0D\u4F7F\u7528\u516C\u5171\u7EC4\u5408\uFF09"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: copyScenes, onChange: (e) => setCopyScenes(e.target.checked) }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { children: "\u590D\u5236\u57FA\u51C6\u7684\u5267\u60C5\u4E0E\u5BF9\u767D\uFF08\u53EA\u6362\u98CE\u683C\uFF0C\u4FBF\u4E8E\u5BF9\u6BD4\uFF09" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { className: "flex flex-wrap items-center gap-2 check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: reshuffleSeed, onChange: (e) => setReshuffleSeed(e.target.checked) }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { children: "\u7ED9\u6BCF\u683C\u6362\u65B0\u968F\u673A\u79CD\u5B50" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { className: "btn-strong", disabled: busy || !picked.length && !copyCurrent, onClick: () => void submit(), children: busy ? "\u5EFA\u7ACB\u4E2D\u2026" : `\u5EFA ${copyCurrent ? 1 : picked.length} \u7EC4` }),
      !picked.length ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "text-ws-dim", children: "\u8BF7\u9009\u62E9\u7EC4\u5408\u6216\u590D\u5236\u5F53\u524D\u914D\u7F6E\u3002" }) : null
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "text-ws-bad", children: error }) : null
  ] });
}

// packages/ui/src/comic/comic-progress.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
function humanDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "\u4E0D\u5230 1 \u5206";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m <= 0) return `${s} \u79D2`;
  return s ? `${m} \u5206 ${s} \u79D2` : `${m} \u5206`;
}
var ACTION_LABEL = {
  generate: "\u51FA\u56FE",
  compose: "\u62FC\u9875",
  contact: "\u8054\u7EDC\u8868",
  validate: "\u6821\u9A8C",
  drift: "\u6F02\u79FB"
};
function ProgressStrip({
  job,
  progress,
  onCancel
}) {
  const isGenerate = job.action === "generate";
  const total = progress.total || 0;
  const done = progress.done || 0;
  const pct = total > 0 ? Math.round(done / total * 100) : 0;
  const running = job.status === "running";
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: running ? "progress-strip live" : "progress-strip", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ps-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { "aria-live": "polite", "aria-atomic": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("strong", { children: ACTION_LABEL[job.action] ?? job.action }),
        isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "ps-count", children: [
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("strong", { children: done }),
          "/",
          total,
          " \u683C"
        ] }) : null,
        running && progress.current ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "ps-current", title: "\u6B63\u5728\u751F\u6210\u7684\u683C", children: [
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "ps-spinner", "aria-hidden": "true" }),
          progress.current
        ] }) : null,
        running && isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "ps-eta", children: [
          " \u9884\u8BA1\u8FD8\u9700 ",
          humanDuration(progress.etaSec)
        ] }) : null,
        !running ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
          "span",
          {
            className: job.status === "succeeded" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : job.status === "cancelled" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad",
            children: [
              " ",
              job.status === "cancelling" ? "\u6B63\u5728\u53D6\u6D88\uFF0C\u7B49\u5F85\u8FDC\u7AEF\u505C\u6B62" : job.status === "unknown" ? "\u6267\u884C\u72B6\u6001\u672A\u77E5\uFF0C\u8BF7\u68C0\u67E5 ComfyUI \u961F\u5217" : job.status === "succeeded" ? "\u5B8C\u6210" : job.status === "cancelled" ? "\u5DF2\u53D6\u6D88" : "\u5931\u8D25"
            ]
          }
        ) : null
      ] }),
      running ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        "button",
        {
          type: "button",
          className: "ps-cancel",
          onClick: onCancel,
          title: "\u505C\u6389\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1B\u5982\u679C\u8FD8\u6709\u6392\u961F\u7684\u7EC4\uFF0C\u5B83\u4EEC\u4E5F\u4E0D\u4F1A\u518D\u81EA\u52A8\u5F00\u59CB",
          children: "\u505C\u6B62"
        }
      ) : null
    ] }),
    isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        "div",
        {
          className: "ps-bar",
          role: "progressbar",
          "aria-valuemin": 0,
          "aria-valuemax": total,
          "aria-valuenow": done,
          "aria-label": `\u51FA\u56FE\u8FDB\u5EA6 ${done}/${total} \u683C`,
          children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { style: { width: `${pct}%` } })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "ps-cells", children: job.events.filter((e, i, arr) => e.panelId && arr.findIndex((x) => x.panelId === e.panelId) === i).map((e) => {
        const state = cellState(job, e.panelId);
        return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: `ps-cell ${state}`, title: `${e.panelId}\uFF1A${CELL_LABEL[state]}`, children: /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "sr-only", children: [
          e.panelId,
          "\uFF1A",
          CELL_LABEL[state]
        ] }) }, e.panelId);
      }) })
    ] }) : null,
    !running && job.result?.failed ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "text-ws-dim ps-note", children: [
      job.result.failed,
      " \u683C\u5931\u8D25",
      job.result.failedPanels?.length ? `\uFF08${job.result.failedPanels.map((p) => p.panel).join("\u3001")}\uFF09\u2014\u2014 \u5728\u5206\u683C\u6982\u89C8\u91CC\u70B9\u8FD9\u4E9B\u683C\u5B50\u5373\u53EF\u5355\u72EC\u91CD\u8DD1` : ""
    ] }) : null
  ] });
}
var CELL_LABEL = {
  queued: "\u6392\u961F\u4E2D",
  running: "\u751F\u6210\u4E2D",
  done: "\u5B8C\u6210",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u5B58\u5728\uFF0C\u8DF3\u8FC7",
  idle: "\u672A\u5F00\u59CB"
};
function cellState(job, panelId) {
  let state = "idle";
  for (const e of job.events) {
    if (e.panelId !== panelId) continue;
    if (e.phase === "start") state = "queued";
    else if (e.phase === "submitted") state = "running";
    else if (e.phase === "done") state = "done";
    else if (e.phase === "failed") state = "failed";
    else if (e.phase === "skipped") state = "skipped";
  }
  return state;
}

// packages/ui/src/comic/comic-validate.tsx
var import_react20 = require("react");
var import_jsx_runtime15 = require("react/jsx-runtime");
function parseAll(list) {
  return list.map((raw) => {
    const m = /^\[([^\]]+)\]\s*(.*)$/.exec(raw);
    if (!m) return { raw, panelId: null, text: raw };
    return { raw, panelId: m[1], text: m[2] };
  });
}
function ValidationPanel({
  report,
  onJump
}) {
  const [showWarnings, setShowWarnings] = (0, import_react20.useState)(false);
  const errors = parseAll(report.errors);
  const warnings = parseAll(report.warnings);
  if (!errors.length && !warnings.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: errors.length ? "validate-panel bad" : "validate-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "vp-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("strong", { children: "\u6821\u9A8C" }),
      errors.length ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad", children: [
        errors.length,
        " \u4E2A\u9519\u8BEF"
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-ws-ok border-[#3f5a38]", children: "\u5951\u7EA6\u6210\u7ACB" }),
      /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "text-ws-dim", children: [
        "\u4EBA\u8BBE\u6BB5 ",
        report.distinctSegments.persona,
        " \xB7 \u98CE\u683C\u6BB5 ",
        report.distinctSegments.style,
        " \xB7 \u5267\u60C5\u6BB5",
        " ",
        report.distinctSegments.scene,
        " \xB7 \u79CD\u5B50 ",
        report.distinctSegments.seed
      ] })
    ] }),
    errors.length ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("ul", { className: "vp-list", children: errors.map((issue, i) => /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "vp-mark text-ws-bad", "aria-hidden": "true", children: "!" }),
      issue.panelId ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          "button",
          {
            type: "button",
            className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand",
            onClick: () => onJump(issue.panelId),
            title: `\u8DF3\u5230 ${issue.panelId} \u7684\u8BE6\u7EC6\u7F16\u8F91`,
            children: issue.panelId
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: issue.text })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: issue.text })
    ] }, `e${i}`)) }) : null,
    warnings.length ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "vp-warn", children: [
      /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("button", { type: "button", className: "vp-toggle", onClick: () => setShowWarnings((v) => !v), "aria-expanded": showWarnings, children: [
        showWarnings ? "\u25BE" : "\u25B8",
        " ",
        warnings.length,
        " \u6761\u8B66\u544A"
      ] }),
      showWarnings ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("ul", { className: "vp-list", children: warnings.map((issue, i) => /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("li", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "vp-mark warn", "aria-hidden": "true", children: "?" }),
        issue.panelId ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            "button",
            {
              type: "button",
              className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand",
              onClick: () => onJump(issue.panelId),
              title: `\u8DF3\u5230 ${issue.panelId} \u7684\u8BE6\u7EC6\u7F16\u8F91`,
              children: issue.panelId
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: issue.text })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { children: issue.text })
      ] }, `w${i}`)) }) : null
    ] }) : null
  ] });
}

// packages/ui/src/comic/comic-matrix.tsx
var import_jsx_runtime16 = require("react/jsx-runtime");
function ComicMatrix({
  columns,
  panelIds,
  cells,
  currentRun,
  onOpen,
  onPrepare
}) {
  const index = /* @__PURE__ */ new Map();
  for (const c of cells) index.set(`${c.panelId}\0${c.runId}`, c);
  if (!columns.length || !panelIds.length || !cells.length) {
    const step = columns.length < 2 ? "group" : "generate";
    return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u53EF\u4EE5\u5BF9\u6BD4\u7684\u5206\u683C", action: onPrepare ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button, { onClick: () => onPrepare(step), children: step === "group" ? "\u521B\u5EFA\u98CE\u683C\u7EC4" : "\u524D\u5F80\u51FA\u56FE" }) : void 0, children: step === "group" ? "\u5148\u521B\u5EFA\u98CE\u683C\u7EC4\uFF0C\u518D\u751F\u6210\u5206\u683C\u8FDB\u884C\u5BF9\u6BD4\u3002" : "\u98CE\u683C\u7EC4\u5DF2\u5C31\u7EEA\uFF0C\u5148\u4E3A\u5F53\u524D\u7EC4\u751F\u6210\u5206\u683C\u3002" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "matrix-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("p", { className: "text-ws-dim matrix-hint", children: "\u884C = \u5206\u683C\uFF0C\u5217 = \u7EC4\uFF08\u57FA\u51C6 + \u5404\u53D8\u4F53\uFF09\u3002\u70B9\u4EFB\u610F\u4E00\u683C\u8DF3\u5230\u90A3\u4E00\u7EC4\u7684\u8FD9\u4E00\u683C \u2014\u2014 \u77E9\u9635\u53EA\u7528\u6765\u5BF9\u6BD4\uFF0C \u4E0D\u505A\u8DE8\u7EC4\u6539\u5199\uFF08\u8DE8\u7EC4\u91C7\u7528\u4F1A\u8FDE\u98CE\u683C\u6BB5\u4E00\u8D77\u6362\u6389\uFF0C\u8981\u6362\u8BF7\u5230\u90A3\u4E00\u7EC4\u91CC\u53BB\u6362\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "matrix-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("table", { className: "matrix", children: [
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { scope: "col", className: "mx-corner", children: "\u683C \\ \u7EC4" }),
        columns.map((col) => /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
          "th",
          {
            scope: "col",
            className: col.runId === currentRun ? "mx-head current" : "mx-head",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "mx-head-name", children: col.label }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "mx-head-style", children: col.style }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { className: "mx-head-count", children: [
                col.generated,
                "/",
                col.total
              ] })
            ]
          },
          col.runId || "__base__"
        ))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("tbody", { children: panelIds.map((pid, rowIndex) => /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("th", { scope: "row", className: "mx-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "mx-row-id", children: pid }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { className: "text-ws-dim", children: [
            "#",
            rowIndex + 1
          ] })
        ] }),
        columns.map((col) => {
          const cell = index.get(`${pid}\0${col.runId}`);
          const isCurrent = col.runId === currentRun;
          return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: isCurrent ? "mx-cell current" : "mx-cell", children: cell ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
            "button",
            {
              type: "button",
              className: "mx-thumb",
              onClick: () => onOpen(col.runId, pid),
              title: `\u6253\u5F00 ${col.label} \u7684 ${pid}` + (isCurrent ? "\uFF08\u5C31\u662F\u5F53\u524D\u8FD9\u4E00\u7EC4\uFF09" : ""),
              "aria-label": `\u6253\u5F00 ${col.label} \u7684 ${pid}`,
              children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("img", { src: cell.thumb, alt: `${col.label} \u7684 ${pid}`, loading: "lazy" })
            }
          ) : (
            /* 没出图：明确的空缺，不是错误 */
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "mx-empty", title: `${col.label} \u7684 ${pid} \u8FD8\u6CA1\u51FA\u56FE`, children: "\u672A\u51FA\u56FE" })
          ) }, col.runId || "__base__");
        })
      ] }, pid)) })
    ] }) })
  ] });
}

// packages/ui/src/comic/comic-queue.tsx
var import_jsx_runtime17 = require("react/jsx-runtime");
function ComicQueue({
  entries,
  secondsPerPanel,
  onOpen,
  queued,
  done,
  runningLabel,
  onQueueAll,
  onClearQueue
}) {
  if (!entries.length) {
    return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "grid gap-[7px] rounded-[10px] border border-ws-border bg-ws-surface p-3 done", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "flex flex-wrap items-baseline gap-2", children: "\u5168\u90E8\u51FA\u9F50" }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "text-ws-dim", children: "\u6240\u6709\u5206\u7EC4\u90FD\u5DF2\u6709\u5B8C\u6574\u5206\u683C\u56FE\uFF0C\u63A5\u4E0B\u6765\u662F\u62FC\u9875 / \u5BFC\u51FA\u3002" })
    ] });
  }
  const totalMissing = entries.reduce((n, e) => n + e.missing.length, 0);
  const minutes = Math.max(1, Math.round(totalMissing * secondsPerPanel / 60));
  const running = queued.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "grid gap-[7px] rounded-[10px] border border-ws-border bg-ws-surface p-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "flex flex-wrap items-baseline gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: "\u5F85\u529E" }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "text-ws-dim", children: [
        entries.length,
        " \u7EC4\u8FD8\u7F3A\u56FE \xB7 \u5171 ",
        totalMissing,
        " \u683C \xB7 \u7EA6 ",
        minutes,
        " \u5206\u949F"
      ] })
    ] }),
    running ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "flex flex-wrap items-center gap-2 queue-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-ws-ok border-[#3f5a38]", children: [
        "\u6392\u961F\u4E2D \xB7 \u8FD8\u5269 ",
        queued.length,
        " \u7EC4"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("button", { type: "button", onClick: onClearQueue, children: "\u505C\u6B62\u6392\u961F" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "flex flex-wrap items-center gap-2 queue-actions", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("button", { type: "button", onClick: onQueueAll, disabled: !entries.length, children: [
      "\u4F9D\u6B21\u8DD1\u5B8C\u8FD9 ",
      entries.length,
      " \u7EC4\uFF08\u7EA6 ",
      minutes,
      " \u5206\u949F\uFF09"
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "m-0 text-[12.5px] text-ws-brand", role: "status", "aria-live": "polite", children: running ? `\u6B63\u5728\u8DD1 ${runningLabel ?? "\uFF08\u8BFB\u4E0D\u5230\uFF09"}\uFF1B\u8FD8\u5269 ${queued.length} \u7EC4\uFF0C\u7ED3\u675F\u540E\u81EA\u52A8\u5F00\u59CB\u4E0B\u4E00\u7EC4\u3002\u8BF7\u4FDD\u6301\u8FD9\u4E2A\u6807\u7B7E\u9875\u5F00\u7740\u3002` : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("ul", { className: "m-0 grid list-none gap-1 p-0", children: entries.map((e) => {
      const mins = Math.max(1, Math.round(e.missing.length * secondsPerPanel / 60));
      const isQueued = queued.includes(e.runId);
      const isDone = done.includes(e.runId);
      return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
        "button",
        {
          type: "button",
          className: "flex w-full items-baseline gap-2 rounded-lg border border-transparent bg-ws-surface px-2 py-1.5 text-left text-[12.5px] hover:border-ws-brand",
          onClick: () => onOpen(e.runId),
          title: `\u5207\u5230${e.label}\uFF0C\u8FD8\u5DEE ${e.missing.join("\u3001")}`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "flex-none font-ws-mono text-[12px] font-semibold", children: e.label }),
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "flex-1 font-ws-mono text-[12px] text-ws-dim", children: [
              "\u7F3A ",
              e.missing.join("\u3001")
            ] }),
            isDone ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-ws-ok border-[#3f5a38]", children: "\u5DF2\u8DD1" }) : null,
            isQueued ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u6392\u961F\u4E2D" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "flex-none text-[11.5px] text-ws-dim", children: [
              "\u7EA6 ",
              mins,
              " \u5206"
            ] })
          ]
        }
      ) }, e.runId || "__base__");
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "text-ws-dim m-0 text-[12.5px]", children: running ? "\u6392\u961F\u671F\u95F4\u8BF7\u4FDD\u6301\u8FD9\u4E2A\u6807\u7B7E\u9875\u5F00\u7740 \u2014\u2014 \u4F5C\u4E1A\u5728\u670D\u52A1\u7AEF\u8DD1\uFF0C\u4F46\u300C\u4E0B\u4E00\u7EC4\u4EC0\u4E48\u65F6\u5019\u5F00\u59CB\u300D\u7531\u8FD9\u4E2A\u9875\u9762\u9A71\u52A8\u3002" : "\u70B9\u4EFB\u4E00\u9879\u5207\u5230\u90A3\u4E00\u7EC4\uFF0C\u518D\u5728\u7EC4\u5185\u751F\u6210\u3002\u6392\u961F\u4F1A\u4F9D\u6B21\u66FF\u4F60\u505A\u8FD9\u4EF6\u4E8B\uFF0C\u4E0D\u4F1A\u6539\u52A8\u4EFB\u4F55\u7EC4\u7684\u98CE\u683C\u6BB5\u3002" })
  ] });
}

// packages/ui/src/comic/view-match.ts
function specDirOf(p) {
  return p.replace(/\\/g, "/").replace(/\/?comic\.json$/i, "").replace(/\/+$/, "").toLowerCase();
}
function sameView(jobSpecPath, viewDir) {
  if (!jobSpecPath || !viewDir) return false;
  return specDirOf(jobSpecPath) === specDirOf(viewDir);
}

// packages/ui/src/comic/comic-workspace.tsx
var import_jsx_runtime18 = require("react/jsx-runtime");
var PHASE_LABEL = {
  start: "\u5F00\u59CB",
  submitted: "\u5DF2\u63D0\u4EA4",
  done: "\u5B8C\u6210",
  skipped: "\u8DF3\u8FC7",
  failed: "\u5931\u8D25",
  log: "\u65E5\u5FD7"
};
function ComicWorkspace({ project }) {
  const workspaceRoute = useWorkspaceRoute();
  const [draft, setDraft] = (0, import_react21.useState)(null);
  const [dirty, setDirty] = (0, import_react21.useState)(false);
  const [drift, setDrift] = (0, import_react21.useState)(null);
  const [busy, setBusy] = (0, import_react21.useState)("");
  const [error, setError] = (0, import_react21.useState)("");
  const [notice, setNotice] = (0, import_react21.useState)("");
  const [selectedPanels, setSelectedPanels] = (0, import_react21.useState)([]);
  const [tab, setTabState] = (0, import_react21.useState)(() => {
    if (typeof window === "undefined") return "panels";
    const t2 = new URLSearchParams(parseRoute(workspaceRoute).search).get("tab");
    return t2 === "pages" || t2 === "contact" || t2 === "matrix" ? t2 : "panels";
  });
  function setTab(next) {
    setTabState(next);
    const url = viewUrl();
    if (next === "panels") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    writeViewUrl(url, true);
  }
  const [openPanel, setOpenPanel] = (0, import_react21.useState)(null);
  const [leftTab, setLeftTab] = (0, import_react21.useState)("group");
  const leftTabRefs = (0, import_react21.useRef)({});
  const [currentRun, setCurrentRun] = (0, import_react21.useState)(null);
  const [creatingRuns, setCreatingRuns] = (0, import_react21.useState)(false);
  const tabRefs = (0, import_react21.useRef)({});
  const pendingDeepLink = (0, import_react21.useRef)(null);
  function onTabKeyDown(e) {
    const order = ["panels", "pages", "contact", "matrix"];
    const i = order.indexOf(tab);
    let next = null;
    if (e.key === "ArrowRight") next = order[(i + 1) % order.length];
    else if (e.key === "ArrowLeft") next = order[(i - 1 + order.length) % order.length];
    else if (e.key === "Home") next = order[0];
    else if (e.key === "End") next = order[order.length - 1];
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  }
  const dirtyRef = (0, import_react21.useRef)(dirty);
  dirtyRef.current = dirty;
  const savingRef = (0, import_react21.useRef)(false);
  const currentRunRef = (0, import_react21.useRef)(currentRun);
  currentRunRef.current = currentRun;
  (0, import_react21.useEffect)(() => {
    const params = new URLSearchParams(parseRoute(workspaceRoute).search);
    setCurrentRun(params.get("run") || null);
    const nextTab = params.get("tab");
    setTabState(nextTab === "pages" || nextTab === "contact" || nextTab === "matrix" ? nextTab : "panels");
    const panel = params.get("panel");
    pendingDeepLink.current = panel;
    setOpenPanel(panel);
  }, [workspaceRoute]);
  const runQuery2 = currentRun ? `?run=${encodeURIComponent(currentRun)}` : "";
  const { detail, setDetail, job, setJob, loadDetail } = useComicProject(project, runQuery2);
  const jobId = job?.id;
  const jobStatus = job?.status;
  const recoveryKey = draftKey("comic", project, currentRun ?? "");
  const draftScope = (0, import_react21.useRef)("");
  const foreignDraft = (0, import_react21.useRef)(false);
  useDraftPersistence(
    recoveryKey,
    draft,
    dirty,
    detail?.spec ?? null,
    draftScope.current === recoveryKey && !foreignDraft.current,
    () => {
      foreignDraft.current = true;
      setNotice("Draft changed in another window. Local recovery writes are paused; reload before saving.");
    }
  );
  (0, import_react21.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadDetail();
        if (cancelled) return;
        const restored = readDraft(recoveryKey, next.spec, (value) => Boolean(value && typeof value === "object" && Array.isArray(value.panels)));
        foreignDraft.current = restored.conflict;
        draftScope.current = recoveryKey;
        setDraft(restored.value);
        setDirty(restored.recovered);
        setNotice(restored.conflict ? "Recovered draft differs from the current server version. Review before saving." : restored.recovered ? "Recovered local draft." : "");
        setOpenPanel(pendingDeepLink.current);
        pendingDeepLink.current = null;
        setSelectedPanels([]);
        setDrift(null);
        setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDetail]);
  useComicRefresh({
    project,
    loadDetail,
    jobStatus,
    dirtyRef,
    savingRef,
    setDraft,
    onConflict: () => setNotice("Project changed in another view. Save or reload your draft before continuing.")
  });
  async function takeAction(action, panelId, takeId) {
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery2}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, panelId, takeId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u64CD\u4F5C\u5931\u8D25");
      setNotice(
        action === "promoteTake" ? `\u5DF2\u628A ${panelId} \u6362\u56DE\u5386\u53F2\u7248\u672C\uFF08\u79CD\u5B50 ${takeId.split("-seed")[1]?.replace(".png", "") ?? "?"}\uFF09\u3002\u4E0A\u4E00\u7248\u4E5F\u7559\u5728\u5386\u53F2\u91CC\u3002` : `\u5DF2\u5220\u9664 ${panelId} \u7684\u4E00\u4E2A\u5386\u53F2\u7248\u672C\u3002`
      );
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }
  async function clearFix(panelId) {
    try {
      const res = await fetch(
        api(`/comic/${encodeURIComponent(project)}${runQuery2 ? `${runQuery2}&` : "?"}clearFix=${encodeURIComponent(panelId)}`),
        { method: "PUT" }
      );
      if (!res.ok) throw new Error((await res.json()).error ?? "\u89E3\u9664\u9501\u5B9A\u5931\u8D25");
      setNotice(`\u5DF2\u89E3\u9664 ${panelId} \u5728 fixes.json \u91CC\u7684\u9501\u5B9A\uFF0C\u73B0\u5728\u6539\u8FD9\u4E00\u683C\u7684\u79CD\u5B50\u4F1A\u751F\u6548`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }
  const { saveFromButton, save, run, cancel } = useComicActions({
    project,
    currentRun,
    dirty,
    draft,
    detail,
    job,
    jobStatus,
    savingRef,
    foreignDraft,
    loadDetail,
    setDirty,
    setBusy,
    setError,
    setNotice,
    setJob,
    setDetail,
    setDrift,
    setTab
  });
  async function stopAll() {
    if (queue.length) setQueue([]);
    setQueueRunning(null);
    await cancel();
  }
  useComicSubscription(job, setJob, loadDetail);
  function editPanel(panelId, patch) {
    setDraft((prev) => comicEditorReducer(prev, { type: "panel", panelId, patch }));
    setDirty(true);
  }
  const panels = detail?.panels ?? [];
  const compiledById = (0, import_react21.useMemo)(
    () => new Map((detail?.compiled ?? []).map((c) => [c.id, c])),
    [detail?.compiled]
  );
  const draftPanel = draft?.panels.find((p) => p.id === openPanel) ?? null;
  const panelState = panels.find((p) => p.id === openPanel) ?? null;
  const running = jobStatus === "running";
  const generatedCount = panels.filter((p) => p.generated).length;
  const persona = detail?.options.persona;
  const jobInThisView = Boolean(job && detail && sameView(job.specPath, detail.view.dir));
  const panelRuntime = (0, import_react21.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    if (!jobInThisView) return map;
    for (const e of job?.events ?? []) {
      if (!e.panelId) continue;
      const phase = e.phase;
      if (phase === "start") map.set(e.panelId, "queued");
      else if (phase === "submitted") map.set(e.panelId, "running");
      else if (phase === "done") map.set(e.panelId, "done");
      else if (phase === "failed") map.set(e.panelId, "failed");
      else if (phase === "skipped") map.set(e.panelId, "skipped");
    }
    return map;
  }, [job?.events, jobInThisView]);
  const progress = (0, import_react21.useMemo)(() => {
    const total = jobInThisView ? job?.progress.total || 0 : 0;
    const done = jobInThisView ? job?.progress.done || 0 : 0;
    const inViewEvents = jobInThisView ? job?.events ?? [] : [];
    const finished = inViewEvents.filter((e) => e.phase === "done" && typeof e.seconds === "number");
    const avg = finished.length ? finished.reduce((s, e) => s + (e.seconds ?? 0), 0) / finished.length : 60;
    const remaining = Math.max(0, total - done);
    const etaSec = remaining * avg;
    let current;
    for (const e of inViewEvents) {
      if (e.phase === "submitted") current = e.panelId;
      else if ((e.phase === "done" || e.phase === "failed") && e.panelId === current) current = void 0;
    }
    return { total, done, avg, etaSec, current };
  }, [job?.events, job?.progress.done, job?.progress.total, jobInThisView]);
  const baseStats = {
    title: detail?.base?.title ?? detail?.spec.title ?? project,
    styleTag: detail?.base?.styleTag ?? detail?.spec.style_tag ?? "",
    panelCount: detail?.base?.panelCount ?? draft?.panels.length ?? 0,
    generated: detail?.base?.generated ?? 0,
    composed: detail?.base?.composed ?? 0
  };
  const [queue, setQueue] = (0, import_react21.useState)([]);
  const [queueDone, setQueueDone] = (0, import_react21.useState)([]);
  const [queueRunning, setQueueRunning] = (0, import_react21.useState)(null);
  const queueInitRef = (0, import_react21.useRef)(false);
  const kickedRef = (0, import_react21.useRef)(null);
  const [refFile, setRefFile] = (0, import_react21.useState)(null);
  const [refPreview, setRefPreview] = (0, import_react21.useState)("");
  const [refId, setRefId] = (0, import_react21.useState)("");
  const [refMsg, setRefMsg] = (0, import_react21.useState)("");
  function deriveRefId(filename) {
    const stem = filename.replace(/\.[^.]+$/, "");
    const cleaned = stem.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
    return cleaned || "ref";
  }
  function pickRefFile(f) {
    setRefMsg("");
    if (refPreview) URL.revokeObjectURL(refPreview);
    if (!f) {
      setRefFile(null);
      setRefPreview("");
      return;
    }
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) {
      setRefFile(null);
      setRefPreview("");
      setRefMsg(`\u4E0D\u652F\u6301\u7684\u7C7B\u578B ${f.type || "\uFF08\u672A\u77E5\uFF09"}\uFF0C\u53EA\u63A5\u53D7 PNG / JPEG / WebP`);
      return;
    }
    if (f.size > 32 * 1024 * 1024) {
      setRefFile(null);
      setRefPreview("");
      setRefMsg(`\u6587\u4EF6 ${(f.size / 1024 / 1024).toFixed(1)} MB \u8D85\u8FC7 32 MB \u4E0A\u9650`);
      return;
    }
    setRefFile(f);
    setRefPreview(URL.createObjectURL(f));
    setRefId((prev) => prev || deriveRefId(f.name));
  }
  async function addReference() {
    if (!refFile) return;
    setRefMsg("");
    try {
      const fd = new FormData();
      fd.append("image", refFile);
      if (refId.trim()) fd.append("id", refId.trim());
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/reference`), {
        method: "POST",
        body: fd
        // 不要手写 Content-Type，浏览器要自己带 boundary
      });
      const data = await res.json();
      if (!res.ok) {
        setRefMsg(data.error ?? `\u767B\u8BB0\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
        return;
      }
      if (refPreview) URL.revokeObjectURL(refPreview);
      setRefFile(null);
      setRefPreview("");
      setRefId("");
      setRefMsg(
        data.staged ? `\u5DF2\u767B\u8BB0 ${data.reference?.id}\uFF0C\u5E76\u5DF2\u63A8\u9001\u5230 ComfyUI\uFF0C\u73B0\u5728\u5C31\u80FD\u5F53\u53C2\u8003\u7528` : (
          // 不谎报成功：项目内登记好了，但 ComfyUI 没收到，
          // 出图时会走 runner 的上传兜底，这里如实说明
          `\u5DF2\u767B\u8BB0 ${data.reference?.id}\u3002\u4F46\u63A8\u9001\u5230 ComfyUI \u5931\u8D25\uFF08${data.stageError ?? "\u672A\u77E5\u539F\u56E0"}\uFF09\uFF0C\u51FA\u56FE\u65F6\u4F1A\u518D\u8BD5\uFF1B\u82E5\u6301\u7EED\u5931\u8D25\u8BF7\u68C0\u67E5 ComfyUI \u662F\u5426\u5728\u8FD0\u884C`
        )
      );
      await loadDetail();
    } catch (e) {
      setRefMsg(e instanceof Error ? e.message : String(e));
    }
  }
  function setPageRef(pageNo, value) {
    setDraft(
      (prev) => prev ? {
        ...prev,
        pages: (prev.pages ?? []).map(
          (x) => x.page === pageNo ? { ...x, reference: value || void 0 } : x
        )
      } : prev
    );
    setDirty(true);
  }
  async function removeReference(id) {
    try {
      const res = await fetch(
        api(`/comic/${encodeURIComponent(project)}/reference?id=${encodeURIComponent(id)}`),
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setRefMsg(data.error ?? `\u79FB\u9664\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
        return;
      }
      setRefMsg(`\u5DF2\u79FB\u9664 ${id}`);
      await loadDetail();
    } catch (e) {
      setRefMsg(e instanceof Error ? e.message : String(e));
    }
  }
  (0, import_react21.useEffect)(() => {
    if (queueInitRef.current) return;
    queueInitRef.current = true;
    try {
      const raw = window.localStorage.getItem(`comic.queue.${project}`);
      if (raw) setQueue(JSON.parse(raw));
    } catch {
    }
  }, [project]);
  (0, import_react21.useEffect)(() => {
    if (!queueInitRef.current) return;
    try {
      window.localStorage.setItem(`comic.queue.${project}`, JSON.stringify(queue));
    } catch {
    }
  }, [queue, project]);
  (0, import_react21.useEffect)(() => {
    if (!queue.length) {
      kickedRef.current = null;
      return;
    }
    if (jobStatus === "running") return;
    const head = queue[0];
    if (kickedRef.current === head) return;
    kickedRef.current = head;
    const [next, ...rest] = queue;
    setQueue(rest);
    setQueueDone((prev) => prev.includes(next) ? prev : [...prev, next]);
    setQueueRunning(next || "__base__");
    switchView(next || null);
    window.setTimeout(() => {
      void run("generate", { force: false });
    }, 0);
  }, [queue, jobStatus]);
  const pagesStaleNow = Boolean(detail?.pagesStale);
  const queueEntries = (0, import_react21.useMemo)(() => {
    if (!detail) return [];
    const panelIds = draft?.panels.map((p) => p.id) ?? [];
    const out = [];
    const consider = (runId, label, styleTag, ids, total) => {
      const have = new Set(ids);
      const missing = panelIds.filter((id) => !have.has(id));
      if (missing.length) out.push({ runId, label, styleTag, missing, total });
    };
    consider(
      "",
      "\u57FA\u51C6",
      detail.base?.styleTag ?? detail.spec.style_tag,
      detail.base?.generatedIds ?? [],
      detail.base?.panelCount ?? panelIds.length
    );
    for (const r of detail.runs) {
      consider(
        r.id,
        runLabel(r.id, r.createdAt, r.styleTag).name,
        r.styleTag,
        r.generatedIds ?? [],
        r.panelCount
      );
    }
    return out.sort((a, b) => b.missing.length - a.missing.length);
  }, [detail, draft?.panels]);
  (0, import_react21.useEffect)(() => {
    const base2 = detail?.spec.title ?? project;
    if (jobStatus === "running" && progress.total > 0) {
      document.title = `\u23F3 ${progress.done}/${progress.total} \xB7 ${base2}`;
    } else {
      document.title = base2;
    }
  }, [jobStatus, progress.done, progress.total, detail?.spec.title, project]);
  (0, import_react21.useEffect)(() => {
    return () => {
      document.title = "Local_AI \u5DE5\u4F5C\u7AD9";
    };
  }, []);
  function openPanelAt(panelId) {
    setOpenPanel(panelId);
    const url = viewUrl();
    if (panelId) url.searchParams.set("panel", panelId);
    else url.searchParams.delete("panel");
    writeViewUrl(url, true);
  }
  function switchView(run2) {
    if (run2 === currentRun) return;
    if (dirty && !window.confirm("\u5F53\u524D\u6709\u672A\u4FDD\u5B58\u7684\u7F16\u8F91\u3002\u5207\u6362\u5206\u7EC4\u4F1A\u4E22\u5F03\u5B83\u4EEC\uFF0C\u7EE7\u7EED\uFF1F")) return;
    const url = viewUrl();
    if (run2) url.searchParams.set("run", run2);
    else url.searchParams.delete("run");
    url.searchParams.delete("panel");
    writeViewUrl(url);
    setDirty(false);
    dirtyRef.current = false;
    setOpenPanel(null);
    setCurrentRun(run2);
  }
  (0, import_react21.useEffect)(() => {
    const onBeforeUnload = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);
  async function afterCreateRuns(runIds) {
    setCreatingRuns(false);
    try {
      const next = await loadDetail();
      setDetail(next);
      setNotice(`\u5DF2\u5EFA ${runIds.length} \u7EC4`);
    } catch {
    }
    if (runIds[0]) switchView(runIds[0]);
  }
  async function removeRun() {
    if (!currentRun) return;
    setBusy("delete-run");
    setError("");
    try {
      const res = await fetch(
        api(`/comic/${encodeURIComponent(project)}/runs/${encodeURIComponent(currentRun)}`),
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u5220\u9664\u5931\u8D25");
      setNotice(`\u5DF2\u5220\u9664\u7EC4 ${currentRun}`);
      setDirty(false);
      switchView(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }
  const personaPositive = draft?.persona?.trim() ? draft.persona ?? "" : persona?.positive ?? "";
  const personaNegative = draft?.negative?.trim() ? draft.negative ?? "" : persona?.negative ?? "";
  const positiveOverridden = Boolean(draft?.persona?.trim());
  const negativeOverridden = Boolean(draft?.negative?.trim());
  function onLeftTabKeyDown(e) {
    const keys = LEFT_TABS.map((t2) => t2.key);
    const i = keys.indexOf(leftTab);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % keys.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + keys.length) % keys.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = keys.length - 1;
    else return;
    e.preventDefault();
    const k = keys[next];
    setLeftTab(k);
    leftTabRefs.current[k]?.focus();
  }
  const specSeed = draft?.seed;
  const seedCleanupPanels = (draft?.panels ?? []).filter((p) => specSeed != null && specSeed !== "" && p.seed != null && String(p.seed) === String(specSeed)).map((p) => p.id);
  const needsSeedCleanup = seedCleanupPanels.length > 1;
  async function cleanupSeeds() {
    if (!draft) return;
    setBusy("cleanup");
    setError("");
    try {
      const next = structuredClone(draft);
      for (const panel of next.panels) {
        if (specSeed != null && specSeed !== "" && panel.seed != null && String(panel.seed) === String(specSeed)) {
          delete panel.seed;
        }
      }
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery2}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: next })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u6E05\u7406\u5931\u8D25");
      setDraft(next);
      setDirty(false);
      setNotice(`\u5DF2\u6E05\u7406 ${seedCleanupPanels.length} \u683C\u7684\u91CD\u590D\u79CD\u5B50\uFF0C\u6539\u4E3A\u7EE7\u627F\u5168\u7BC7`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy("");
    }
  }
  const LEFT_TABS = [
    { key: "group", label: "\u98CE\u683C\u5206\u7EC4" },
    { key: "settings", label: "\u9879\u76EE\u8BBE\u5B9A" },
    { key: "lora", label: "LoRA" },
    { key: "persona", label: "\u4EBA\u8BBE\u63D0\u793A\u8BCD" },
    { key: "actions", label: "\u64CD\u4F5C" }
  ];
  const TABS = [
    {
      key: "panels",
      label: "\u5206\u683C",
      count: String(draft?.panels.length ?? 0),
      srCount: `\uFF08\u5171 ${draft?.panels.length ?? 0} \u683C\uFF09`
    },
    {
      key: "pages",
      label: "\u6210\u54C1\u56FE",
      count: `${detail?.pages.filter((p) => p.image).length ?? 0}/${detail?.pages.length ?? 0}`,
      srCount: `\uFF08${detail?.pages.filter((p) => p.image).length ?? 0} / ${detail?.pages.length ?? 0} \u9875\u5DF2\u62FC\uFF09`
    },
    {
      key: "contact",
      label: "\u8054\u7EDC\u8868",
      count: detail?.contactSheet ? "\u6709" : "\u65E0",
      srCount: detail?.contactSheet ? "\uFF08\u5DF2\u751F\u6210\uFF09" : "\uFF08\u8FD8\u6CA1\u751F\u6210\uFF09"
    },
    {
      key: "matrix",
      label: "\u8DE8\u7EC4\u77E9\u9635",
      count: `${detail?.runs.length ? detail.runs.length + 1 : 1} \u7EC4`,
      srCount: `\uFF08\u57FA\u51C6 + ${detail?.runs.length ?? 0} \u4E2A\u53D8\u4F53\u7EC4\uFF0C\u5171 ${(detail?.runs.length ?? 0) + 1} \u7EC4\uFF09`
    }
  ];
  const [confirmDeleteRun, setConfirmDeleteRun] = (0, import_react21.useState)(false);
  const renderActions = (part) => detail && draft ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    ComicActions,
    {
      part,
      currentGroup: currentRun ? `\u5F53\u524D\u7EC4\uFF1A${currentRun}` : "\u5F53\u524D\u7EC4\uFF1A\u57FA\u51C6",
      state: {
        comfyOnline: detail.env.comfyOnline,
        running,
        dirty,
        busy,
        selectedCount: selectedPanels.length,
        panelCount: draft.panels.length,
        generatedCount,
        pagesDone: detail.pages.filter((p) => p.image).length,
        pagesTotal: detail.pages.length,
        /*
         * 页是否过期：由服务端 pagesStale() 判定，两条判据 ——
         * 分格图比成品页新（重跑过），或 comic.json 比成品页新
         * （改过对白框/标题/分页）。后者只影响拼页，不碰分格图。
         */
        pagesStale: pagesStaleNow,
        report: detail.validation,
        /* 实测每格耗时：主操作按钮用它写出「约 N 分钟」 */
        secondsPerPanel: progress.avg > 0 ? progress.avg : 0
      },
      onSave: () => void saveFromButton(),
      onGenerate: () => void run("generate", { only: selectedPanels, force: false }),
      onRerun: (reshuffle) => void run("generate", { only: selectedPanels, force: true, reshuffleSeed: reshuffle }),
      onCompose: () => void run("compose"),
      onContact: () => void run("contact"),
      onValidate: () => void run("validate"),
      onDrift: () => void run("drift"),
      onGotoPages: () => setTab("pages"),
      onCancel: () => void cancel()
    }
  ) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "comic-shell", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { className: "comic-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("h1", { children: [
          detail?.spec.title ?? project,
          currentRun ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn spaced", children: "\u53D8\u4F53\u7EC4" }) : null
        ] }),
        detail ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
          project,
          currentRun ? ` / ${currentRun}` : "\uFF08\u57FA\u51C6\uFF09",
          " \xB7 \u89D2\u8272 ",
          detail.spec.character_tag,
          " \xB7 \u98CE\u683C",
          " ",
          detail.spec.style_tag,
          " \xB7 \u5E95\u6A21 ",
          detail.spec.modelVersion || "\u5168\u5C40\u9ED8\u8BA4",
          " \xB7 ",
          detail.options.canvas.width,
          "\xD7",
          detail.options.canvas.height,
          " \xB7",
          " ",
          detail.options.sampling.steps,
          " \u6B65 / cfg ",
          detail.options.sampling.cfg,
          " \xB7",
          " ",
          detail.options.sampling.sampler_name
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", children: project })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Link, { href: "/comic", children: "\u2190 \u6F2B\u753B\u5217\u8868" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Link, { href: "/", children: "\u9996\u9875" })
      ] }),
      renderActions("primary")
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-bad", role: "alert", children: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", role: "status", "aria-live": "polite", children: notice }) : null,
    !detail || !draft ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("section", { className: "comic-main", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", children: error ? error : "\u8BFB\u53D6\u9879\u76EE\u2026" }) }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "ws-left", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ComfyGuard, {}),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          ComicQueue,
          {
            entries: queueEntries,
            secondsPerPanel: progress.avg > 0 ? progress.avg : 55,
            onOpen: (runId) => switchView(runId || null),
            queued: queue,
            done: queueDone,
            runningLabel: queueRunning ? queueRunning === "__base__" ? "\u57FA\u51C6" : runLabel(queueRunning, void 0, queueRunning).name : null,
            onQueueAll: () => setQueue(queueEntries.map((e) => e.runId)),
            onClearQueue: () => setQueue([])
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "tabs left-tabs ws-tabbar", role: "tablist", "aria-label": "\u5DE6\u680F\u5206\u533A", onKeyDown: onLeftTabKeyDown, children: LEFT_TABS.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            id: "lefttab-" + t2.key,
            "aria-selected": leftTab === t2.key,
            "aria-controls": "leftpanel-" + t2.key,
            tabIndex: leftTab === t2.key ? 0 : -1,
            className: leftTab === t2.key ? "ws-tab is-active" : "ws-tab",
            onClick: () => setLeftTab(t2.key),
            ref: (el) => {
              leftTabRefs.current[t2.key] = el;
            },
            children: [
              t2.label,
              t2.key === "lora" && (draft.loras?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "ws-tab-count", children: draft.loras.length }) : null
            ]
          },
          t2.key
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px] left-tabbody",
            role: "tabpanel",
            id: "leftpanel-group",
            "aria-labelledby": "lefttab-group",
            hidden: leftTab !== "group",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "mb-1 mt-3.5 grid gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between items-baseline", children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u751F\u6210\u5206\u7EC4 \xB7 LoRA \u914D\u7F6E" }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "flex flex-wrap items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("button", { onClick: () => setCreatingRuns((v) => !v), children: creatingRuns ? "\u6536\u8D77" : "\uFF0B \u6309 LoRA \u7EC4\u5408\u5EFA\u7EC4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "text-ws-dim", children: [
                    "\u5171 ",
                    detail.runs.length,
                    " \u7EC4 \xB7 \u5404\u7EC4\u56FE/\u6210\u54C1/\u5BFC\u51FA\u4E92\u76F8\u9694\u79BB"
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                ViewSwitcher,
                {
                  views: detail.runs,
                  base: baseStats,
                  baseCover: detail.baseCover ?? null,
                  current: currentRun,
                  onSelect: switchView
                }
              ),
              creatingRuns ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                CreateRunsForm,
                {
                  project,
                  styles: detail.options.styles,
                  sourceRun: currentRun,
                  onCreated: (ids) => void afterCreateRuns(ids),
                  onClose: () => setCreatingRuns(false)
                }
              ) : null,
              currentRun ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "flex flex-wrap items-center gap-2", children: confirmDeleteRun ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
                  "button",
                  {
                    className: "btn-danger",
                    disabled: Boolean(busy),
                    onClick: () => {
                      setConfirmDeleteRun(false);
                      void removeRun();
                    },
                    children: [
                      "\u786E\u8BA4\u5220\u9664\u300C",
                      currentRun,
                      "\u300D"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("button", { disabled: Boolean(busy), onClick: () => setConfirmDeleteRun(false), children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "text-ws-dim", children: "\u8FD9\u4E00\u7EC4\u7684\u5206\u683C\u56FE\u3001\u6210\u54C1\u9875\u3001\u5BFC\u51FA\u4F1A\u4E00\u8D77\u5220\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(import_jsx_runtime18.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                  "button",
                  {
                    className: "btn-danger",
                    disabled: Boolean(busy),
                    onClick: () => setConfirmDeleteRun(true),
                    children: "\u5220\u9664\u8FD9\u4E00\u7EC4"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "text-ws-dim", children: "\u6574\u7EC4\u5220\u6389\uFF1A\u5B83\u7684\u5206\u683C\u56FE\u3001\u6210\u54C1\u9875\u3001\u5BFC\u51FA\u90FD\u4F1A\u4E00\u8D77\u5220\u9664\u3002" })
              ] }) }) : null
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "div",
          {
            className: "min-h-[200px] left-tabbody",
            role: "tabpanel",
            id: "leftpanel-settings",
            "aria-labelledby": "lefttab-settings",
            hidden: leftTab !== "settings",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 settings-block", id: "block-settings", children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u9879\u76EE\u8BBE\u5B9A" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "text-ws-dim", children: [
                    "\u6539\u89D2\u8272/\u98CE\u683C\u4F1A\u6539\u53D8",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u8FD8\u6CA1\u51FA\u56FE" }),
                    "\u7684\u683C\u7684\u63D0\u793A\u8BCD\uFF1B\u5DF2\u7ECF\u51FA\u597D\u7684\u56FE\u4E0D\u4F1A\u81EA\u52A8\u91CD\u753B"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { id: "block-settings-body", className: "grid gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ProjectModelPicker, { value: draft.modelVersion ?? detail.spec.modelVersion ?? "", loras: draft.loras ?? [], onChange: (modelVersion) => {
                    setDraft((prev) => prev ? { ...prev, modelVersion } : prev);
                    setDirty(true);
                  } }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                      "\u6807\u9898\uFF08\u53EA\u5F71\u54CD\u754C\u9762\u663E\u793A\uFF09",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                        "input",
                        {
                          value: draft.title ?? "",
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, title: e.target.value } : prev);
                            setDirty(true);
                          }
                        }
                      )
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                      "\u8D1F\u5411 tag\uFF08\u8BCD\u5E93\u9884\u8BBE\uFF1B\u5168\u7BC7\u8D1F\u5411\u6846\u7559\u7A7A\u65F6\u751F\u6548\uFF09",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                        "select",
                        {
                          value: draft.negative_tag,
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, negative_tag: e.target.value } : prev);
                            setDirty(true);
                          },
                          children: detail.options.negatives.map((n) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { children: n }, n))
                        }
                      )
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                      "\u89D2\u8272 tag",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                        "select",
                        {
                          value: draft.character_tag,
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, character_tag: e.target.value } : prev);
                            setDirty(true);
                          },
                          children: detail.options.characters.map((c) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { children: c }, c))
                        }
                      )
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("details", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("summary", { children: "\u9AD8\u7EA7\uFF1A\u753B\u9762\u63CF\u8FF0\u9884\u8BBE" }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                        "\u753B\u9762\u63CF\u8FF0\u9884\u8BBE\uFF08\u8F85\u52A9\uFF09",
                        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                          "select",
                          {
                            value: draft.style_tag,
                            onChange: (e) => {
                              setDraft((prev) => prev ? { ...prev, style_tag: e.target.value } : prev);
                              setDirty(true);
                            },
                            children: detail.options.styles.filter((s) => s !== "comic_page" || s === draft.style_tag).map((s) => /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { children: s }, s))
                          }
                        )
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim style-string", children: [
                    "\u753B\u9762\u63CF\u8FF0\u63D0\u793A\u8BCD\uFF08",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u7F16\u8F91\u6001" }),
                    "\uFF0C\u5207\u6362\u5373\u53D8\uFF09\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: detail.options.styleStrings[draft.style_tag] ?? "\uFF08\u8FD9\u4E2A\u8BCD\u5E93\u91CC\u6CA1\u6709\uFF09" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
                    "\u6CE8\u610F\uFF1A\u8FD9\u91CC\u53EA\u662F\u9884\u89C8\u3002\u771F\u6B63\u7684\u63D0\u793A\u8BCD\u8981",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u4FDD\u5B58\u4E4B\u540E" }),
                    "\u624D\u4F1A\u66F4\u65B0\uFF0C \u5DF2\u51FA\u56FE\u7684\u683C\u4E5F\u4E0D\u4F1A\u81EA\u52A8\u91CD\u753B\u3002"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                      "\u751F\u6210\u65B9\u5F0F",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
                        "select",
                        {
                          value: draft.generation?.mode ?? "t2i",
                          onChange: (e) => {
                            const mode = e.target.value;
                            setDraft(
                              (prev) => prev ? {
                                ...prev,
                                generation: {
                                  ...prev.generation,
                                  mode,
                                  // 从 t2i 切到 img2img 时落一个起点值，免得留空
                                  denoise: prev.generation?.denoise ?? 0.55
                                }
                              } : prev
                            );
                            setDirty(true);
                          },
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { value: "t2i", children: "\u6587\u751F\u56FE\uFF08\u9ED8\u8BA4\uFF09" }),
                            /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("option", { value: "img2img", children: "\u56FE\u751F\u56FE\uFF08\u53C2\u8003\u5DF2\u6709\u56FE\u91CD\u753B\uFF09" })
                          ]
                        }
                      )
                    ] }),
                    (draft.generation?.mode ?? "t2i") === "img2img" ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                      "\u6539\u52A8\u5E45\u5EA6 denoise",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "flex flex-wrap items-center gap-2 denoise-row", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                          "input",
                          {
                            type: "range",
                            min: 0.1,
                            max: 0.9,
                            step: 0.05,
                            value: draft.generation?.denoise ?? 0.55,
                            onChange: (e) => {
                              const denoise = Number(e.target.value);
                              setDraft(
                                (prev) => prev ? { ...prev, generation: { ...prev.generation, denoise } } : prev
                              );
                              setDirty(true);
                            }
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: (draft.generation?.denoise ?? 0.55).toFixed(2) })
                      ] })
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", children: "\u9010\u683C\u51FA\u56FE\uFF0C\u9760\u79CD\u5B50\u4E0E\u63D0\u793A\u8BCD\u63A7\u5236\u3002\u8981\u300C\u4EE5\u67D0\u5F20\u56FE\u4E3A\u57FA\u7840\u91CD\u753B\u300D\u518D\u5207\u5230\u56FE\u751F\u56FE\u3002" })
                  ] }),
                  (draft.generation?.mode ?? "t2i") === "img2img" ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u4F4E" }),
                    "\uFF08\u7EA6 0.3\uFF09\uFF1D \u57FA\u672C\u4FDD\u7559\u539F\u56FE\uFF0C\u4F1A\u8FDE\u7455\u75B5\u4E00\u8D77\u7EE7\u627F\uFF1B",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u9AD8" }),
                    "\uFF08\u7EA6 0.8\uFF09\uFF1D \u8D8B\u8FD1\u6587\u751F\u56FE\uFF0C\u53C2\u8003\u7684\u4F5C\u7528\u63A5\u8FD1\u6D88\u5931\u3002 \u53C2\u8003\u56FE\u9ED8\u8BA4\u53D6",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u8FD9\u4E00\u683C\u81EA\u5DF1\u5DF2\u6709\u7684\u56FE" }),
                    "\uFF08\u7B49\u4E8E\u300C\u628A\u8FD9\u5F20\u91CD\u753B\u4E00\u904D\u300D\uFF09\uFF1B \u60F3\u8BA9\u67D0\u683C\u951A\u5B9A\u53E6\u4E00\u683C\uFF08\u4F8B\u5982 p02 \u53C2\u8003 p01 \u4FDD\u6301\u8FDE\u8D2F\uFF09\uFF0C\u5728\u8BE5\u683C\u8BE6\u60C5\u91CC\u6307\u5B9A\u3002 \u8FD8\u6CA1\u6709\u56FE\u7684\u683C\u5FC5\u987B\u5148\u51FA\u4E00\u6B21\u56FE\uFF0C\u5426\u5219\u56FE\u751F\u56FE\u65E0\u5904\u53EF\u4F9D\u3002"
                  ] }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("fieldset", { className: "ref-box", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("legend", { children: "\u89D2\u8272\u8BBE\u5B9A\u56FE\uFF08\u53EF\u590D\u7528\u53C2\u8003\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
                      "\u628A\u5916\u90E8\u56FE\u7247\uFF08\u7ACB\u7ED8\u3001\u8BBE\u5B9A\u56FE\u3001\u624B\u7ED8\u8349\u56FE\uFF09\u767B\u8BB0\u8FDB\u9879\u76EE\uFF0C\u5C31\u80FD\u5728",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u56FE\u751F\u56FE" }),
                      "\u91CC\u5F53\u53C2\u8003 \u2014\u2014 \u5305\u62EC",
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u7B2C\u4E00\u683C" }),
                      "\uFF0C \u4EE5\u53CA\u5168\u7BC7\u951A\u5B9A\u540C\u4E00\u5F20\u8138\u3002"
                    ] }),
                    (draft.references ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ul", { className: "ref-list", children: (draft.references ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("li", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("code", { children: [
                        "ref:",
                        r.id
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { children: r.label || r.id }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "text-ws-dim", children: r.file }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: Boolean(busy),
                          onClick: () => void removeReference(r.id),
                          title: `\u4ECE\u9879\u76EE\u91CC\u79FB\u9664\u8BBE\u5B9A\u56FE ${r.id}\uFF08\u9879\u76EE\u5185\u7684\u90A3\u4EFD\u56FE\u7247\u4E5F\u5220\u6389\uFF09`,
                          children: "\u79FB\u9664"
                        }
                      )
                    ] }, r.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", children: "\u8FD8\u6CA1\u6709\u767B\u8BB0\u8BBE\u5B9A\u56FE\u3002" }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                        "\u9009\u62E9\u56FE\u7247",
                        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                          "input",
                          {
                            type: "file",
                            accept: "image/png,image/jpeg,image/webp",
                            onChange: (e) => pickRefFile(e.target.files?.[0] ?? null)
                          }
                        )
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                        "\u5F15\u7528\u540D",
                        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                          "input",
                          {
                            value: refId,
                            onChange: (e) => setRefId(e.target.value),
                            placeholder: "saki\uFF08\u9009\u4E2D\u56FE\u7247\u540E\u81EA\u52A8\u586B\uFF09",
                            spellCheck: false
                          }
                        )
                      ] })
                    ] }),
                    refFile && refPreview ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "my-1.5 flex items-center gap-2.5 text-[12.5px]", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("img", { src: refPreview, alt: `\u5F85\u767B\u8BB0\u7684\u8BBE\u5B9A\u56FE ${refFile.name}` }),
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "text-ws-dim", children: [
                        refFile.name,
                        " \xB7 ",
                        (refFile.size / 1024).toFixed(0),
                        " KB"
                      ] })
                    ] }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: Boolean(busy) || !refFile,
                          onClick: () => void addReference(),
                          children: "\u767B\u8BB0\u8FD9\u5F20\u8BBE\u5B9A\u56FE"
                        }
                      ),
                      refMsg ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "text-ws-dim", children: refMsg }) : null
                    ] })
                  ] }),
                  draft.style_tag === "comic_page" ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-[12.5px] leading-[1.55]", children: [
                    "\u6CE8\u610F\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "comic_page" }),
                    " \u662F\u300C\u8BA9\u6A21\u578B\u753B\u4E00\u6574\u9875\u56DB\u683C\u300D\u7684\u98CE\u683C\uFF0C\u4E0E\u672C\u6D41\u7A0B \u300C\u4E00\u683C\u4E00\u56FE + \u7A0B\u5E8F\u62FC\u9875\u300D\u76F8\u51B2 \u2014\u2014 \u6A21\u578B\u4F1A\u81EA\u5DF1\u6392\u7248\uFF0C\u683C\u6570\u6BCF\u6B21\u90FD\u4E0D\u4E00\u6837\u3002\u5EFA\u8BAE\u6539\u7528",
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "comic_panel" }),
                    "\u3002"
                  ] }) : null
                ] })
              ] }),
              needsSeedCleanup ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u8FD9\u4E2A\u9879\u76EE\u5E26\u7740\u65E7\u7248\u9057\u7559" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u5EFA\u8BAE\u6E05\u7406" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
                  "\u65E7\u7248\u65B0\u5EFA\u9879\u76EE\u65F6\u4F1A\u628A\u5168\u7BC7\u79CD\u5B50\u6284\u8FDB\u6BCF\u4E00\u683C\uFF08",
                  seedCleanupPanels.join("\u3001"),
                  "\uFF09\uFF0C \u5BFC\u81F4\u300C\u7559\u7A7A = \u7EE7\u627F\u5168\u7BC7\u300D\u5931\u6548\uFF1A\u6539\u5168\u7BC7\u79CD\u5B50\u5E26\u4E0D\u52A8\u5B83\u4EEC\uFF0C\u800C\u4E14\u540C\u79CD\u5B50 + \u540C\u63D0\u793A\u8BCD\u4F1A\u51FA\u4E00\u6837\u7684\u56FE\u3002 \u6E05\u7406\u540E\u8FD9\u4E9B\u683C\u6539\u4E3A\u7EE7\u627F\u5168\u7BC7\u79CD\u5B50\uFF1B\u8981\u8BA9\u6BCF\u683C\u62FF\u5230\u4E0D\u540C\u79CD\u5B50\uFF0C\u7528\u64CD\u4F5C\u533A\u7684\u300C\u91CD\u8DD1 / \u6362\u79CD\u5B50\u300D\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("button", { className: "btn-strong", disabled: Boolean(busy), onClick: () => void cleanupSeeds(), children: "\u6E05\u7406\u5404\u683C\u91CD\u590D\u7684\u79CD\u5B50" })
              ] }) : null
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px] left-tabbody",
            role: "tabpanel",
            id: "leftpanel-lora",
            "aria-labelledby": "lefttab-lora",
            hidden: leftTab !== "lora",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(LoraConfig, { value: draft.loras ?? [], modelVersion: draft.modelVersion ?? detail.spec.modelVersion ?? "", source: draft.loraPreset, onChange: (loras, loraPreset) => {
              setDraft((prev) => prev ? { ...prev, loras, loraPreset } : prev);
              setDirty(true);
            } })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px] left-tabbody",
            role: "tabpanel",
            id: "leftpanel-persona",
            "aria-labelledby": "lefttab-persona",
            hidden: leftTab !== "persona",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 prompt-block", id: "block-persona", children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u4EBA\u8BBE\u63D0\u793A\u8BCD\uFF08\u5168\u7BC7\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "text-ws-dim", children: "\u6BCF\u4E00\u683C\u90FD\u4F1A\u628A\u5B83\u62FC\u5728\u6700\u524D\u9762\uFF0C\u540E\u9762\u624D\u63A5\u8FD9\u4E00\u683C\u7684\u5267\u60C5\u6BB5\u548C\u98CE\u683C\u6BB5" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { id: "block-persona-body", className: "grid gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
                  "\u62FC\u88C5\u89C4\u5219\uFF1A",
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "\u4EBA\u8BBE\u6BB5 + \u5267\u60C5\u6BB5 + \u98CE\u683C\u6BB5" }),
                  "\u3002\u4EBA\u8BBE\u6BB5\u5C31\u662F\u4E0B\u9762\u8FD9\u4E2A\u6846\uFF0C \u5267\u60C5\u6BB5\u5728\u6BCF\u683C\u7684\u300C\u753B\u9762/\u5267\u60C5\u300D\u91CC\u6539 \u2014\u2014 ",
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u51FA\u56FE\u7684\u5DEE\u5F02\u5168\u90E8\u6765\u81EA\u5267\u60C5\u6BB5" }),
                  "\u3002 \u9ED8\u8BA4\u4EBA\u8BBE\u53D6\u81EA ",
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "promptlib.json" }),
                  " \u7684 ",
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "_persona" }),
                  "\uFF08\u5373 ComfyUI ",
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: "\u57FA\u672C\u56FE\u7247\u751F\u6210.json" }),
                  " \u4E24\u4E2A CLIPTextEncode \u8282\u70B9\u7684\u5185\u5BB9\uFF09\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                  "\u5168\u7BC7\u4EBA\u8BBE\u6BB5",
                  " ",
                  positiveOverridden ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u5DF2\u8986\u76D6\u9ED8\u8BA4" }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-dim", children: "\u7528\u8BCD\u5E93\u9ED8\u8BA4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                    "textarea",
                    {
                      rows: 5,
                      value: personaPositive,
                      onChange: (e) => {
                        setDraft((prev) => prev ? { ...prev, persona: e.target.value } : prev);
                        setDirty(true);
                      },
                      placeholder: "\u7559\u7A7A\u5373\u7528\u8BCD\u5E93\u9ED8\u8BA4"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("label", { children: [
                  "\u5168\u7BC7\u8D1F\u5411\u63D0\u793A\u8BCD",
                  " ",
                  negativeOverridden ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u5DF2\u8986\u76D6\u9ED8\u8BA4" }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-dim", children: "\u7528\u8BCD\u5E93\u9ED8\u8BA4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                    "textarea",
                    {
                      rows: 3,
                      value: personaNegative,
                      onChange: (e) => {
                        setDraft((prev) => prev ? { ...prev, negative: e.target.value } : prev);
                        setDirty(true);
                      },
                      placeholder: "\u7559\u7A7A\u5373\u7528\u8BCD\u5E93\u9ED8\u8BA4"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        setDraft((prev) => prev ? { ...prev, persona: void 0, negative: void 0 } : prev);
                        setDirty(true);
                      },
                      disabled: !positiveOverridden && !negativeOverridden,
                      children: "\u6062\u590D\u6210\u8BCD\u5E93\u9ED8\u8BA4"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
                    "button",
                    {
                      type: "button",
                      disabled: true,
                      title: "\u4E0B\u4E00\u6B65\uFF1A\u628A\u8FD9\u91CC\u6362\u6210\u53EF\u590D\u7528\u7684\u63D0\u793A\u8BCD\u5E93\u7EC4\u4EF6\uFF08\u6807\u7B7E\u9009\u62E9 / \u8BCD\u6761\u5F15\u7528 / \u9884\u8BBE\uFF09",
                      children: "\u4ECE\u63D0\u793A\u8BCD\u5E93\u63D2\u5165\uFF08\u4E0B\u4E00\u6B65\uFF09"
                    }
                  )
                ] })
              ] })
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px] left-tabbody",
            role: "tabpanel",
            id: "leftpanel-actions",
            "aria-labelledby": "lefttab-actions",
            hidden: leftTab !== "actions",
            children: renderActions("advanced")
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("section", { className: "comic-main ws-right", children: [
        jobInThisView && job && (jobStatus === "running" || progress.total > 0) ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          ProgressStrip,
          {
            job,
            progress,
            onCancel: () => void stopAll()
          }
        ) : null,
        job && !jobInThisView && jobStatus === "running" ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "validate-panel", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "vp-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u522B\u5904\u6709\u4F5C\u4E1A\u5728\u8DD1" }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "text-ws-dim", children: [
            job.project,
            " \u6B63\u5728\u8DD1\u300C",
            job.action,
            "\u300D\uFF0C\u6240\u4EE5\u8FD9\u4E00\u7EC4\u6682\u65F6\u4E0D\u80FD\u63D0\u4EA4\u65B0\u4F5C\u4E1A\u3002"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
            "button",
            {
              className: "flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand",
              onClick: () => void stopAll(),
              title: "\u505C\u6389\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1B\u6392\u961F\u7684\u7EC4\u4E5F\u4E0D\u4F1A\u518D\u81EA\u52A8\u5F00\u59CB",
              children: "\u505C\u6B62"
            }
          )
        ] }) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          ValidationPanel,
          {
            report: detail.validation,
            onJump: (id) => {
              setTab("panels");
              setOpenPanel(id);
            }
          }
        ),
        job ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(JobPanel, { job }) : null,
        drift ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(DriftPanel, { report: drift }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "tabs ws-tabbar", role: "tablist", "aria-label": "\u6F2B\u753B\u5DE5\u4F5C\u53F0\u89C6\u56FE", onKeyDown: onTabKeyDown, children: TABS.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            id: `tab-${t2.key}`,
            "aria-selected": tab === t2.key,
            "aria-controls": `tabpanel-${t2.key}`,
            tabIndex: tab === t2.key ? 0 : -1,
            className: tab === t2.key ? "ws-tab is-active" : "ws-tab",
            onClick: () => setTab(t2.key),
            ref: (el) => {
              tabRefs.current[t2.key] = el;
            },
            children: [
              t2.label,
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "ws-tab-count", "aria-hidden": "true", children: t2.count }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "sr-only", children: t2.srCount })
            ]
          },
          t2.key
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px]",
            role: "tabpanel",
            id: "tabpanel-panels",
            "aria-labelledby": "tab-panels",
            hidden: tab !== "panels",
            children: draftPanel && panelState ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              PanelDetail,
              {
                panel: {
                  ...draftPanel,
                  title: draftPanel.title ?? "",
                  dialogue: draftPanel.dialogue ?? [],
                  unfilled: Boolean(draftPanel.unfilled),
                  persona: draftPanel.persona ?? "",
                  negative: draftPanel.negative ?? "",
                  generated: panelState.generated,
                  bytes: panelState.bytes,
                  mtime: panelState.mtime,
                  mtimeMs: panelState.mtimeMs,
                  image: panelState.image,
                  thumb: panelState.thumb,
                  fixed: panelState.fixed,
                  /* 历史版本是只读的服务端数据，draft 里没有，必须显式带上 */
                  takes: panelState.takes,
                  seed: draftPanel.seed ?? null,
                  /* 生成方式：本格覆盖来自 draft，解析后的生效值来自服务端 */
                  mode: draftPanel.mode ?? null,
                  reference_panel: draftPanel.reference_panel ?? "",
                  denoise: draftPanel.denoise ?? null,
                  resolvedMode: panelState.resolvedMode,
                  resolvedDenoise: panelState.resolvedDenoise,
                  lora_scale: draftPanel.lora_scale ?? null
                },
                compiled: compiledById.get(panelState.id),
                index: draft.panels.findIndex((p) => p.id === openPanel),
                total: draft.panels.length,
                persona,
                project,
                run: currentRun,
                refOptions: detail.panels.filter((p) => p.generated).map((p) => ({ id: p.id, title: p.title ?? "" })),
                refList: (draft.references ?? []).map((r) => ({
                  id: r.id,
                  label: r.label ?? r.id
                })),
                pageRef: (() => {
                  const pg = (draft.pages ?? []).find(
                    (x) => (x.panels ?? []).includes(panelState.id)
                  );
                  if (!pg) return void 0;
                  return {
                    page: `\u7B2C ${pg.page} \u9875`,
                    panels: pg.panels ?? [],
                    value: pg.reference ?? "",
                    onChange: (v) => setPageRef(pg.page, v)
                  };
                })(),
                onEdit: (patch) => editPanel(panelState.id, patch),
                onSeed: (value) => editPanel(panelState.id, { seed: value }),
                onSeedRandom: () => {
                  if (panelState.fixed?.seed != null) void clearFix(panelState.id);
                  editPanel(panelState.id, { seed: String(randomSeed()) });
                },
                onClearFix: () => void clearFix(panelState.id),
                onAdoptTake: (takeId) => void takeAction("promoteTake", panelState.id, takeId),
                onRemoveTake: (takeId) => void takeAction("removeTake", panelState.id, takeId),
                onDialogue: (next) => editPanel(panelState.id, { dialogue: next }),
                onPrev: () => {
                  const i = draft.panels.findIndex((p) => p.id === openPanel);
                  if (i > 0) openPanelAt(draft.panels[i - 1].id);
                },
                onNext: () => {
                  const i = draft.panels.findIndex((p) => p.id === openPanel);
                  if (i >= 0 && i < draft.panels.length - 1) openPanelAt(draft.panels[i + 1].id);
                },
                onBack: () => openPanelAt(null),
                onRerunOne: () => (
                  // 与概览页那个 ↻ 完全同一个调用：换新种子 + 强制重画，
                  // 旧图由 runner 先归档进 .takes
                  void run("generate", { only: [panelState.id], force: true, reshuffleSeed: true })
                ),
                busy: Boolean(busy)
              }
            ) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              PanelOverview,
              {
                panels,
                compiled: detail.compiled,
                selected: selectedPanels,
                onToggle: (id) => setSelectedPanels(
                  (prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                ),
                onOpen: openPanelAt,
                onSelectAll: () => setSelectedPanels(draft.panels.map((p) => p.id)),
                onClearSelection: () => setSelectedPanels([]),
                runtime: panelRuntime,
                busy: running || Boolean(busy),
                onRerunOne: (id) => void run("generate", { only: [id], force: true, reshuffleSeed: true }),
                onAdoptTake: (panelId, takeId) => void takeAction("promoteTake", panelId, takeId)
              }
            )
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px]",
            role: "tabpanel",
            id: "tabpanel-pages",
            "aria-labelledby": "tab-pages",
            hidden: tab !== "pages",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              PagesTab,
              {
                pages: detail.pages,
                project,
                run: currentRun,
                pagesStale: pagesStaleNow,
                staleReason: detail.pagesStaleReason ?? null,
                onCompose: () => void run("compose"),
                composeDisabled: running || !!busy || generatedCount < draft.panels.length
              }
            )
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px]",
            role: "tabpanel",
            id: "tabpanel-contact",
            "aria-labelledby": "tab-contact",
            hidden: tab !== "contact",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ContactTab, { thumb: detail.contactSheetThumb, full: detail.contactSheet, onContact: () => void run("contact"), disabled: running || !!busy || !generatedCount })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
          "div",
          {
            className: "min-h-[200px]",
            role: "tabpanel",
            id: "tabpanel-matrix",
            "aria-labelledby": "tab-matrix",
            hidden: tab !== "matrix",
            children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
              ComicMatrix,
              {
                columns: [
                  {
                    runId: "",
                    label: "\u57FA\u51C6",
                    style: baseStats.styleTag,
                    generated: baseStats.generated,
                    total: baseStats.panelCount
                  },
                  ...detail.runs.map((r) => ({
                    runId: r.id,
                    label: runLabel(r.id, r.createdAt, r.styleTag).name,
                    style: r.styleTag,
                    generated: r.generated,
                    total: r.panelCount
                  }))
                ],
                panelIds: draft.panels.map((p) => p.id),
                cells: detail.matrix ?? [],
                currentRun: currentRun ?? "",
                onPrepare: (step) => {
                  setLeftTab(step === "group" ? "group" : "actions");
                  if (step === "group") setCreatingRuns(true);
                },
                onOpen: (runId, panelId) => {
                  if ((runId || null) !== currentRun) switchView(runId || null);
                  setTab("panels");
                  openPanelAt(panelId);
                }
              }
            )
          }
        )
      ] })
    ] })
  ] });
}
function JobPanel({ job }) {
  const tail = job.events.slice(-40);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("strong", { children: [
        "\u4F5C\u4E1A ",
        job.action,
        " \xB7 ",
        job.project
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: job.status === "running" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn" : job.status === "succeeded" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad", children: job.status === "running" ? `\u8FDB\u884C\u4E2D ${job.progress.done}/${job.progress.total || "?"}` : job.status === "succeeded" ? "\u5B8C\u6210" : job.status === "cancelled" ? "\u5DF2\u53D6\u6D88" : job.status === "cancelling" ? "\u6B63\u5728\u53D6\u6D88\uFF0C\u7B49\u5F85\u8FDC\u7AEF\u505C\u6B62" : job.status === "unknown" ? "\u6267\u884C\u72B6\u6001\u672A\u77E5" : "\u5931\u8D25" })
    ] }),
    job.error ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-bad", children: job.error }) : null,
    job.result ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
      job.result.generated != null ? `\u65B0\u751F\u6210 ${job.result.generated} \u683C \xB7 \u5931\u8D25 ${job.result.failed ?? 0} \u683C \xB7 ` : "",
      job.result.pages != null ? `${job.result.pages} \u9875 \xB7 ` : "",
      job.result.seconds != null ? `${job.result.seconds}s` : ""
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("pre", { className: "m-0 max-h-[280px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-raised text-ws-text border border-ws-border px-2.5 py-2.5 font-ws-mono text-[12px]", children: tail.map((e) => {
      const head = e.panelId ? `[${e.index}/${e.total}] ${e.panelId}` : "";
      const phase = PHASE_LABEL[e.phase] ?? e.phase;
      return `${head} ${phase}${e.seconds != null ? ` ${e.seconds}s` : ""} ${e.message ?? e.error ?? ""}`.trim();
    }).join("\n") })
  ] });
}
function DriftPanel({ report }) {
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: "\u914D\u8272\u6F02\u79FB" }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: report.verdict === "\u4E00\u81F4" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : report.verdict === "\u6709\u6F02\u79FB" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim", children: report.verdict })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "text-ws-dim", children: [
      "\u7EA2\u68D5\u53D1\u50CF\u7D20\u7684\u8272\u76F8\u5706\u7EDF\u8BA1\uFF0C\u53EA\u5728\u53D1\u50CF\u7D20\u5360\u6BD4\u591F\u9AD8\u7684\u683C\u4E4B\u95F4\u6BD4\u8F83\u3002\u5224\u636E\uFF1A\u5706\u6807\u51C6\u5DEE \u2264 ",
      report.thresholdDeg,
      "\xB0 \u4E3A\u4E00\u81F4\u3002",
      report.hairHueCircularSd != null ? ` \u672C\u6B21 ${report.hairHueCircularSd}\xB0\uFF0C\u96C6\u4E2D\u5EA6 R=${report.concentration}\u3002` : "",
      report.distinctSeeds > 1 ? ` \u7528\u4E86 ${report.distinctSeeds} \u4E2A\u79CD\u5B50\uFF0C\u72EC\u7ACB\u79CD\u5B50\u7684\u683C\u6700\u53EF\u80FD\u6F02\u3002` : ""
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("table", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("th", { children: "\u683C" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("th", { children: "\u79CD\u5B50" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("th", { children: "\u53D1\u50CF\u7D20%" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("th", { children: "\u8272\u76F8" }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("th", { children: "\u96C6\u4E2D\u5EA6" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("tbody", { children: report.panels.map((p) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("td", { children: p.panel }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("td", { className: "text-ws-dim", children: p.seed }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("td", { children: p.hairPct.toFixed(2) }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("td", { children: p.hue == null ? "\u2014" : `${p.hue}\xB0` }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("td", { children: p.concentration })
      ] }, p.panel)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "text-ws-dim", children: "\u8272\u76F8\u7D27\u53EA\u8BF4\u660E\u914D\u8272\u4E00\u81F4\uFF1B\u53D1\u578B\u7ED3\u6784\u3001\u8138\u578B\u3001\u6BD4\u4F8B\u4E0D\u5728\u6307\u6807\u5185\uFF0C\u90A3\u90E8\u5206\u9760\u4EBA\u773C\u770B\u8054\u7EDC\u8868\u3002" })
  ] });
}

// packages/ui/src/shared/api/comic-creation-client.ts
var comicCreationClient = {
  options: async (signal) => (await request("/comic", { signal })).options,
  create: (body) => mutate("comic", "/comic", body, "POST")
};

// packages/ui/src/shared/drafts/use-form-draft.ts
var import_react22 = require("react");
function useFormDraft(domain, form, defaults2) {
  const key = draftKey(domain, form);
  const [base2] = (0, import_react22.useState)(defaults2);
  const [recovery] = (0, import_react22.useState)(() => readDraft(key, base2, (value2) => {
    if (!value2 || typeof value2 !== "object") return false;
    return Object.entries(base2).every(([field, initial]) => {
      const next = value2[field];
      return typeof next === typeof initial && (typeof next !== "number" || Number.isFinite(next));
    });
  }));
  const [value, setValue] = (0, import_react22.useState)(recovery.value);
  const [conflict, setConflict] = (0, import_react22.useState)(recovery.conflict);
  const foreign = (0, import_react22.useRef)(recovery.conflict);
  const latest = (0, import_react22.useRef)(value);
  latest.current = value;
  const dirty = JSON.stringify(value) !== JSON.stringify(base2);
  useDraftPersistence(key, value, dirty, base2, !conflict, () => {
    foreign.current = true;
    setConflict(true);
  });
  (0, import_react22.useEffect)(() => {
    if (!dirty && !foreign.current) clearDraft(key);
  }, [key, dirty]);
  function accepted(submitted) {
    if (foreign.current || JSON.stringify(latest.current) !== JSON.stringify(submitted)) return false;
    clearDraft(key);
    return true;
  }
  return { value, setValue, recovered: recovery.recovered, conflict, accepted };
}

// packages/ui/src/shared/drafts/draft-notice.tsx
var import_jsx_runtime19 = require("react/jsx-runtime");
function DraftNotice({ recovered, conflict }) {
  if (conflict) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(PageLoading, { children: "\u53E6\u4E00\u4E2A\u7A97\u53E3\u5DF2\u4FEE\u6539\u6B64\u8349\u7A3F\uFF0C\u6216\u539F\u59CB\u6570\u636E\u5DF2\u53D8\u5316\u3002\u81EA\u52A8\u6062\u590D\u5199\u5165\u5DF2\u6682\u505C\uFF1B\u8BF7\u6838\u5BF9\u540E\u518D\u63D0\u4EA4\u3002" });
  return recovered ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u672A\u63D0\u4EA4\u7684\u672C\u5730\u8349\u7A3F\u3002" }) : null;
}

// packages/ui/src/comic/comic-new-project.tsx
var import_react23 = require("react");
var import_jsx_runtime20 = require("react/jsx-runtime");
function NewComicProject() {
  const { navigate } = useShell();
  const [open, setOpen] = (0, import_react23.useState)(false);
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const [error, setError] = (0, import_react23.useState)("");
  const draft = useFormDraft("comic", "create", { name: "", title: "", character: "", style: "", negative: "", panels: 8, seed: "20260214" });
  const { name, title, character, style, negative, panels, seed } = draft.value;
  const setName = (name2) => draft.setValue((value) => ({ ...value, name: name2 }));
  const setTitle = (title2) => draft.setValue((value) => ({ ...value, title: title2 }));
  const setCharacter = (character2) => draft.setValue((value) => ({ ...value, character: character2 }));
  const setStyle = (style2) => draft.setValue((value) => ({ ...value, style: style2 }));
  const setNegative = (negative2) => draft.setValue((value) => ({ ...value, negative: negative2 }));
  const setPanels = (panels2) => draft.setValue((value) => ({ ...value, panels: panels2 }));
  const setSeed = (seed2) => draft.setValue((value) => ({ ...value, seed: seed2 }));
  const loadOptions = (0, import_react23.useCallback)((signal) => open ? comicCreationClient.options(signal) : Promise.resolve(null), [open]);
  const { data: options, error: loadError } = useDomainResource(loadOptions, "comic");
  (0, import_react23.useEffect)(() => {
    if (!options || draft.recovered) return;
    draft.setValue((value) => ({
      ...value,
      character: value.character || options.characters[0] || "",
      style: value.style || options.styles[0] || "",
      negative: value.negative || (options.negatives.includes("panel") ? "panel" : options.negatives[0] || "")
    }));
  }, [options, draft.recovered, draft.setValue]);
  async function create() {
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const data = await comicCreationClient.create({
        action: "create",
        name,
        title,
        characterTag: character,
        styleTag: style,
        negativeTag: negative,
        panelCount: panels,
        seed
      });
      draft.accepted(submitted);
      navigate(`/comic/${encodeURIComponent(data.project.name)}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (!open) {
    return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Button, { tone: "primary", className: "justify-self-start", onClick: () => setOpen(true), children: "\uFF0B \u65B0\u5EFA\u6F2B\u753B\u9879\u76EE" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Card, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-[9px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("strong", { children: "\u65B0\u5EFA\u6F2B\u753B\u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Button, { onClick: () => setOpen(false), children: "\u6536\u8D77" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(DraftNotice, { recovered: draft.recovered, conflict: draft.conflict }),
    error || loadError ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(PageError, { children: error || loadError }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
        "\u9879\u76EE\u540D\uFF08= \u76EE\u5F55\u540D\uFF0C\u5EFA\u597D\u4E0D\u80FD\u6539\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "my_comic" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
        "\u6807\u9898",
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Input, { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "\u7559\u7A7A\u5C31\u7528\u9879\u76EE\u540D" })
      ] })
    ] }),
    options ? /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(import_jsx_runtime20.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
          "\u89D2\u8272",
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Select, { value: character, onChange: (e) => setCharacter(e.target.value), children: options.characters.map((c) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("option", { children: c }, c)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
          "\u753B\u98CE",
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Select, { value: style, onChange: (e) => setStyle(e.target.value), children: options.styles.map((s) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("option", { children: s }, s)) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
          "\u8D1F\u5411",
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Select, { value: negative, onChange: (e) => setNegative(e.target.value), children: options.negatives.map((n) => /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("option", { children: n }, n)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
          "\u603B\u683C\u6570\uFF08\u4E24\u683C\u4E00\u9875\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            Input,
            {
              type: "number",
              min: 1,
              max: 64,
              value: panels,
              onChange: (e) => setPanels(Number(e.target.value))
            }
          )
        ] })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(PageLoading, { children: "\u6B63\u5728\u8BFB\u53D6\u89D2\u8272/\u753B\u98CE\u5217\u8868\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("label", { children: [
      "\u79CD\u5B50\uFF08\u5168\u7BC7\u7EDF\u4E00\uFF09",
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Input, { value: seed, onChange: (e) => setSeed(e.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "text-ws-dim", children: "\u5EFA\u597D\u540E\u6BCF\u683C\u662F\u7A7A\u7684\uFF0C\u5199\u4E86\u753B\u9762\u63CF\u8FF0\u624D\u80FD\u51FA\u56FE\uFF08\u6821\u9A8C\u4F1A\u628A\u7A7A\u683C\u6321\u4E0B\u6765\uFF0C\u907F\u514D\u62FF\u5360\u4F4D\u6587\u5B57\u767D\u70E7 GPU\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "flex flex-wrap items-center gap-2", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Button, { className: "btn-strong", disabled: busy || !name.trim() || !options, onClick: () => void create(), children: busy ? "\u5EFA\u7ACB\u4E2D\u2026" : "\u5EFA\u7ACB\u5E76\u8FDB\u5165" }) })
  ] });
}

// packages/ui/src/shared/api/project-lists-client.ts
var projectListsClient = {
  comic: async (signal) => (await request("/comic", { signal })).projects ?? [],
  script: async (signal) => (await request("/script", { signal })).scripts ?? []
};

// packages/ui/src/shared/ui/page-layout.tsx
var import_jsx_runtime21 = require("react/jsx-runtime");
function ListPage({ children, className = "" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { className: `px-7 pt-5 pb-10 ${className}`, children });
}

// packages/ui/src/shared/ui/page-frame.tsx
var import_jsx_runtime22 = require("react/jsx-runtime");
function PageFrame({ workspace = false, legacy = true, children, className = "" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: `ws-app ${legacy ? "ws-legacy" : ""} min-h-0 flex-1 ${workspace ? "flex flex-col overflow-hidden" : "h-full overflow-auto"} ${className}`, children });
}
function Progress({ done, total, label }) {
  const maximum = Number.isFinite(total) && total > 0 ? total : void 0;
  const current = maximum && Number.isFinite(done) ? Math.min(maximum, Math.max(0, done)) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("progress", { className: "h-2 w-full accent-[var(--color-ws-brand)]", "aria-label": label, max: maximum, value: current });
}

// packages/ui/src/comic/comic-index.tsx
var import_jsx_runtime23 = require("react/jsx-runtime");
function ComicIndex() {
  const { data: projects, error } = useDomainResource(projectListsClient.comic, "comic");
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(ListPage, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between items-baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("h1", { children: "\u6F2B\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "text-ws-dim", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Link, { href: "/", children: "\u2190 \u6982\u89C8" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "max-w-[62ch] leading-[1.55]", children: "\u4E00\u90E8\u6F2B\u753B = \u4E00\u4E2A\u9879\u76EE\u76EE\u5F55\u3002\u70B9\u8FDB\u53BB\u7F16\u8F91\u5206\u683C\u3001\u51FA\u56FE\u3001\u62FC\u9875\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "grid gap-2", style: { marginBottom: 14 }, children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(NewComicProject, {}) }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(PageError, { children: [
      "\u8BFB\u4E0D\u5230\u9879\u76EE\u5217\u8868\uFF1A",
      error
    ] }) : null,
    projects == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(PageLoading, { children: "\u8BFB\u53D6\u9879\u76EE\u2026" }) : null,
    projects?.length ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3", children: projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(Link, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface", href: `/comic/${encodeURIComponent(project.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("strong", { children: project.title }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { className: project.generated === project.panelCount && project.panelCount > 0 ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim", children: [
          project.generated,
          "/",
          project.panelCount,
          " \u683C"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "text-ws-dim m-0", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("code", { children: project.name }) }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "text-ws-dim m-0", children: [
        "\u89D2\u8272 ",
        project.characterTag,
        " \xB7 \u98CE\u683C ",
        project.styleTag
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Progress, { done: project.generated, total: project.panelCount, label: `${project.title} \u51FA\u56FE\u8FDB\u5EA6` }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "text-ws-dim m-0", children: [
        "\u6210\u54C1 ",
        project.composed,
        "/",
        project.pageCount,
        " \u9875 \xB7 \u6539\u52A8 ",
        new Date(project.updatedAt).toLocaleString()
      ] })
    ] }, project.name)) }) : projects ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "text-ws-dim", children: "\u8FD8\u6CA1\u6709\u6F2B\u753B\u9879\u76EE\uFF0C\u70B9\u4E0A\u9762\u7684\u300C\u65B0\u5EFA\u6F2B\u753B\u9879\u76EE\u300D\u3002" }) : null
  ] });
}

// packages/ui/src/comic/comic-models.tsx
var import_react24 = require("react");
var import_jsx_runtime24 = require("react/jsx-runtime");
function samplingText(item) {
  const sampling = item.sampling;
  if (!sampling) return "\u2014";
  return `${sampling.steps ?? "?"} \u6B65 \xB7 cfg ${sampling.cfg ?? "?"} \xB7 ${sampling.sampler_name ?? "?"}/${sampling.scheduler ?? "?"} \xB7 denoise ${sampling.denoise ?? "?"}`;
}
function FileMark({ name, ok }) {
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "inline-flex items-center gap-1", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("code", { children: name }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Pill, { state: ok ? "on" : "off", children: ok ? "\u5728" : "\u7F3A" })
  ] });
}
function ComicModels({ onCurrent }) {
  const resource = useDomainResource(modelsClient.list, "models");
  const models = resource.data;
  const [error, setError] = (0, import_react24.useState)("");
  const [busy, setBusy] = (0, import_react24.useState)("");
  const lock = (0, import_react24.useRef)(false);
  (0, import_react24.useEffect)(() => {
    if (models) onCurrent?.(models.current ?? "");
  }, [models, onCurrent]);
  async function useModel(id) {
    if (lock.current) return;
    lock.current = true;
    setBusy(id);
    setError("");
    try {
      await modelsClient.use(id);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      lock.current = false;
      setBusy("");
    }
  }
  const current = models?.current ?? "";
  const issues = models?.issues ?? [];
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "flex flex-col gap-3", children: [
    error || resource.error ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PageError, { task: error ? "\u65E0\u6CD5\u8BBE\u7F6E\u5168\u5C40\u9ED8\u8BA4\u5E95\u6A21" : "\u65E0\u6CD5\u8BFB\u53D6\u5E95\u6A21\u5217\u8868", onRetry: resource.error ? resource.refresh : void 0, children: error || resource.error }) : null,
    issues.length ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "flex flex-col gap-1", children: issues.map((issue, index) => /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
      "p",
      {
        className: issue.level === "error" ? "m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-[12.5px]" : "m-0 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-[12.5px]",
        children: [
          issue.id ? `${issue.id}\uFF1A` : "",
          issue.message
        ]
      },
      `${issue.level}-${issue.id}-${index}`
    )) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(Card, { title: "\u5E95\u6A21", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "text-ws-dim", children: "\u4F5C\u7528\u8303\u56F4\uFF1A\u5168\u5C40\u9ED8\u8BA4\u3002\u4F9B\u672A\u6307\u5B9A\u5E95\u6A21\u7684\u65B0\u914D\u7F6E\u4F7F\u7528\uFF1B\u5DF2\u6709\u9879\u76EE\u548C\u98CE\u683C\u7EC4\u663E\u5F0F\u4FDD\u5B58\u7684\u5E95\u6A21\u4E0D\u53D8\u3002" }),
      models == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(PageLoading, { children: "\u8BFB\u53D6\u5E95\u6A21\u2026" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "flex flex-col gap-2", children: (models?.items ?? []).map((item) => {
        const active = item.id === current;
        return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
          "div",
          {
            className: active ? "rounded-[10px] border border-ws-brand bg-ws-surface px-3 py-2" : "rounded-[10px] border border-ws-border px-3 py-2",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("strong", { children: item.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "ml-2 text-ws-dim", children: item.id }),
                  active ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "ml-2", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Pill, { state: "on", children: "\u5F53\u524D\u9ED8\u8BA4" }) }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Button, { tone: "primary", busy: busy === item.id, disabled: active || !!busy, onClick: () => void useModel(item.id), children: "\u8BBE\u4E3A\u5168\u5C40\u9ED8\u8BA4" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("p", { className: "mt-2 mb-0 flex flex-wrap gap-y-1 text-[12.5px]", children: [
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(FileMark, { name: item.checkpoint, ok: !!item.files?.checkpoint }),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(FileMark, { name: item.clip_name, ok: !!item.files?.clip }),
                /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(FileMark, { name: item.vae, ok: !!item.files?.vae })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "mt-1 mb-0 text-ws-dim", children: samplingText(item) })
            ]
          },
          item.id
        );
      }) })
    ] })
  ] });
}

// packages/ui/src/comic/comic-loras.tsx
var import_react26 = require("react");

// packages/ui/src/shared/lora-locale.ts
var loraZh = {
  "loras.servicePort": "\u7AEF\u53E3",
  "loras.serviceRefresh": "\u5237\u65B0",
  "loras.serviceOpen": "\u5728\u65B0\u7A97\u53E3\u6253\u5F00",
  "loras.serviceUnavailable": "\u670D\u52A1\u9875\u9762\u4E0D\u5B58\u5728\uFF0C\u5DF2\u8FD4\u56DE\u6982\u89C8\u3002",
  "loras.serviceStopped": "\u670D\u52A1\u5C1A\u672A\u8FD0\u884C",
  "loras.serviceStarting": "\u542F\u52A8\u4E2D",
  "loras.serviceStart": "\u542F\u52A8",
  "loras.serviceRetry": "\u91CD\u8BD5\u542F\u52A8",
  "loras.serviceFailed": "\u542F\u52A8\u5931\u8D25",
  "loras.invalidLink": "\u8BF7\u586B\u5199 Civitai \u6A21\u578B\u94FE\u63A5",
  "loras.recovered": "\u5DF2\u6062\u590D\u672A\u63D0\u4EA4\u7684 LoRA \u94FE\u63A5\u3002",
  "loras.conflict": "\u53E6\u4E00\u7A97\u53E3\u4FEE\u6539\u4E86\u94FE\u63A5\u8349\u7A3F\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002",
  "loras.civitaiLink": "Civitai \u6A21\u578B\u94FE\u63A5",
  "loras.importing": "\u5BFC\u5165\u4E2D\u2026",
  "loras.failed": "\u5BFC\u5165\u5931\u8D25",
  "loras.progress": "LoRA \u4E0B\u8F7D\u8FDB\u5EA6",
  "loras.stop": "\u505C\u6B62\u89C2\u5BDF\uFF08\u8FDC\u7AEF\u4EFB\u52A1\u7EE7\u7EED\uFF09",
  "loras.retry": "\u91CD\u8BD5\u5BFC\u5165",
  "loras.search": "\u641C\u7D22\u540D\u79F0\u3001\u89E6\u53D1\u8BCD\u6216\u5E95\u6A21",
  "loras.name": "\u6587\u4EF6\u540D",
  "loras.label": "\u663E\u793A\u540D",
  "loras.kind": "\u7C7B\u578B",
  "loras.style": "\u753B\u98CE",
  "loras.character": "\u89D2\u8272",
  "loras.detail": "\u7EC6\u8282",
  "loras.slider": "\u6ED1\u5757",
  "loras.other": "\u5176\u4ED6",
  "loras.all": "\u5168\u90E8",
  "loras.local": "\u5DF2\u4E0B\u8F7D",
  "loras.missing": "\u672A\u4E0B\u8F7D",
  "loras.noPreview": "\u7F3A\u9884\u89C8",
  "loras.status": "\u72B6\u6001",
  "loras.compatibility": "\u517C\u5BB9\u6027",
  "loras.compatible": "\u517C\u5BB9\u5F53\u524D\u5E95\u6A21",
  "loras.incompatible": "\u4E0D\u517C\u5BB9\u5F53\u524D\u5E95\u6A21",
  "loras.unknown": "\u672A\u9009\u62E9\u5E95\u6A21",
  "loras.sort": "\u6392\u5E8F",
  "loras.downloads": "\u4E0B\u8F7D\u91CF",
  "loras.updatedAt": "\u6700\u8FD1\u66F4\u65B0",
  "loras.asc": "\u5347\u5E8F",
  "loras.desc": "\u964D\u5E8F",
  "loras.grid": "\u7F51\u683C",
  "loras.list": "\u5217\u8868",
  "loras.create": "\u65B0\u5EFA",
  "loras.refresh": "\u5237\u65B0",
  "loras.edit": "\u7F16\u8F91",
  "loras.remove": "\u5220\u9664\u767B\u8BB0",
  "loras.purge": "\u5220\u9664\u767B\u8BB0\u5E76\u5220\u9664\u6587\u4EF6",
  "loras.save": "\u4FDD\u5B58",
  "loras.close": "\u5173\u95ED",
  "loras.details": "\u8BE6\u60C5",
  "loras.trigger": "\u89E6\u53D1\u8BCD",
  "loras.baseModels": "\u9002\u7528\u5E95\u6A21",
  "loras.strength": "\u5EFA\u8BAE\u5F3A\u5EA6 model / clip",
  "loras.note": "\u5907\u6CE8",
  "loras.preview": "\u9884\u89C8\u56FE",
  "loras.upload": "\u4E0A\u4F20\u9884\u89C8\u56FE",
  "loras.removePreview": "\u5220\u9664\u9884\u89C8\u56FE",
  "loras.placeholder": "\u6682\u65E0\u9884\u89C8\u56FE\u6216\u56FE\u7247\u52A0\u8F7D\u5931\u8D25",
  "loras.empty": "\u65B0\u5EFA\u6761\u76EE\u3001\u626B\u63CF\u672C\u5730 LoRA\uFF0C\u6216\u4ECE Civitai \u94FE\u63A5\u6821\u9A8C\u5E76\u4E0B\u8F7D\u3002",
  "loras.noMatches": "\u6CA1\u6709\u7B26\u5408\u6761\u4EF6\u7684 LoRA",
  "loras.loading": "\u8BFB\u53D6 LoRA\u2026",
  "loras.localTab": "\u672C\u5730\u767B\u8BB0",
  "loras.civitai": "Civitai \u94FE\u63A5",
  "loras.scan": "\u626B\u63CF\u672C\u673A\u672A\u767B\u8BB0\u6587\u4EF6",
  "loras.register": "\u767B\u8BB0\u626B\u63CF\u7ED3\u679C",
  "loras.fileHint": "\u6587\u4EF6\u540D\u9700\u4E0E loras \u76EE\u5F55\u4E0B\u5B9E\u9645\u6587\u4EF6\u4E00\u81F4\uFF1B\u8FDC\u7A0B\u6761\u76EE\u9700\u586B\u5199\u4E0B\u8F7D\u94FE\u63A5\u3002",
  "loras.downloadUrl": "\u4E0B\u8F7D\u94FE\u63A5",
  "loras.download": "\u6821\u9A8C\u5E76\u4E0B\u8F7D",
  "loras.source": "\u67E5\u770B\u6765\u6E90",
  "loras.usedBy": "\u5F15\u7528\u9879\u76EE",
  "loras.select": "\u9009\u62E9",
  "loras.selectAll": "\u9009\u62E9\u5F53\u524D\u9875",
  "loras.clear": "\u6E05\u9664\u9009\u62E9",
  "loras.batch": "\u6279\u91CF",
  "loras.batchKind": "\u6279\u91CF\u6539\u7C7B\u578B",
  "loras.batchRemove": "\u6279\u91CF\u5220\u9664\u767B\u8BB0",
  "loras.export": "\u5BFC\u51FA JSON",
  "loras.confirm": "\u786E\u8BA4\u64CD\u4F5C",
  "loras.confirmRemove": "\u5C06\u5220\u9664\u4EE5\u4E0B\u767B\u8BB0\uFF0C\u4FDD\u7559\u672C\u5730\u6587\u4EF6\uFF1A",
  "loras.confirmPurge": "\u5C06\u5220\u9664\u767B\u8BB0\u5E76\u628A\u4EE5\u4E0B\u6587\u4EF6\u79FB\u5165 _trash\uFF0C\u53EF\u624B\u52A8\u6062\u590D\uFF1A",
  "loras.cancel": "\u53D6\u6D88",
  "loras.total": "\u5171",
  "loras.onDevice": "\u672C\u673A",
  "loras.selected": "\u5DF2\u9009",
  "loras.previous": "\u4E0A\u4E00\u9875",
  "loras.next": "\u4E0B\u4E00\u9875",
  "loras.page": "\u9875",
  "loras.none": "\u65E0",
  "loras.imported": "\u5DF2\u767B\u8BB0"
};
var loraEn = {
  "loras.servicePort": "Port",
  "loras.serviceRefresh": "Refresh",
  "loras.serviceOpen": "Open in new window",
  "loras.serviceUnavailable": "Service page unavailable. Returned to overview.",
  "loras.serviceStopped": "Service is not running",
  "loras.serviceStarting": "Starting",
  "loras.serviceStart": "Start",
  "loras.serviceRetry": "Retry start",
  "loras.serviceFailed": "Start failed",
  "loras.invalidLink": "Enter a Civitai model URL",
  "loras.recovered": "Restored your unfinished LoRA link.",
  "loras.conflict": "Another window changed the draft. Automatic saving is paused.",
  "loras.civitaiLink": "Civitai model URL",
  "loras.importing": "Importing\u2026",
  "loras.failed": "Import failed",
  "loras.progress": "LoRA download progress",
  "loras.stop": "Stop watching (task continues)",
  "loras.retry": "Retry import",
  "loras.search": "Search name, trigger or base model",
  "loras.name": "File name",
  "loras.label": "Display name",
  "loras.kind": "Type",
  "loras.style": "Style",
  "loras.character": "Character",
  "loras.detail": "Detail",
  "loras.slider": "Slider",
  "loras.other": "Other",
  "loras.all": "All",
  "loras.local": "Downloaded",
  "loras.missing": "Not downloaded",
  "loras.noPreview": "Missing preview",
  "loras.status": "Status",
  "loras.compatibility": "Compatibility",
  "loras.compatible": "Compatible",
  "loras.incompatible": "Incompatible",
  "loras.unknown": "No base model selected",
  "loras.sort": "Sort",
  "loras.downloads": "Downloads",
  "loras.updatedAt": "Recently updated",
  "loras.asc": "Ascending",
  "loras.desc": "Descending",
  "loras.grid": "Grid",
  "loras.list": "List",
  "loras.create": "New",
  "loras.refresh": "Refresh",
  "loras.edit": "Edit",
  "loras.remove": "Unregister",
  "loras.purge": "Unregister and trash file",
  "loras.save": "Save",
  "loras.close": "Close",
  "loras.details": "Details",
  "loras.trigger": "Trigger words",
  "loras.baseModels": "Base models",
  "loras.strength": "Suggested model / clip strength",
  "loras.note": "Notes",
  "loras.preview": "Preview",
  "loras.upload": "Upload preview",
  "loras.removePreview": "Remove preview",
  "loras.placeholder": "Preview unavailable",
  "loras.empty": "Create an entry, scan local LoRAs, or import a Civitai link.",
  "loras.noMatches": "No matching LoRAs",
  "loras.loading": "Loading LoRAs?",
  "loras.localTab": "Local entry",
  "loras.civitai": "Civitai link",
  "loras.scan": "Scan unregistered local files",
  "loras.register": "Register scanned files",
  "loras.fileHint": "Match a file in the loras directory, or supply a download URL.",
  "loras.downloadUrl": "Download URL",
  "loras.download": "Validate and download",
  "loras.source": "View source",
  "loras.usedBy": "Used by",
  "loras.select": "Select",
  "loras.selectAll": "Select current page",
  "loras.clear": "Clear selection",
  "loras.batch": "Batch",
  "loras.batchKind": "Change selected type",
  "loras.batchRemove": "Unregister selected",
  "loras.export": "Export JSON",
  "loras.confirm": "Confirm action",
  "loras.confirmRemove": "Unregister these entries and keep local files:",
  "loras.confirmPurge": "Unregister and move these files to _trash for recovery:",
  "loras.cancel": "Cancel",
  "loras.total": "Total",
  "loras.onDevice": "Local",
  "loras.selected": "Selected",
  "loras.previous": "Previous",
  "loras.next": "Next",
  "loras.page": "Page",
  "loras.none": "None",
  "loras.imported": "Registered"
};
var translate;
function setLoraTranslate(next) {
  translate = next;
}
function lt(key) {
  const full = "loras." + key;
  try {
    const value = translate?.(full);
    if (value && value !== full) return value;
  } catch {
  }
  return loraZh[full] ?? key;
}

// packages/ui/src/comic/lora-import.tsx
var import_react25 = require("react");

// packages/ui/src/shared/api/lora-import-client.ts
var loraImportClient = {
  start: async (url) => {
    const body = await mutate("models", "/loras/import", { url }, "POST");
    if (!body.job) throw new Error("\u5BFC\u5165\u4EFB\u52A1\u672A\u8FD4\u56DE");
    return body.job;
  },
  job: async (id, signal) => {
    const body = await request(`/loras/import/${encodeURIComponent(id)}`, { signal });
    if (!body.job) throw new Error("\u5BFC\u5165\u4EFB\u52A1\u5DF2\u5931\u6548");
    return body.job;
  }
};

// packages/ui/src/comic/lora-import.tsx
var import_jsx_runtime25 = require("react/jsx-runtime");
var JOB_KEY = "ws-lora-import";
function remember(id) {
  try {
    if (id) sessionStorage.setItem(JOB_KEY, id);
    else sessionStorage.removeItem(JOB_KEY);
  } catch {
  }
}
function LoraImport({ requested, onBusyChange }) {
  const draft = useFormDraft("models", "lora-import", { url: "" });
  const [jobId, setJobId] = (0, import_react25.useState)(() => {
    try {
      return sessionStorage.getItem(JOB_KEY);
    } catch {
      return null;
    }
  });
  const [job, setJob] = (0, import_react25.useState)(null);
  const [submitting, setSubmitting] = (0, import_react25.useState)(false);
  const [error, setError] = (0, import_react25.useState)("");
  const lock = (0, import_react25.useRef)(false);
  const submitted = (0, import_react25.useRef)(draft.value);
  const load2 = (0, import_react25.useCallback)((signal) => jobId ? loraImportClient.job(jobId, signal) : Promise.resolve(null), [jobId]);
  const resource = useDomainResource(load2, "models", void 0, jobId ? 1e3 : 0);
  const busy = submitting || !!jobId;
  (0, import_react25.useEffect)(() => onBusyChange?.(busy), [busy, onBusyChange]);
  (0, import_react25.useEffect)(() => {
    const next = resource.data;
    if (!next || next.id !== jobId) return;
    setJob(next);
    if (next.phase !== "completed" && next.phase !== "failed") return;
    setJobId(null);
    remember(null);
    if (next.phase === "completed") {
      if (next.url.trim() === submitted.current.url.trim() && draft.accepted(submitted.current)) draft.setValue({ url: "" });
      invalidate("models");
    }
  }, [resource.data, jobId]);
  async function start(input = draft.value.url) {
    if (lock.current || jobId) return;
    const url = input.trim();
    if (!/^(?:https?:\/\/)?(?:[\w-]+\.)*civitai\.(?:com|red)(?:\/|$)/i.test(url)) {
      setError(lt("invalidLink"));
      return;
    }
    lock.current = true;
    setSubmitting(true);
    setError("");
    submitted.current = draft.value;
    try {
      const next = await loraImportClient.start(url);
      setJob(next);
      setJobId(next.id);
      remember(next.id);
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }
  const requestedVersion = (0, import_react25.useRef)(void 0);
  (0, import_react25.useEffect)(() => {
    if (!requested || requested.version === requestedVersion.current) return;
    requestedVersion.current = requested.version;
    draft.setValue({ url: requested.url });
    void start(requested.url);
  }, [requested]);
  return /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "mb-3 grid gap-2 rounded-lg border border-ws-border p-3", children: [
    draft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(PageLoading, { children: lt("recovered") }) : null,
    draft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(PageError, { children: lt("conflict") }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("form", { className: "flex flex-wrap gap-2", onSubmit: (event) => {
      event.preventDefault();
      void start();
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Input, { "aria-label": lt("civitaiLink"), className: "min-w-0 flex-1 basis-64", value: draft.value.url, onChange: (event) => draft.setValue({ url: event.target.value }), disabled: busy, placeholder: "https://civitai.com/models/\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button, { type: "submit", tone: "primary", disabled: busy || !draft.value.url.trim(), children: busy ? lt("importing") : lt("download") })
    ] }),
    error || resource.error ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(PageError, { children: error || resource.error }) : null,
    job ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(PageLoading, { children: job.phase === "failed" ? `${lt("failed")}: ${job.error ?? ""}` : job.phase === "completed" ? `${lt("local")} ${job.result?.name ?? job.name ?? "LoRA"}` : `${job.phase} \xB7 ${job.name ?? "LoRA"}` }) : null,
    jobId ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Progress, { label: lt("progress"), done: job?.bytes ?? 0, total: job?.totalBytes ?? 0 }) : null,
    resource.error && jobId ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button, { onClick: () => {
      setJobId(null);
      remember(null);
    }, children: lt("stop") }) : null,
    job?.phase === "failed" && !busy ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button, { onClick: () => void start(job.url), children: lt("retry") }) : null
  ] });
}

// packages/ui/src/comic/comic-loras.tsx
var import_jsx_runtime26 = require("react/jsx-runtime");
var kinds = ["style", "character", "detail", "slider", "other"];
var defaults = { query: "", status: "all", kind: "all", compatibility: "all", sort: "name", direction: "asc", view: "grid" };
function remembered() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem("ws:loras:filters:v1") || "{}") };
  } catch {
    return defaults;
  }
}
function compatible(item, current) {
  return item.baseModels.includes("*") || !!current && item.baseModels.includes(current);
}
function previewUrl(item) {
  return item.previewUrl ? item.previewUrl.startsWith("data:") ? item.previewUrl : api(item.previewUrl) : api(`/loras/preview/${encodeURIComponent(item.name)}?v=${encodeURIComponent(item.updatedAt || "")}`);
}
function canImport(url) {
  return !!url && /^(?:https?:\/\/)?(?:[\w-]+\.)*civitai\.(?:com|red)(?:\/|$)/i.test(url);
}
function Modal({ title, close, drawer = false, open = true, children }) {
  const ref = (0, import_react26.useRef)(null);
  (0, import_react26.useEffect)(() => {
    const dialog = ref.current;
    if (!open) return;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, [open]);
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("dialog", { ref, "aria-label": title, onKeyDown: (event) => {
    if (event.key !== "Tab") return;
    const controls = [...event.currentTarget.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter((el) => !el.hasAttribute("disabled") && el.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }, onCancel: (event) => {
    event.preventDefault();
    close();
  }, className: cx("box-border max-h-[100dvh] max-w-full overflow-y-auto border border-ws-border bg-ws-surface p-4 text-ws-text shadow-ws-soft backdrop:bg-ws-bg/70", drawer ? "ws-lora-drawer fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] w-full sm:w-[420px]" : "w-[480px] rounded-xl"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("header", { className: "mb-4 flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h2", { className: "m-0 text-lg", children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { onClick: close, children: lt("close") })
    ] }),
    children
  ] });
}
function Thumbnail({ item, compact, open }) {
  const [failed, setFailed] = (0, import_react26.useState)(false);
  const url = previewUrl(item);
  (0, import_react26.useEffect)(() => setFailed(false), [url, item.preview]);
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: cx("flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ws-bg text-center text-xs text-ws-dim", compact ? "h-20 w-20" : "h-44 w-full"), children: item.preview && !failed ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("button", { type: "button", className: "h-full w-full cursor-zoom-in border-0 bg-transparent p-0", "aria-label": `${lt("preview")}: ${item.label || item.name}`, onClick: () => open({ src: url, alt: item.label || item.name }), children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("img", { src: url, alt: item.label || item.name, loading: "lazy", onError: () => setFailed(true), className: "h-full w-full object-cover" }) }) : /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "p-2", children: lt("placeholder") }) });
}
function Editor({ item, items, close, upsert, remove, requested, importing, setImporting, open = true, knownBases }) {
  const [draft, setDraft] = (0, import_react26.useState)({ name: item?.name || "", label: item?.label || "", kind: item?.kind || "other", trigger: item?.trigger || "", baseModels: item?.baseModels || ["*"], model: String(item?.strengthHint?.model ?? 1), clip: String(item?.strengthHint?.clip ?? 1), note: item?.note || "", downloadUrl: item?.downloadUrl || "" });
  const [tab, setTab] = (0, import_react26.useState)(requested ? "civitai" : "local");
  const [savedName, setSavedName] = (0, import_react26.useState)(item?.name ?? null);
  (0, import_react26.useEffect)(() => {
    if (requested) setTab("civitai");
  }, [requested]);
  const [busy, setBusy] = (0, import_react26.useState)(false);
  const [error, setError] = (0, import_react26.useState)("");
  const [candidates, setCandidates] = (0, import_react26.useState)(null);
  const [file, setFile] = (0, import_react26.useState)(null);
  const [removePreview, setRemovePreview] = (0, import_react26.useState)(false);
  const bases = [.../* @__PURE__ */ new Set(["*", ...knownBases, ...items.flatMap((entry) => entry.baseModels), ...draft.baseModels])];
  async function action(work) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    await action(async () => {
      const body = { name: draft.name, label: draft.label, kind: draft.kind, trigger: draft.trigger, baseModels: draft.baseModels, strengthHint: { model: Number(draft.model), clip: Number(draft.clip) }, note: draft.note, downloadUrl: draft.downloadUrl };
      let saved = await loraCatalogClient.save(savedName, body);
      setSavedName(saved.name);
      upsert(saved);
      if (file || removePreview) {
        saved = await loraCatalogClient.preview(saved.name, file);
        upsert(saved);
      }
      close();
      if (!item) {
        setSavedName(null);
        setDraft({ name: "", label: "", kind: "other", trigger: "", baseModels: ["*"], model: "1", clip: "1", note: "", downloadUrl: "" });
        setFile(null);
        setRemovePreview(false);
      }
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(Modal, { title: lt(item ? "edit" : "create"), close, drawer: true, open, children: [
    !item ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Tabs, { label: lt("create"), items: [{ key: "local", label: lt("localTab") }, { key: "civitai", label: lt("civitai") }], value: tab, onChange: setTab }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PageError, { children: error }) : null,
    !item ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { hidden: tab !== "civitai", children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(LoraImport, { requested, onBusyChange: setImporting }) }) : null,
    item || tab === "local" ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(import_jsx_runtime26.Fragment, { children: [
      !item ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "my-3 grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: busy, onClick: () => void action(async () => setCandidates(await loraCatalogClient.scan())), children: lt("scan") }),
        candidates !== null ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(import_jsx_runtime26.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("ul", { className: "max-h-40 overflow-auto break-all", children: candidates.map((name) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("li", { children: name }, name)) }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(Button, { disabled: busy || !candidates.length, onClick: () => void action(async () => {
            const added = await loraCatalogClient.importLocal(candidates);
            added.forEach(upsert);
            setCandidates([]);
          }), children: [
            lt("register"),
            " (",
            candidates.length,
            ")"
          ] })
        ] }) : null
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("form", { className: "mt-3 grid min-w-0 gap-3", onSubmit: (event) => {
        event.preventDefault();
        void save();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("name"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { "aria-label": lt("name"), required: true, readOnly: !!savedName, value: draft.name, onChange: (event) => setDraft({ ...draft, name: event.target.value }) }),
          !item ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("small", { className: "text-ws-dim", children: lt("fileHint") }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("label"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { value: draft.label, onChange: (event) => setDraft({ ...draft, label: event.target.value }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("kind"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { "aria-label": lt("kind"), value: draft.kind, onChange: (event) => setDraft({ ...draft, kind: event.target.value }), children: kinds.map((kind) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: kind, children: lt(kind) }, kind)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("trigger"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { value: draft.trigger, onChange: (event) => setDraft({ ...draft, trigger: event.target.value }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("fieldset", { className: "min-w-0 rounded-lg border border-ws-border", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("legend", { children: lt("baseModels") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: "flex flex-wrap gap-3", children: bases.map((base2) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "inline-flex items-center gap-1 break-all", children: [
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("input", { type: "checkbox", checked: draft.baseModels.includes(base2), onChange: (event) => setDraft({ ...draft, baseModels: event.target.checked ? [...draft.baseModels, base2] : draft.baseModels.filter((v) => v !== base2) }) }),
            base2
          ] }, base2)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("fieldset", { className: "grid min-w-0 grid-cols-2 gap-2 rounded-lg border border-ws-border", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("legend", { children: lt("strength") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { "aria-label": "model", type: "number", step: "any", required: true, value: draft.model, onChange: (event) => setDraft({ ...draft, model: event.target.value }) }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { "aria-label": "clip", type: "number", step: "any", required: true, value: draft.clip, onChange: (event) => setDraft({ ...draft, clip: event.target.value }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("note"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Textarea, { rows: 3, value: draft.note, onChange: (event) => setDraft({ ...draft, note: event.target.value }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid gap-1", children: [
          lt("downloadUrl"),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { type: "url", value: draft.downloadUrl, onChange: (event) => setDraft({ ...draft, downloadUrl: event.target.value }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("fieldset", { className: "grid min-w-0 gap-2 rounded-lg border border-ws-border", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("legend", { children: lt("preview") }),
          item?.preview && !removePreview && !file ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("img", { src: previewUrl(item), alt: lt("preview"), className: "h-32 max-w-full object-contain" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "grid min-w-0 gap-1", children: [
            lt("upload"),
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { className: "min-w-0", type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif", onChange: (event) => {
              setFile(event.target.files?.[0] ?? null);
              setRemovePreview(false);
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { onClick: () => {
            setFile(null);
            setRemovePreview(true);
          }, disabled: !item?.preview && !file, children: lt("removePreview") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("footer", { className: "sticky bottom-0 grid gap-2 border-t border-ws-border bg-ws-surface py-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { type: "submit", tone: "primary", disabled: busy || importing, children: lt("save") }),
          item ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(import_jsx_runtime26.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "danger", disabled: busy, onClick: () => remove(item, false), children: lt("remove") }),
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "danger", disabled: busy || !item.present, onClick: () => remove(item, true), children: lt("purge") })
          ] }) : null
        ] })
      ] })
    ] }) : null
  ] });
}
function ComicLoras({ current, baseModels = [] }) {
  const resource = useDomainResource(loraCatalogClient.list, "models");
  const [items, setItems] = (0, import_react26.useState)([]);
  const [filters, setFilters] = (0, import_react26.useState)(remembered);
  const [selection, setSelection] = (0, import_react26.useState)([]);
  const [batchKind, setBatchKind] = (0, import_react26.useState)("other");
  const [editor, setEditor] = (0, import_react26.useState)(void 0);
  const [confirmation, setConfirmation] = (0, import_react26.useState)(null);
  const [error, setError] = (0, import_react26.useState)("");
  const [busy, setBusy] = (0, import_react26.useState)(false);
  const [page, setPage] = (0, import_react26.useState)(0);
  const [lightbox, setLightbox] = (0, import_react26.useState)(null);
  const [requested, setRequested] = (0, import_react26.useState)(null);
  const [importing, setImporting] = (0, import_react26.useState)(false);
  (0, import_react26.useEffect)(() => {
    if (resource.data) setItems(resource.data);
  }, [resource.data]);
  (0, import_react26.useEffect)(() => {
    try {
      localStorage.setItem("ws:loras:filters:v1", JSON.stringify(filters));
    } catch {
    }
    setPage(0);
  }, [filters]);
  const update = (key, value) => setFilters({ ...filters, [key]: value });
  function upsert(item) {
    setItems((previous) => [...previous.filter((entry) => entry.name !== item.name), item]);
  }
  async function action(work) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function create() {
    setRequested(null);
    setEditor(null);
  }
  function download(item) {
    setRequested({ url: item.downloadUrl, version: Date.now() });
    setEditor(null);
  }
  const search = filters.query.trim().toLocaleLowerCase();
  const filtered = items.filter(
    (item) => (filters.kind === "all" || (item.kind || "other") === filters.kind) && (filters.status !== "local" || item.present) && (filters.status !== "missing" || !item.present) && (filters.status !== "noPreview" || !item.preview) && (filters.compatibility === "all" || !!current && compatible(item, current) === (filters.compatibility === "compatible")) && (!search || [item.name, item.label, item.trigger, ...item.baseModels].join(" ").toLocaleLowerCase().includes(search))
  ).sort((a, b) => {
    const order = filters.sort === "downloads" ? (a.downloads || 0) - (b.downloads || 0) : filters.sort === "updatedAt" ? (a.updatedAt || "").localeCompare(b.updatedAt || "") : filters.sort === "kind" ? (a.kind || "other").localeCompare(b.kind || "other") : (a.label || a.name).localeCompare(b.label || b.name);
    return (filters.direction === "desc" ? -order : order) || a.name.localeCompare(b.name);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 24));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * 24, (currentPage + 1) * 24);
  const selected = items.filter((item) => selection.includes(item.name));
  function toggle(name) {
    setSelection((previous) => previous.includes(name) ? previous.filter((v) => v !== name) : [...previous, name]);
  }
  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(selected, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "loras.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(Card, { title: "LoRA", children: [
    /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "mb-3 grid min-w-0 gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "flex min-w-0 gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Input, { className: "min-w-0 flex-1", "aria-label": lt("search"), placeholder: lt("search"), value: filters.query, onChange: (event) => update("query", event.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { className: "shrink-0 px-2", tone: "primary", onClick: create, children: lt("create") }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { className: "shrink-0 px-2", onClick: () => setSelection(visible.map((item) => item.name)), children: lt("batch") }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { className: "shrink-0 px-2", onClick: resource.refresh, children: lt("refresh") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "flex min-w-0 gap-2 overflow-x-auto pb-1 xl:grid xl:grid-cols-6", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("sort"), value: filters.sort, onChange: (event) => update("sort", event.target.value), children: ["name", "kind", "downloads", "updatedAt"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, children: lt(key) }, key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("sort") + " " + lt("asc"), value: filters.direction, onChange: (event) => update("direction", event.target.value), children: ["asc", "desc"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, children: lt(key) }, key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("kind"), value: filters.kind, onChange: (event) => update("kind", event.target.value), children: ["all", ...kinds].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, children: lt(key) }, key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("status"), value: filters.status, onChange: (event) => update("status", event.target.value), children: ["all", "local", "missing", "noPreview"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, children: lt(key) }, key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("compatibility"), value: filters.compatibility, onChange: (event) => update("compatibility", event.target.value), children: ["all", "compatible", "incompatible"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, disabled: key !== "all" && !current, children: lt(key) }, key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "min-w-28 flex-1 shrink-0 xl:min-w-0", "aria-label": lt("grid") + " / " + lt("list"), value: filters.view, onChange: (event) => update("view", event.target.value), children: ["grid", "list"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: key, children: lt(key) }, key)) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { className: "text-ws-dim", children: [
      lt("total"),
      " ",
      items.length,
      " \xB7 ",
      lt("onDevice"),
      " ",
      items.filter((item) => item.present).length,
      " \xB7 ",
      lt("compatible"),
      " ",
      current ? items.filter((item) => compatible(item, current)).length : "\u2014",
      " \xB7 ",
      lt("noPreview"),
      " ",
      items.filter((item) => !item.preview).length
    ] }),
    error || resource.error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PageError, { children: error || resource.error }) : null,
    !resource.data && !resource.error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PageLoading, { children: lt("loading") }) : null,
    resource.data && !items.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "grid justify-items-start gap-3 py-5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { children: lt("empty") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "primary", onClick: create, children: lt("create") })
    ] }) : null,
    items.length && !filtered.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { children: lt("noMatches") }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: cx("grid min-w-0 gap-3", filters.view === "grid" && "sm:grid-cols-2 xl:grid-cols-3"), children: visible.map((item) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("article", { className: cx("relative min-w-0 rounded-xl border border-ws-border bg-ws-surface p-3", filters.view === "list" && "flex flex-wrap items-start gap-3"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("label", { className: "mb-2 flex items-center gap-2 text-xs text-ws-dim", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("input", { type: "checkbox", "aria-label": `${lt("select")} ${item.label || item.name}`, checked: selection.includes(item.name), onChange: () => toggle(item.name) }),
        lt("select")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Thumbnail, { item, compact: filters.view === "list", open: setLightbox }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h3", { className: "mb-1 mt-2 break-words font-semibold", children: item.label || item.name }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("code", { className: "block truncate text-xs text-ws-dim", title: item.name, children: item.name }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "my-2 flex flex-wrap gap-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "rounded-full bg-ws-raised px-2 py-px text-xs text-ws-text", children: lt(item.present ? "local" : "missing") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Pill, { children: lt(!current ? "unknown" : compatible(item, current) ? "compatible" : "incompatible") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Pill, { children: lt(item.kind || "other") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { className: "my-1 break-words text-xs text-ws-dim", children: item.baseModels.join(" \xB7 ") || lt("none") }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("details", { className: "my-2 break-words text-xs text-ws-dim", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("summary", { className: "cursor-pointer", children: lt("details") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { children: [
            lt("trigger"),
            ": ",
            item.trigger || lt("none")
          ] }),
          item.strengthHint ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { children: [
            lt("strength"),
            ": ",
            item.strengthHint.model,
            " / ",
            item.strengthHint.clip
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { className: "whitespace-pre-wrap", children: item.note }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { children: [
            lt("usedBy"),
            ": ",
            item.usedBy.join(", ") || lt("none")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { children: [
            lt("downloads"),
            ": ",
            item.downloads || 0
          ] }),
          item.downloadNote ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { children: item.downloadNote }) : null,
          item.downloadUrl ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("a", { href: item.downloadUrl, target: "_blank", rel: "noreferrer", className: "text-ws-brand", children: lt("source") }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { onClick: () => setEditor(item), children: lt("edit") }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "danger", onClick: () => setConfirmation({ items: [item], purge: false }), children: lt("remove") }),
          !item.present && canImport(item.downloadUrl) ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: importing, onClick: () => download(item), children: lt("download") }) : null
        ] })
      ] })
    ] }, item.name)) }),
    filtered.length > 24 ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("nav", { "aria-label": lt("page"), className: "mt-3 flex items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: !currentPage, onClick: () => setPage(currentPage - 1), children: lt("previous") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("span", { children: [
        currentPage + 1,
        " / ",
        pages
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: currentPage + 1 >= pages, onClick: () => setPage(currentPage + 1), children: lt("next") })
    ] }) : null,
    selected.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "sticky bottom-2 z-10 mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-ws-border bg-ws-surface p-3 shadow-ws-soft", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("span", { children: [
        lt("selected"),
        " ",
        selected.length
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Select, { className: "w-auto max-w-full", "aria-label": lt("batchKind"), value: batchKind, onChange: (event) => setBatchKind(event.target.value), children: kinds.map((kind) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("option", { value: kind, children: lt(kind) }, kind)) }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: busy, onClick: () => void action(async () => {
        for (const item of selected) upsert(await loraCatalogClient.save(item.name, { kind: batchKind }));
      }), children: lt("batchKind") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "danger", disabled: busy, onClick: () => setConfirmation({ items: selected, purge: false }), children: lt("batchRemove") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { onClick: exportJson, children: lt("export") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { onClick: () => setSelection([]), children: lt("clear") })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Editor, { knownBases: [current, ...baseModels].filter(Boolean), item: null, open: editor === null, items, close: () => setEditor(void 0), upsert, remove: (item, purge) => setConfirmation({ items: [item], purge }), requested, importing, setImporting }),
    editor ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Editor, { knownBases: [current, ...baseModels].filter(Boolean), item: editor, items, close: () => setEditor(void 0), upsert, remove: (item, purge) => setConfirmation({ items: [item], purge }), requested: null, importing, setImporting }, editor.name) : null,
    confirmation ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(Modal, { title: lt("confirm"), close: () => {
      if (!busy) setConfirmation(null);
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { children: lt(confirmation.purge ? "confirmPurge" : "confirmRemove") }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("ul", { className: "max-h-60 overflow-auto break-all", children: confirmation.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("li", { children: [
        item.name,
        " (",
        item.sizeBytes ?? 0,
        " bytes)"
      ] }, item.name)) }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { disabled: busy, onClick: () => setConfirmation(null), children: lt("cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button, { tone: "danger", disabled: busy, onClick: () => void action(async () => {
          for (const item of confirmation.items) {
            await loraCatalogClient.remove(item.name, confirmation.purge);
            setItems((previous) => previous.filter((v) => v.name !== item.name));
            setSelection((previous) => previous.filter((v) => v !== item.name));
          }
          setConfirmation(null);
          setEditor(void 0);
        }), children: lt(confirmation.purge ? "purge" : "remove") })
      ] }),
      error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(PageError, { children: error }) : null
    ] }) : null,
    lightbox ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(ImageLightbox, { image: lightbox, onClose: () => setLightbox(null) }) : null
  ] });
}

// packages/ui/src/comic/comic-model-files.tsx
var import_react27 = require("react");

// packages/ui/src/shared/api/model-files-client.ts
var modelFilesClient = {
  list: async (signal) => (await request("/catalog", { signal })).items ?? [],
  action: (id, method) => mutate("models", "/catalog/" + encodeURIComponent(id) + (method === "verify" ? "/verify" : "/download"), void 0, method === "verify" ? "POST" : method)
};

// packages/ui/src/comic/comic-model-files.tsx
var import_jsx_runtime27 = require("react/jsx-runtime");
function bytesText(value) {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}
function stateText(item) {
  if (item.download?.state === "running") return { label: "\u4E0B\u8F7D\u4E2D", tone: void 0 };
  if (item.download?.state === "queued") return { label: "\u6392\u961F\u4E2D", tone: void 0 };
  if (item.download?.state === "error") return { label: "\u4E0B\u8F7D\u5931\u8D25", tone: "off" };
  if (item.status === "installed") return { label: "\u5DF2\u5B89\u88C5", tone: "on" };
  if (item.status === "partial") return { label: "\u4E0D\u5B8C\u6574", tone: "off" };
  return { label: "\u672A\u5B89\u88C5", tone: "off" };
}
var KIND_HINT = {
  checkpoint: "\u5E95\u6A21\uFF1A\u6574\u5E45\u51FA\u56FE\u7684\u4E3B\u6743\u91CD\uFF0C\u51B3\u5B9A\u753B\u98CE\u5E95\u76D8",
  clip: "\u6587\u672C/\u89C6\u89C9\u7F16\u7801\u5668\uFF1A\u628A\u4F60\u7684\u63D0\u793A\u8BCD\u7FFB\u8BD1\u6210\u6A21\u578B\u80FD\u61C2\u7684\u6761\u4EF6",
  vae: "\u89E3\u7801\u5668\uFF1A\u628A\u6F5C\u7A7A\u95F4\u8FD8\u539F\u6210\u50CF\u7D20\uFF0C\u5F71\u54CD\u8272\u5F69\u548C\u7EC6\u8282",
  lora: "\u5FAE\u8C03\uFF1A\u5728\u5E95\u6A21\u4E0A\u53E0\u52A0\u98CE\u683C\u6216\u89D2\u8272",
  upscaler: "\u653E\u5927\u6A21\u578B\uFF1A\u51FA\u56FE\u540E\u518D\u653E\u5927\u7EC6\u8282",
  controlnet: "\u63A7\u5236\u7F51\uFF1A\u7528\u7EBF\u7A3F/\u6DF1\u5EA6\u7B49\u7EA6\u675F\u6784\u56FE"
};
function kindHint(kind) {
  return KIND_HINT[kind] ?? "";
}
function ModelFiles() {
  const [error, setError] = (0, import_react27.useState)("");
  const [busy, setBusy] = (0, import_react27.useState)("");
  const [polling, setPolling] = (0, import_react27.useState)(false);
  const resource = useDomainResource(modelFilesClient.list, "models", void 0, polling ? 1e3 : 0);
  const items = resource.data ? resource.data.filter((item) => item.kind !== "lora" && item.kind !== "vae") : null;
  const running = !!resource.data?.some((item) => item.download?.state === "running" || item.download?.state === "queued");
  (0, import_react27.useEffect)(() => setPolling(running), [running]);
  const load2 = () => resource.refresh();
  async function action(item, method) {
    setBusy(item.id);
    setError("");
    try {
      await modelFilesClient.action(item.id, method);
      await load2();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(
    Card,
    {
      title: "\u6743\u91CD\u6587\u4EF6",
      actions: /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "flex items-center gap-2 normal-case tracking-normal", children: [
        items ? `${items.filter((item) => item.status === "installed").length}/${items.length} \u5DF2\u5B89\u88C5` : null,
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button, { onClick: () => void load2(), busy: busy === "__reload", children: "\u5237\u65B0" })
      ] }),
      children: [
        error || resource.error ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(PageError, { children: error || resource.error }) : null,
        items == null ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(PageLoading, { children: "\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026" }) : null,
        items && !items.length ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(PageEmpty, { action: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Link, { href: "/settings", children: "\u68C0\u67E5\u5DE5\u4F5C\u7AD9\u8DEF\u5F84" }), children: "\u8FD8\u6CA1\u6709\u6A21\u578B\u76EE\u5F55\u3002\u8BF7\u6838\u5BF9\u6839\u76EE\u5F55\u4E0E\u6A21\u578B\u76EE\u5F55\u914D\u7F6E\u3002" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "m-0 leading-relaxed text-ws-dim", children: "\u8FD9\u91CC\u53EA\u7559\u51FA\u56FE\u8981\u6309\u6587\u4EF6\u540D\u627E\u5230\u7684\u5176\u4F59\u6743\u91CD\uFF1A\u5E95\u6A21\u3001\u6587\u672C\u7F16\u7801\u5668\u3001\u8FD0\u955C\u6DF1\u5EA6\u3002LoRA \u5728\u300CLoRA\u300D\u9875\u767B\u8BB0\u4E0E\u4E0B\u8F7D\uFF0CVAE \u5728\u300CVAE\u300D\u9875\u7BA1\u7406\u3002\u5DF2\u5B89\u88C5\u7684\u6761\u76EE\u53EA\u63D0\u4F9B\u6821\u9A8C\uFF0C\u4E0D\u518D\u7ED9\u4E0B\u8F7D\u6309\u94AE\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "grid gap-3 grid-cols-1 xl:grid-cols-2", children: (items ?? []).map((item) => {
          const state = stateText(item);
          const running2 = item.download?.state === "running" || item.download?.state === "queued";
          return /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("article", { className: "flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft", children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "flex items-start justify-between gap-2", children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { className: "block text-[12.5px]", children: item.label }),
                /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("code", { className: "mt-0.5 block truncate text-ws-dim", title: item.target, children: item.target })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Pill, { state: state.tone, children: state.label })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "flex flex-wrap gap-y-1 text-ws-dim", children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { title: kindHint(item.kind), children: item.kind }),
              kindHint(item.kind) ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "text-ws-dim", children: kindHint(item.kind) }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { children: bytesText(item.bytes) }),
              item.license ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { children: item.license }) : null,
              item.required ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { children: "\u5FC5\u9700" }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { children: "\u53EF\u9009" })
            ] }),
            running2 || item.status === "partial" ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "flex flex-col gap-1", children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Progress, { label: "\u6A21\u578B\u4E0B\u8F7D\u8FDB\u5EA6", done: item.download?.bytes ?? 0, total: item.download?.total ?? 0 }),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "text-ws-dim", children: [
                bytesText(item.download?.bytes ?? item.actualBytes),
                " / ",
                bytesText(item.download?.total ?? item.bytes)
              ] })
            ] }) : null,
            item.download?.error ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "m-0 text-ws-bad", children: item.download.error }) : null,
            item.note ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "m-0 leading-relaxed text-ws-dim", children: item.note }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "mt-auto flex flex-wrap items-center gap-2 pt-1", children: [
              running2 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button, { onClick: () => void action(item, "DELETE"), busy: busy === item.id, children: "\u53D6\u6D88" }) : item.status === "installed" ? null : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
                Button,
                {
                  tone: "primary",
                  disabled: !item.urls.length,
                  onClick: () => void action(item, "POST"),
                  busy: busy === item.id,
                  title: item.urls.length ? "\u4E0B\u8F7D\u5E76\u6821\u9A8C SHA256" : "\u6CA1\u6709\u76F4\u94FE\uFF0C\u8BF7\u6309 source \u624B\u52A8\u4E0B\u8F7D",
                  children: "\u4E0B\u8F7D"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button, { disabled: item.status !== "installed", onClick: () => void action(item, "verify"), busy: busy === item.id, children: "\u6821\u9A8C" }),
              item.source ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
                "a",
                {
                  href: item.source,
                  target: "_blank",
                  rel: "noreferrer",
                  className: "text-ws-brand hover:underline",
                  children: "\u6765\u6E90"
                }
              ) : null,
              !item.urls.length ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "text-ws-dim", children: "\u9700\u624B\u52A8\u4E0B\u8F7D" }) : null
            ] })
          ] }, item.id);
        }) })
      ]
    }
  );
}

// packages/ui/src/script/script-create.tsx
var import_react28 = require("react");
var import_jsx_runtime28 = require("react/jsx-runtime");
function ScriptCreate() {
  const { navigate, refresh } = useShell();
  const draft = useFormDraft("script", "create", { name: "" });
  const { name } = draft.value;
  const setName = (name2) => draft.setValue({ name: name2 });
  const [error, setError] = (0, import_react28.useState)("");
  const [busy, setBusy] = (0, import_react28.useState)(false);
  async function create() {
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const data = await mutate("script", "/script", { action: "create", name: submitted.name }, "POST");
      draft.accepted(submitted);
      navigate(`/script/${encodeURIComponent(data.name ?? name)}`);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)(Card, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-[9px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("strong", { children: "\u5F00\u9898" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("p", { className: "text-ws-dim", children: "\u9879\u76EE\u540D\u5C31\u662F\u76EE\u5F55\u540D\uFF0C\u5EFA\u597D\u4E0D\u80FD\u6539\u3002\u5DF2\u6709\u7A3F\u4F1A\u76F4\u63A5\u6253\u5F00\u3002\u5DF2\u6709\u6F2B\u753B\u3001\u4F46\u6CA1\u6709\u8FD9\u4EFD\u7A3F\u7684\u540D\u5B57\u4E0D\u80FD\u7528\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(DraftNotice, { recovered: draft.recovered, conflict: draft.conflict }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(PageError, { children: error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("label", { children: [
        "\u9879\u76EE\u540D",
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "my_comic" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Button, { tone: "primary", type: "button", disabled: busy || !name.trim(), onClick: () => void create(), children: busy ? "\u6B63\u5728\u5EFA\u7ACB\u2026" : "\u5EFA\u7ACB\u811A\u672C" })
    ] })
  ] });
}

// packages/ui/src/script/script-index.tsx
var import_jsx_runtime29 = require("react/jsx-runtime");
function ScriptIndex() {
  const { data: scripts, error, refresh } = useDomainResource(projectListsClient.script, "script");
  return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(ListPage, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between items-baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h1", { children: "\u6F2B\u753B\u811A\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "text-ws-dim", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/", children: "\u2190 \u6982\u89C8" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "max-w-[62ch] leading-[1.55]", children: "\u5148\u786E\u8BA4\u4E3B\u9898\u3001\u5927\u7EB2\u3001\u6BCF\u9875\u5267\u60C5\u548C\u6BCF\u683C\u63D0\u793A\u8BCD\uFF0C\u518D\u4EA4\u7ED9\u6F2B\u753B\u6784\u5EFA\u51FA\u56FE\u3002\u8FD9\u91CC\u4E0D\u5199\u5BF9\u767D\uFF0C\u4E5F\u4E0D\u51FA\u56FE\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { id: "script-create", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(ScriptCreate, {}) }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(PageError, { task: "\u65E0\u6CD5\u8BFB\u53D6\u811A\u672C\u5217\u8868", onRetry: refresh, children: [
      "\u8BFB\u4E0D\u5230\u811A\u672C\u5217\u8868\uFF1A",
      error
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h2", { children: "\u7A3F" }),
    scripts == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(PageLoading, { children: "\u8BFB\u53D6\u811A\u672C\u2026" }) : null,
    scripts?.length ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3", children: scripts.map((script) => /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(Link, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface", href: `/script/${encodeURIComponent(script.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("strong", { children: script.title || script.name }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: script.handedOff ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn", children: script.handedOff ? "\u5DF2\u4EA4\u63A5" : "\u672A\u4EA4\u63A5" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("p", { className: "text-ws-dim m-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("code", { children: script.name }),
        " \xB7 ",
        script.pageCount,
        " \u9875 \xB7 ",
        script.panelCount,
        " \u683C"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "text-ws-dim", children: script.label })
    ] }, script.name)) }) : scripts ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(PageEmpty, { action: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("a", { href: "#script-create", onClick: () => document.querySelector("#script-create input")?.focus(), children: "\u586B\u5199\u9879\u76EE\u540D\u5F00\u9898" }), children: "\u8FD8\u6CA1\u6709\u811A\u672C\uFF0C\u5148\u586B\u5199\u9879\u76EE\u540D\u3002" }) : null
  ] });
}

// packages/ui/src/script/script-view.tsx
var import_react30 = require("react");

// packages/ui/src/shared/api/script-editor-client.ts
var scriptEditorClient = {
  async send(name, action, draft, step) {
    const result = await mutate(
      "script",
      `/script/${encodeURIComponent(name)}`,
      { action, step, draft },
      "POST",
      name
    );
    if (result.handedOff) invalidate("comic", name);
    return result;
  }
};

// packages/ui/src/script/script-editor.tsx
var import_react29 = require("react");

// packages/core/src/script/logic.ts
var STEPS = ["theme", "outline", "plot", "prompts"];
var STEP_NAME = {
  theme: "\u4E3B\u9898",
  outline: "\u5927\u7EB2",
  plot: "\u6BCF\u9875\u5267\u60C5",
  prompts: "\u6BCF\u683C\u63D0\u793A\u8BCD"
};
function stepName(step) {
  return STEP_NAME[step];
}
function previousStep(step) {
  const index = STEPS.indexOf(step);
  return index <= 0 ? null : STEPS[index - 1];
}
function blankConfirmed() {
  return { theme: false, outline: false, plot: false, prompts: false };
}
function panelCount(pages) {
  return pages.reduce((sum, page) => sum + page.panels.length, 0);
}
function changed(left, right) {
  return left.trim() !== right.trim();
}
function nextConfirmed(prev, next) {
  const themeChanged = changed(prev.theme, next.theme) || prev.styleTag !== next.styleTag || prev.negativeTag !== next.negativeTag || prev.characterTags.join("\0") !== next.characterTags.join("\0");
  if (themeChanged) return blankConfirmed();
  const outlineChanged = changed(prev.title, next.title) || prev.pages.length !== next.pages.length || prev.pages.some((page, index) => {
    const other = next.pages[index];
    return changed(page.beat, other.beat) || page.panels.length !== other.panels.length || page.panels.some((panel, panelIndex) => panel.id !== other.panels[panelIndex].id);
  });
  if (outlineChanged) return { ...prev.confirmed, outline: false, plot: false, prompts: false };
  const plotChanged = prev.pages.some((page, index) => changed(page.plot, next.pages[index].plot));
  if (plotChanged) return { ...prev.confirmed, plot: false, prompts: false };
  const sceneChanged = prev.pages.some(
    (page, index) => page.panels.some((panel, panelIndex) => changed(panel.scene, next.pages[index].panels[panelIndex].scene))
  );
  if (sceneChanged) return { ...prev.confirmed, prompts: false };
  return { ...prev.confirmed };
}

// packages/ui/src/script/script-editor.tsx
var import_jsx_runtime30 = require("react/jsx-runtime");
function clone(script) {
  return structuredClone(script);
}
function ScriptEditor({ name, initial, initialHandedOff, options }) {
  const recoveryKey = draftKey("script", name);
  const recovered = (0, import_react29.useRef)(readDraft(recoveryKey, initial, (value) => Boolean(value && typeof value === "object" && Array.isArray(value.pages) && typeof value.theme === "string")));
  const [pageIndex, setPageIndex] = (0, import_react29.useState)(0);
  const [draft, setDraft] = (0, import_react29.useState)(recovered.current.value);
  const latestDraft = (0, import_react29.useRef)(draft);
  latestDraft.current = draft;
  const foreignWrite = (0, import_react29.useRef)(false);
  const [foreignDraft, setForeignDraft] = (0, import_react29.useState)(false);
  const [saved, setSaved] = (0, import_react29.useState)(initial);
  const [handedOff, setHandedOff] = (0, import_react29.useState)(initialHandedOff);
  const [error, setError] = (0, import_react29.useState)("");
  const [notice, setNotice] = (0, import_react29.useState)("");
  const [busy, setBusy] = (0, import_react29.useState)(null);
  const [tab, setTab] = (0, import_react29.useState)("theme");
  const tabRefs = (0, import_react29.useRef)({});
  const flags = nextConfirmed(saved, draft);
  const dirty = JSON.stringify({ ...draft, confirmed: saved.confirmed }) !== JSON.stringify(saved);
  useDraftPersistence(
    recoveryKey,
    draft,
    dirty,
    initial,
    !recovered.current.conflict,
    () => {
      foreignWrite.current = true;
      setForeignDraft(true);
    }
  );
  const total = panelCount(draft.pages);
  function patchPage(index, page) {
    setDraft((prev) => ({ ...prev, pages: prev.pages.map((item, i) => i === index ? page : item) }));
  }
  function setCount(index, count) {
    const page = draft.pages[index];
    if (!page || page.panels.length === count) return;
    const panels = count === 1 ? page.panels.slice(0, 1) : [...page.panels, { id: "", scene: "" }];
    patchPage(index, { ...page, panels });
  }
  function addPage() {
    const room = 64 - total;
    if (room < 1) return;
    const panels = Array.from({ length: Math.min(2, room) }, () => ({ id: "", scene: "" }));
    setDraft((prev) => ({ ...prev, pages: [...prev.pages, { beat: "", plot: "", panels }] }));
  }
  function removePage(index) {
    setDraft((prev) => ({ ...prev, pages: prev.pages.filter((_, i) => i !== index) }));
  }
  function movePage(index, dir) {
    setDraft((prev) => {
      const next = index + dir;
      if (next < 0 || next >= prev.pages.length) return prev;
      const pages = [...prev.pages];
      const [item] = pages.splice(index, 1);
      pages.splice(next, 0, item);
      return { ...prev, pages };
    });
  }
  function toggleCharacter(tag) {
    setDraft((prev) => ({
      ...prev,
      characterTags: prev.characterTags.includes(tag) ? prev.characterTags.filter((item) => item !== tag) : [...prev.characterTags, tag]
    }));
  }
  async function send(action, step) {
    setBusy(action === "save" ? "save" : step ?? null);
    setError("");
    setNotice("");
    try {
      const data = await scriptEditorClient.send(name, action, draft, step);
      if (data.script) {
        const next = clone(data.script);
        if (latestDraft.current === draft) setDraft(next);
        setSaved(next);
      }
      if (typeof data.handedOff === "boolean") setHandedOff(data.handedOff);
      if (!foreignWrite.current && latestDraft.current === draft) clearDraft(recoveryKey);
      setNotice(action === "save" ? "\u5DF2\u4FDD\u5B58" : step === "prompts" ? "\u5DF2\u4EA4\u63A5\u7ED9\u6F2B\u753B\u6784\u5EFA" : `\u5DF2\u786E\u8BA4${stepName(step)}`);
      if (action === "confirm" && step && step !== "prompts") {
        const order = ["theme", "outline", "plot", "prompts"];
        const next = order[order.indexOf(step) + 1];
        if (next) setTab(next);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }
  const last = draft.pages.length - 1;
  const steps = ["theme", "outline", "plot", "prompts"];
  function onTabKeyDown(event) {
    const index = steps.indexOf(tab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % steps.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + steps.length) % steps.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = steps.length - 1;
    else return;
    event.preventDefault();
    const key = steps[next];
    setTab(key);
    tabRefs.current[key]?.focus();
  }
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex min-h-0 flex-1 flex-col gap-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "flex flex-wrap items-center gap-2 gap-y-2", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("code", { children: name }),
      dirty ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn", children: "\u672A\u4FDD\u5B58" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: handedOff ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim", children: handedOff ? "\u5DF2\u4EA4\u63A5" : "\u672A\u4EA4\u63A5" }),
      handedOff ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Link, { href: `/comic/${encodeURIComponent(name)}`, children: "\u5230\u6F2B\u753B\u6784\u5EFA\u91CC\u51FA\u56FE" }) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(DraftNotice, { recovered: recovered.current.recovered, conflict: foreignDraft || recovered.current.conflict }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(ErrorLines, { message: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "flash", role: "status", children: notice }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex min-h-0 flex-1 flex-col rounded-xl border border-ws-border bg-ws-surface p-3.5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "flex-none border-b border-ws-border/55 pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "tabs ws-tabbar", role: "tablist", "aria-label": "\u6F2B\u753B\u811A\u672C\u7684\u56DB\u6B65", onKeyDown: onTabKeyDown, children: steps.map((step) => /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
        "button",
        {
          type: "button",
          role: "tab",
          id: `script-tab-${step}`,
          "aria-selected": tab === step,
          "aria-controls": `script-panel-${step}`,
          tabIndex: tab === step ? 0 : -1,
          className: tab === step ? "ws-tab is-active inline-flex min-h-[44px] items-center gap-2" : "ws-tab inline-flex min-h-[44px] items-center gap-2",
          onClick: () => setTab(step),
          ref: (el) => {
            tabRefs.current[step] = el;
          },
          children: [
            stepName(step),
            /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: flags[step] ? "text-[12px] font-normal text-ws-ok" : "text-[12px] font-normal text-ws-warn", children: flags[step] ? "\u5DF2\u786E\u8BA4" : "\u5F85\u786E\u8BA4" })
          ]
        },
        step
      )) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-dim", children: tab === "theme" ? "\u8BBE\u5B9A\u4E3B\u9898\u3001\u89D2\u8272\u4E0E\u753B\u98CE\u3002" : tab === "outline" ? "\u8BBE\u7F6E\u6BCF\u9875\u63D0\u8981\u548C\u683C\u6570\u3002" : tab === "plot" ? "\u6269\u5199\u6BCF\u9875\u5267\u60C5\uFF0C\u4E0D\u8FDB\u5165\u753B\u9762\u63CF\u8FF0\u3002" : "\u586B\u5199\u6BCF\u683C\u753B\u9762\u63D0\u793A\u8BCD\uFF0C\u786E\u8BA4\u540E\u4EA4\u63A5\u6F2B\u753B\u6784\u5EFA\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-wrap justify-start gap-2 pt-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", disabled: busy !== null || !dirty, onClick: () => void send("save"), children: busy === "save" ? "\u6B63\u5728\u4FDD\u5B58\u2026" : "\u4FDD\u5B58" }),
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Confirm, { busy, step: tab, flags, handedOff, onConfirm: (step) => void send("confirm", step) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex min-h-0 flex-1 gap-4", children: [
        tab !== "theme" ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("nav", { "aria-label": "\u811A\u672C\u9875\u7801", className: "flex w-24 shrink-0 flex-col gap-1 overflow-y-auto border-r border-ws-border pr-2 pt-3", onKeyDown: (event) => {
          const current = Math.min(pageIndex, last);
          const next = event.key === "ArrowDown" ? Math.min(current + 1, last) : event.key === "ArrowUp" ? Math.max(current - 1, 0) : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
          if (next < 0) return;
          event.preventDefault();
          setPageIndex(next);
          event.currentTarget.querySelectorAll("button")[next]?.focus();
        }, children: draft.pages.map((_, index) => /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("button", { type: "button", "aria-current": index === Math.min(pageIndex, last) ? "page" : void 0, className: index === Math.min(pageIndex, last) ? "min-h-11 shrink-0 rounded-md bg-ws-raised px-2 py-2 text-left font-semibold text-ws-brand" : "min-h-11 shrink-0 rounded-md px-2 py-2 text-left text-ws-dim hover:bg-ws-raised", onClick: () => setPageIndex(index), children: [
          "\u7B2C ",
          index + 1,
          " \u9875"
        ] }, index)) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "min-h-0 min-w-0 flex-1 overflow-y-auto pt-3", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
            "section",
            {
              className: "grid gap-3.5",
              role: "tabpanel",
              id: "script-panel-theme",
              "aria-labelledby": "script-tab-theme",
              style: { display: tab === "theme" ? void 0 : "none" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                  "\u4E3B\u9898\uFF08\u4E2D\u6587\uFF0C\u4E0D\u8FDB\u63D0\u793A\u8BCD\uFF09",
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("textarea", { value: draft.theme, onChange: (e) => setDraft((prev) => ({ ...prev, theme: e.target.value })) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "text-[11.5px] text-ws-dim", children: "\u89D2\u8272\uFF0C\u6309\u52FE\u9009\u987A\u5E8F" }),
                  draft.characterTags.length ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "text-ws-dim text-[12px]", children: [
                    "\u5F53\u524D\u987A\u5E8F\uFF1A",
                    draft.characterTags.join("\uFF0C")
                  ] }) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-dim", children: "\u8FD8\u6CA1\u9009\u3002\u81F3\u5C11\u4E00\u540D\u3002\u53D6\u6D88\u518D\u52FE\u53EF\u4EE5\u6539\u987A\u5E8F\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("ul", { className: "m-0 grid list-none gap-2 p-0", children: options.characters.map((character) => {
                    const order = draft.characterTags.indexOf(character.tag);
                    return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { className: "flex items-start gap-2", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
                        "input",
                        {
                          type: "checkbox",
                          checked: order >= 0,
                          onChange: () => toggleCharacter(character.tag)
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "flex-none basis-5 font-semibold leading-[1.4] tabular-nums text-ws-brand", "aria-hidden": "true", children: order >= 0 ? order + 1 : "" }),
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("span", { children: [
                        character.tag,
                        order >= 0 ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("span", { className: "sr-only", children: [
                          "\uFF0C\u987A\u5E8F ",
                          order + 1
                        ] }) : null,
                        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "mt-0.5 block text-[12px] font-normal leading-[1.45] text-ws-dim", children: character.text })
                      ] })
                    ] }) }, character.tag);
                  }) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid grid-cols-1 gap-2 sm:grid-cols-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                    "\u753B\u98CE",
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("select", { value: draft.styleTag, onChange: (e) => setDraft((prev) => ({ ...prev, styleTag: e.target.value })), children: [
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: "", children: "\u9009\u62E9\u753B\u98CE" }),
                      options.styles.map((style) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: style, children: style }, style))
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                    "\u8D1F\u5411",
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
                      "select",
                      {
                        value: draft.negativeTag,
                        onChange: (e) => setDraft((prev) => ({ ...prev, negativeTag: e.target.value })),
                        children: options.negatives.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: tag, children: tag }, tag))
                      }
                    )
                  ] })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
            "section",
            {
              className: "grid gap-3.5",
              role: "tabpanel",
              id: "script-panel-outline",
              "aria-labelledby": "script-tab-outline",
              style: { display: tab === "outline" ? void 0 : "none" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "text-ws-dim", children: [
                  "\u6BCF\u9875 1 \u683C\u6216 2 \u683C\uFF0C\u9ED8\u8BA4 2\u3002\u6392\u8FDB\u9875\u7684\u683C\u73B0\u5728\u662F ",
                  total,
                  "\uFF0C\u6700\u591A 64\u3002",
                  handedOff ? " \u5DF2\u7ECF\u4EA4\u63A5\uFF0C\u53EA\u80FD\u5728\u672B\u5C3E\u52A0\u51CF\u9875\uFF0C\u6216\u6539\u6700\u540E\u4E00\u9875\u7684\u683C\u6570\u3002" : " \u8FD8\u6CA1\u4EA4\u63A5\uFF0C\u9875\u53EF\u4EE5\u8C03\u6362\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                  "\u6807\u9898",
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("input", { value: draft.title, onChange: (e) => setDraft((prev) => ({ ...prev, title: e.target.value })) })
                ] }),
                draft.pages.map((page, index) => {
                  const lockedCount = handedOff && index !== last;
                  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid gap-2 border-t border-ws-border/55 pt-3.5", style: { display: index === Math.min(pageIndex, last) ? void 0 : "none" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-2", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "m-0 text-[15px] font-semibold", children: [
                        "\u7B2C ",
                        index + 1,
                        " \u9875"
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { className: "flex w-auto flex-row items-center gap-2", children: [
                        "\u683C\u6570",
                        /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
                          "select",
                          {
                            value: page.panels.length,
                            disabled: lockedCount,
                            onChange: (e) => setCount(index, Number(e.target.value)),
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: 1, children: "1" }),
                              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: 2, children: "2" })
                            ]
                          }
                        )
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                      "\u4E00\u53E5\u63D0\u8981",
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("input", { value: page.beat, onChange: (e) => patchPage(index, { ...page, beat: e.target.value }) })
                    ] }),
                    !handedOff || index === last ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
                      handedOff ? null : /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(import_jsx_runtime30.Fragment, { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", disabled: index === 0, onClick: () => movePage(index, -1), children: "\u4E0A\u79FB" }),
                        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", disabled: index === last, onClick: () => movePage(index, 1), children: "\u4E0B\u79FB" })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", disabled: draft.pages.length === 1, onClick: () => removePage(index), children: "\u53BB\u6389\u8FD9\u9875" })
                    ] }) : null
                  ] }, `page-${index}`);
                }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", disabled: total >= 64, onClick: addPage, children: "\u5728\u672B\u5C3E\u52A0\u4E00\u9875" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
            "section",
            {
              className: "grid gap-3.5",
              role: "tabpanel",
              id: "script-panel-plot",
              "aria-labelledby": "script-tab-plot",
              style: { display: tab === "plot" ? void 0 : "none" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-dim", children: "\u6269\u5199\u4E0A\u9762\u7684\u63D0\u8981\u3002\u8FD9\u6BB5\u4E0D\u8FDB\u753B\u9762\u63CF\u8FF0\uFF0C\u4E5F\u4E0D\u5370\u5728\u9875\u7709\u4E0A\u3002" }),
                draft.pages.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid gap-2 border-t border-ws-border/55 pt-3.5", style: { display: index === Math.min(pageIndex, last) ? void 0 : "none" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "m-0 text-[15px] font-semibold", children: [
                    "\u7B2C ",
                    index + 1,
                    " \u9875"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-dim m-0 max-w-[65ch] leading-[1.55]", children: page.beat.trim() || "\u8FD8\u6CA1\u6709\u63D0\u8981" }),
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                    "\u5267\u60C5",
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("textarea", { value: page.plot, onChange: (e) => patchPage(index, { ...page, plot: e.target.value }) })
                  ] })
                ] }, `plot-${index}`))
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
            "section",
            {
              className: "grid gap-3.5",
              role: "tabpanel",
              id: "script-panel-prompts",
              "aria-labelledby": "script-tab-prompts",
              style: { display: tab === "prompts" ? void 0 : "none" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-dim", children: "\u82F1\u6587\u77ED\u53E5\uFF0C\u4E00\u683C\u4E00\u4E2A\u955C\u5934\u3002\u8FD9\u4E00\u683C\u8C01\u51FA\u573A\uFF0C\u5199\u5728\u8FD9\u53E5\u8BDD\u91CC\u3002" }),
                draft.pages.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid gap-3 border-t border-ws-border/55 pt-3.5", style: { display: index === Math.min(pageIndex, last) ? void 0 : "none" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid content-start gap-1.5", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "m-0 text-[15px] font-semibold", children: [
                      "\u7B2C ",
                      index + 1,
                      " \u9875"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "m-0 max-w-[65ch] leading-[1.55]", children: page.plot.trim() || "\u8FD9\u4E00\u9875\u8FD8\u6CA1\u6709\u5267\u60C5\u3002" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "grid gap-2", children: page.panels.map((panel, panelIndex) => /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("label", { children: [
                    panel.id || "\u65B0\u683C",
                    " \u7684\u753B\u9762",
                    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
                      "textarea",
                      {
                        value: panel.scene,
                        placeholder: "\u82F1\u6587\u77ED\u53E5\uFF0C\u4E00\u683C\u4E00\u4E2A\u955C\u5934",
                        onChange: (e) => {
                          const panels = page.panels.map(
                            (item, i) => i === panelIndex ? { ...item, scene: e.target.value } : item
                          );
                          patchPage(index, { ...page, panels });
                        }
                      }
                    )
                  ] }, `${panel.id || "new"}-${panelIndex}`)) })
                ] }, `scene-${index}`))
              ]
            }
          )
        ] }) })
      ] })
    ] })
  ] });
}
function Confirm({
  busy,
  step,
  flags,
  handedOff,
  onConfirm
}) {
  const prior = previousStep(step);
  const blocked = prior ? !flags[prior] : false;
  const label = step === "prompts" ? handedOff ? "\u518D\u6B21\u786E\u8BA4\u5E76\u4EA4\u63A5" : "\u786E\u8BA4\u63D0\u793A\u8BCD\u5E76\u4EA4\u63A5" : `\u786E\u8BA4${stepName(step)}`;
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { tone: "primary", disabled: busy !== null || blocked, onClick: () => onConfirm(step), children: busy === step ? "\u6B63\u5728\u786E\u8BA4\u2026" : blocked && prior ? `\u5148\u786E\u8BA4${stepName(prior)}` : label });
}
function ErrorLines({ message }) {
  const lines = message.split("\n").filter(Boolean);
  if (lines.length < 2) return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "text-ws-bad", role: "alert", children: message });
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("ul", { className: "text-ws-bad", role: "alert", children: lines.map((line, index) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("li", { children: line }, `${index}-${line}`)) });
}

// packages/ui/src/script/script-view.tsx
var import_jsx_runtime31 = require("react/jsx-runtime");

// packages/ui/src/shared/api/dub-client.ts
var dubLibraryClient = {
  list: (signal) => request("/dub", { signal }),
  register: (speaker) => mutate("dub", "/dub", speaker, "POST"),
  remove: (id) => mutate("dub", "/dub", { id }, "DELETE")
};

// packages/ui/src/dub/dub-index.tsx
var import_react32 = require("react");

// packages/ui/src/dub/dub-library.tsx
var import_react31 = require("react");
var import_jsx_runtime32 = require("react/jsx-runtime");
function DubLibrary({ speakers, weights, refMissing }) {
  const [list, setList] = (0, import_react31.useState)(speakers);
  (0, import_react31.useEffect)(() => setList(speakers), [speakers]);
  const draft = useFormDraft("dub", "speaker-register", { id: "", name: "", gpt: weights.gpt[0]?.file ?? "", sovits: "" });
  const { id, name, gpt, sovits } = draft.value;
  const setId = (id2) => draft.setValue((value) => ({ ...value, id: id2 }));
  const setName = (name2) => draft.setValue((value) => ({ ...value, name: name2 }));
  const setGpt = (gpt2) => draft.setValue((value) => ({ ...value, gpt: gpt2 }));
  const setSovits = (sovits2) => draft.setValue((value) => ({ ...value, sovits: sovits2 }));
  const [error, setError] = (0, import_react31.useState)("");
  const [busy, setBusy] = (0, import_react31.useState)(false);
  const [pendingDelete, setPendingDelete] = (0, import_react31.useState)("");
  const gptVersion = weights.gpt.find((item) => item.file === gpt)?.version ?? "";
  const sovitsChoices = (0, import_react31.useMemo)(
    () => weights.sovits.filter((item) => !gptVersion || item.version === gptVersion),
    [weights.sovits, gptVersion]
  );
  async function addSpeaker(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const body = await dubLibraryClient.register(submitted);
      setList(body.speakers);
      if (draft.accepted(submitted)) draft.setValue({ ...submitted, id: "", name: "" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(speakerId) {
    setBusy(true);
    setError("");
    try {
      const body = await dubLibraryClient.remove(speakerId);
      setList(body.speakers);
      setPendingDelete("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("section", { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(DraftNotice, { recovered: draft.recovered, conflict: draft.conflict }),
    /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("strong", { children: "\u89D2\u8272\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("span", { className: "text-ws-dim", children: "\u5168\u5C40\u3002\u4E00\u4E2A\u4EBA\u662F\u4E00\u5BF9\u5DF2\u7ECF\u8BAD\u597D\u7684\u6743\u91CD\u3002" })
    ] }),
    refMissing.length ? /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("p", { className: "text-ws-bad", children: [
      "\u8FD8\u4E0D\u80FD\u5F00\u58F0\uFF1A",
      refMissing.join("\uFF1B"),
      "\u3002\u628A\u56FA\u5B9A\u53C2\u8003\u97F3\u5199\u8FDB",
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("code", { children: "tools/GPT-SoVITS/GPT_SoVITS/configs/tts_infer.yaml" }),
      " \u7684 custom \u6BB5\u3002"
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "text-ws-dim", children: "\u63A8\u7406\u914D\u7F6E\u91CC\u7684\u56FA\u5B9A\u53C2\u8003\u97F3\u5DF2\u5C31\u7EEA\u3002\u754C\u9762\u4E0D\u7BA1\u7406 wav\u3002" }),
    !weights.gpt.length || !weights.sovits.length ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "text-ws-dim", children: "\u6743\u91CD\u76EE\u5F55\u662F\u7A7A\u7684\u3002\u5148\u5728 GPT-SoVITS \u539F\u6765\u7684 WebUI \u91CC\u8BAD\u7EC3\uFF0C\u8BAD\u5B8C\u518D\u56DE\u5230\u8FD9\u91CC\u767B\u8BB0\u3002" }) : null,
    Object.keys(list).length ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("ul", { className: "m-0 list-none p-0 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3", children: Object.entries(list).map(([speakerId, speaker]) => /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)(
      "li",
      {
        className: "flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("span", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("strong", { className: "block truncate text-[12.5px]", children: speaker.name }),
            /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("code", { className: "mt-0.5 block truncate text-ws-dim", title: speakerId, children: speakerId })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
            "button",
            {
              type: "button",
              disabled: busy,
              "aria-label": pendingDelete === speakerId ? `\u786E\u8BA4\u5220\u9664${speaker.name}` : `\u5220\u9664${speaker.name}`,
              onClick: () => {
                if (pendingDelete !== speakerId) {
                  setPendingDelete(speakerId);
                  return;
                }
                void remove(speakerId);
              },
              children: pendingDelete === speakerId ? "\u786E\u8BA4\u5220\u9664" : "\u5220\u9664"
            }
          )
        ]
      },
      speakerId
    )) }) : /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "text-ws-dim", children: "\u8FD8\u6CA1\u6709\u8BF4\u8BDD\u4EBA\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("details", { className: "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("summary", { className: "cursor-pointer text-ws-brand hover:underline", children: "\u767B\u8BB0\u65B0\u7684\u8BF4\u8BDD\u4EBA" }),
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("form", { className: "grid gap-2", onSubmit: addSpeaker, children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("label", { children: [
            "id",
            /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("input", { value: id, onChange: (event) => setId(event.target.value), placeholder: "ume", required: true })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("label", { children: [
            "\u663E\u793A\u540D",
            /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("input", { value: name, onChange: (event) => setName(event.target.value), placeholder: "\u4F51\u82BD", required: true })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("label", { children: [
          "GPT \u6743\u91CD",
          /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("select", { value: gpt, onChange: (event) => setGpt(event.target.value), required: true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("option", { value: "", children: "\u9009\u62E9" }),
            weights.gpt.map((item) => /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("option", { value: item.file, children: item.label }, item.file))
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("label", { children: [
          "SoVITS \u6743\u91CD",
          /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("select", { value: sovits, onChange: (event) => setSovits(event.target.value), required: true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("option", { value: "", children: [
              "\u9009\u62E9",
              gptVersion ? `\uFF08${gptVersion}\uFF09` : ""
            ] }),
            sovitsChoices.map((item) => /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("option", { value: item.file, children: item.label }, item.file))
          ] })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(PageError, { children: error }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("button", { className: "btn-strong", type: "submit", disabled: busy || !weights.gpt.length || !weights.sovits.length, children: "\u767B\u8BB0\u8BF4\u8BDD\u4EBA" }) })
      ] })
    ] })
  ] });
}

// packages/ui/src/dub/dub-index.tsx
var import_jsx_runtime33 = require("react/jsx-runtime");
function DubIndex() {
  const [tab, setTab] = (0, import_react32.useState)("comic");
  const { data, error, refresh } = useDomainResource(dubLibraryClient.list, "dub");
  return /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(ListPage, { className: "desk", children: [
    /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between items-baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("h1", { children: "\u6709\u58F0\u6F2B\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("span", { className: "text-ws-dim", children: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Link, { href: "/", children: "\u2190 \u6982\u89C8" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("p", { className: "max-w-[62ch] leading-[1.55]", children: "\u9009\u4E00\u90E8\u5DF2\u7ECF\u51FA\u597D\u7684\u6F2B\u753B\uFF0C\u7ED9\u6BCF\u6761\u6C14\u6CE1\u6307\u5B9A\u8BF4\u8BDD\u4EBA\uFF0C\u518D\u5BFC\u51FA 1080\xD71920 \u7684\u7AD6\u5C4F\u89C6\u9891\u3002\u53F0\u8BCD\u4ECD\u5728\u6F2B\u753B\u9879\u76EE\u91CC\u6539\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(PageError, { task: "\u65E0\u6CD5\u8BFB\u53D6\u6709\u58F0\u6F2B\u753B", onRetry: refresh, children: [
      "\u8BFB\u4E0D\u5230\u6709\u58F0\u6F2B\u753B\uFF1A",
      error
    ] }) : null,
    data == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(PageLoading, { children: "\u8BFB\u53D6\u6709\u58F0\u6F2B\u753B\u2026" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Tabs, { label: "\u6709\u58F0\u6F2B\u753B\u5206\u533A", value: tab, onChange: setTab, items: [{ key: "comic", label: "\u6F2B\u753B\u5217\u8868" }, { key: "library", label: "\u89D2\u8272\u5E93" }] }),
    /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("div", { hidden: tab !== "comic", children: data?.projects.length ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3", children: data.projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(Link, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface", href: `/dub/${encodeURIComponent(project.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("strong", { children: project.title }),
        /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-dim", children: [
          project.generated,
          "/",
          project.panelCount,
          " \u683C"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("p", { className: "text-ws-dim m-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("code", { children: project.name }),
        " \xB7 ",
        project.pageCount,
        " \u9875"
      ] })
    ] }, project.name)) }) : data ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u6F2B\u753B\u9879\u76EE", action: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Link, { href: "/comic", children: "\u6253\u5F00\u6F2B\u753B\u6784\u5EFA" }), children: "\u5148\u521B\u5EFA\u6F2B\u753B\u5E76\u751F\u6210\u5206\u683C\uFF0C\u518D\u6765\u914D\u97F3\u3002" }) : null }),
    data && tab === "library" ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(DubLibrary, { speakers: data.speakers, weights: data.weights, refMissing: data.summary.refMissing }) : null
  ] });
}

// packages/ui/src/dub/dub-view.tsx
var import_react38 = require("react");

// packages/ui/src/shared/tasks/task-center.tsx
var import_react33 = require("react");

// packages/ui/src/shared/tasks/task-presentation.ts
function taskStatus(raw) {
  return ["queued", "running", "cancelling", "succeeded", "failed", "cancelled"].includes(raw) ? raw : "unknown";
}
function presentJob(job) {
  const domain = job.type === "animate" ? "animate" : "single";
  const files = [.../* @__PURE__ */ new Set([...job.output?.files ?? [], ...job.output?.file ? [job.output.file] : []])];
  return {
    id: job.id,
    domain,
    title: job.type,
    status: taskStatus(job.status),
    rawStatus: job.status,
    href: domain === "single" ? "/jobs" : typeof job.input?.project === "string" ? `/animate/${encodeURIComponent(job.input.project)}` : "/animate",
    error: job.error,
    artifacts: files.map((file) => ({ label: file, url: api(`/media?job=${encodeURIComponent(job.id)}&kind=output&name=${encodeURIComponent(file)}`) }))
  };
}
function presentComic(job) {
  const [project, run] = job.project.split(" / ");
  const href = `/comic/${encodeURIComponent(project)}${run ? "?run=" + encodeURIComponent(run) : ""}`;
  return {
    id: job.id,
    domain: "comic",
    title: `${job.project}: ${job.action}`,
    status: taskStatus(job.status),
    rawStatus: job.status,
    phase: job.events.at(-1)?.phase,
    progress: job.progress,
    error: job.error,
    href,
    cancel: job.status === "running" ? () => comicClient.cancel(job.id) : void 0,
    artifacts: []
  };
}
function presentDub(job) {
  return {
    id: job.id,
    domain: "dub",
    title: `${job.project}: ${job.kind}`,
    status: taskStatus(job.status),
    rawStatus: job.status,
    phase: job.logs.at(-1),
    error: job.error,
    href: `/dub/${encodeURIComponent(job.project)}`,
    artifacts: []
  };
}
function presentCloud(job) {
  return {
    id: job.id,
    domain: "cloud",
    title: "Cloud generation",
    status: taskStatus(job.status),
    rawStatus: job.status,
    phase: job.phase,
    error: job.error ?? void 0,
    href: "/cloud",
    artifacts: job.videoUrl ? [{ label: "Video", url: api(job.videoUrl) }] : []
  };
}

// packages/ui/src/shared/tasks/task-center.tsx
var import_jsx_runtime34 = require("react/jsx-runtime");
var published = /* @__PURE__ */ new Map();
var snapshot = [];
var listeners = /* @__PURE__ */ new Set();
function usePresentedTask(task) {
  const serialized = JSON.stringify(task);
  (0, import_react33.useEffect)(() => {
    if (!task) return;
    published.set(`${task.domain}:${task.id}`, task);
    snapshot = [...published.values()].slice(-100);
    for (const listener of listeners) listener();
  }, [serialized]);
}
function TaskCenter({ jobs, onPoll }) {
  const [open, setOpen] = (0, import_react33.useState)(false);
  const [remote, setRemote] = (0, import_react33.useState)([]);
  const [unavailable, setUnavailable] = (0, import_react33.useState)("");
  const local = (0, import_react33.useSyncExternalStore)((fn) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, () => snapshot, () => snapshot);
  (0, import_react33.useEffect)(() => {
    const controller = new AbortController();
    let timer;
    const pull = async () => {
      const results = await Promise.allSettled([
        request("/comic/jobs", { signal: controller.signal }),
        request("/cloud/jobs", { signal: controller.signal }),
        request("/jobs?limit=100", { signal: controller.signal })
      ]);
      if (controller.signal.aborted) return;
      const tasks = [];
      if (results[0].status === "fulfilled") tasks.push(...results[0].value.jobs.map(presentComic));
      if (results[1].status === "fulfilled") tasks.push(...results[1].value.jobs.filter((j) => Boolean(j)).map(presentCloud));
      if (results[2].status === "fulfilled") tasks.push(...results[2].value.jobs.map(presentJob));
      const dubResults = await Promise.allSettled([...published.values()].filter((task) => task.domain === "dub" && ["queued", "running", "cancelling", "unknown"].includes(task.status)).map(async (task) => {
        const body = await request(`/dub/jobs/${encodeURIComponent(task.id)}`, { signal: controller.signal });
        if (!body.job) throw new Error("\u914D\u97F3\u4EFB\u52A1\u72B6\u6001\u4E0D\u53EF\u8BFB");
        return presentDub(body.job);
      }));
      if (controller.signal.aborted) return;
      for (const result of dubResults) if (result.status === "fulfilled") {
        const task = result.value;
        published.set(`${task.domain}:${task.id}`, task);
        tasks.push(task);
      }
      if (dubResults.some((result) => result.status === "fulfilled")) {
        snapshot = [...published.values()].slice(-100);
        for (const listener of listeners) listener();
      }
      setRemote((previous) => [...new Map([...previous, ...tasks].map((task) => [`${task.domain}:${task.id}`, task])).values()]);
      setUnavailable([...results, ...dubResults].some((r) => r.status === "rejected") ? "\u90E8\u5206\u4EFB\u52A1\u6765\u6E90\u8BFB\u53D6\u5931\u8D25\uFF0C\u6B63\u5728\u81EA\u52A8\u91CD\u8BD5\uFF1B\u8BF7\u56DE\u539F\u9875\u9762\u68C0\u67E5\u3002" : "");
      timer = setTimeout(() => {
        void onPoll?.();
        void pull();
      }, 3e3);
    };
    void pull();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [onPoll]);
  const all = [...new Map([...(jobs?.jobs ?? []).map(presentJob), ...remote, ...local].map((task) => [`${task.domain}:${task.id}`, task])).values()];
  const visible = all.filter((t2) => ["queued", "running", "cancelling", "unknown"].includes(t2.status));
  const running = visible.filter((t2) => t2.status !== "unknown").length;
  const unknown = visible.length - running;
  const domains = { single: "\u5355\u6B21\u751F\u6210", comic: "\u6F2B\u753B", dub: "\u914D\u97F3", animate: "\u52A8\u753B", cloud: "\u4E91\u7AEF" };
  return /* @__PURE__ */ (0, import_jsx_runtime34.jsxs)("div", { className: "border-b border-ws-border px-4 py-1 text-[12px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime34.jsxs)(Button, { "aria-expanded": open, onClick: () => setOpen(!open), children: [
      "\u8FD0\u884C\u4E2D ",
      running,
      unknown ? ` \xB7 \u5F85\u6838\u5B9E ${unknown}` : ""
    ] }),
    open ? /* @__PURE__ */ (0, import_jsx_runtime34.jsxs)("div", { className: "max-h-64 overflow-auto py-2", children: [
      unavailable ? /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("p", { role: "status", children: unavailable }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("p", { children: "\u5168\u5C40\u89C2\u5BDF\uFF1A\u6392\u961F\u3001\u8FD0\u884C\u3001\u53D6\u6D88\u4E2D\uFF1B\u672A\u77E5\u72B6\u6001\u5355\u5217\u5F85\u6838\u5B9E\u3002\u4EC5\u542B\u670D\u52A1\u53EF\u8BFB\u4EFB\u52A1\u4E0E\u672C\u6B21\u8BBF\u95EE\u7684\u9879\u76EE\u4EFB\u52A1\uFF0C\u4E0D\u662F\u5168\u91CF\u5386\u53F2\u3002\u64CD\u4F5C\u8BF7\u56DE\u539F\u9875\u3002" }),
      visible.length ? visible.map((task) => /* @__PURE__ */ (0, import_jsx_runtime34.jsxs)("div", { className: "flex flex-wrap items-center gap-2 border-b border-ws-border py-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("span", { children: domains[task.domain] }),
        /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("strong", { children: task.title }),
        /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("span", { children: task.status === "unknown" ? task.rawStatus : task.status }),
        task.phase ? /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("span", { children: task.phase }) : null,
        task.progress && task.progress.total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime34.jsx)(Progress, { done: task.progress.done, total: task.progress.total, label: task.title }) : null,
        task.error ? /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("span", { className: "text-ws-bad", children: task.error }) : null,
        task.href ? /* @__PURE__ */ (0, import_jsx_runtime34.jsx)(Link, { href: task.href, children: "\u56DE\u5230\u539F\u9875\u9762" }) : null
      ] }, `${task.domain}:${task.id}`)) : /* @__PURE__ */ (0, import_jsx_runtime34.jsx)("p", { children: "\u5F53\u524D\u6CA1\u6709\u89C2\u5BDF\u5230\u8FDB\u884C\u4E2D\u7684\u4EFB\u52A1\u3002" })
    ] }) : null
  ] });
}

// packages/ui/src/dub/dub-project.tsx
var import_react37 = require("react");

// packages/ui/src/shared/api/dub-actions-client.ts
var projectPath = (name) => `/dub/${encodeURIComponent(name)}`;
var dubActionsClient = {
  bind: (name, panel, index, speaker, tone) => mutate("dub", projectPath(name), { panel, index, speaker, tone }, "POST", name),
  preview: (name, panel, index) => mutate("dub", projectPath(name) + "/preview", { panel, index }, "POST", name),
  export: (name, mode) => mutate("dub", projectPath(name) + "/export", { mode }, "POST", name),
  job: (id, signal) => request(`/dub/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name, signal) => request(projectPath(name), { signal }),
  services: () => request("/services"),
  stopService: (id) => mutate("runtime", "/services", { id, action: "stop" }, "POST")
};

// packages/ui/src/shared/api/use-task-polling.ts
var import_react34 = require("react");
function useTaskPolling() {
  const active = useSectionActive();
  const state = (0, import_react34.useRef)({ active, serial: 0, disposed: false, controller: null, wake: /* @__PURE__ */ new Set() });
  (0, import_react34.useEffect)(() => {
    const current = state.current;
    current.active = active;
    if (!active) current.controller?.abort();
    for (const wake of current.wake) wake();
  }, [active]);
  (0, import_react34.useEffect)(() => {
    const current = state.current;
    current.disposed = false;
    return () => {
      current.disposed = true;
      current.controller?.abort();
      for (const wake of current.wake) wake();
    };
  }, []);
  return async function poll(read, receive, done, interval = 1e3, onError) {
    const current = state.current;
    const serial = ++current.serial;
    current.controller?.abort();
    for (const wake of current.wake) wake();
    const pause = (delay) => new Promise((resolve) => {
      let timer;
      const wake = () => {
        clearTimeout(timer);
        current.wake.delete(wake);
        resolve();
      };
      current.wake.add(wake);
      if (delay !== void 0) timer = setTimeout(wake, delay);
    });
    for (; ; ) {
      if (current.disposed || serial !== current.serial) throw new DOMException("Observer disposed", "AbortError");
      if (!current.active) {
        await pause();
        continue;
      }
      const controller = new AbortController();
      current.controller = controller;
      try {
        const value = await read(controller.signal);
        if (controller.signal.aborted || current.disposed || serial !== current.serial) continue;
        receive(value);
        if (done(value)) return value;
      } catch (error) {
        if (controller.signal.aborted || current.disposed || serial !== current.serial) continue;
        if (!isCancelled(error)) {
          if (!onError || error instanceof ApiError && error.status >= 400 && error.status < 500) throw error;
          onError(error);
        }
      }
      if (current.active && !current.disposed) await pause(interval);
    }
  };
}

// packages/ui/src/dub/dub-bgm.tsx
var import_react36 = require("react");

// packages/ui/src/shared/api/bgm-client.ts
var EMPTY_BGM = { mode: "none", file: "", volume: 0.25, loop: true, fadeIn: 1, fadeOut: 2, duck: true };
var bgmClient = {
  list: (project, signal) => request(`/bgm?project=${encodeURIComponent(project)}`, { signal }),
  config: (project, signal) => request(`/dub/${encodeURIComponent(project)}/bgm`, { signal }),
  save: (project, bgm) => mutate("dub", `/dub/${encodeURIComponent(project)}/bgm`, { bgm: bgm.mode === "none" ? null : bgm }, "POST", project),
  async upload(project, file) {
    const result = await request(`/bgm/upload?project=${encodeURIComponent(project)}&name=${encodeURIComponent(file.name)}`, { method: "POST", body: file });
    if (result.ok === false) throw new Error(result.error || "Upload failed");
    invalidate("dub", project);
    invalidate("animate", project);
    return result;
  },
  reveal: (project) => request(`/bgm/reveal?project=${encodeURIComponent(project)}`, { method: "POST" })
};
function isBgm(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return (v.mode === "none" || v.mode === "file") && typeof v.file === "string" && typeof v.loop === "boolean" && typeof v.duck === "boolean" && [v.volume, v.fadeIn, v.fadeOut].every((n) => typeof n === "number" && Number.isFinite(n));
}

// packages/ui/src/shared/drafts/use-editor-draft.ts
var import_react35 = require("react");
function useEditorDraft(domain, name, initial, validate) {
  const key = draftKey(domain, name);
  const [recovery] = (0, import_react35.useState)(() => readDraft(key, initial, validate));
  const [value, setValue] = (0, import_react35.useState)(recovery.value);
  const [base2, setBase] = (0, import_react35.useState)(initial);
  const [conflict, setConflict] = (0, import_react35.useState)(recovery.conflict);
  const foreign = (0, import_react35.useRef)(recovery.conflict);
  const latest = (0, import_react35.useRef)(value);
  latest.current = value;
  const dirty = JSON.stringify(value) !== JSON.stringify(base2);
  const server = (0, import_react35.useRef)(JSON.stringify(initial));
  (0, import_react35.useEffect)(() => {
    const next = JSON.stringify(initial);
    if (server.current === next) return;
    server.current = next;
    if (next === JSON.stringify(base2)) return;
    if (dirty || foreign.current) {
      foreign.current = true;
      setConflict(true);
      return;
    }
    setBase(initial);
    setValue(initial);
  }, [initial, base2, dirty]);
  useDraftPersistence(key, value, dirty, base2, !conflict, () => {
    foreign.current = true;
    setConflict(true);
  });
  (0, import_react35.useEffect)(() => {
    if (!dirty && !foreign.current) clearDraft(key);
  }, [key, dirty]);
  function accepted(submitted, saved = submitted) {
    if (foreign.current) return false;
    clearDraft(key);
    setBase(saved);
    if (JSON.stringify(latest.current) !== JSON.stringify(submitted)) return false;
    setValue(saved);
    return true;
  }
  return { value, setValue, dirty, conflict, recovered: recovery.recovered, accepted };
}

// packages/ui/src/dub/dub-bgm.tsx
var import_jsx_runtime35 = require("react/jsx-runtime");
function DubBgm({ project, disabled }) {
  const load2 = (0, import_react36.useCallback)(async (signal) => {
    const [list, config] = await Promise.all([bgmClient.list(project, signal), bgmClient.config(project, signal)]);
    return { files: list.files ?? [], config: { ...EMPTY_BGM, ...config.bgm } };
  }, [project]);
  const resource = useDomainResource(load2, "dub", project);
  return /* @__PURE__ */ (0, import_jsx_runtime35.jsxs)("div", { className: "grid gap-2 border-t border-ws-border pt-2", children: [
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)("strong", { children: "\u80CC\u666F\u97F3\u4E50" }),
    resource.error ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageError, { children: resource.error }) : null,
    resource.data ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(BgmEditor, { project, initial: resource.data.config, files: resource.data.files, disabled }) : /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageLoading, { children: "\u8BFB\u53D6\u66F2\u76EE\u2026" })
  ] });
}
function BgmEditor({ project, initial, files, disabled }) {
  const draft = useEditorDraft("dub-bgm", project, initial, isBgm);
  const bgm = draft.value;
  const [busy, setBusy] = (0, import_react36.useState)(false);
  const lock = (0, import_react36.useRef)(false);
  const [error, setError] = (0, import_react36.useState)("");
  const [notice, setNotice] = (0, import_react36.useState)("");
  const patch = (next) => {
    draft.setValue((current) => ({ ...current, ...next }));
    setNotice("");
  };
  async function save() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const submitted = bgm;
    try {
      await bgmClient.save(project, submitted);
      draft.accepted(submitted);
      setNotice("\u80CC\u666F\u97F3\u4E50\u5DF2\u4FDD\u5B58");
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function upload(selected) {
    if (!selected?.length || lock.current) return;
    const uploads = Array.from(selected);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      for (const file of uploads) await bgmClient.upload(project, file);
      patch({ file: uploads[0].name, mode: "file" });
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime35.jsxs)("fieldset", { className: "m-0 grid min-w-0 gap-2 border-0 p-0", disabled: disabled || busy, children: [
    draft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u80CC\u666F\u97F3\u4E50\u8349\u7A3F\u3002" }) : null,
    draft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageError, { children: "\u80CC\u666F\u97F3\u4E50\u6216\u8349\u7A3F\u5728\u53E6\u4E00\u7A97\u53E3\u53D1\u751F\u53D8\u5316\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Checkbox, { label: "\u542F\u7528\u80CC\u666F\u97F3\u4E50", checked: bgm.mode === "file", onChange: (event) => patch({ mode: event.target.checked ? "file" : "none" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Field, { label: "\u66F2\u76EE", children: /* @__PURE__ */ (0, import_jsx_runtime35.jsxs)(Select, { "aria-label": "\u80CC\u666F\u97F3\u4E50\u66F2\u76EE", value: bgm.file, onChange: (event) => patch({ file: event.target.value }), children: [
      /* @__PURE__ */ (0, import_jsx_runtime35.jsx)("option", { value: "", children: "\u2014 \u9009\u4E00\u9996 \u2014" }),
      files.map((file) => /* @__PURE__ */ (0, import_jsx_runtime35.jsx)("option", { value: file.name, children: file.name }, file.name))
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Field, { label: `\u97F3\u91CF ${Math.round(bgm.volume * 100)}%`, children: /* @__PURE__ */ (0, import_jsx_runtime35.jsx)("input", { "aria-label": "\u80CC\u666F\u97F3\u4E50\u97F3\u91CF", className: "w-full accent-[var(--color-ws-brand)]", type: "range", min: 0, max: 1, step: 0.05, value: bgm.volume, onChange: (event) => patch({ volume: Number(event.target.value) }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Checkbox, { label: "\u6709\u4EBA\u58F0\u65F6\u538B\u4F4E\u97F3\u4E50", checked: bgm.duck, onChange: (event) => patch({ duck: event.target.checked }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Checkbox, { label: "\u5FAA\u73AF\u64AD\u653E", checked: bgm.loop, onChange: (event) => patch({ loop: event.target.checked }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Field, { label: "\u5BFC\u5165\u97F3\u4E50", children: /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Input, { "aria-label": "\u5BFC\u5165\u80CC\u666F\u97F3\u4E50", type: "file", multiple: true, accept: "audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac", onChange: (event) => {
      void upload(event.target.files);
      event.target.value = "";
    } }) }),
    /* @__PURE__ */ (0, import_jsx_runtime35.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Button, { onClick: () => void save(), disabled: !draft.dirty, children: "\u4FDD\u5B58\u80CC\u666F\u97F3\u4E50" }),
      /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(Button, { onClick: () => void bgmClient.reveal(project).catch((problem) => setError(errorMessage(problem))), children: "\u6253\u5F00\u6587\u4EF6\u5939" })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageError, { children: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime35.jsx)(PageLoading, { children: notice }) : null
  ] });
}

// packages/ui/src/dub/dub-project.tsx
var import_jsx_runtime36 = require("react/jsx-runtime");
var KIND = { speech: "\u5BF9\u767D", thought: "\u5185\u5FC3", narration: "\u65C1\u767D" };
var STATUS = {
  ready: { label: "\u53EF\u5FF5", pill: "on" },
  silent: { label: "\u65E0\u5BF9\u767D", pill: "off" },
  unbound: { label: "\u672A\u6307\u5B9A", pill: "wait" },
  stale: { label: "\u5F85\u786E\u8BA4", pill: "wait" },
  "missing-speaker": { label: "\u7F3A\u89D2\u8272", pill: "bad" },
  "missing-weights": { label: "\u7F3A\u6743\u91CD", pill: "bad" },
  "missing-image": { label: "\u7F3A\u56FE", pill: "bad" }
};
function groupRows(rows) {
  const pages = [];
  for (const row of rows) {
    let page = pages.find((item) => item.page === row.page);
    if (!page) {
      page = { page: row.page, caption: row.caption, shots: [] };
      pages.push(page);
    }
    let shot = page.shots.find((item) => item.panel === row.panel);
    if (!shot) {
      shot = { panel: row.panel, imageRel: row.imageRel, lines: [] };
      page.shots.push(shot);
    }
    shot.lines.push(row);
  }
  return pages;
}
function DubProject({ initial }) {
  const [view, setView] = (0, import_react37.useState)(initial);
  const modeDraft = useFormDraft("dub", initial.name, { mode: "bubble" });
  const mode = modeDraft.value.mode === "subtitle" ? "subtitle" : "bubble";
  const setMode = (mode2) => modeDraft.setValue({ mode: mode2 });
  const observe = useTaskPolling();
  const submitLock = (0, import_react37.useRef)(false);
  const [submitting, setSubmitting] = (0, import_react37.useState)(false);
  (0, import_react37.useEffect)(() => setView(initial), [initial]);
  const [failure, setFailure] = (0, import_react37.useState)(null);
  const [notice, setNotice] = (0, import_react37.useState)("");
  const [job, setJob] = (0, import_react37.useState)(null);
  usePresentedTask(job ? presentDub(job) : null);
  const [audio, setAudio] = (0, import_react37.useState)("");
  const [audioKey, setAudioKey] = (0, import_react37.useState)("");
  const [pageIndex, setPageIndex] = (0, import_react37.useState)(0);
  const pages = (0, import_react37.useMemo)(() => groupRows(view.rows), [view.rows]);
  const busy = submitting || job?.status === "running";
  const lastLog = job?.logs.length ? job.logs[job.logs.length - 1] : "";
  const videoName = mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4";
  const videoStamp = mode === "bubble" ? view.videos.bubble : view.videos.subtitle;
  const otherStamp = mode === "bubble" ? view.videos.subtitle : view.videos.bubble;
  async function bind(panel, index, speaker, tone = "") {
    setFailure(null);
    const body = await dubActionsClient.bind(view.name, panel, index, speaker, tone);
    setView(body);
  }
  async function poll(id) {
    const result = await observe(async (signal) => {
      const body = await dubActionsClient.job(id, signal);
      if (!body.job) throw new Error("\u4F5C\u4E1A\u4E22\u4E86");
      const detail = body.job.status !== "running" && body.job.video ? await dubActionsClient.detail(view.name, signal) : null;
      return { job: body.job, detail };
    }, (body) => {
      setJob(body.job);
      if (body.job.audio) setAudio(body.job.audio);
      if (body.detail) setView(body.detail);
    }, (body) => body.job.status !== "running", 1e3, (error) => setNotice("\u8FDB\u5EA6\u8FDE\u63A5\u4E2D\u65AD\uFF0C\u6B63\u5728\u91CD\u8FDE\u3002" + errorMessage(error)));
    invalidate("dub", view.name);
    return result.job;
  }
  async function preview(panel, index) {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    const key = `${panel}-${index}`;
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey(key);
    try {
      const body = await dubActionsClient.preview(view.name, panel, index);
      if (!body.job) throw new Error("\u8BD5\u542C\u6CA1\u5F00\u59CB");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "preview", key, message: done.error || "\u8BD5\u542C\u5931\u8D25", blocker: done.blocker });
      }
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({
        scope: "preview",
        key,
        message: err instanceof Error ? err.message : String(err)
      });
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }
  async function yieldGpu(blocker) {
    const status = await dubActionsClient.services();
    const active = (status.jobs ?? []).filter((item) => item.status === "running" || item.status === "queued");
    if (active.length) {
      const names = [...new Set(active.map((item) => item.type ?? "\u4F5C\u4E1A"))].join("\u3001");
      throw new Error(
        `\u5DE5\u4F5C\u7AD9\u8FD8\u6709 ${active.length} \u4E2A\u4F5C\u4E1A\u5728\u8DD1\uFF08${names}\uFF09\uFF0C\u5F88\u53EF\u80FD\u6B63\u5360\u7740 ComfyUI\u3002\u7B49\u5B83\u8DD1\u5B8C\u518D\u8BA9\u51FA\u663E\u5361 \u2014\u2014 \u4E2D\u9014\u505C\u6389\u4F1A\u628A\u5B83\u6253\u65AD\u3002`
      );
    }
    await dubActionsClient.stopService(blocker.id);
    setNotice(`\u5DF2\u505C\u6389 ${blocker.label}\uFF0C\u663E\u5361\u7A7A\u51FA\u6765\u4E86\u3002`);
  }
  async function retryPreview(panel, index, blocker) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({
        scope: "preview",
        key: `${panel}-${index}`,
        message: err instanceof Error ? err.message : String(err)
      });
      return;
    }
    await preview(panel, index);
  }
  async function exportVideo() {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey("");
    try {
      const body = await dubActionsClient.export(view.name, mode);
      if (!body.job) throw new Error("\u5BFC\u51FA\u6CA1\u5F00\u59CB");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "export", message: done.error || "\u5BFC\u51FA\u5931\u8D25", blocker: done.blocker });
      }
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }
  async function retryExport(blocker) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
      return;
    }
    await exportVideo();
  }
  const exportLabel = busy && job?.kind === "export" ? "\u6B63\u5728\u5BFC\u51FA\u2026" : mode === "bubble" ? "\u5BFC\u51FA\u6C14\u6CE1\u6210\u7247" : "\u5BFC\u51FA\u5B57\u5E55\u6210\u7247";
  return /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "grid grid-cols-[minmax(0,1fr)_300px] items-start gap-4 max-[860px]:grid-cols-1", children: [
    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(Card, { className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-2 col-start-2 row-start-1 min-w-0 shadow-ws-soft max-[860px]:static max-[860px]:col-start-1 max-[860px]:row-start-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("strong", { children: "\u6210\u7247" }),
        /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("span", { className: "text-ws-dim", children: "1080\xD71920\uFF0C\u53EA\u6709\u4EBA\u58F0" })
      ] }),
      modeDraft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u753B\u9762\u6A21\u5F0F\u3002" }) : null,
      modeDraft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(PageError, { children: "\u753B\u9762\u6A21\u5F0F\u8349\u7A3F\u5728\u53E6\u4E00\u7A97\u53E3\u53D1\u751F\u53D8\u5316\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("label", { className: "grid min-w-0 gap-1.5 text-ws-dim", children: [
        "\u753B\u9762",
        /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(Select, { value: mode, onChange: (event) => setMode(event.target.value), disabled: busy, children: [
          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("option", { value: "bubble", children: "\u6C14\u6CE1\uFF08\u5F53\u524D\u53E5\u6E05\u6670\uFF0C\u5176\u4F59\u53D8\u6DE1\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("option", { value: "subtitle", children: "\u5B57\u5E55\uFF08\u4E0B\u65B9\u886C\u5E95\u5199\u300C\u89D2\u8272\u540D\uFF1A\u53F0\u8BCD\u300D\uFF09" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(DubBgm, { project: initial.name, disabled: busy }),
      /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Button, { tone: "primary", type: "button", disabled: busy || view.blockers.length > 0, onClick: exportVideo, children: exportLabel }),
      /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { "aria-live": "polite", children: [
        view.blockers.length ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("ul", { className: "m-0 pl-[18px] text-ws-bad", children: view.blockers.map((item) => /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("li", { children: item }, item)) }) : /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", children: "\u53EF\u4EE5\u5BFC\u51FA\u3002" }),
        view.warnings.map((item) => /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", children: item }, item)),
        otherStamp ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("p", { className: "text-ws-dim", children: [
          mode === "bubble" ? "\u5B57\u5E55\u6210\u7247\u4E5F\u5728\u3002" : "\u6C14\u6CE1\u6210\u7247\u4E5F\u5728\u3002",
          "\u6362\u4E0A\u9762\u7684\u753B\u9762\u5C31\u80FD\u770B\u3002"
        ] }) : null,
        notice ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", role: "status", "aria-live": "polite", children: notice }) : null,
        failure?.scope === "export" ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "grid justify-items-start gap-1.5 rounded-r-lg border-l-[3px] border-ws-bad bg-[rgb(180_85_85_/_10%)] px-2.5 py-2", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(PageError, { children: failure.message }),
          failure.blocker ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(import_jsx_runtime36.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("p", { className: "text-ws-dim", children: [
              "\u6DF7\u97F3\u8981\u72EC\u5360\u663E\u5361\uFF088GB \u53EA\u8DD1\u5F97\u4E0B\u4E00\u4E2A\u670D\u52A1\uFF09\uFF0C\u73B0\u5728 ",
              failure.blocker.label,
              " \u5360\u7740\u3002"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(Button, { type: "button", onClick: () => void retryExport(failure.blocker), children: [
              "\u505C\u6389 ",
              failure.blocker.label,
              "\uFF0C\u8BA9\u51FA\u663E\u5361\u518D\u5BFC\u51FA"
            ] })
          ] }) : null
        ] }) : null,
        busy ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", children: job?.kind === "export" ? "\u6B63\u5728\u5BFC\u51FA\uFF0C\u8FD9\u4E00\u9875\u5148\u7559\u7740\u3002" : "\u6B63\u5728\u8BD5\u542C\u3002" }) : null
      ] }),
      videoStamp ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
        "video",
        {
          className: "mx-auto block max-h-[46vh] max-w-full object-contain",
          controls: true,
          preload: "metadata",
          src: api(`/dub/${encodeURIComponent(view.name)}/media?file=${videoName}&v=${videoStamp}`)
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", children: "\u8FD8\u6CA1\u6709\u8FD9\u4E00\u7248\u6210\u7247\u3002" }),
      job ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("pre", { className: "m-0 max-h-[180px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-surface px-2.5 py-2 font-ws-mono text-[12px]", children: job.logs.join("\n") || (busy ? "\u8FDB\u884C\u4E2D\u2026" : "") }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "grid gap-2 col-start-1 row-start-1 min-w-0 max-[860px]:col-start-1 max-[860px]:row-start-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Tabs, { label: "\u914D\u97F3\u9875\u7801", value: String(Math.min(pageIndex, Math.max(0, pages.length - 1))), onChange: (key) => setPageIndex(Number(key)), items: pages.map((page, index) => ({ key: String(index), label: "\u7B2C " + page.page + " \u9875" })) }),
      /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Button, { disabled: pageIndex <= 0, onClick: () => setPageIndex((index) => Math.max(0, index - 1)), children: "\u4E0A\u4E00\u9875" }),
        /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("span", { children: [
          Math.min(pageIndex + 1, pages.length),
          " / ",
          pages.length
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Button, { disabled: pageIndex >= pages.length - 1, onClick: () => setPageIndex((index) => Math.min(pages.length - 1, index + 1)), children: "\u4E0B\u4E00\u9875" })
      ] }),
      pages.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("article", { hidden: index !== Math.min(pageIndex, pages.length - 1), className: "rounded-xl border border-ws-border bg-ws-surface p-3.5", children: [
        /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("h2", { children: [
          "\u7B2C ",
          page.page,
          " \u9875",
          page.caption ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("span", { className: "text-ws-dim", children: [
            " ",
            page.caption
          ] }) : null
        ] }) }),
        page.shots.map((shot) => /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "mt-3 grid grid-cols-[92px_minmax(0,1fr)] gap-3.5 border-t border-ws-border pt-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
            "img",
            {
              className: "h-auto w-[92px] rounded-md border border-ws-border bg-[#10130d]",
              alt: shot.panel,
              src: api(`/comic/${encodeURIComponent(view.name)}/assets?name=${encodeURIComponent(shot.imageRel)}&w=160`),
              width: 76,
              height: 98
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("div", { className: "grid gap-2", children: shot.lines.map((row) => {
            const key = `${row.panel}-${row.index}`;
            const state = STATUS[row.status];
            const previewing = busy && job?.kind === "preview" && audioKey === key;
            return /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "grid gap-1.5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
                /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("span", { className: "text-ws-dim", children: [
                  shot.panel,
                  shot.lines.length > 1 ? ` \xB7 \u7B2C ${row.index + 1} \u53E5` : "",
                  row.kind !== "speech" && !row.silent ? ` \xB7 ${KIND[row.kind] ?? "\u5BF9\u767D"}` : ""
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Pill, { state: state.pill === "on" ? "on" : state.pill === "bad" || state.pill === "off" ? "off" : void 0, children: state.label })
              ] }),
              row.silent ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim", children: row.reason }) : /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(import_jsx_runtime36.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "m-0 text-[16px] leading-[1.5]", children: row.text }),
                row.zh ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("p", { className: "text-ws-dim m-0", children: [
                  "\u5B57\u5E55 ",
                  row.zh
                ] }) : null,
                row.lead ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("p", { className: "text-ws-dim", children: [
                  "\u5FF5\u4E4B\u524D\u505C ",
                  row.lead,
                  " \u79D2"
                ] }) : null,
                row.reason ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(PageError, { children: row.reason }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "flex flex-wrap items-end gap-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("label", { className: "grid min-w-0 gap-1.5 text-ws-dim", children: [
                    "\u8BF4\u8BDD\u4EBA",
                    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(
                      Select,
                      {
                        value: row.status === "stale" ? "" : row.speaker,
                        disabled: busy || !view.speakers.length,
                        onChange: (event) => {
                          const speaker = event.target.value;
                          void bind(row.panel, row.index, speaker, "").catch(
                            (err) => setFailure({
                              scope: "bind",
                              key,
                              message: err instanceof Error ? err.message : String(err)
                            })
                          );
                        },
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("option", { value: "", children: "\u672A\u6307\u5B9A" }),
                          view.speakers.map((speaker) => /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("option", { value: speaker.id, children: [
                            speaker.name,
                            speaker.ready ? "" : "\uFF08\u6743\u91CD\u4E0D\u89C1\u4E86\uFF09"
                          ] }, speaker.id))
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("label", { className: "grid min-w-0 gap-1.5 text-ws-dim", children: [
                    "\u8BED\u6C14",
                    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(
                      Select,
                      {
                        value: row.tone,
                        disabled: busy || !row.speaker,
                        onChange: (event) => {
                          void bind(row.panel, row.index, row.speaker, event.target.value).catch(
                            (err) => setFailure({
                              scope: "bind",
                              key,
                              message: err instanceof Error ? err.message : String(err)
                            })
                          );
                        },
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("option", { value: "", children: "\u9ED8\u8BA4" }),
                          (view.speakers.find((speaker) => speaker.id === row.speaker)?.tones ?? []).map((tone) => /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("option", { value: tone, children: tone }, tone))
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
                    Button,
                    {
                      type: "button",
                      disabled: busy || row.status !== "ready",
                      title: row.status !== "ready" ? `\u8FD9\u6761\u8FD8\u4E0D\u80FD\u8BD5\u542C\uFF1A${row.reason || state.label}` : "\u5408\u6210\u8FD9\u4E00\u53E5\u5E76\u64AD\u653E\uFF08\u8981\u72EC\u5360\u663E\u5361\uFF09",
                      onClick: () => preview(row.panel, row.index),
                      children: previewing ? "\u6B63\u5728\u8BD5\u542C\u2026" : "\u8BD5\u542C\u8FD9\u53E5"
                    }
                  )
                ] }),
                previewing ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("p", { className: "text-ws-dim text-ws-brand", role: "status", "aria-live": "polite", children: lastLog || "\u6B63\u5728\u51C6\u5907 GPT-SoVITS\uFF08\u9996\u6B21\u7EA6 1~2 \u5206\u949F\uFF09\u2026" }) : null,
                (failure?.scope === "preview" || failure?.scope === "bind") && failure.key === key ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "grid justify-items-start gap-1.5 rounded-r-lg border-l-[3px] border-ws-bad bg-[rgb(180_85_85_/_10%)] px-2.5 py-2", role: "alert", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(PageError, { children: failure.message }),
                  failure.blocker ? /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(import_jsx_runtime36.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("p", { className: "text-ws-dim", children: [
                      "\u8BD5\u542C\u8981\u72EC\u5360\u663E\u5361\uFF088GB \u53EA\u8DD1\u5F97\u4E0B\u4E00\u4E2A\u670D\u52A1\uFF09\uFF0C\u73B0\u5728 ",
                      failure.blocker.label,
                      " \u5360\u7740\u3002"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)(
                      Button,
                      {
                        type: "button",
                        onClick: () => void retryPreview(row.panel, row.index, failure.blocker),
                        children: [
                          "\u505C\u6389 ",
                          failure.blocker.label,
                          "\uFF0C\u8BA9\u51FA\u663E\u5361\u518D\u8BD5\u542C"
                        ]
                      }
                    )
                  ] }) : null
                ] }) : null,
                audio && audioKey === key ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
                  "audio",
                  {
                    controls: true,
                    autoPlay: true,
                    src: api(`/dub/${encodeURIComponent(view.name)}/media?file=${encodeURIComponent(audio)}`)
                  }
                ) : null
              ] })
            ] }, key);
          }) })
        ] }, shot.panel))
      ] }, page.page))
    ] })
  ] });
}

// packages/ui/src/dub/dub-view.tsx
var import_jsx_runtime37 = require("react/jsx-runtime");

// packages/ui/src/animate/animate-index.tsx
var import_jsx_runtime38 = require("react/jsx-runtime");
function AnimateIndex() {
  const { data, error, refresh } = useDomainResource(comicClient.list, "comic");
  return /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(ListPage, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between items-baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("h1", { children: "\u6709\u58F0\u52A8\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("span", { className: "text-ws-dim", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(Link, { href: "/", children: "\u2190 \u6982\u89C8" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("p", { className: "max-w-[62ch] leading-[1.55]", children: "\u9009\u4E00\u90E8\u5DF2\u7ECF\u51FA\u597D\u5206\u683C\u56FE\u7684\u6F2B\u753B\uFF0C\u7528 2.5D \u8FD0\u955C\u751F\u6210\u52A8\u6001 mp4\uFF0C\u5E76\u914D\u7F6E\u914D\u97F3\u3001\u5B57\u5E55\u3001\u80CC\u666F\u97F3\u4E50\u548C\u63D2\u5E27\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageError, { task: "\u65E0\u6CD5\u8BFB\u53D6\u6F2B\u753B\u9879\u76EE", onRetry: refresh, children: [
      "\u8BFB\u4E0D\u5230\u6F2B\u753B\u9879\u76EE\uFF1A",
      error
    ] }) : null,
    data == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(PageLoading, { children: "\u8BFB\u53D6\u9879\u76EE\u2026" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("h2", { children: "\u6F2B\u753B" }),
    data?.projects.length ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3", children: data.projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(
      Link,
      {
        className: "rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface",
        href: `/animate/${encodeURIComponent(project.name)}`,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("strong", { children: project.title }),
            /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("span", { className: "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-dim", children: [
              project.generated,
              "/",
              project.panelCount,
              " \u683C"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("p", { className: "text-ws-dim m-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("code", { children: project.name }),
            " \xB7 ",
            project.pageCount,
            " \u9875"
          ] })
        ]
      },
      project.name
    )) }) : data ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(PageEmpty, { title: "\u8FD8\u6CA1\u6709\u6F2B\u753B\u9879\u76EE", action: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(Link, { href: "/comic", children: "\u6253\u5F00\u6F2B\u753B\u6784\u5EFA" }), children: "\u5148\u521B\u5EFA\u6F2B\u753B\u5E76\u751F\u6210\u5206\u683C\uFF0C\u518D\u6765\u5236\u4F5C\u52A8\u753B\u3002" }) : null
  ] });
}

// packages/ui/src/cloud/cloud-index.tsx
var import_react39 = require("react");

// packages/ui/src/shared/api/cloud-client.ts
var cloudClient = {
  health: (url, signal) => request(`/cloud/health?url=${encodeURIComponent(url)}`, { signal }),
  job: async (id, signal) => {
    const body = await request(`/cloud/job/${encodeURIComponent(id)}`, { signal });
    if (!body.job) throw new Error("Cloud job missing");
    return body.job;
  },
  submit: async (body) => {
    const result = await mutate("cloud", "/cloud/wan", body, "POST");
    if (!result.job) throw new Error("Cloud job missing");
    return result.job;
  }
};

// packages/ui/src/cloud/cloud-index.tsx
var import_jsx_runtime39 = require("react/jsx-runtime");
var URL_KEY = "ws.cloud.baseUrl";
var IMAGE_KEY = "ws.cloud.lastImage";
var DEFAULT_PROMPT = "anime style, a young woman with long teal-blue hair leans against a warm orange wall with her arms crossed, wearing an oversized white t-shirt and dark shorts, standing in front of a bright window with white tiles and strong warm backlight, soft rim light on her hair and shoulders, gentle confident smile looking at the camera. She slowly shifts her weight and tilts her head, her long hair sways gently, the t-shirt fabric ripples slightly, warm sunlight flickers through the window, fine dust motes drift in the air. Camera slowly pushes in with shallow depth of field, cinematic anime lighting, clean line art, high detail, smooth natural motion";
var DEFAULT_NEGATIVE = "blurry, low quality, distorted face, deformed hands, extra fingers, warped limbs, flicker, jitter, oversaturated, watermark, text, sudden camera cuts, morphing, melting features";
function CloudIndex() {
  const [fieldErrors, setFieldErrors] = (0, import_react39.useState)({});
  const draft = useFormDraft("cloud", "wan", { baseUrl: "", positive: DEFAULT_PROMPT, negative: DEFAULT_NEGATIVE, showAdvanced: false, width: 832, height: 480, length: 33, steps: 4, cfg: 1, shift: 5 });
  const baseUrl = draft.value.baseUrl;
  const setBaseUrl = (next) => draft.setValue((current) => ({ ...current, baseUrl: next }));
  const positive = draft.value.positive;
  const setPositive = (next) => draft.setValue((current) => ({ ...current, positive: next }));
  const negative = draft.value.negative;
  const setNegative = (next) => draft.setValue((current) => ({ ...current, negative: next }));
  const showAdvanced = draft.value.showAdvanced;
  const setShowAdvanced = (next) => draft.setValue((current) => ({ ...current, showAdvanced: typeof next === "function" ? next(current.showAdvanced) : next }));
  const width = draft.value.width;
  const setWidth = (next) => draft.setValue((current) => ({ ...current, width: next }));
  const height = draft.value.height;
  const setHeight = (next) => draft.setValue((current) => ({ ...current, height: next }));
  const length = draft.value.length;
  const setLength = (next) => draft.setValue((current) => ({ ...current, length: next }));
  const steps = draft.value.steps;
  const setSteps = (next) => draft.setValue((current) => ({ ...current, steps: next }));
  const cfg = draft.value.cfg;
  const setCfg = (next) => draft.setValue((current) => ({ ...current, cfg: next }));
  const shift = draft.value.shift;
  const setShift = (next) => draft.setValue((current) => ({ ...current, shift: next }));
  const [image, setImage] = (0, import_react39.useState)(null);
  const [busy, setBusy] = (0, import_react39.useState)(false);
  const [job, setJob] = (0, import_react39.useState)(null);
  const [error, setError] = (0, import_react39.useState)(null);
  const [healthUrl, setHealthUrl] = (0, import_react39.useState)("");
  const loadHealth = (0, import_react39.useCallback)((signal) => healthUrl ? cloudClient.health(healthUrl, signal) : Promise.resolve(null), [healthUrl]);
  const healthResource = useDomainResource(loadHealth, "cloud");
  const health = healthResource.data;
  const checking = healthResource.loading;
  const [jobId, setJobId] = (0, import_react39.useState)(() => {
    try {
      return sessionStorage.getItem("ws:cloud:job") || "";
    } catch {
      return "";
    }
  });
  const loadJob = (0, import_react39.useCallback)((signal) => jobId ? cloudClient.job(jobId, signal) : Promise.resolve(null), [jobId]);
  const jobResource = useDomainResource(loadJob, "cloud", void 0, jobId && (!job || job.status === "running") ? 3e3 : 0);
  (0, import_react39.useEffect)(() => {
    if (jobResource.data) setJob(jobResource.data);
  }, [jobResource.data]);
  (0, import_react39.useEffect)(() => {
    const savedUrl = localStorage.getItem(URL_KEY);
    if (savedUrl && !draft.recovered) setBaseUrl(savedUrl);
    const savedImage = localStorage.getItem(IMAGE_KEY);
    if (savedImage) {
      try {
        setImage(JSON.parse(savedImage));
      } catch {
      }
    }
  }, []);
  const check = () => {
    if (!baseUrl.trim()) {
      setFieldErrors((current) => ({ ...current, baseUrl: "\u5148\u586B\u8FDC\u7AEF\u5730\u5740" }));
      setError("\u5148\u586B\u8FDC\u7AEF\u5730\u5740");
      return;
    }
    setFieldErrors((current) => ({ ...current, baseUrl: void 0 }));
    setHealthUrl(baseUrl.trim());
    healthResource.refresh();
  };
  const submit = (0, import_react39.useCallback)(async () => {
    const url = baseUrl.trim();
    if (!url) {
      setFieldErrors((current) => ({ ...current, baseUrl: "\u5148\u586B\u8FDC\u7AEF\u5730\u5740" }));
      setError("\u5148\u586B\u8FDC\u7AEF\u5730\u5740");
      return;
    }
    if (!image) {
      setError("\u5148\u9009\u4E00\u5F20\u9996\u5E27\u56FE");
      return;
    }
    if (!positive.trim()) {
      setFieldErrors((current) => ({ ...current, positive: "\u63D0\u793A\u8BCD\u4E0D\u80FD\u4E3A\u7A7A" }));
      setError("\u63D0\u793A\u8BCD\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    localStorage.setItem(URL_KEY, url);
    setBusy(true);
    setError(null);
    try {
      const submitted = draft.value;
      const nextJob = await cloudClient.submit({
        url,
        imageBase64: image.dataUrl,
        filename: image.name.replace(/\.[^.]+$/, "") + ".png",
        positive,
        negative,
        width,
        height,
        length,
        steps,
        cfg,
        shift
      });
      setJob(nextJob);
      setJobId(nextJob.id);
      try {
        sessionStorage.setItem("ws:cloud:job", nextJob.id);
      } catch {
      }
      draft.accepted(submitted);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }, [baseUrl, image, positive, negative, width, height, length, steps, cfg, shift, draft.value]);
  const onPick = (0, import_react39.useCallback)((file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const next = { name: file.name, dataUrl };
      setImage(next);
      try {
        localStorage.setItem(IMAGE_KEY, JSON.stringify(next));
      } catch {
      }
    };
    reader.readAsDataURL(file);
  }, []);
  const running = job?.status === "running";
  return /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)(ListPage, { className: "text-ws-text", children: [
    draft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u4E91\u7AEF\u8868\u5355\u8349\u7A3F\u3002" }) : null,
    draft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(PageError, { children: "\u53E6\u4E00\u7A97\u53E3\u4FEE\u6539\u4E86\u8349\u7A3F\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002\u8BF7\u5148\u4FDD\u7559\u5F53\u524D\u5185\u5BB9\u3002" }) : null,
    healthResource.error || jobResource.error ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(PageError, { task: "\u65E0\u6CD5\u8BFB\u53D6\u4E91\u7AEF\u72B6\u6001", recovery: "\u6838\u5BF9\u8FDC\u7AEF\u5730\u5740\u4E0E\u670D\u52A1\u72B6\u6001\u540E\u91CD\u8BD5\uFF1B\u5DF2\u6709\u4EFB\u52A1\u4E0D\u4F1A\u91CD\u65B0\u63D0\u4EA4\u3002", onRetry: () => {
      healthResource.refresh();
      jobResource.refresh();
    }, children: healthResource.error || jobResource.error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("header", { className: "mb-5 flex flex-wrap items-start justify-between gap-y-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "min-w-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("h1", { className: "m-0 text-[22px] font-semibold", children: "\u4E91\u7AEF\u751F\u6210" }),
        /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("p", { className: "mt-2 mb-0 max-w-[68ch] leading-relaxed text-ws-dim", children: "\u628A\u9996\u5E27\u548C\u63D0\u793A\u8BCD\u9001\u5230\u8FDC\u7AEF\u90A3\u53F0 48G \u663E\u5361\u4E0A\uFF0C\u7528 Wan2.2 \u51FA\u56FE\u751F\u89C6\u9891\uFF0C\u5B8C\u6210\u540E\u628A mp4 \u62C9\u56DE\u6765\u3002" })
      ] }),
      job ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(StatusPill, { job }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("section", { className: "grid content-start gap-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)(Card, { title: "\u8FDC\u7AEF", children: [
          /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "flex flex-wrap items-end gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "ComfyUI \u5730\u5740", error: fieldErrors.baseUrl || healthResource.error || void 0, hint: "\u516C\u7F51\u53EF\u8BBF\u95EE\u7684\u90A3\u4E2A\u5730\u5740\uFF0C\u5E26 http:// \u6216 https://", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(
              Input,
              {
                value: baseUrl,
                onChange: (event) => {
                  setBaseUrl(event.target.value);
                  setFieldErrors((current) => ({ ...current, baseUrl: void 0 }));
                },
                placeholder: "https://8188-cpod-xxxx-s3.pod.compshare.cn",
                spellCheck: false
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Button, { onClick: () => void check(), busy: checking, children: "\u6D4B\u8FDE\u63A5" })
          ] }),
          health ? /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("p", { className: cx("m-0 text-[12.5px]", health.ok ? "text-ws-ok" : "text-ws-bad"), children: [
            health.ok ? "\u5DF2\u8FDE\u4E0A\uFF1A" : "\u8FDE\u4E0D\u4E0A\uFF1A",
            health.detail
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)(Card, { title: "\u9996\u5E27\u4E0E\u63D0\u793A\u8BCD", children: [
          /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("label", { className: "grid gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("span", { className: "text-[12.5px] text-ws-dim", children: "\u9996\u5E27\u56FE\u7247\uFF08\u4E5F\u5C31\u662F\u52A8\u753B\u7684\u7B2C 1 \u5E27\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(
              "input",
              {
                type: "file",
                accept: "image/*",
                onChange: (event) => onPick(event.target.files?.[0] ?? null),
                className: "text-[12.5px]"
              }
            )
          ] }),
          image ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("img", { src: image.dataUrl, alt: "\u9996\u5E27\u9884\u89C8", className: "max-h-[240px] w-auto rounded-lg border border-ws-border" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u63D0\u793A\u8BCD", error: fieldErrors.positive, hint: "\u753B\u9762 + \u52A8\u4F5C + \u8FD0\u955C\uFF0C\u82F1\u6587\u66F4\u7A33", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Textarea, { rows: 6, value: positive, onChange: (event) => {
            setPositive(event.target.value);
            setFieldErrors((current) => ({ ...current, positive: void 0 }));
          } }) }),
          /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(
            Button,
            {
              type: "button",
              className: "justify-self-start text-[12.5px] text-ws-dim hover:text-ws-text",
              onClick: () => setShowAdvanced((prev) => !prev),
              children: showAdvanced ? "\u6536\u8D77\u9AD8\u7EA7\u53C2\u6570" : "\u5C55\u5F00\u9AD8\u7EA7\u53C2\u6570"
            }
          ),
          showAdvanced ? /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "grid gap-3", children: [
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u8D1F\u5411\u63D0\u793A\u8BCD", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Textarea, { rows: 3, value: negative, onChange: (event) => setNegative(event.target.value) }) }),
            /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-3", children: [
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u5BBD", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", value: width, onChange: (event) => setWidth(Number(event.target.value) || 832) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u9AD8", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", value: height, onChange: (event) => setHeight(Number(event.target.value) || 480) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u5E27\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", value: length, onChange: (event) => setLength(Number(event.target.value) || 33) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "\u6B65\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", value: steps, onChange: (event) => setSteps(Number(event.target.value) || 4) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "cfg", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", step: "0.1", value: cfg, onChange: (event) => setCfg(Number(event.target.value) || 1) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Field, { label: "shift", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Input, { type: "number", step: "0.5", value: shift, onChange: (event) => setShift(Number(event.target.value) || 5) }) })
            ] })
          ] }) : null,
          error ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(PageError, { task: "\u4E91\u7AEF\u751F\u6210\u672A\u5B8C\u6210", recovery: "\u68C0\u67E5\u9996\u5E27\u56FE\u3001\u8FDC\u7AEF\u5730\u5740\u548C\u63D0\u793A\u8BCD\uFF1B\u6309\u9519\u8BEF\u8BE6\u60C5\u4FEE\u6B63\u540E\uFF0C\u518D\u70B9\u751F\u6210\u3002", children: error }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(Button, { tone: "primary", onClick: () => void submit(), busy, disabled: running, children: running ? "\u8FDC\u7AEF\u751F\u6210\u4E2D\u2026" : "\u63D0\u4EA4\u751F\u6210" }),
            /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("span", { className: "text-[12px] text-ws-dim", children: "832\xD7480 / 33 \u5E27 \u5927\u7EA6 1 \u5206\u949F\uFF1B720p \u4F1A\u6162\u4E09\u56DB\u500D\u3002" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("section", { className: "grid content-start gap-4", children: /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)(Card, { title: "\u4EA7\u7269", children: [
        job?.videoUrl ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(
          "video",
          {
            src: api(job.videoUrl),
            controls: true,
            playsInline: true,
            className: "w-full rounded-lg border border-ws-border bg-black",
            poster: job.posterUrl ? api(job.posterUrl) : void 0
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("p", { className: "m-0 text-[13px] text-ws-dim", children: job ? "\u8FD8\u5728\u8DD1\uFF0C\u5B8C\u6210\u540E\u8FD9\u91CC\u4F1A\u51FA\u73B0\u6210\u7247\u3002" : "\u8FD8\u6CA1\u6709\u4EA7\u7269\u3002\u63D0\u4EA4\u4E00\u6B21\u5C31\u6709\u4E86\u3002" }),
        job ? /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("div", { className: "grid gap-1 text-[12.5px] text-ws-dim", children: [
          /* @__PURE__ */ (0, import_jsx_runtime39.jsxs)("span", { children: [
            job.phase,
            " \xB7 ",
            job.message
          ] }),
          job.error ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("span", { className: "text-ws-bad", children: job.error }) : null,
          job.videoUrl ? /* @__PURE__ */ (0, import_jsx_runtime39.jsx)("a", { href: api(job.videoUrl), download: true, className: "text-ws-brand hover:underline", children: "\u4E0B\u8F7D mp4" }) : null
        ] }) : null
      ] }) })
    ] })
  ] });
}
function StatusPill({ job }) {
  const tone = job.status === "succeeded" ? "ok" : job.status === "failed" ? "bad" : "warn";
  const label = job.status === "succeeded" ? "\u5DF2\u5B8C\u6210" : job.status === "failed" ? "\u5931\u8D25" : "\u8FDB\u884C\u4E2D";
  return /* @__PURE__ */ (0, import_jsx_runtime39.jsx)(
    "span",
    {
      className: cx(
        "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2.5 py-1 text-[12px]",
        tone === "ok" && "text-ws-ok",
        tone === "bad" && "text-ws-bad",
        tone === "warn" && "text-ws-warn"
      ),
      children: label
    }
  );
}

// packages/ui/src/app/project-pages.tsx
var import_react41 = require("react");

// packages/ui/src/animate/animate-project.tsx
var import_react40 = require("react");

// packages/ui/src/shared/api/animate-actions-client.ts
var animateActionsClient = {
  save: (name, config) => mutate("animate", `/comic/${encodeURIComponent(name)}/animate`, config, "PUT", name),
  submit: (body) => mutate("animate", "/jobs", body, "POST", String(body.project)),
  job: (id, signal) => request(`/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name, signal) => request(`/comic/${encodeURIComponent(name)}/animate`, { signal }),
  reveal: (id) => request(`/jobs/${encodeURIComponent(id)}/reveal`, { method: "POST" }),
  async cancel(id, project) {
    await mutate("animate", `/jobs/${encodeURIComponent(id)}/cancel`, void 0, "POST", project);
    invalidate("runtime");
  }
};

// packages/ui/src/animate/animate-draft.ts
var finite = (values) => values.every((v) => typeof v === "number" && Number.isFinite(v));
var motion = (value) => ["push", "left", "right", "tilt-up", "tilt-down", "breathe", "still"].includes(String(value));
var ease = (value) => ["smooth", "linear", "out", "in"].includes(String(value));
function isAnimateConfig(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return finite([v.seconds, v.fps, v.strength, v.zoom, v.transition, v.dof, v.handheld]) && motion(v.motion) && ease(v.ease) && !!v.panels && typeof v.panels === "object" && Object.values(v.panels).every((p) => p && typeof p === "object" && finite([p.seconds, p.strength, p.zoom, p.dof, p.handheld].filter((n) => n !== void 0)) && (p.motion === void 0 || motion(p.motion)) && (p.ease === void 0 || ease(p.ease))) && !!v.audio && ["reuse", "tts", "none"].includes(v.audio.mode) && finite([v.audio.gapSeconds]) && ["trim", "extend", "speed"].includes(v.audio.overflow) && !!v.subtitle && ["dub", "none"].includes(v.subtitle.mode) && typeof v.subtitle.showSpeaker === "boolean" && finite([v.subtitle.fontScale, v.subtitle.bottomMargin, v.subtitle.maxWidth]) && !!v.interp && ["none", "blend", "mci"].includes(v.interp.mode) && finite([v.interp.fps]) && isBgm(v.bgm);
}

// packages/ui/src/animate/animate-project.tsx
var import_jsx_runtime40 = require("react/jsx-runtime");
function mediaSrc(jobId, name) {
  return api("/media?job=" + encodeURIComponent(jobId) + "&kind=output&name=" + encodeURIComponent(name));
}
function numInput(value, onChange, step = 0.1, min, max) {
  return /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
    Input,
    {
      type: "number",
      step,
      min,
      max,
      value: Number.isFinite(value) ? value : "",
      onChange: (event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next)) onChange(next);
      }
    }
  );
}
function progressPercent(log, status) {
  if (status === "succeeded") return 100;
  if (!log) return status === "running" || status === "queued" ? 3 : 0;
  const text = log;
  const done = /补帧完成|已写出 animate\.mp4|混入背景音乐/.test(text);
  if (done) return 98;
  const panels = [...text.matchAll(/第\s*(\d+)\/(\d+)\s*格/g)];
  let percent = 3;
  if (panels.length) {
    const last = panels[panels.length - 1];
    const i = Number(last[1]);
    const total = Number(last[2]) || 1;
    percent = 5 + Math.round(Math.min(i, total) / total * 55);
  }
  if (/拼接画面/.test(text)) percent = Math.max(percent, 65);
  if (/准备音轨|合入 AAC 音轨/.test(text)) percent = Math.max(percent, 72);
  if (/烧录字幕/.test(text)) percent = Math.max(percent, 80);
  if (/补帧：/.test(text)) percent = Math.max(percent, 88);
  if (/混入背景音乐/.test(text)) percent = Math.max(percent, 95);
  return Math.min(percent, 99);
}
function AnimateProject({ initial }) {
  const [tab, setTab] = (0, import_react40.useState)("\u5206\u683C");
  const [view, setView] = (0, import_react40.useState)(initial);
  const draft = useEditorDraft("animate", initial.project + ":" + (initial.run ?? ""), {
    ...initial.config,
    motion: initial.config.motion ?? "push",
    ease: initial.config.ease ?? "smooth",
    dof: initial.config.dof ?? 0.5,
    handheld: initial.config.handheld ?? 0,
    audio: initial.config.audio ?? { mode: "reuse", gapSeconds: 0.15, overflow: "trim" },
    subtitle: initial.config.subtitle ?? {
      mode: "dub",
      showSpeaker: true,
      fontScale: 1,
      bottomMargin: 24,
      maxWidth: 0.9
    },
    interp: initial.config.interp ?? { mode: "none", fps: 60 },
    bgm: initial.config.bgm ?? {
      mode: "none",
      file: "",
      volume: 0.25,
      loop: true,
      fadeIn: 1,
      fadeOut: 2,
      duck: true
    }
  }, isAnimateConfig);
  const config = draft.value;
  const setConfig = draft.setValue;
  const observe = useTaskPolling();
  (0, import_react40.useEffect)(() => setView(initial), [initial]);
  const [selected, setSelected] = (0, import_react40.useState)(
    () => initial.panels.filter((panel) => panel.ready).map((panel) => panel.id)
  );
  const [focus, setFocus] = (0, import_react40.useState)(null);
  const [job, setJob] = (0, import_react40.useState)(null);
  usePresentedTask(job ? { ...presentJob({ ...job, type: "animate", createdAt: "" }), domain: "animate", title: view.project + ": \u52A8\u753B\u751F\u6210", href: "/animate/" + encodeURIComponent(view.project) } : null);
  const [log, setLog] = (0, import_react40.useState)("");
  const [showLog, setShowLog] = (0, import_react40.useState)(false);
  const [error, setError] = (0, import_react40.useState)("");
  const [notice, setNotice] = (0, import_react40.useState)("");
  const [saving, setSaving] = (0, import_react40.useState)(false);
  const [pending, setPending] = (0, import_react40.useState)(false);
  const actionLock = (0, import_react40.useRef)(false);
  const saveLock = (0, import_react40.useRef)(false);
  const [cancelling, setCancelling] = (0, import_react40.useState)(false);
  const [bgmFiles, setBgmFiles] = (0, import_react40.useState)([]);
  const [bgmError, setBgmError] = (0, import_react40.useState)("");
  const busy = job?.status === "queued" || job?.status === "running";
  const readyPanels = (0, import_react40.useMemo)(() => view.panels.filter((panel) => panel.ready), [view.panels]);
  const focusOverride = focus ? config.panels[focus] ?? {} : null;
  const videoSrc = (0, import_react40.useMemo)(() => {
    if (job?.status === "succeeded") return mediaSrc(job.id, "animate.mp4");
    if (view.video) {
      return api(
        `/comic/${encodeURIComponent(view.project)}/assets?name=${encodeURIComponent(view.video.file)}&v=${view.video.mtimeMs}`
      );
    }
    return "";
  }, [job, view.project, view.video]);
  function toggle(id) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  function selectAll() {
    setSelected(readyPanels.map((panel) => panel.id));
  }
  function clearSelection() {
    setSelected([]);
  }
  async function saveConfig(next = config) {
    if (saveLock.current) return false;
    saveLock.current = true;
    setSaving(true);
    setError("");
    try {
      const body = await animateActionsClient.save(view.project, next);
      if (!draft.accepted(next, body.config ?? next)) {
        setNotice("\u53C2\u6570\u5DF2\u4FDD\u5B58\uFF0C\u4F46\u671F\u95F4\u53D1\u751F\u4E86\u7F16\u8F91\u6216\u5916\u7A97\u66F4\u65B0\u3002\u8BF7\u6838\u5BF9\u540E\u518D\u6B21\u4FDD\u5B58\u3002");
        return false;
      }
      setNotice("\u53C2\u6570\u5DF2\u4FDD\u5B58\u5230 animate.json");
      return true;
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }
  function setGlobal(key, value) {
    setConfig((current) => ({ ...current, [key]: value }));
  }
  function setAudio(key, value) {
    setConfig((current) => ({
      ...current,
      audio: { ...current.audio ?? { mode: "reuse", gapSeconds: 0.15, overflow: "trim" }, [key]: value }
    }));
  }
  function setSubtitle(key, value) {
    setConfig((current) => ({
      ...current,
      subtitle: {
        ...current.subtitle ?? {
          mode: "dub",
          showSpeaker: true,
          fontScale: 1,
          bottomMargin: 24,
          maxWidth: 0.9
        },
        [key]: value
      }
    }));
  }
  function setInterp(key, value) {
    setConfig((current) => ({
      ...current,
      interp: {
        ...current.interp ?? { mode: "none", fps: 60 },
        [key]: value
      }
    }));
  }
  function setBgm(key, value) {
    setConfig((current) => ({
      ...current,
      bgm: {
        ...current.bgm ?? {
          mode: "none",
          file: "",
          volume: 0.25,
          loop: true,
          fadeIn: 1,
          fadeOut: 2,
          duck: true
        },
        [key]: value
      }
    }));
  }
  const [uploading, setUploading] = (0, import_react40.useState)(false);
  const fileInputRef = (0, import_react40.useRef)(null);
  async function uploadBgm(files) {
    const project = view.project ?? "";
    if (!files || !files.length || !project) return;
    setUploading(true);
    setBgmError("");
    try {
      for (const file of Array.from(files)) {
        await bgmClient.upload(project, file);
      }
      loadBgm();
      const first = files[0]?.name ?? "";
      if (first) {
        setBgm("file", first);
        setBgm("mode", "file");
      }
    } catch (problem) {
      setBgmError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }
  async function revealBgm() {
    const project = view.project ?? "";
    if (!project) return;
    try {
      await bgmClient.reveal(project);
    } catch (problem) {
      setBgmError(problem instanceof Error ? problem.message : String(problem));
    }
  }
  const readBgm = (0, import_react40.useMemo)(() => (signal) => bgmClient.list(view.project, signal), [view.project]);
  const bgmResource = useDomainResource(readBgm, "animate", view.project);
  const loadBgm = bgmResource.refresh;
  (0, import_react40.useEffect)(() => {
    if (bgmResource.data) setBgmFiles(bgmResource.data.files ?? []);
  }, [bgmResource.data]);
  function setPanelOverride(id, patch) {
    setConfig((current) => {
      const prev = current.panels[id] ?? {};
      const merged = { ...prev, ...patch };
      const cleaned = {};
      if (merged.seconds != null) cleaned.seconds = merged.seconds;
      if (merged.strength != null) cleaned.strength = merged.strength;
      if (merged.zoom != null) cleaned.zoom = merged.zoom;
      if (merged.motion != null) cleaned.motion = merged.motion;
      if (merged.ease != null) cleaned.ease = merged.ease;
      if (merged.dof != null) cleaned.dof = merged.dof;
      if (merged.handheld != null) cleaned.handheld = merged.handheld;
      const panels = { ...current.panels };
      if (Object.keys(cleaned).length) panels[id] = cleaned;
      else delete panels[id];
      return { ...current, panels };
    });
  }
  function clearPanelOverride(id) {
    setConfig((current) => {
      const panels = { ...current.panels };
      delete panels[id];
      return { ...current, panels };
    });
  }
  async function poll(id) {
    const result = await observe(async (signal) => {
      const body = await animateActionsClient.job(id, signal);
      if (!body.job) throw new Error("\u4F5C\u4E1A\u4E22\u4E86");
      return body;
    }, (body) => {
      setJob(body.job);
      if (typeof body.log === "string") setLog(body.log);
    }, (body) => body.job.status !== "queued" && body.job.status !== "running", 1e3, (error2) => setError("\u8FDB\u5EA6\u8FDE\u63A5\u4E2D\u65AD\uFF0C\u6B63\u5728\u91CD\u8FDE\u3002" + errorMessage(error2)));
    invalidate("animate", view.project);
    return result.job;
  }
  async function generate() {
    if (actionLock.current) return;
    if (!selected.length) {
      setError("\u5148\u52FE\u9009\u81F3\u5C11\u4E00\u683C");
      return;
    }
    actionLock.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      if (!await saveConfig(config)) return;
      const body = await animateActionsClient.submit({
        type: "animate",
        project: view.project,
        run: view.run,
        panels: selected,
        seconds: config.seconds,
        fps: config.fps,
        strength: config.strength,
        zoom: config.zoom,
        transition: config.transition,
        motion: config.motion ?? "push",
        ease: config.ease ?? "smooth",
        dof: config.dof ?? 0.5,
        handheld: config.handheld ?? 0,
        panelOverrides: config.panels,
        audio: config.audio?.mode ?? "reuse",
        gap: config.audio?.gapSeconds ?? 0.15,
        overflow: config.audio?.overflow ?? "trim",
        subtitle: config.subtitle ?? {
          mode: "dub",
          showSpeaker: true,
          fontScale: 1,
          bottomMargin: 24,
          maxWidth: 0.9
        },
        showSpeaker: config.subtitle?.showSpeaker ?? true,
        interp: config.interp?.mode ?? "none",
        interpFps: config.interp?.fps ?? 60,
        bgm: config.bgm ?? { mode: "none" }
      });
      if (!body.job) throw new Error("\u63D0\u4EA4\u5931\u8D25");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status !== "succeeded") {
        if (done.status === "cancelled") setNotice("\u5DF2\u53D6\u6D88\u751F\u6210");
        else setError(done.error || "\u751F\u6210\u672A\u5B8C\u6210");
        return;
      }
      setNotice(
        done.output?.seconds != null ? `\u5DF2\u751F\u6210\u7EA6 ${done.output.seconds.toFixed(1)} \u79D2\u6210\u7247` : "\u5DF2\u751F\u6210\u6210\u7247"
      );
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }
  async function cancelGeneration() {
    if (!job || cancelling) return;
    setCancelling(true);
    try {
      await animateActionsClient.cancel(job.id, view.project);
      setNotice("\u5DF2\u8BF7\u6C42\u53D6\u6D88\u751F\u6210");
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setCancelling(false);
    }
  }
  async function reveal() {
    if (!job?.id) return;
    setError("");
    try {
      const body = await animateActionsClient.reveal(job.id);
      setNotice(`\u5DF2\u6253\u5F00 ${body.dir}`);
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "mx-auto grid w-full max-w-[1680px] items-start gap-4", children: [
    /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "col-span-full", children: [
      draft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u52A8\u753B\u914D\u7F6E\u8349\u7A3F\u3002" }) : null,
      draft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(PageError, { children: "\u914D\u7F6E\u6216\u8349\u7A3F\u5DF2\u88AB\u53E6\u4E00\u7A97\u53E3\u4FEE\u6539\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002" }) : null,
      bgmResource.error ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(PageError, { children: bgmResource.error }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Tabs, { label: "\u52A8\u753B\u751F\u6210\u5206\u533A", value: tab, onChange: setTab, items: ["\u5206\u683C", "\u8FD0\u955C\u53C2\u6570", "\u58F0\u97F3", "\u5B57\u5E55", "\u8865\u5E27", "\u80CC\u666F\u97F3\u4E50", "\u5B8C\u6210"].map((key) => ({ key, label: key })) }),
    /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u5206\u683C", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(Card, { className: "grid gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("header", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u5206\u683C" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("span", { className: "text-ws-dim", children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", className: "border-0 p-0 text-ws-brand", onClick: selectAll, children: "\u5168\u9009\u5DF2\u51FA\u56FE" }),
          " \xB7 ",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", className: "linkish", onClick: clearSelection, children: "\u6E05\u7A7A" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { className: "grid gap-2", style: { gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }, children: view.panels.map((panel) => {
        const on = selected.includes(panel.id);
        const hasOver = Boolean(config.panels[panel.id]);
        return /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
          Button,
          {
            type: "button",
            disabled: !panel.ready || busy,
            "aria-pressed": on,
            className: cx("flex-col items-start gap-1 p-1.5 text-left disabled:opacity-45", on && "border-ws-brand ring-1 ring-inset ring-ws-brand", focus === panel.id && "outline outline-1 outline-dashed outline-ws-brand"),
            onClick: () => {
              if (!panel.ready) return;
              toggle(panel.id);
              setFocus(panel.id);
            },
            title: panel.ready ? panel.title : "\u8FD8\u6CA1\u51FA\u56FE",
            children: [
              panel.imageRel ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
                "img",
                {
                  className: "block h-auto w-full rounded",
                  alt: panel.id,
                  src: api(
                    `/comic/${encodeURIComponent(view.project)}/assets?name=${encodeURIComponent(panel.imageRel)}&w=160`
                  ),
                  width: 96,
                  height: 124
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("span", { className: "text-ws-dim", children: panel.id }),
              /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("span", { className: "text-[11px] text-ws-dim", children: [
                panel.id,
                hasOver ? " \xB7 \u8986\u76D6" : ""
              ] }),
              panel.audio ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("span", { className: "text-[10px] leading-tight text-ws-dim", title: panel.audio.detail, children: panel.audio.status === "silent" ? "\u65E0\u5BF9\u767D" : panel.audio.hasWav ? `${panel.audio.durationSec.toFixed(1)}s${panel.audio.mayTrim ? " \xB7 \u5C06\u622A\u65AD" : ""}` : "\u7F3A\u914D\u97F3" }) : null
            ]
          },
          panel.id
        );
      }) }),
      !readyPanels.length ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u8FD9\u90E8\u8FD8\u6CA1\u6709\u5206\u683C\u56FE\uFF0C\u5148\u53BB\u6F2B\u753B\u9875\u51FA\u56FE\u3002" }) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(Card, { className: "grid gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u8FD0\u955C\u53C2\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u8FD0\u955C\u53C2\u6570" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u6BCF\u683C\u65F6\u957F\uFF08\u79D2\uFF09",
          numInput(config.seconds, (n) => setGlobal("seconds", n), 0.1, 0.5, 30)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u5E27\u7387 fps",
          numInput(config.fps, (n) => setGlobal("fps", Math.round(n)), 1, 1, 60)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u89C6\u5DEE\u5F3A\u5EA6",
          numInput(config.strength, (n) => setGlobal("strength", n), 1, 0, 80)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u63A8\u955C",
          numInput(config.zoom, (n) => setGlobal("zoom", n), 5e-3, 1, 1.3)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u8F6C\u573A\u65F6\u957F\uFF08\u79D2\uFF0C0=\u786C\u5207\uFF09",
          numInput(config.transition, (n) => setGlobal("transition", n), 0.1, 0, 3)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u8FD0\u955C\u9884\u8BBE",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.motion ?? "push",
              onChange: (event) => setGlobal("motion", event.target.value),
              disabled: busy,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "push", children: "\u63A8\u955C\uFF08\u9ED8\u8BA4\uFF1A\u7F13\u63A8 + \u8F7B\u6A2A\u79FB\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "left", children: "\u5411\u5DE6\u5E73\u63A8" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "right", children: "\u5411\u53F3\u5E73\u63A8" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "tilt-up", children: "\u5411\u4E0A\u6447" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "tilt-down", children: "\u5411\u4E0B\u6447" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "breathe", children: "\u547C\u5438\uFF08\u63A8\u8FD1\u518D\u62C9\u56DE\uFF0C\u53EF\u5FAA\u73AF\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "still", children: "\u51E0\u4E4E\u9759\u6B62" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u7F13\u52A8",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.ease ?? "smooth",
              onChange: (event) => setGlobal("ease", event.target.value),
              disabled: busy,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "smooth", children: "smooth\uFF08\u9ED8\u8BA4 smoothstep\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "linear", children: "linear \u5300\u901F" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "out", children: "out \u524D\u5FEB\u540E\u6162" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "in", children: "in \u524D\u6162\u540E\u5FEB" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u666F\u6DF1\u865A\u5316\uFF080=\u5168\u6E05\u6670\uFF09",
          numInput(config.dof ?? 0.5, (n) => setGlobal("dof", Math.max(0, Math.min(1, n))), 0.05, 0, 1)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u624B\u6301\u5FAE\u6296\uFF080=\u65E0\uFF09",
          numInput(config.handheld ?? 0, (n) => setGlobal("handheld", Math.max(0, Math.min(1, n))), 0.05, 0, 1)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u666F\u6DF1\u53EA\u865A\u5316\u8FDC\u666F\u677F\uFF1B\u624B\u6301\u7528\u56FA\u5B9A\u79CD\u5B50\u6296\u52A8\uFF0C\u540C\u53C2\u6570\u53EF\u590D\u73B0\u3002" }),
        focus && focusOverride ? /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2 border-t border-ws-border pt-2.5", children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("strong", { children: [
              "\u8986\u76D6 ",
              focus
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", className: "linkish", onClick: () => clearPanelOverride(focus), children: "\u6E05\u9664\u8986\u76D6" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u65F6\u957F",
            numInput(focusOverride.seconds ?? config.seconds, (n) => setPanelOverride(focus, { seconds: n }), 0.1, 0.5, 30)
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u89C6\u5DEE\u5F3A\u5EA6",
            numInput(
              focusOverride.strength ?? config.strength,
              (n) => setPanelOverride(focus, { strength: n }),
              1,
              0,
              80
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u8FD0\u955C",
            /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
              Select,
              {
                value: focusOverride.motion ?? config.motion ?? "push",
                onChange: (event) => setPanelOverride(focus, { motion: event.target.value }),
                disabled: busy,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "push", children: "\u63A8\u955C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "left", children: "\u5411\u5DE6" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "right", children: "\u5411\u53F3" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "tilt-up", children: "\u5411\u4E0A\u6447" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "tilt-down", children: "\u5411\u4E0B\u6447" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "breathe", children: "\u547C\u5438" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "still", children: "\u9759\u6B62" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u7F13\u52A8",
            /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
              Select,
              {
                value: focusOverride.ease ?? config.ease ?? "smooth",
                onChange: (event) => setPanelOverride(focus, { ease: event.target.value }),
                disabled: busy,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "smooth", children: "smooth" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "linear", children: "linear" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "out", children: "out" }),
                  /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "in", children: "in" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u666F\u6DF1",
            numInput(
              focusOverride.dof ?? config.dof ?? 0.5,
              (n) => setPanelOverride(focus, { dof: Math.max(0, Math.min(1, n)) }),
              0.05,
              0,
              1
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
            "\u624B\u6301",
            numInput(
              focusOverride.handheld ?? config.handheld ?? 0,
              (n) => setPanelOverride(focus, { handheld: Math.max(0, Math.min(1, n)) }),
              0.05,
              0,
              1
            )
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u70B9\u5DE6\u4FA7\u4E00\u683C\u53EF\u5355\u72EC\u6539\u65F6\u957F / \u5F3A\u5EA6 / \u8FD0\u955C\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u58F0\u97F3", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u58F0\u97F3" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u97F3\u8F68\u6765\u6E90",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.audio?.mode ?? "reuse",
              onChange: (event) => setAudio("mode", event.target.value),
              disabled: busy,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "none", children: "\u65E0\u914D\u97F3\uFF08\u753B\u9762 only\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "reuse", children: "\u7528\u5DF2\u6709\u914D\u97F3\uFF08dub/lines\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "tts", children: "\u7F3A\u5219\u73B0\u573A\u751F\u6210\uFF08\u6709\u58F0\u6F2B\u753B\u540C\u6B3E\uFF09" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u683C\u5185\u53E5\u95F4\u9694\uFF08\u79D2\uFF09",
          numInput(config.audio?.gapSeconds ?? 0.15, (n) => setAudio("gapSeconds", n), 0.05, 0, 2)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u97F3\u9891\u6BD4\u955C\u5934\u957F\u65F6",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.audio?.overflow ?? "trim",
              onChange: (event) => setAudio("overflow", event.target.value),
              disabled: busy || config.audio?.mode === "none",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "trim", children: "\u622A\u65AD\uFF08trim\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "extend", children: "\u5EF6\u957F\u753B\u9762\uFF08extend\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "speed", children: "\u8F7B\u5FAE\u52A0\u901F \u22641.15\xD7\uFF08speed\uFF09" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("p", { className: "text-ws-dim", children: [
          "\u914D\u97F3\u6587\u4EF6\u5728\u5DE5\u7A0B\u7684 ",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("code", { children: "dub/lines/" }),
          "\u3002\u4F18\u5148\u590D\u7528\u6709\u58F0\u9875\u5DF2\u5BFC\u51FA\u7684 wav\uFF0C\u4E0D\u53E6\u8D77\u4E00\u5957 TTS\u3002"
        ] }),
        focus && view.panels.find((p) => p.id === focus)?.audio ? /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("p", { className: "text-ws-dim", children: [
          focus,
          "\uFF1A",
          view.panels.find((p) => p.id === focus).audio.detail
        ] }) : null
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u5B57\u5E55", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u5B57\u5E55" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              className: "size-3.5 accent-[var(--color-ws-brand)]",
              type: "checkbox",
              checked: (config.subtitle?.mode ?? "dub") === "dub",
              disabled: busy,
              onChange: (event) => setSubtitle("mode", event.target.checked ? "dub" : "none")
            }
          ),
          "\u70E7\u5F55\u5B57\u5E55\uFF08\u6709\u58F0\u6F2B\u753B\u540C\u6B3E\u5B57\u4F53\u6392\u7248\uFF09"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              className: "size-3.5 accent-[var(--color-ws-brand)]",
              type: "checkbox",
              checked: config.subtitle?.showSpeaker ?? true,
              disabled: busy || config.subtitle?.mode === "none",
              onChange: (event) => setSubtitle("showSpeaker", event.target.checked)
            }
          ),
          "\u663E\u793A\u8BF4\u8BDD\u4EBA\uFF08\u300C\u89D2\u8272\uFF1A\u53F0\u8BCD\u300D\uFF09"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u5B57\u53F7\u6BD4\u4F8B",
          numInput(
            config.subtitle?.fontScale ?? 1,
            (n) => setSubtitle("fontScale", n),
            0.05,
            0.5,
            2
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u5E95\u8FB9\u8DDD\uFF08px\uFF09",
          numInput(
            config.subtitle?.bottomMargin ?? 24,
            (n) => setSubtitle("bottomMargin", Math.round(n)),
            1,
            0,
            120
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u5B57\u5E55\u53E0\u5728\u753B\u9762\u5E95\u90E8\u6B63\u4E2D\uFF1B\u5B57\u4F53\u4E0E\u65AD\u884C\u4E0E\u6709\u58F0\u6F2B\u753B frames \u5171\u7528\u540C\u4E00\u5957\u903B\u8F91\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u8865\u5E27", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u8865\u5E27" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u8865\u5E27\u65B9\u5F0F",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.interp?.mode ?? "none",
              onChange: (event) => setInterp("mode", event.target.value),
              disabled: busy,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "none", children: "\u4E0D\u8865\uFF08\u6E90\u5E27\u7387\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "blend", children: "\u6DF7\u5408\uFF08\u5FEB\uFF0C\u8FD0\u52A8\u5904\u6709\u91CD\u5F71\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "mci", children: "\u8FD0\u52A8\u8865\u507F\uFF08\u6162\uFF0C\u660E\u663E\u66F4\u987A\uFF09" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u76EE\u6807\u5E27\u7387",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.interp?.fps ?? 60,
              onChange: (event) => setInterp("fps", Number(event.target.value)),
              disabled: busy,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: 48, children: "48" }),
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: 60, children: "60" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u8865\u5E27\u5728\u5B57\u5E55\u70E7\u5F55\u4E4B\u540E\u505A\uFF0C\u97F3\u9891\u539F\u6837\u4FDD\u7559\uFF1B\u8FD0\u52A8\u8865\u507F\u6700\u6162\uFF0C\u957F\u7247\u8981\u7B49\u4E00\u4F1A\u513F\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u80CC\u666F\u97F3\u4E50", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u80CC\u666F\u97F3\u4E50" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              className: "size-3.5 accent-[var(--color-ws-brand)]",
              type: "checkbox",
              checked: (config.bgm?.mode ?? "none") === "file",
              disabled: busy,
              onChange: (event) => setBgm("mode", event.target.checked ? "file" : "none")
            }
          ),
          "\u542F\u7528\u80CC\u666F\u97F3\u4E50"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u66F2\u76EE\uFF08media\\bgm\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(
            Select,
            {
              value: config.bgm?.file ?? "",
              disabled: busy,
              onChange: (event) => {
                setBgm("file", event.target.value);
                if (event.target.value) setBgm("mode", "file");
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: "", children: "\u2014 \u9009\u4E00\u9996 \u2014" }),
                bgmFiles.map((item) => /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("option", { value: item.name, children: item.name }, item.name))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center", flexWrap: "wrap" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", disabled: busy || uploading, onClick: () => fileInputRef.current?.click(), children: uploading ? "\u5BFC\u5165\u4E2D\u2026" : "\u5BFC\u5165\u97F3\u4E50" }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", disabled: busy, onClick: () => void revealBgm(), children: "\u6253\u5F00\u6587\u4EF6\u5939" }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", disabled: busy, onClick: () => void loadBgm(), children: "\u5237\u65B0\u66F2\u76EE" }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              ref: fileInputRef,
              type: "file",
              accept: "audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac",
              multiple: true,
              hidden: true,
              onChange: (event) => void uploadBgm(event.target.files)
            }
          ),
          bgmError ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("span", { className: "text-ws-dim", children: bgmError }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u97F3\u91CF ",
          Math.round((config.bgm?.volume ?? 0.25) * 100),
          "%",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              type: "range",
              min: 0,
              max: 1,
              step: 0.05,
              value: config.bgm?.volume ?? 0.25,
              disabled: busy,
              onChange: (event) => setBgm("volume", Number(event.target.value))
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u6DE1\u5165\uFF08\u79D2\uFF09",
          numInput(config.bgm?.fadeIn ?? 1, (n) => setBgm("fadeIn", n), 0.5, 0, 10)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "grid gap-1.5 text-ws-dim", children: [
          "\u6DE1\u51FA\uFF08\u79D2\uFF09",
          numInput(config.bgm?.fadeOut ?? 2, (n) => setBgm("fadeOut", n), 0.5, 0, 10)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              className: "size-3.5 accent-[var(--color-ws-brand)]",
              type: "checkbox",
              checked: config.bgm?.loop ?? true,
              disabled: busy,
              onChange: (event) => setBgm("loop", event.target.checked)
            }
          ),
          "\u5FAA\u73AF\u64AD\u653E"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(
            "input",
            {
              className: "size-3.5 accent-[var(--color-ws-brand)]",
              type: "checkbox",
              checked: config.bgm?.duck ?? true,
              disabled: busy,
              onChange: (event) => setBgm("duck", event.target.checked)
            }
          ),
          "\u6709\u4EBA\u58F0\u65F6\u538B\u4F4E\u97F3\u4E50"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u53EA\u91CD\u7F16\u97F3\u9891\uFF0C\u89C6\u9891\u4E0D\u4E8C\u6B21\u538B\u7F29\uFF1Bduck \u5931\u8D25\u4F1A\u81EA\u52A8\u964D\u7EA7\u6210\u56FA\u5B9A\u97F3\u91CF\u3002" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("div", { hidden: tab !== "\u5B8C\u6210", children: /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("h2", { className: "m-0", children: "\u5B8C\u6210" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "flex flex-wrap items-center gap-2", style: { gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", disabled: saving || busy, onClick: () => void saveConfig(), children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u53C2\u6570" }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", className: "w-full text-center", disabled: !selected.length || busy || pending, onClick: () => void generate(), children: busy || pending ? "\u751F\u6210\u4E2D\u2026" : `\u751F\u6210\uFF08${selected.length} \u683C\uFF09` }),
        busy ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { tone: "danger", busy: cancelling, onClick: () => void cancelGeneration(), children: "\u53D6\u6D88\u751F\u6210" }) : null
      ] }),
      notice ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", role: "status", children: notice }) : null,
      error ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(PageError, { children: error }) : null,
      job ? /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("p", { className: "text-ws-dim", children: [
        "\u4F5C\u4E1A ",
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("code", { children: job.id }),
        " \xB7 ",
        job.status,
        job.status === "succeeded" ? /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)(import_jsx_runtime40.Fragment, { children: [
          " \xB7 ",
          /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Button, { type: "button", className: "linkish", onClick: () => void reveal(), children: "\u6253\u5F00\u4EA7\u7269\u76EE\u5F55" })
        ] }) : null
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "grid gap-2", style: { gap: 6 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("div", { className: "flex flex-wrap items-center gap-2 justify-between", style: { alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("label", { className: "flex flex-wrap items-center gap-2", style: { gap: 6, alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("input", { className: "size-3.5 accent-[var(--color-ws-brand)]", type: "checkbox", checked: showLog, onChange: (event) => setShowLog(event.target.checked) }),
            "\u663E\u793A\u65E5\u5FD7"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime40.jsxs)("span", { className: "text-ws-dim", children: [
            progressPercent(log, job?.status),
            "%"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime40.jsx)(Progress, { label: "\u52A8\u753B\u751F\u6210\u8FDB\u5EA6", done: progressPercent(log, job?.status), total: 100 }),
        showLog && log ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("pre", { className: "m-0 max-h-[180px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-surface px-2.5 py-2 font-ws-mono text-[12px]", children: log }) : null
      ] }),
      videoSrc ? /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("video", { controls: true, preload: "metadata", src: videoSrc, style: { width: "100%", maxHeight: 420 } }, videoSrc) : /* @__PURE__ */ (0, import_jsx_runtime40.jsx)("p", { className: "text-ws-dim", children: "\u751F\u6210\u540E\u4F1A\u5728\u8FD9\u91CC\u9884\u89C8 mp4\u3002" })
    ] })
  ] });
}

// packages/ui/src/app/project-pages.tsx
var import_jsx_runtime41 = require("react/jsx-runtime");
function ProjectPage({ name, section, error, loading, flush = false, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime41.jsxs)(ListPage, { className: flush ? "flex h-full min-h-0 flex-col overflow-hidden pb-4" : "h-full min-h-0 overflow-auto", children: [
    /* @__PURE__ */ (0, import_jsx_runtime41.jsxs)("header", { className: "mb-3 flex flex-none flex-wrap items-center justify-between gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime41.jsx)("h1", { children: name }),
      /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(Link, { href: `/${section}`, children: "\u8FD4\u56DE\u5217\u8868" })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(PageError, { children: error }) : null,
    loading && !error ? /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(PageLoading, { children: "\u8BFB\u53D6\u5DE5\u7A0B\u2026" }) : null,
    children
  ] });
}
function ScriptWorkspacePage({ name }) {
  const load2 = (0, import_react41.useCallback)(async (signal) => {
    const [detail, list] = await Promise.all([scriptClient.detail(name, signal), scriptClient.list(signal)]);
    if (!detail.script) throw Error("Missing script");
    return { ...detail, options: list.options ?? { characters: [], styles: [], negatives: [] } };
  }, [name]);
  const { data, error } = useDomainResource(load2, "script", name);
  return /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(ProjectPage, { name: data?.script.title || name, section: "script", error, loading: !data, flush: true, children: data ? /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(ScriptEditor, { name, initial: data.script, initialHandedOff: data.handedOff, options: data.options }) : null });
}
function DubWorkspacePage({ name }) {
  const load2 = (0, import_react41.useCallback)((signal) => dubClient.detail(name, signal), [name]);
  const { data, error } = useDomainResource(load2, "dub", name);
  return /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(ProjectPage, { name: data?.title || name, section: "dub", error, loading: !data, children: data ? /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(DubProject, { initial: data }) : null });
}
function AnimateWorkspacePage({ name }) {
  const load2 = (0, import_react41.useCallback)((signal) => animateClient.detail(name, signal), [name]);
  const { data, error } = useDomainResource(load2, "animate", name);
  return /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(ProjectPage, { name: data?.title || name, section: "animate", error, loading: !data, children: data ? /* @__PURE__ */ (0, import_jsx_runtime41.jsx)(AnimateProject, { initial: data }) : null });
}

// packages/ui/src/hub/hub-index.tsx
var import_react42 = require("react");

// packages/ui/src/hub/flow-model.ts
var SERVICE_ROLE = {
  comfyui: "\u9010\u683C\u51FA\u56FE \xB7 \u62FC\u9875",
  gptsovits: "\u9010\u53E5\u5408\u6210 \xB7 \u5BFC\u51FA\u65F6\u8D77 9880",
  "indextts-worker": "\u5FF5\u7A3F wav",
  indextts: "\u624B\u52A8\u9875\u9762",
  uvr: "\u4EBA\u58F0 / \u4F34\u594F\u5206\u79BB",
  rvc: "\u6362\u58F0"
};
function serviceRole(id) {
  return SERVICE_ROLE[id] ?? "\u670D\u52A1";
}
function serviceState(service) {
  if (!service) return "loading";
  if (service.pinned) return "pinned";
  return service.listening ? "listening" : "stopped";
}
function serviceStateLabel(service) {
  switch (serviceState(service)) {
    case "loading":
      return "\u8BFB\u53D6\u4E2D\u2026";
    case "pinned":
      return "\u5360\u7528\u4E2D";
    case "listening":
      return "\u5728\u542C";
    default:
      return "\u5DF2\u505C\u6B62";
  }
}
function serviceHint(service) {
  if (!service?.listening) return null;
  if (service.pinned) return "\u6253\u5F00\u539F\u9875\u9762\u4F1A\u5360 GPU\uFF0C\u522B\u7684\u670D\u52A1\u8981\u7B49\u5B83\u505C\u4E0B\u3002";
  if (!service.owned) return "\u5916\u90E8\u8FDB\u7A0B\u5728\u542C\uFF0C\u542F\u52A8\u522B\u7684 GPU \u670D\u52A1\u524D\u5148\u505C\u5B83\u3002";
  return null;
}
function serviceMeta(service) {
  if (!service) return null;
  if (service.owned) return "\u672C\u63D2\u4EF6\u542F\u52A8";
  return service.listening ? "\u5916\u90E8\u8FDB\u7A0B" : null;
}

// packages/ui/src/hub/flow.tsx
var import_jsx_runtime42 = require("react/jsx-runtime");
var FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand";
var PRODUCT = "box-border flex w-full items-center gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--color-ws-brand)_28%,var(--color-ws-border))] bg-[color-mix(in_srgb,var(--color-ws-brand)_8%,var(--color-ws-surface))] p-2.5 shadow-ws-card text-ws-text";
var PRODUCT_LINK = `${PRODUCT} no-underline transition-colors hover:border-ws-brand hover:bg-ws-raised ${FOCUS}`;
var PRODUCT_ICON = "inline-flex flex-none text-ws-brand";
var PRODUCT_COPY = "flex min-w-0 flex-1 flex-col gap-px";
var PRODUCT_TITLE = "text-[13.5px] font-[650] leading-[1.3]";
var PRODUCT_DETAIL = "text-[11px] leading-[1.4] text-ws-dim";
var PRODUCT_CTA = "inline-flex flex-none items-center text-ws-brand";
var ARTIFACT = "box-border flex w-full items-center gap-2 rounded-lg border border-ws-border bg-ws-surface px-2.5 py-1.5 text-ws-text shadow-ws-soft";
var ARTIFACT_LINK = `${ARTIFACT} no-underline transition-colors hover:border-ws-border-strong hover:bg-ws-raised ${FOCUS}`;
var ARTIFACT_STATIC = `${ARTIFACT} bg-ws-canvas`;
var ARTIFACT_ICON = "inline-flex flex-none text-ws-dim";
var ARTIFACT_COPY = "flex min-w-0 flex-1 flex-col gap-px";
var ARTIFACT_TITLE = "text-[12px] font-[650] leading-[1.35]";
var ARTIFACT_DETAIL = "truncate text-[11px] leading-[1.4] text-ws-dim max-[1240px]:whitespace-normal max-[600px]:break-words";
var ARTIFACT_CTA = "inline-flex flex-none items-center text-ws-brand";
var SERVICE = "box-border group flex w-full min-w-0 flex-col gap-1.5 rounded-[10px] border border-ws-border bg-[color-mix(in_srgb,var(--color-ws-brand)_5%,var(--color-ws-surface))] p-2 shadow-ws-soft data-[state=listening]:border-[color-mix(in_srgb,var(--color-ws-ok)_30%,var(--color-ws-border))] data-[state=pinned]:border-[color-mix(in_srgb,var(--color-ws-warn)_34%,var(--color-ws-border))]";
var SERVICE_HEAD = "flex min-w-0 items-start gap-[7px]";
var SERVICE_ICON = "mt-px inline-flex flex-none text-ws-dim";
var SERVICE_COPY = "flex min-w-0 flex-col gap-px";
var SERVICE_NAME = "truncate text-[12.5px] font-[650] leading-[1.35]";
var SERVICE_ROLE2 = "text-[11px] leading-[1.35] text-ws-dim";
var PORT = "ml-auto flex-none pt-px font-ws-mono text-[11px] text-ws-dim tabular-nums";
var STATE = "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-[1.4]";
var DOT = "size-[7px] flex-none rounded-full bg-ws-idle data-[state=listening]:bg-ws-ok data-[state=pinned]:bg-ws-warn";
var STATE_LABEL = "font-semibold text-ws-text group-data-[state=stopped]:font-normal group-data-[state=stopped]:text-ws-dim group-data-[state=loading]:font-normal group-data-[state=loading]:text-ws-dim";
var META = "text-ws-dim";
var HINT = "m-0 text-[11px] leading-[1.45] text-[color-mix(in_srgb,var(--color-ws-warn)_55%,var(--color-ws-text))]";
var ACTIONS = "grid grid-cols-2 gap-1";
var ACTION = "w-full px-1 py-[3px] text-[12.5px]";
var ACCESSORY = "mt-px border-t border-ws-border pt-[5px]";
var ACCESSORY_ROW = "flex flex-wrap items-center gap-x-[5px] gap-y-[3px] text-[11px] leading-[1.4]";
var ACCESSORY_NAME = "text-ws-dim";
var ACCESSORY_PORT = "font-ws-mono text-[11px] text-ws-dim tabular-nums";
var ACCESSORY_STATE = "text-ws-dim";
var ACCESSORY_ACTIONS = "ml-auto flex flex-wrap gap-0.5";
var ACCESSORY_BTN = "box-border border-0 bg-transparent px-0.5 py-px text-[11px] leading-[1.3] text-ws-brand hover:underline disabled:cursor-not-allowed disabled:text-ws-idle disabled:no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ws-brand";
function FlowIcon({ kind, size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(
    "svg",
    {
      viewBox: "0 0 20 20",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.4,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: kind === "theme" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M10 2.6l1.7 5 5 1.7-5 1.7-1.7 5-1.7-5-5-1.7 5-1.7z" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M16.2 14.4l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" })
      ] }) : kind === "script" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M5 2.8h6.5L15 6.3v10.9H5z" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M11.5 2.8v3.5H15" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M7.3 9h5.4M7.3 12h5.4M7.3 15h3.2" })
      ] }) : kind === "comic" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("rect", { x: "2.8", y: "3.4", width: "14.4", height: "13.2", rx: "1.6" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("circle", { cx: "7", cy: "7.6", r: "1.2" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M3.4 14.5l4.2-4.1 3.1 3 2.3-2.2 3.6 3.5" })
      ] }) : kind === "dub" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("rect", { x: "2.8", y: "4", width: "14.4", height: "12", rx: "1.8" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M8.2 7.4l4.4 2.6-4.4 2.6z" })
      ] }) : kind === "live2d" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M10 2.8l7 3.4-7 3.4-7-3.4z" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M3 10.2l7 3.4 7-3.4M3 13.6l7 3.4 7-3.4" })
      ] }) : kind === "jobs" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("rect", { x: "3.2", y: "3.2", width: "13.6", height: "13.6", rx: "2" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M6.4 7.2h7.2M6.4 10.2h7.2M6.4 13.2h4.4" })
      ] }) : kind === "audio" ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(import_jsx_runtime42.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M3 10h1.5M6.4 6.2v7.6M9.8 4v12M13.2 7v6M16.6 8.6v2.8" }) }) : /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("circle", { cx: "10", cy: "10", r: "7" }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("circle", { cx: "10", cy: "10", r: "1.8" })
      ] })
    }
  );
}
function RouteStep({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("div", { className: "ws-route-step relative min-w-0", children });
}
function ProductRootNode({
  icon,
  title,
  detail,
  href,
  cta = "\u6253\u5F00"
}) {
  const body = /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: PRODUCT_ICON, children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(FlowIcon, { kind: icon, size: 18 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("span", { className: PRODUCT_COPY, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("strong", { className: PRODUCT_TITLE, children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: PRODUCT_DETAIL, children: detail })
    ] }),
    href ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: PRODUCT_CTA, "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("svg", { viewBox: "0 0 12 12", width: "11", height: "11", fill: "none", stroke: "currentColor", strokeWidth: "1.4", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M2.4 6h7.2M6.8 3.2L9.6 6l-2.8 2.8", strokeLinecap: "round", strokeLinejoin: "round" }) }) }) : null
  ] });
  return href ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(Link, { href, className: PRODUCT_LINK, title: `${cta}\uFF1A${title}`, children: body }) : /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("div", { className: PRODUCT, children: body });
}
function ServiceAccessory({
  service,
  label,
  pending,
  onAct
}) {
  const state = serviceState(service);
  const isPending = Boolean(pending && service && pending.id === service.id);
  const listening = Boolean(service?.listening);
  const run = (action) => {
    if (!service) return;
    onAct(service.id, action);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("div", { className: ACCESSORY_ROW, children: [
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: DOT, "data-state": state, "aria-hidden": "true" }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ACCESSORY_NAME, children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ACCESSORY_PORT, children: service ? `:${service.port}` : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ACCESSORY_STATE, children: serviceStateLabel(service) }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("span", { className: ACCESSORY_ACTIONS, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("button", { type: "button", className: ACCESSORY_BTN, disabled: !service || isPending, onClick: () => run(listening ? "stop" : "start"), children: listening ? "\u505C\u6B62" : "\u542F\u52A8" }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(
        "button",
        {
          type: "button",
          className: ACCESSORY_BTN,
          disabled: !service?.url || isPending,
          onClick: () => run("open"),
          title: service?.url ? `\u6253\u5F00 ${service.url}` : "\u8FD9\u4E2A\u9875\u9762\u4E0D\u5B58\u5728",
          children: "\u6253\u5F00"
        }
      )
    ] })
  ] });
}
function ArtifactNode({
  icon,
  title,
  detail,
  href,
  cta = "\u6253\u5F00"
}) {
  const body = /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)(import_jsx_runtime42.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ARTIFACT_ICON, children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(FlowIcon, { kind: icon }) }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("span", { className: ARTIFACT_COPY, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("strong", { className: ARTIFACT_TITLE, children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ARTIFACT_DETAIL, children: detail })
    ] }),
    href ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: ARTIFACT_CTA, "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("svg", { viewBox: "0 0 12 12", width: "11", height: "11", fill: "none", stroke: "currentColor", strokeWidth: "1.4", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("path", { d: "M2.4 6h7.2M6.8 3.2L9.6 6l-2.8 2.8", strokeLinecap: "round", strokeLinejoin: "round" }) }) }) : null
  ] });
  return href ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(Link, { href, className: ARTIFACT_LINK, title: `${cta}\uFF1A${title}`, children: body }) : /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("div", { className: ARTIFACT_STATIC, children: body });
}
function ServiceNode({
  service,
  fallbackLabel,
  role,
  icon = "comic",
  pending,
  onAct,
  accessory
}) {
  const state = serviceState(service);
  const label = service?.label ?? fallbackLabel;
  const isPending = Boolean(pending && service && pending.id === service.id);
  const pendingAction = isPending ? pending?.action : null;
  const hint = serviceHint(service);
  const meta = serviceMeta(service);
  const listening = Boolean(service?.listening);
  const run = (action) => {
    if (!service) return;
    onAct(service.id, action);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("article", { className: SERVICE, "data-state": state, "aria-label": `${label} \u670D\u52A1`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("div", { className: SERVICE_HEAD, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: SERVICE_ICON, children: /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(FlowIcon, { kind: icon }) }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("div", { className: SERVICE_COPY, children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("strong", { className: SERVICE_NAME, children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: SERVICE_ROLE2, children: role || serviceRole(service?.id ?? "") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("details", { className: PORT, children: [
        /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("summary", { children: "\u8FDE\u63A5" }),
        service ? `\u7AEF\u53E3 ${service.port}` : "\u5C1A\u672A\u8BFB\u53D6"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("div", { className: STATE, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: DOT, "data-state": state, "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: STATE_LABEL, children: serviceStateLabel(service) }),
      meta ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: META, children: meta }) : null,
      service?.gpu && listening ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("span", { className: META, children: "\u5360\u7528 GPU" }) : null
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("p", { className: HINT, children: hint }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime42.jsxs)("div", { className: ACTIONS, children: [
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(Button, { className: ACTION, disabled: !service || isPending, onClick: () => run(listening ? "stop" : "start"), children: pendingAction === "start" ? "\u542F\u52A8\u4E2D\u2026" : pendingAction === "stop" ? "\u505C\u6B62\u4E2D\u2026" : listening ? "\u505C\u6B62" : "\u542F\u52A8" }),
      /* @__PURE__ */ (0, import_jsx_runtime42.jsx)(
        Button,
        {
          className: ACTION,
          disabled: !service?.url || isPending,
          onClick: () => run("open"),
          title: service?.url ? `\u6253\u5F00 ${service.url}` : "\u8FD9\u4E2A\u670D\u52A1\u6CA1\u6709\u9875\u9762",
          children: pendingAction === "open" ? "\u6253\u5F00\u4E2D\u2026" : "\u6253\u5F00"
        }
      )
    ] }),
    accessory ? /* @__PURE__ */ (0, import_jsx_runtime42.jsx)("div", { className: ACCESSORY, children: accessory }) : null
  ] });
}

// packages/ui/src/hub/hub-index.tsx
var import_jsx_runtime43 = require("react/jsx-runtime");
async function load(path, pick) {
  try {
    const response = await fetch(api(path), { cache: "no-store" });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) return { status: "error" };
    return { status: "ok", data: pick(body) };
  } catch {
    return { status: "error" };
  }
}
function statLine(state, text) {
  if (state.status === "loading") return "\u8BFB\u53D6\u4E2D\u2026";
  if (state.status === "error") return "\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u70B9\u4E0A\u65B9\u300C\u91CD\u65B0\u63A2\u6D4B\u300D\uFF1B\u4ECD\u5931\u8D25\u65F6\u68C0\u67E5\u670D\u52A1\u8FDE\u63A5";
  return text;
}
function HubIndex({
  runtime,
  buildStamp = "",
  buildId = ""
}) {
  const [comic, setComic] = (0, import_react42.useState)({ status: "loading" });
  const [script, setScript] = (0, import_react42.useState)({ status: "loading" });
  const [dub, setDub] = (0, import_react42.useState)({ status: "loading" });
  const [statsBusy, setStatsBusy] = (0, import_react42.useState)(true);
  const loadStats = (0, import_react42.useCallback)(async () => {
    setStatsBusy(true);
    const [comicState, scriptState, dubState] = await Promise.all([
      load("/comic", (body) => {
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          generated: projects.reduce((sum, item) => sum + Number(item.generated ?? 0), 0),
          pages: projects.reduce((sum, item) => sum + Number(item.composed ?? 0), 0)
        };
      }),
      load("/script", (body) => {
        const scripts = Array.isArray(body.scripts) ? body.scripts : [];
        return {
          scripts: scripts.length,
          handedOff: scripts.filter((item) => Boolean(item.handedOff)).length
        };
      }),
      load("/dub", (body) => {
        const summary = body.summary ?? {};
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          speakers: Number(summary.speakerCount ?? 0),
          refMissing: Array.isArray(summary.refMissing) ? summary.refMissing.length : 0
        };
      })
    ]);
    setComic(comicState);
    setScript(scriptState);
    setDub(dubState);
    setStatsBusy(false);
  }, []);
  (0, import_react42.useEffect)(() => {
    void loadStats();
  }, [loadStats]);
  const reload = (0, import_react42.useCallback)(() => {
    void loadStats();
    void runtime.load();
  }, [loadStats, runtime.load]);
  const byId = (id) => runtime.services?.find((item) => item.id === id);
  const busy = statsBusy || runtime.busy;
  const total = runtime.services?.length ?? 0;
  const servicePill = runtime.services == null ? "\u8BFB\u53D6\u670D\u52A1\u2026" : runtime.running > 0 ? `${runtime.running}/${total} \u4E2A\u670D\u52A1\u5728\u542C` : "\u5168\u90E8\u670D\u52A1\u505C\u6B62";
  const comfy = (role) => /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
    ServiceNode,
    {
      service: byId("comfyui"),
      fallbackLabel: "ComfyUI",
      role,
      icon: "comic",
      pending: runtime.pending,
      onAct: (id, action) => void runtime.act(id, action)
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)(
    "div",
    {
      className: "h-full overflow-auto bg-ws-canvas px-7 pt-5 pb-10 font-ws-sans text-ws-text",
      "data-ws-build": buildId,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("header", { className: "mb-5 flex flex-wrap items-start justify-between gap-y-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("h1", { className: "m-0 text-[22px] font-semibold", children: "\u6982\u89C8" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("p", { className: "mt-2 mb-0 max-w-[68ch] leading-relaxed text-ws-dim", children: "\u9009\u62E9\u5236\u4F5C\u5165\u53E3\u5F00\u59CB\uFF0C\u6216\u7EE7\u7EED\u914D\u97F3\u4E0E\u52A8\u753B\u3002\u6280\u672F\u8DEF\u7EBF\u548C\u670D\u52A1\u5F00\u5173\u5728\u4E0B\u65B9\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "flex flex-none items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Pill, { state: runtime.running > 0 ? "on" : "off", children: servicePill }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Button, { onClick: reload, busy, children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u91CD\u65B0\u63A2\u6D4B" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("nav", { "aria-label": "\u5F00\u59CB\u5236\u4F5C", className: "mb-5 grid gap-3 rounded-lg border border-ws-border bg-ws-surface p-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "flex flex-wrap items-center gap-4", children: [
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("strong", { children: "\u5F00\u59CB\u5236\u4F5C" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/script", children: "\u811A\u672C\u6784\u5EFA" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/comic", children: "\u6F2B\u753B\u6784\u5EFA" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/jobs", children: "\u5355\u6B21\u751F\u6210" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/cloud", children: "\u4E91\u7AEF\u751F\u6210 \xB7 \u72EC\u7ACB\u9996\u5E27\u89C6\u9891" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "flex flex-wrap items-center gap-4", children: [
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("strong", { children: "\u7EE7\u7EED\u5236\u4F5C / \u8D44\u6E90\u4E0E\u73AF\u5883" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/dub", children: "\u6709\u58F0\u6F2B\u753B" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/animate", children: "\u52A8\u753B\u751F\u6210" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/models", children: "\u6A21\u578B\u7BA1\u7406" }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(Link, { href: "/settings", children: "\u5DE5\u4F5C\u7AD9\u8BBE\u7F6E" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("h2", { className: "mb-3 text-[16px] font-semibold", children: "\u6280\u672F\u8DEF\u7EBF\u4E0E\u670D\u52A1" }),
        /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RuntimeNotice, { runtime }),
        /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "min-w-0", children: [
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "grid grid-cols-1 items-start gap-[22px] min-[800px]:grid-cols-2 min-[1241px]:grid-cols-3 min-[1700px]:grid-cols-5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("section", { className: "grid min-w-0 gap-1.5", "aria-label": "\u6709\u58F0\u6F2B\u753B\u8DEF\u7EBF", children: [
              /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                ProductRootNode,
                {
                  icon: "dub",
                  title: "\u6709\u58F0\u6F2B\u753B",
                  detail: statLine(
                    dub,
                    dub.status === "ok" ? `${dub.data.projects} \u90E8\u53EF\u914D\u97F3 \xB7 ${dub.data.speakers} \u4E2A\u8BF4\u8BDD\u4EBA \xB7 \u7F3A\u53C2\u8003\u97F3 ${dub.data.refMissing}` : ""
                  ),
                  href: "/dub",
                  cta: "\u6253\u5F00\u6709\u58F0"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "relative min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ArtifactNode,
                  {
                    icon: "script",
                    title: "\u811A\u672C",
                    detail: statLine(script, script.status === "ok" ? `${script.data.scripts} \u4EFD\u7A3F \xB7 \u5DF2\u4EA4\u63A5 ${script.data.handedOff}` : ""),
                    href: "/script",
                    cta: "\u6253\u5F00\u811A\u672C"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: comfy("\u9010\u683C\u51FA\u56FE \xB7 \u62FC\u9875") }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ArtifactNode,
                  {
                    icon: "comic",
                    title: "\u6F2B\u753B",
                    detail: statLine(
                      comic,
                      comic.status === "ok" ? `${comic.data.projects} \u4E2A\u9879\u76EE \xB7 ${comic.data.generated} \u683C / ${comic.data.pages} \u9875` : ""
                    ),
                    href: "/comic",
                    cta: "\u6253\u5F00\u6F2B\u753B"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ServiceNode,
                  {
                    service: byId("gptsovits"),
                    fallbackLabel: "GPT-SoVITS",
                    role: "\u9010\u53E5\u5408\u6210 \xB7 \u5BFC\u51FA\u65F6\u8D77 9880",
                    icon: "audio",
                    pending: runtime.pending,
                    onAct: (id, action) => void runtime.act(id, action)
                  }
                ) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("section", { className: "grid min-w-0 gap-1.5", "aria-label": "\u5FF5\u7A3F wav \u8DEF\u7EBF", children: [
              /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                ProductRootNode,
                {
                  icon: "audio",
                  title: "\u5FF5\u7A3F wav",
                  detail: "IndexTTS \xB7 \u72EC\u7ACB\u5FF5\u7A3F\u4EA7\u7269\uFF0C\u4E0D\u53C2\u4E0E\u6709\u58F0\u6F2B\u753B\u6210\u7247"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "relative min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ArtifactNode, { icon: "script", title: "\u6587\u7A3F", detail: "\u624B\u586B\u6216\u7C98\u8D34" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ServiceNode,
                  {
                    service: byId("indextts-worker"),
                    fallbackLabel: "IndexTTS \u5FF5\u7A3F",
                    role: "\u5FF5\u7A3F wav",
                    icon: "audio",
                    pending: runtime.pending,
                    onAct: (id, action) => void runtime.act(id, action),
                    accessory: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                      ServiceAccessory,
                      {
                        service: byId("indextts"),
                        label: "\u624B\u52A8\u9875\u9762",
                        pending: runtime.pending,
                        onAct: (id, action) => void runtime.act(id, action)
                      }
                    )
                  }
                ) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("section", { className: "grid min-w-0 gap-1.5", "aria-label": "\u7FFB\u5531\u8DEF\u7EBF", children: [
              /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ProductRootNode, { icon: "audio", title: "\u7FFB\u5531", detail: "\u4EBA\u58F0 + \u4F34\u594F\uFF0C\u7D20\u6750\u53EF\u72EC\u7ACB\u5F00\u59CB" }),
              /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "relative min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ArtifactNode, { icon: "source", title: "\u539F\u66F2", detail: "\u97F3\u9891\u7D20\u6750" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ServiceNode,
                  {
                    service: byId("uvr"),
                    fallbackLabel: "UVR5",
                    role: "\u4EBA\u58F0 / \u4F34\u594F\u5206\u79BB",
                    icon: "source",
                    pending: runtime.pending,
                    onAct: (id, action) => void runtime.act(id, action)
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ServiceNode,
                  {
                    service: byId("rvc"),
                    fallbackLabel: "RVC",
                    role: "\u6362\u58F0",
                    icon: "audio",
                    pending: runtime.pending,
                    onAct: (id, action) => void runtime.act(id, action)
                  }
                ) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("section", { className: "grid min-w-0 gap-1.5", "aria-label": "\u5355\u6B21\u751F\u6210\u8DEF\u7EBF", children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
              ProductRootNode,
              {
                icon: "jobs",
                title: "\u5355\u6B21\u751F\u6210",
                detail: "\u6700\u8FD1\u4F5C\u4E1A / \u53D1\u8D77\u6587\u751F\u56FE\u3001\u5FF5\u7A3F",
                href: "/jobs",
                cta: "\u6253\u5F00\u5355\u6B21\u751F\u6210"
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("section", { className: "grid min-w-0 gap-1.5", "aria-label": "\u6709\u58F0\u63D2\u5E27\u52A8\u753B\u8DEF\u7EBF", children: [
              /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                ProductRootNode,
                {
                  icon: "dub",
                  title: "\u6709\u58F0\u63D2\u5E27\u52A8\u753B",
                  detail: "2.5D \u8FD0\u955C\u5DF2\u63A5\u5165 \xB7 \u914D\u97F3 / RIFE \u5F85\u63A5",
                  href: "/animate",
                  cta: "\u6253\u5F00\u52A8\u753B"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("div", { className: "relative min-w-0", children: [
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ArtifactNode, { icon: "script", title: "\u63D0\u793A\u8BCD", detail: "\u4E3B\u9898 / \u5206\u955C\u63CF\u8FF0", href: "/script", cta: "\u6253\u5F00\u811A\u672C" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: comfy("\u5206\u683C\u51FA\u56FE") }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ArtifactNode,
                  {
                    icon: "comic",
                    title: "\u5206\u683C\u56FE",
                    detail: "896\xD71152 \xB7 \u9010\u683C",
                    href: "/comic",
                    cta: "\u6253\u5F00\u6F2B\u753B"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ArtifactNode,
                  {
                    icon: "dub",
                    title: "2.5D \u8FD0\u955C",
                    detail: "Depth-Anything-V2 \xB7 CPU",
                    href: "/animate",
                    cta: "\u6253\u5F00\u52A8\u753B"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ArtifactNode, { icon: "dub", title: "\u65E0\u58F0\u7247\u6BB5", detail: "mp4 \xB7 \u6BCF\u683C 2\u20133 \u79D2" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(
                  ServiceNode,
                  {
                    service: byId("gptsovits"),
                    fallbackLabel: "GPT-SoVITS",
                    role: "\u914D\u97F3 \xB7 \u5F85\u63A5\u5165\u6210\u7247",
                    icon: "audio",
                    pending: runtime.pending,
                    onAct: (id, action) => void runtime.act(id, action)
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(RouteStep, { children: /* @__PURE__ */ (0, import_jsx_runtime43.jsx)(ArtifactNode, { icon: "dub", title: "RIFE \u63D2\u5E27", detail: "\u8BA1\u5212\u4E2D \xB7 48/60fps" }) })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("p", { className: "mt-3.5 max-w-[72ch] leading-normal text-ws-dim", children: "\u6BCF\u6761\u8DEF\u7EBF\u4EE5\u4EA7\u7269\u6807\u9898\u4E3A\u6839\uFF0C\u8DEF\u7EBF\u5185\u53EA\u8868\u8FBE\u5236\u4F5C\u6B65\u9AA4\uFF0C\u4E0D\u518D\u5171\u4EAB\u6839\u8282\u70B9\u30022.5D \u8FD0\u955C\u539F\u578B\u5DF2\u8DD1\u901A\uFF1B\u914D\u97F3\u4E0E RIFE \u4ECD\u662F\u5F85\u63A5\u6B65\u9AA4\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("footer", { className: "mt-5 flex flex-wrap items-baseline justify-between gap-y-1 border border-ws-border pt-3 text-ws-dim", children: [
          /* @__PURE__ */ (0, import_jsx_runtime43.jsxs)("span", { className: "min-w-0 truncate", children: [
            "\u5F15\u64CE\u6839\u76EE\u5F55 ",
            /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("code", { className: "font-ws-mono", children: runtime.root ?? "\u2014" })
          ] }),
          buildStamp ? /* @__PURE__ */ (0, import_jsx_runtime43.jsx)("span", { className: "font-ws-mono", children: buildStamp }) : null
        ] })
      ]
    }
  );
}

// packages/ui/src/hub/single-job.tsx
var import_react44 = require("react");

// packages/ui/src/hub/jobs.tsx
var import_react43 = require("react");
var import_jsx_runtime44 = require("react/jsx-runtime");
function truncateText(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\u2026`;
}
function formatExternalMeta(item) {
  if (!item.positive && !item.negative && item.seed == null) {
    return "\u65E0\u63D0\u793A\u8BCD\u4FE1\u606F";
  }
  const lines = [];
  if (item.positive) lines.push(`\u6B63\u5411\uFF1A${truncateText(item.positive, 300)}`);
  if (item.negative) lines.push(`\u53CD\u5411\uFF1A${truncateText(item.negative, 200)}`);
  const bits = [];
  if (item.seed != null) bits.push(`seed ${item.seed}`);
  if (item.width != null && item.height != null) bits.push(`${item.width}\xD7${item.height}`);
  else if (item.width != null) bits.push(`w ${item.width}`);
  else if (item.height != null) bits.push(`h ${item.height}`);
  if (item.steps != null) bits.push(`steps ${item.steps}`);
  if (item.cfg != null) bits.push(`cfg ${item.cfg}`);
  if (item.sampler) bits.push(item.sampler);
  if (bits.length) lines.push(bits.join(" \xB7 "));
  if (item.checkpoint) lines.push(`ckpt ${item.checkpoint}`);
  if (item.loras?.length) {
    lines.push(
      `LoRA\uFF1A${item.loras.map((lora) => {
        const strength = lora.strengthModel != null ? String(lora.strengthModel) : lora.strengthClip != null ? String(lora.strengthClip) : "?";
        return `${lora.name}\xD7${strength}`;
      }).join(", ")}`
    );
  }
  return lines.join("\n") || "\u65E0\u63D0\u793A\u8BCD\u4FE1\u606F";
}
async function restartHost() {
  if (!window.confirm("\u4F1A\u5173\u6389\u5F53\u524D\u7A97\u53E3\u518D\u91CD\u65B0\u6253\u5F00\uFF0C\u786E\u5B9A\u91CD\u542F\uFF1F")) return;
  try {
    await fetch(api("/restart"), { method: "POST" });
  } catch {
  }
}
function mediaSrc2(jobId, name) {
  return api("/media?job=" + encodeURIComponent(jobId) + "&kind=output&name=" + encodeURIComponent(name));
}
function isImageName(name) {
  return /\.(png|jpe?g|webp)$/i.test(name);
}
function OutputThumb({ jobId, name, size = 40 }) {
  const [failed, setFailed] = (0, import_react43.useState)(false);
  if (failed) return /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("span", { className: "text-ws-dim", children: name });
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
    "img",
    {
      src: mediaSrc2(jobId, name),
      alt: name,
      width: size,
      height: size,
      className: "rounded-sm object-cover",
      style: { width: size, height: size },
      onError: () => setFailed(true)
    }
  );
}
function OutputLink({ jobId, name }) {
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("a", { className: "text-ws-brand", href: mediaSrc2(jobId, name), download: name, children: name });
}
function JobArtifacts({
  job,
  size = 40,
  fallback = null
}) {
  const files = Array.isArray(job.output?.files) ? job.output.files.filter((name) => typeof name === "string" && name) : [];
  const single = typeof job.output?.file === "string" ? job.output.file : "";
  const showSingle = Boolean(single) && !files.includes(single) && (isImageName(single) || /\.(wav|glb)$/i.test(single));
  if (!files.length && !showSingle) return /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(import_jsx_runtime44.Fragment, { children: fallback });
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "flex flex-wrap items-center gap-1.5", children: [
    files.slice(0, 6).map((name) => /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(OutputThumb, { jobId: job.id, name, size }, name)),
    files.length > 6 ? /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("span", { className: "text-[11.5px] text-ws-dim", children: [
      "+",
      files.length - 6
    ] }) : null,
    showSingle && single ? isImageName(single) ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(OutputThumb, { jobId: job.id, name: single, size }) : /\.(wav|glb)$/i.test(single) ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(OutputLink, { jobId: job.id, name: single }) : null : null
  ] });
}
function JobCard({ job, onLog }) {
  const tone = job.status === "failed" ? "off" : job.status === "running" ? "on" : void 0;
  const [note, setNote] = (0, import_react43.useState)("");
  const [removed, setRemoved] = (0, import_react43.useState)(false);
  const [deleting, setDeleting] = (0, import_react43.useState)(false);
  async function deleteRecord() {
    setDeleting(true);
    setNote("");
    try {
      const response = await fetch(api("/jobs/" + encodeURIComponent(job.id)), { method: "DELETE" });
      const body = await response.json();
      if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || "\u5220\u9664\u5931\u8D25");
      setRemoved(true);
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setDeleting(false);
    }
  }
  async function act(kind) {
    setNote("");
    try {
      const response = await fetch(api(`/jobs/${encodeURIComponent(job.id)}/${kind}`), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({})
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
    } catch (problem) {
      setNote(problem instanceof Error ? problem.message : String(problem));
    }
  }
  const single = typeof job.output?.file === "string" ? job.output.file : "";
  const listed = Array.isArray(job.output?.files) ? job.output.files.filter((name) => typeof name === "string" && name) : [];
  const hasFile = Boolean(single) || listed.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("article", { style: { display: removed ? "none" : void 0 }, className: "flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft", children: [
    /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("header", { className: "flex items-start justify-between gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "min-w-0", children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("code", { className: "block truncate font-ws-mono text-[12px] text-ws-text", title: job.id, children: job.id }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("span", { className: "text-[11.5px] text-ws-dim", children: job.type })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Pill, { state: tone, children: job.status })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
      JobArtifacts,
      {
        job,
        size: 56,
        fallback: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("span", { className: "text-[11.5px] text-ws-dim", children: "\u8FD8\u6CA1\u6709\u4EA7\u7269" })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[12px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("button", { type: "button", className: "text-ws-brand hover:underline", onClick: () => void act("reveal"), children: "\u76EE\u5F55" }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
        "button",
        {
          type: "button",
          className: "text-ws-brand hover:underline disabled:text-ws-dim disabled:no-underline",
          disabled: !hasFile,
          onClick: () => void act("open"),
          children: "\u67E5\u770B"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("button", { type: "button", className: "text-ws-brand hover:underline", onClick: () => onLog(job.id), children: "\u65E5\u5FD7" }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Button, { tone: "danger", busy: deleting, disabled: !["succeeded", "failed", "cancelled"].includes(job.status), title: "\u5220\u9664\u4F5C\u4E1A\u8BB0\u5F55\uFF0C\u4FDD\u7559\u751F\u6210\u6587\u4EF6", onClick: () => void deleteRecord(), children: "\u5220\u9664\u8BB0\u5F55" })
    ] }),
    note ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 text-[11.5px] text-ws-bad", children: note }) : null
  ] });
}
function JobsPanel({
  jobs,
  busy,
  log,
  onOpenLog
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(
    Card,
    {
      className: "flex h-full min-h-0 flex-col",
      title: "\u6700\u8FD1\u4F5C\u4E1A",
      actions: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("span", { className: "font-ws-mono text-ws-dim", children: jobs ? `${jobs.jobs.length}/${Math.max(jobs.total, jobs.jobs.length)}` : "\u2014" }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
          "button",
          {
            type: "button",
            className: "text-ws-dim hover:text-ws-brand",
            title: "\u5BBF\u4E3B\u4EE3\u7801\u6539\u52A8\u540E\u9700\u8981\u91CD\u542F\u624D\u751F\u6548\uFF1B\u4F1A\u5173\u6389\u5F53\u524D\u7A97\u53E3\u518D\u6253\u5F00",
            onClick: () => void restartHost(),
            children: "\u91CD\u542F DSH"
          }
        )
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("div", { className: "min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1", children: jobs?.jobs.length ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("div", { className: "grid gap-3 sm:grid-cols-2 2xl:grid-cols-3", children: jobs.jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(JobCard, { job, onLog: onOpenLog }, job.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 max-w-[52ch] leading-relaxed text-ws-dim", children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u8FD8\u6CA1\u6709\u4F5C\u4E1A\u3002\u5207\u5230\u300C\u5FEB\u901F\u63D0\u4EA4\u300D\u53D1\u4E00\u6761\u6587\u751F\u56FE\u6216\u5FF5\u7A3F\uFF0C\u8FDB\u5EA6\u548C\u4EA7\u7269\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" }) }),
        log ? /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("pre", { className: "mt-2 mb-0 max-h-40 flex-none overflow-auto whitespace-pre-wrap font-ws-mono text-ws-dim", children: [
          log.id,
          "\n",
          log.text
        ] }) : null
      ]
    }
  );
}
function ComfyExternalPanel() {
  const [open, setOpen] = (0, import_react43.useState)(true);
  const [items, setItems] = (0, import_react43.useState)(null);
  const [error, setError] = (0, import_react43.useState)("");
  const [busy, setBusy] = (0, import_react43.useState)(false);
  const [lightbox, setLightbox] = (0, import_react43.useState)(null);
  const load2 = (0, import_react43.useCallback)(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api("/media/external"), { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (problem) {
      setItems([]);
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);
  (0, import_react43.useEffect)(() => {
    if (!open) return;
    void load2();
  }, [open, load2]);
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(
    Card,
    {
      title: "ComfyUI \u76F4\u51FA",
      actions: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("button", { type: "button", className: "text-ws-brand", onClick: () => setOpen((value) => !value), children: open ? "\u6536\u8D77" : "\u5C55\u5F00" }),
        open ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("button", { type: "button", className: "text-ws-dim hover:text-ws-brand", disabled: busy, onClick: () => void load2(), children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0" }) : null
      ] }),
      children: [
        !open ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 max-w-[52ch] leading-relaxed text-ws-dim", children: "ComfyUI \u81EA\u5DF1\u4FDD\u5B58\u7684\u56FE\uFF08\u542B agent/ \u7B49\u5B50\u76EE\u5F55\uFF09\uFF0C\u70B9\u5C55\u5F00\u67E5\u770B\uFF0C\u4E0D\u8FDB\u4F5C\u4E1A\u5E93\u3002" }) : error ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 text-ws-bad", children: error }) : busy && !items ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 text-ws-dim", children: "\u8BFB\u53D6\u4E2D\u2026" }) : !items?.length ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "m-0 max-w-[52ch] leading-relaxed text-ws-dim", children: "\u8F93\u51FA\u76EE\u5F55\u91CC\u8FD8\u6CA1\u6709\u56FE\u7247\u3002\u53BB ComfyUI \u51FA\u56FE\u540E\u70B9\u5237\u65B0\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("div", { className: "grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2", children: items.map((item) => {
          const src = api(item.url.startsWith("/") ? item.url : `/${item.url}`);
          const meta = formatExternalMeta(item);
          return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(
            "button",
            {
              type: "button",
              className: "group flex flex-col gap-1 border border-ws-border bg-transparent p-1 text-left",
              title: `${item.relPath}
${item.mtime}

${meta}`,
              onClick: () => setLightbox({ src, alt: item.name, caption: meta }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("img", { src, alt: item.name, className: "aspect-[3/4] w-full object-cover", loading: "lazy" }),
                /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("span", { className: "truncate font-ws-mono text-[10px] text-ws-dim group-hover:text-ws-brand", children: item.name })
              ]
            },
            item.relPath
          );
        }) }),
        lightbox ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(ImageLightbox, { image: lightbox, onClose: () => setLightbox(null) }) : null
      ]
    }
  );
}
function SubmitJobCard({ onCreated, kind = "image" }) {
  const modelResource = useDomainResource(modelsClient.list, "models");
  const catalogResource = useDomainResource(loraCatalogClient.list, "models");
  const presetsResource = useDomainResource(loraPresetsClient.list, "models");
  const models = modelResource.data?.items ?? [];
  const catalog = catalogResource.data ?? [];
  const presets = presetsResource.data ?? [];
  const [modelVersion, setModelVersion] = (0, import_react43.useState)("");
  const [selection, setSelection] = (0, import_react43.useState)("");
  const loadError = modelResource.error || catalogResource.error || presetsResource.error;
  (0, import_react43.useEffect)(() => {
    if (!modelVersion && modelResource.data) setModelVersion(modelResource.data.current ?? modelResource.data.items?.[0]?.id ?? "");
  }, [modelResource.data, modelVersion]);
  const compatible2 = (l) => l.present && (l.baseModels.includes("*") || l.baseModels.includes(modelVersion));
  const loras = selection.startsWith("preset:") ? presets.find((p) => p.id === selection.slice(7))?.loras ?? [] : catalog.filter((l) => "lora:" + l.name === selection).map((l) => ({ name: l.name, strength_model: l.strengthHint?.model ?? 1, strength_clip: l.strengthHint?.clip ?? 1, trigger: l.trigger }));
  const [positive, setPositive] = (0, import_react43.useState)("");
  const [negative, setNegative] = (0, import_react43.useState)("");
  const [seed, setSeed] = (0, import_react43.useState)("");
  const [width, setWidth] = (0, import_react43.useState)("896");
  const [height, setHeight] = (0, import_react43.useState)("1152");
  const [mode, setMode] = (0, import_react43.useState)("t2i");
  const [denoise, setDenoise] = (0, import_react43.useState)("0.55");
  const [reference, setReference] = (0, import_react43.useState)(null);
  const [maskFile, setMaskFile] = (0, import_react43.useState)(null);
  const [voices, setVoices] = (0, import_react43.useState)([]);
  const [character, setCharacter] = (0, import_react43.useState)("");
  const [text, setText] = (0, import_react43.useState)("");
  const [lang, setLang] = (0, import_react43.useState)("ZH");
  const [error, setError] = (0, import_react43.useState)("");
  const [jobId, setJobId] = (0, import_react43.useState)("");
  const [pending, setPending] = (0, import_react43.useState)(false);
  (0, import_react43.useEffect)(() => {
    let cancelled = false;
    void fetch(api("/voices"), { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      if (cancelled) return;
      const names = (data.voices ?? []).map((item) => item.name).filter((name) => Boolean(name));
      setVoices(names);
      setCharacter((current) => current || names[0] || "");
    }).catch(() => {
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const canSubmit = kind === "image" ? positive.trim().length > 0 : text.trim().length > 0 && character.length > 0;
  const submit = (0, import_react43.useCallback)(async () => {
    setPending(true);
    setError("");
    const needImage = kind === "image" && mode !== "t2i";
    if (needImage && !reference) {
      setError("\u8FD9\u4E2A\u751F\u6210\u65B9\u5F0F\u9700\u8981\u53C2\u8003\u56FE\uFF0C\u5148\u9009\u4E00\u5F20");
      setPending(false);
      return;
    }
    if (kind === "image" && mode === "inpaint" && !maskFile) {
      setError("\u5C40\u90E8\u91CD\u753B\u9700\u8981\u906E\u7F69\u56FE\uFF08\u767D\u8272=\u91CD\u753B\uFF0C\u9ED1\u8272=\u4FDD\u7559\uFF09");
      setPending(false);
      return;
    }
    const jsonBody = kind === "image" ? { type: "image", modelVersion, loras, mode, denoise, positive, negative, seed, width: Number(width), height: Number(height) } : { type: "tts", character, text, lang };
    try {
      let response;
      if (kind === "image" && (reference || maskFile)) {
        const form = new FormData();
        form.append("type", "image");
        form.append("modelVersion", modelVersion);
        form.append("loras", JSON.stringify(loras));
        form.append("positive", positive);
        form.append("negative", negative);
        form.append("seed", seed);
        form.append("width", width);
        form.append("height", height);
        form.append("mode", mode);
        form.append("denoise", denoise);
        if (reference) form.append("reference", reference);
        if (maskFile) form.append("mask", maskFile);
        response = await fetch(api("/jobs"), { method: "POST", body: form });
      } else {
        response = await fetch(api("/jobs"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(jsonBody)
        });
      }
      const data = await response.json();
      if (!response.ok || data.ok === false) {
        setError(data.error || `HTTP ${response.status}`);
        return;
      }
      setJobId(data.job?.id ?? "");
      if (kind === "image") {
        setPositive("");
        setNegative("");
        setSeed("");
        setWidth("896");
        setHeight("1152");
      } else {
        setText("");
        setLang("ZH");
      }
      await onCreated();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setPending(false);
    }
  }, [character, height, kind, lang, negative, onCreated, positive, seed, text, width, modelVersion, loras, mode, denoise, reference, maskFile]);
  return /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(Card, { title: kind === "image" ? "\u6587\u751F\u56FE" : "\u5FF5\u7A3F", children: [
    kind === "image" ? /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "flex flex-col gap-2.5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u6A21\u578B", htmlFor: "ws-job-model", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(Select, { id: "ws-job-model", value: modelVersion, onChange: (e) => {
        setModelVersion(e.target.value);
        setSelection("");
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "", disabled: true, children: "\u9009\u62E9\u6A21\u578B" }),
        models.map((m) => /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: m.id, children: m.label || m.id }, m.id))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "LoRA / LoRA \u7EC4\u5408", htmlFor: "ws-job-lora", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(Select, { id: "ws-job-lora", value: selection, onChange: (e) => setSelection(e.target.value), children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "", children: "\u4E0D\u4F7F\u7528 LoRA" }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("optgroup", { label: "\u5355\u4E2A LoRA", children: catalog.map((l) => /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("option", { value: "lora:" + l.name, disabled: !compatible2(l), children: [
          l.label || l.name,
          !compatible2(l) ? "\uFF08\u7F3A\u5931\u6216\u4E0D\u517C\u5BB9\uFF09" : ""
        ] }, l.name)) }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("optgroup", { label: "LoRA \u7EC4\u5408", children: presets.map((p) => /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("option", { value: "preset:" + p.id, disabled: p.modelVersion !== modelVersion || p.loras.some((l) => l.enabled !== false && !catalog.some((c) => c.name === l.name && compatible2(c))), children: [
          p.name,
          " \xB7 ",
          p.modelVersion
        ] }, p.id)) })
      ] }) }),
      loadError ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { role: "alert", className: "text-ws-bad", children: loadError }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u6B63\u5411\u63D0\u793A\u8BCD", htmlFor: "ws-job-positive", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Textarea, { id: "ws-job-positive", rows: 3, value: positive, onChange: (event) => setPositive(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u53CD\u5411\u63D0\u793A\u8BCD", htmlFor: "ws-job-negative", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Input, { id: "ws-job-negative", value: negative, onChange: (event) => setNegative(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u79CD\u5B50", htmlFor: "ws-job-seed", hint: "\u7559\u7A7A\u5219\u968F\u673A", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Input, { id: "ws-job-seed", value: seed, onChange: (event) => setSeed(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u5BBD", htmlFor: "ws-job-width", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Input, { id: "ws-job-width", type: "number", value: width, onChange: (event) => setWidth(event.target.value) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u9AD8", htmlFor: "ws-job-height", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Input, { id: "ws-job-height", type: "number", value: height, onChange: (event) => setHeight(event.target.value) }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u751F\u6210\u65B9\u5F0F", htmlFor: "ws-job-mode", hint: "\u6587\u751F\u56FE\u4E0D\u9700\u8981\u53C2\u8003\u56FE\uFF1B\u56FE\u751F\u56FE\u4F1A\u7EE7\u627F\u6784\u56FE\uFF0C\u5C40\u90E8\u91CD\u753B\u53EA\u6539\u906E\u7F69\u5185", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(
        Select,
        {
          id: "ws-job-mode",
          value: mode,
          onChange: (event) => setMode(event.target.value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "t2i", children: "\u6587\u751F\u56FE" }),
            /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "img2img", children: "\u56FE\u751F\u56FE\uFF08\u4FDD\u6784\u56FE\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "inpaint", children: "\u5C40\u90E8\u91CD\u753B\uFF08\u906E\u7F69\u5185\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "edit", children: "\u53C2\u8003\u7F16\u8F91\uFF08\u4FDD\u4EBA\u7269/\u753B\u98CE\uFF09" })
          ]
        }
      ) }),
      mode !== "t2i" ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u53C2\u8003\u56FE", htmlFor: "ws-job-ref", hint: "\u5FC5\u586B\u3002\u56FE\u751F\u56FE / \u5C40\u90E8\u91CD\u753B\u7684\u5E95\u56FE\uFF0C\u53C2\u8003\u7F16\u8F91\u7684\u9020\u578B\u6765\u6E90", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
        "input",
        {
          id: "ws-job-ref",
          type: "file",
          accept: "image/*",
          className: "text-[12.5px]",
          onChange: (event) => setReference(event.target.files?.[0] ?? null)
        }
      ) }) : null,
      mode === "inpaint" ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u906E\u7F69\u56FE", htmlFor: "ws-job-mask", hint: "\u767D\u8272=\u91CD\u753B\uFF0C\u9ED1\u8272=\u4FDD\u7559\u3002\u5C3A\u5BF8\u8981\u548C\u53C2\u8003\u56FE\u4E00\u81F4", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
        "input",
        {
          id: "ws-job-mask",
          type: "file",
          accept: "image/*",
          className: "text-[12.5px]",
          onChange: (event) => setMaskFile(event.target.files?.[0] ?? null)
        }
      ) }) : null,
      mode === "img2img" || mode === "inpaint" ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u6539\u52A8\u5E45\u5EA6 denoise", htmlFor: "ws-job-denoise", hint: "\u4F4E=\u4FDD\u5B88\uFF0C\u9AD8=\u63A5\u8FD1\u91CD\u753B\uFF1B\u5C40\u90E8\u91CD\u753B\u5EFA\u8BAE 0.85 \u4EE5\u4E0A", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(
        Input,
        {
          id: "ws-job-denoise",
          type: "number",
          step: "0.05",
          min: "0",
          max: "1",
          value: denoise,
          onChange: (event) => setDenoise(event.target.value)
        }
      ) }) : null
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("div", { className: "flex flex-col gap-2.5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u89D2\u8272", htmlFor: "ws-job-character", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(Select, { id: "ws-job-character", value: character, onChange: (event) => setCharacter(event.target.value), children: [
        voices.length ? null : /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "", children: "\u6CA1\u6709\u89D2\u8272" }),
        voices.map((name) => /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: name, children: name }, name))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u6587\u7A3F", htmlFor: "ws-job-text", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Textarea, { id: "ws-job-text", rows: 3, value: text, onChange: (event) => setText(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Field, { label: "\u8BED\u8A00", htmlFor: "ws-job-lang", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)(Select, { id: "ws-job-lang", value: lang, onChange: (event) => setLang(event.target.value), children: [
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "ZH", children: "ZH" }),
        /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("option", { value: "JA", children: "JA" })
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("div", { className: "mt-3", children: /* @__PURE__ */ (0, import_jsx_runtime44.jsx)(Button, { tone: "primary", disabled: !canSubmit, busy: pending, onClick: () => void submit(), children: pending ? "\u63D0\u4EA4\u4E2D" : "\u63D0\u4EA4" }) }),
    jobId ? /* @__PURE__ */ (0, import_jsx_runtime44.jsxs)("p", { className: "mt-2 mb-0 font-ws-mono text-ws-dim", children: [
      "\u4F5C\u4E1A ",
      jobId
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime44.jsx)("p", { className: "mt-2 mb-0 text-ws-bad", children: error }) : null
  ] });
}

// packages/ui/src/hub/single-job.tsx
var import_jsx_runtime45 = require("react/jsx-runtime");
function SingleJobPage({
  runtime,
  buildStamp = "",
  buildId = ""
}) {
  const total = runtime.services?.length ?? 0;
  const servicePill = runtime.services == null ? "\u8BFB\u53D6\u670D\u52A1\u2026" : runtime.running > 0 ? `${runtime.running}/${total} \u4E2A\u670D\u52A1\u5728\u542C` : "\u5168\u90E8\u670D\u52A1\u505C\u6B62";
  const [tab, setTab] = (0, import_react44.useState)("jobs");
  return /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)(
    "div",
    {
      className: "flex h-full min-h-0 flex-col overflow-hidden bg-ws-canvas px-7 pt-5 pb-4 font-ws-sans text-ws-text",
      "data-ws-build": buildId,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("header", { className: "mb-3 flex flex-wrap items-start justify-between gap-y-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("h1", { className: "m-0 text-[22px] font-semibold", children: "\u5355\u6B21\u4F5C\u4E1A" }),
            /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("p", { className: "mt-2 mb-0 max-w-[68ch] leading-relaxed text-ws-dim", children: "\u4E0D\u7ECF\u8FC7\u4E3B\u9898\u6D41\u7A0B\u7684\u4E00\u6B21\u6027\u4EFB\u52A1\u3002\u63D0\u4EA4\u6587\u751F\u56FE\u6216\u5FF5\u7A3F\u540E\u4F1A\u81EA\u52A8\u62C9\u8D77\u670D\u52A1\uFF1B\u6700\u8FD1\u4F5C\u4E1A\u548C\u65E5\u5FD7\u7559\u5728\u672C\u9875\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("div", { className: "flex flex-none items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(Pill, { state: runtime.running > 0 ? "on" : "off", children: servicePill }),
            /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(Button, { onClick: () => void runtime.load(), busy: runtime.busy, children: runtime.busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(RuntimeNotice, { runtime }),
        /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("div", { className: "mb-3 mt-1", children: /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(
          Tabs,
          {
            label: "\u5355\u6B21\u4F5C\u4E1A\u5206\u533A",
            value: tab,
            onChange: (key) => setTab(key),
            items: [
              { key: "jobs", label: "\u6700\u8FD1\u4F5C\u4E1A" },
              { key: "image", label: "\u6587\u751F\u56FE" },
              { key: "tts", label: "\u5FF5\u7A3F" },
              { key: "comfy", label: "ComfyUI \u76F4\u51FA" }
            ]
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("div", { className: "min-h-0 flex-1", children: [
          tab === "jobs" ? /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("div", { className: "flex h-full min-h-0 flex-col", children: /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(JobsPanel, { jobs: runtime.jobs, busy: runtime.busy, log: runtime.log, onOpenLog: (id) => void runtime.openLog(id) }) }) : null,
          tab === "image" || tab === "tts" ? /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("div", { className: "h-full overflow-auto pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("div", { className: "max-w-[620px]", children: /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(SubmitJobCard, { kind: tab === "tts" ? "tts" : "image", onCreated: runtime.load }, tab) }) }) : null,
          tab === "comfy" ? /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("div", { className: "h-full overflow-auto pb-2", children: /* @__PURE__ */ (0, import_jsx_runtime45.jsx)(ComfyExternalPanel, {}) }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("footer", { className: "mt-3 flex flex-wrap items-baseline justify-between gap-y-1 border border-ws-border pt-2 text-ws-dim", children: [
          /* @__PURE__ */ (0, import_jsx_runtime45.jsxs)("span", { className: "min-w-0 truncate", children: [
            "\u5F15\u64CE\u6839\u76EE\u5F55 ",
            /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("code", { className: "font-ws-mono", children: runtime.root ?? "\u2014" })
          ] }),
          buildStamp ? /* @__PURE__ */ (0, import_jsx_runtime45.jsx)("span", { className: "font-ws-mono", children: buildStamp }) : null
        ] })
      ]
    }
  );
}

// packages/ui/src/settings-page.tsx
var import_react45 = require("react");

// packages/ui/src/shared/api/settings-client.ts
var settingsClient = {
  load: (signal) => request("/config", { signal }),
  save: (settings) => mutate("settings", "/config", settings),
  doctor: (signal) => request("/doctor", { signal })
};
function isSettings(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return v.version === 1 && typeof v.root === "string" && typeof v.workstation === "string" && typeof v.device === "string" && !!v.services && Object.values(v.services).every((s) => typeof s.port === "number" && Number.isFinite(s.port) && typeof s.enabled === "boolean") && !!v.download && typeof v.download.proxy === "string" && typeof v.download.hfEndpoint === "string" && Number.isFinite(v.download.concurrency) && !!v.ui && typeof v.ui.locale === "string";
}

// packages/ui/src/settings-page.tsx
var import_jsx_runtime46 = require("react/jsx-runtime");
var SERVICE_LABELS = {
  comfyui: "ComfyUI",
  indextts: "IndexTTS \u9875\u9762",
  "indextts-worker": "IndexTTS \u5FF5\u7A3F",
  rvc: "RVC",
  uvr: "UVR5",
  gptsovits: "GPT-SoVITS"
};
function SettingsPage() {
  const resource = useDomainResource(settingsClient.load, "settings");
  return /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(ListPage, { children: [
    resource.error ? /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(import_jsx_runtime46.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(PageError, { children: [
        resource.error,
        resource.data ? "\uFF08\u663E\u793A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u914D\u7F6E\uFF09" : ""
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { onClick: resource.refresh, children: "\u91CD\u8BD5" })
    ] }) : null,
    resource.loading ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageLoading, { children: "\u8BFB\u53D6\u914D\u7F6E\u2026" }) : null,
    resource.data ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(SettingsEditor, { initial: resource.data, reload: resource.refresh }) : null
  ] });
}
function SettingsEditor({ initial, reload }) {
  const draft = useEditorDraft("settings", "config", initial.settings, isSettings);
  const settings = draft.value;
  const setSettings = draft.setValue;
  const file = initial.file ?? "";
  const [issues, setIssues] = (0, import_react45.useState)(initial.issues ?? []);
  const fieldError = (field) => issues.filter((issue) => issue.level === "error" && issue.field === field).map((issue) => issue.message).join("\uFF1B") || void 0;
  const [tab, setTab] = (0, import_react45.useState)("\u8DEF\u5F84");
  const [message, setMessage] = (0, import_react45.useState)("");
  const [busy, setBusy] = (0, import_react45.useState)(false);
  const [error, setError] = (0, import_react45.useState)("");
  const [check, setCheck] = (0, import_react45.useState)(false);
  const loadDoctor = (0, import_react45.useCallback)((signal) => check ? settingsClient.doctor(signal) : Promise.resolve(null), [check]);
  const doctorResource = useDomainResource(loadDoctor, "settings");
  const doctor = doctorResource.data;
  const doctorBusy = doctorResource.loading;
  const runCheck = () => {
    setCheck(true);
    doctorResource.refresh();
  };
  const load2 = reload;
  function patch(next) {
    setSettings(next);
    setMessage("");
  }
  function setService(id, patchValue) {
    if (!settings) return;
    patch({
      ...settings,
      services: { ...settings.services, [id]: { ...settings.services[id], ...patchValue } }
    });
  }
  async function save() {
    if (!settings) return;
    setBusy(true);
    setError("");
    try {
      const submitted = settings;
      const body = await settingsClient.save(submitted);
      draft.accepted(submitted, body.settings ?? submitted);
      setIssues(body.issues ?? []);
      setMessage("\u5DF2\u4FDD\u5B58\u3002root / \u7AEF\u53E3 / Python \u7684\u6539\u52A8\u9700\u8981\u91CD\u542F\u5BF9\u5E94\u670D\u52A1\uFF1B\u6362 root \u540E\u5EFA\u8BAE\u91CD\u542F DSH\u3002");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabsScope, { value: tab, children: /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "grid gap-3", children: [
    draft.recovered ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageLoading, { children: "\u5DF2\u6062\u590D\u8BBE\u7F6E\u8349\u7A3F\u3002" }) : null,
    draft.conflict ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageError, { children: "\u53E6\u4E00\u7A97\u53E3\u4FEE\u6539\u4E86\u914D\u7F6E\u6216\u8349\u7A3F\uFF0C\u5DF2\u6682\u505C\u81EA\u52A8\u5199\u5165\u3002\u4FDD\u5B58\u524D\u8BF7\u6838\u5BF9\u5F53\u524D\u5185\u5BB9\u3002" }) : null,
    doctorResource.error ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageError, { children: doctorResource.error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("header", { className: "mb-4 flex flex-wrap items-start justify-between gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("h1", { className: "m-0 text-[18px]", children: "\u8BBE\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("p", { className: "mt-1 mb-0 text-ws-dim", children: [
          "\u6240\u6709\u8DEF\u5F84\u548C\u7AEF\u53E3\u90FD\u5199\u5728 ",
          /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("code", { children: file || "config.json" }),
          "\u3002\u4FDD\u5B58\u540E\u4E0D\u7528\u91CD\u88C5\u63D2\u4EF6\u3002"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("span", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Pill, { state: issues.some((item) => item.level === "error") ? "off" : "on", children: issues.some((item) => item.level === "error") ? "\u6709\u9519\u8BEF" : "\u914D\u7F6E\u53EF\u4FDD\u5B58" }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { onClick: () => void load2(), busy, children: "\u91CD\u65B0\u8BFB\u53D6" }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { tone: "primary", onClick: () => void save(), busy, children: "\u4FDD\u5B58" })
      ] })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageError, { children: error }) : null,
    message ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("p", { className: "mb-3 rounded-[10px] border border-ws-border bg-ws-surface px-3 py-2 text-[12.5px]", children: message }) : null,
    issues.length ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("div", { className: "mb-3 flex flex-col gap-1", children: issues.map((issue) => /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(
      "p",
      {
        className: issue.level === "error" ? "m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-[12px]" : "m-0 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-[12px]",
        children: [
          issue.field ? `${issue.field}\uFF1A` : "",
          issue.message
        ]
      },
      `${issue.field}-${issue.message}`
    )) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Tabs, { label: "\u8BBE\u7F6E\u5206\u533A", value: tab, onChange: setTab, items: ["\u8DEF\u5F84", "\u670D\u52A1\u7AEF\u53E3", "\u4E0B\u8F7D", "Civitai", "\u914D\u7F6E\u6587\u4EF6", "\u73AF\u5883\u68C0\u67E5"].map((key) => ({ key, label: key })) }),
    /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "grid gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "Civitai", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(CivitaiTokenSettings, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "\u8DEF\u5F84", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Card, { title: "\u8DEF\u5F84", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "\u6839\u76EE\u5F55\uFF08\u542B models / tools / projects / config.json\uFF09", hint: "\u6362 root \u540E\u9700\u8981\u91CD\u542F DSH\u3002", error: fieldError("root"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Input, { value: settings.root, onChange: (event) => patch({ ...settings, root: event.target.value }) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "workstation \u76EE\u5F55", error: fieldError("workstation"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Input, { value: settings.workstation, onChange: (event) => patch({ ...settings, workstation: event.target.value }) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "\u8BBE\u5907", error: fieldError("device"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Input, { value: settings.device, onChange: (event) => patch({ ...settings, device: event.target.value }) }) })
      ] }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "\u670D\u52A1\u7AEF\u53E3", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Card, { title: "\u670D\u52A1\u7AEF\u53E3", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("div", { className: "grid gap-3 grid-cols-1 sm:grid-cols-2", children: Object.keys(SERVICE_LABELS).map((id) => {
        const item = settings.services[id] ?? { port: 0, enabled: true };
        return /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "flex flex-col gap-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("span", { className: "flex items-center justify-between text-[12px]", children: [
            /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("span", { children: SERVICE_LABELS[id] }),
            /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("label", { className: "flex items-center gap-1 text-ws-dim", children: [
              /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
                "input",
                {
                  type: "checkbox",
                  checked: item.enabled,
                  onChange: (event) => setService(id, { enabled: event.target.checked })
                }
              ),
              "\u542F\u7528"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: `${SERVICE_LABELS[id]} \u7AEF\u53E3`, error: fieldError(`services.${id}.port`), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
            Input,
            {
              type: "number",
              min: 1,
              max: 65535,
              value: item.port,
              onChange: (event) => setService(id, { port: Number(event.target.value) })
            }
          ) })
        ] }, id);
      }) }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "\u4E0B\u8F7D", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Card, { title: "\u4E0B\u8F7D", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "\u4EE3\u7406", hint: "\u7559\u7A7A\u8868\u793A\u76F4\u8FDE\uFF1B\u652F\u6301 http://host:port\u3002", error: fieldError("download.proxy"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
          Input,
          {
            value: settings.download.proxy,
            onChange: (event) => patch({ ...settings, download: { ...settings.download, proxy: event.target.value } })
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "HF \u955C\u50CF", error: fieldError("download.hfEndpoint"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
          Input,
          {
            value: settings.download.hfEndpoint,
            onChange: (event) => patch({ ...settings, download: { ...settings.download, hfEndpoint: event.target.value } })
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "\u5E76\u53D1\u4E0B\u8F7D\u6570\uFF081\u20134\uFF09", error: fieldError("download.concurrency"), children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
          Input,
          {
            type: "number",
            min: 1,
            max: 4,
            value: settings.download.concurrency,
            onChange: (event) => patch({ ...settings, download: { ...settings.download, concurrency: Number(event.target.value) } })
          }
        ) })
      ] }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "\u914D\u7F6E\u6587\u4EF6", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(Card, { title: "\u914D\u7F6E\u6587\u4EF6", children: [
        /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("p", { className: "m-0 break-all text-ws-dim", children: file || "\uFF08\u8FD8\u6CA1\u751F\u6210\uFF09" }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("p", { className: "mt-2 mb-0 text-ws-dim", children: [
          "\u8FD9\u662F\u9879\u76EE\u5185\u552F\u4E00\u914D\u7F6E\u6E90\u3002\u65E7\u7684 ",
          /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("code", { children: "launcher-ports.json" }),
          " \u4E0D\u518D\u8BFB\u53D6\uFF1B\u7AEF\u53E3\u4EE5\u8FD9\u91CC\u4E3A\u51C6\u3002"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "mt-3 flex flex-wrap gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { onClick: () => void load2(), busy, children: "\u5237\u65B0\u914D\u7F6E\uFF08\u4FDD\u7559\u672A\u4FDD\u5B58\u4FEE\u6539\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { tone: "primary", onClick: () => void save(), busy, children: "\u4FDD\u5B58\u5230 config.json" })
        ] })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(TabPanel, { tab: "\u73AF\u5883\u68C0\u67E5", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
        Card,
        {
          title: "\u73AF\u5883\u68C0\u67E5",
          actions: /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("span", { className: "flex items-center gap-2 normal-case tracking-normal", children: [
            doctor ? /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("span", { className: "text-ws-dim", children: [
              doctor.summary.ok,
              " \u6B63\u5E38 \xB7 ",
              doctor.summary.warn,
              " \u63D0\u9192 \xB7 ",
              doctor.summary.error,
              " \u9519\u8BEF"
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { onClick: () => void runCheck(), busy: doctorBusy, children: "\u8FD0\u884C\u68C0\u67E5" })
          ] }),
          children: !doctor ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("p", { className: "m-0 text-ws-dim", children: "\u68C0\u67E5 Node\u3001root\u3001ffmpeg\u3001Python\u3001\u6743\u91CD\u76EE\u5F55\u548C\u7AEF\u53E3\u3002\u4E0D\u4F1A\u4FEE\u6539\u4EFB\u4F55\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("div", { className: "flex max-h-[320px] flex-col gap-1 overflow-auto", children: doctor.checks.map((item) => /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "flex items-start gap-2 border border-ws-border py-1 last:border-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(
              "span",
              {
                className: item.level === "error" ? "mt-1 size-1.5 flex-none rounded-full bg-ws-bad" : item.level === "warn" ? "mt-1 size-1.5 flex-none rounded-full bg-ws-warn" : "mt-1 size-1.5 flex-none rounded-full bg-ws-ok",
                "aria-hidden": "true"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("span", { className: "min-w-0", children: [
              /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("strong", { className: "text-[11.5px]", children: item.label }),
              /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("span", { className: "ml-2 break-all text-ws-dim", children: item.detail }),
              item.fix ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("span", { className: "block text-ws-dim", children: item.fix }) : null
            ] })
          ] }, item.id)) })
        }
      ) })
    ] })
  ] }) });
}
function CivitaiTokenSettings() {
  const loadToken = (0, import_react45.useCallback)((signal) => request("/config/civitai-token", { signal }), []);
  const resource = useDomainResource(loadToken, "settings");
  const [token, setToken] = (0, import_react45.useState)("");
  const [busy, setBusy] = (0, import_react45.useState)(false);
  const [message, setMessage] = (0, import_react45.useState)("");
  const [error, setError] = (0, import_react45.useState)("");
  async function save(value) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await request("/config/civitai-token", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: value }) });
      setToken("");
      resource.refresh();
      setMessage(value ? "Token \u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u4E00\u6B21\u5BFC\u5165\u7ACB\u5373\u4F7F\u7528\u3002" : "Token \u5DF2\u6E05\u9664\u3002");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "\u4FDD\u5B58\u5931\u8D25");
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(Card, { title: "Civitai \u4E0B\u8F7D\u8BA4\u8BC1", children: [
    resource.loading ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageLoading, { children: "\u8BFB\u53D6 Token \u72B6\u6001\u2026" }) : null,
    resource.data ? /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("p", { children: [
      resource.data.configured ? "\u5DF2\u914D\u7F6E Token\uFF08\u4E0D\u56DE\u663E\uFF09" : "\u5C1A\u672A\u914D\u7F6E Token",
      resource.error ? "\uFF08\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u72B6\u6001\uFF09" : ""
    ] }) : null,
    resource.error ? /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)(import_jsx_runtime46.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageError, { children: resource.error }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { onClick: resource.refresh, children: "\u91CD\u8BD5 Token \u72B6\u6001" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Field, { label: "API Token", error: error || void 0, hint: "\u4ECE Civitai \u8D26\u53F7\u8BBE\u7F6E\u83B7\u53D6\u3002\u5355\u72EC\u4FDD\u5B58\u5728\u672C\u673A\uFF0C\u4E0D\u8FDB\u5165\u8BBE\u7F6E\u8349\u7A3F\uFF1B\u4FDD\u5B58\u540E\u65E0\u9700\u91CD\u542F\u3002", children: /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Input, { type: "password", autoComplete: "off", value: token, onChange: (event) => setToken(event.target.value), placeholder: "\u8F93\u5165\u65B0\u7684 Token" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime46.jsxs)("div", { className: "mt-3 flex gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { tone: "primary", busy, disabled: !token.trim(), onClick: () => void save(token), children: "\u4FDD\u5B58 Token" }),
      /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(Button, { tone: "danger", busy, disabled: !resource.data?.configured, onClick: () => void save(""), children: "\u6E05\u9664 Token" })
    ] }),
    message ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)("p", { role: "status", children: message }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime46.jsx)(PageError, { children: error }) : null
  ] });
}

// packages/ui/src/app/service-frame.tsx
var import_react46 = require("react");
var import_jsx_runtime47 = require("react/jsx-runtime");
function runtimeTabs(services) {
  return (services ?? []).filter((service) => !!service.url).map((service) => ({ key: `service-${service.id}`, id: service.id, label: service.label, url: service.url, port: service.port, listening: service.listening }));
}
function serviceIdFromHash(hash) {
  const match = /^#\/service\/([^/]+)$/.exec(hash);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}
function ServiceFrame({ tab, runtime }) {
  const [error, setError] = (0, import_react46.useState)("");
  const starting = runtime.pending?.id === tab.id && runtime.pending.action === "start";
  const start = async () => {
    setError("");
    const problem = await runtime.act(tab.id, "start");
    if (problem) setError(problem);
  };
  const frame = (0, import_react46.useRef)(null);
  return /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("div", { className: "flex min-h-0 flex-1 flex-col", children: [
    /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("div", { className: "flex flex-none items-center gap-3 border-b border-ws-border px-3 py-1 text-[12px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("strong", { children: tab.label }),
      /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("span", { children: [
        lt("servicePort"),
        " ",
        tab.port
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("button", { type: "button", disabled: !tab.listening, onClick: () => {
        if (frame.current) frame.current.src = tab.url;
      }, children: lt("serviceRefresh") }),
      /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("a", { href: tab.url, target: "_blank", rel: "noopener noreferrer", children: lt("serviceOpen") })
    ] }),
    tab.listening ? /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("iframe", { ref: frame, src: tab.url, title: tab.label, className: "min-h-0 w-full flex-1 border-0" }) : /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("div", { className: "p-6", children: [
      /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("p", { children: [
        lt("serviceStopped"),
        " \xB7 ",
        lt("servicePort"),
        " ",
        tab.port
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("button", { type: "button", disabled: !!runtime.pending, onClick: () => void start(), children: starting ? lt("serviceStarting") : error ? lt("serviceRetry") : lt("serviceStart") }),
      starting ? /* @__PURE__ */ (0, import_jsx_runtime47.jsx)("p", { role: "status", children: lt("serviceStarting") }) : null,
      error ? /* @__PURE__ */ (0, import_jsx_runtime47.jsxs)("p", { role: "alert", children: [
        lt("serviceFailed"),
        ": ",
        error
      ] }) : null
    ] })
  ] });
}

// packages/ui/src/app/current-project.tsx
var import_react47 = require("react");
var import_jsx_runtime48 = require("react/jsx-runtime");
var CurrentProjectContext = (0, import_react47.createContext)(null);
var useCurrentProject = () => (0, import_react47.useContext)(CurrentProjectContext);
function CurrentProjectProvider({ route, children }) {
  const [name, setName] = (0, import_react47.useState)("");
  const [project, setProject] = (0, import_react47.useState)(null);
  (0, import_react47.useEffect)(() => {
    const next = parseRoute(route).name;
    if (next) setName(next);
  }, [route]);
  (0, import_react47.useEffect)(() => {
    if (!name) return;
    const controller = new AbortController();
    let version = 0;
    const load2 = async () => {
      const requestVersion = ++version;
      setProject({ name, title: name, comic: false, script: false, loading: true });
      const [comic, script] = await Promise.allSettled([comicClient.list(controller.signal), scriptClient.detail(name, controller.signal)]);
      if (controller.signal.aborted || requestVersion !== version) return;
      const entry = comic.status === "fulfilled" ? comic.value.projects.find((item) => item.name === name) : void 0;
      setProject({
        name,
        title: entry?.title || (script.status === "fulfilled" ? script.value.script.title : "") || name,
        comic: Boolean(entry),
        script: script.status === "fulfilled",
        loading: false
      });
    };
    void load2();
    const offComic = onInvalidated("comic", () => void load2(), name);
    const offScript = onInvalidated("script", () => void load2(), name);
    return () => {
      controller.abort();
      offComic();
      offScript();
    };
  }, [name]);
  return /* @__PURE__ */ (0, import_jsx_runtime48.jsx)(CurrentProjectContext.Provider, { value: project, children });
}
function ProjectNavigation({ route }) {
  const project = useCurrentProject();
  if (!project) return null;
  const current = parseRoute(route).section;
  const steps = [
    { key: "script", label: "\u811A\u672C", available: project.script },
    { key: "comic", label: "\u6F2B\u753B", available: project.comic },
    { key: "dub", label: "\u914D\u97F3", available: project.comic },
    { key: "animate", label: "\u52A8\u753B", available: project.comic }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime48.jsxs)("div", { className: "flex flex-wrap items-center gap-3 border-b border-ws-border px-4 py-2 text-[12px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime48.jsxs)("span", { children: [
      "\u5F53\u524D\u5DE5\u7A0B\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime48.jsx)("strong", { children: project.title })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime48.jsx)("nav", { "aria-label": "Project workflow", className: "flex flex-wrap items-center gap-2", children: steps.map((step) => step.available ? /* @__PURE__ */ (0, import_jsx_runtime48.jsx)(
      Link,
      {
        href: `/${step.key}/${encodeURIComponent(project.name)}`,
        "aria-current": current === step.key ? "step" : void 0,
        className: "rounded border border-ws-border px-2 py-1 text-ws-brand",
        children: step.label
      },
      step.key
    ) : /* @__PURE__ */ (0, import_jsx_runtime48.jsx)("span", { className: "text-ws-dim", title: project.loading ? "Loading project links" : "No linked project yet", children: step.label }, step.key)) })
  ] });
}

// packages/ui/src/app/workstation-app.tsx
var import_react52 = require("react");
var import_react53 = require("react");

// packages/ui/src/app/models-page.tsx
var import_react49 = require("react");
var import_react50 = require("react");

// packages/ui/src/comic/comic-vae.tsx
var import_react48 = require("react");
var import_jsx_runtime49 = require("react/jsx-runtime");
function bytesText2(value) {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}
function stateText2(item) {
  if (item.download?.state === "running") return { label: "\u4E0B\u8F7D\u4E2D", tone: void 0 };
  if (item.download?.state === "queued") return { label: "\u6392\u961F\u4E2D", tone: void 0 };
  if (item.download?.state === "error") return { label: "\u4E0B\u8F7D\u5931\u8D25", tone: "off" };
  if (item.status === "installed") return { label: "\u5DF2\u5B89\u88C5", tone: "on" };
  if (item.status === "partial") return { label: "\u4E0D\u5B8C\u6574", tone: "off" };
  return { label: "\u672A\u5B89\u88C5", tone: "off" };
}
function ComicVae() {
  const [error, setError] = (0, import_react48.useState)("");
  const [busy, setBusy] = (0, import_react48.useState)("");
  const catalogResource = useDomainResource(modelFilesClient.list, "models");
  const modelsResource = useDomainResource(modelsClient.list, "models");
  const vaes = catalogResource.data ? catalogResource.data.filter((item) => item.kind === "vae") : null;
  const bases = modelsResource.data?.items ?? [];
  const current = modelsResource.data?.current ?? "";
  const installed = (vaes ?? []).filter((item) => item.status === "installed").length;
  async function action(item, method) {
    setBusy(item.id);
    setError("");
    try {
      await modelFilesClient.action(item.id, method);
      catalogResource.refresh();
      modelsResource.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "flex flex-col gap-3", children: [
    /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)(
      Card,
      {
        title: "VAE",
        actions: /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("span", { className: "flex items-center gap-2 normal-case tracking-normal", children: [
          vaes ? `${installed}/${vaes.length} \u5DF2\u5B89\u88C5` : null,
          /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Button, { onClick: () => catalogResource.refresh(), children: "\u5237\u65B0" })
        ] }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("p", { className: "mt-0 mb-2 leading-relaxed text-ws-dim", children: "VAE \u8D1F\u8D23\u628A\u6F5C\u7A7A\u95F4\u8FD8\u539F\u6210\u50CF\u7D20\uFF08\u51FA\u56FE\uFF09\uFF0C\u4EE5\u53CA\u628A\u53C2\u8003\u56FE\u538B\u56DE\u6F5C\u7A7A\u95F4\uFF08\u6539\u56FE\uFF09\u3002\u6BCF\u4EFD\u5E95\u6A21\u5728\u6E05\u5355\u91CC\u5404\u7ED1\u4E00\u4EFD\uFF0C\u7528\u9519\u4F1A\u53D1\u7070\u3001\u53D1\u7CCA\u6216\u8272\u504F\u3002" }),
          error || catalogResource.error ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageError, { children: error || catalogResource.error }) : null,
          vaes == null ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageLoading, { children: "\u8BFB\u53D6 VAE \u76EE\u5F55\u2026" }) : null,
          vaes && !vaes.length ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageEmpty, { action: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Link, { href: "/settings", children: "\u68C0\u67E5\u5DE5\u4F5C\u7AD9\u8DEF\u5F84" }), children: "catalog \u91CC\u8FD8\u6CA1\u6709 VAE \u6761\u76EE\uFF0C\u8BF7\u6838\u5BF9\u8D44\u6E90\u914D\u7F6E\u3002" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("div", { className: "grid gap-3 grid-cols-1 xl:grid-cols-2", children: (vaes ?? []).map((item) => {
            const state = stateText2(item);
            const running = item.download?.state === "running" || item.download?.state === "queued";
            return /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("article", { className: "flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft", children: [
              /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "flex items-start justify-between gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("strong", { className: "block text-[12.5px]", children: item.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("code", { className: "mt-0.5 block truncate text-ws-dim", title: item.target, children: item.target })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Pill, { state: state.tone, children: state.label })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "flex flex-wrap gap-y-1 text-ws-dim", children: [
                /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("span", { children: bytesText2(item.bytes) }),
                item.license ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("span", { children: item.license }) : null,
                item.required ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("span", { children: "\u5FC5\u9700" }) : /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("span", { children: "\u53EF\u9009" })
              ] }),
              running || item.status === "partial" ? /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "flex flex-col gap-1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Progress, { label: "VAE \u4E0B\u8F7D\u8FDB\u5EA6", done: item.download?.bytes ?? 0, total: item.download?.total ?? 0 }),
                /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("span", { className: "text-ws-dim", children: [
                  bytesText2(item.download?.bytes ?? item.actualBytes),
                  " / ",
                  bytesText2(item.download?.total ?? item.bytes)
                ] })
              ] }) : null,
              item.download?.error ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("p", { className: "m-0 text-ws-bad", children: item.download.error }) : null,
              item.note ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("p", { className: "m-0 leading-relaxed text-ws-dim", children: item.note }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("div", { className: "mt-auto flex flex-wrap items-center gap-2 pt-1", children: [
                running ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Button, { onClick: () => void action(item, "DELETE"), busy: busy === item.id, children: "\u53D6\u6D88" }) : item.status === "installed" ? null : /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(
                  Button,
                  {
                    tone: "primary",
                    disabled: !item.urls.length,
                    onClick: () => void action(item, "POST"),
                    busy: busy === item.id,
                    title: item.urls.length ? "\u4E0B\u8F7D\u5E76\u6821\u9A8C SHA256" : "\u6CA1\u6709\u76F4\u94FE\uFF0C\u8BF7\u6309 source \u624B\u52A8\u4E0B\u8F7D",
                    children: "\u4E0B\u8F7D"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Button, { disabled: item.status !== "installed", onClick: () => void action(item, "verify"), busy: busy === item.id, children: "\u6821\u9A8C" }),
                item.source ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("a", { href: item.source, target: "_blank", rel: "noreferrer", className: "text-ws-brand hover:underline", children: "\u6765\u6E90" }) : null
              ] })
            ] }, item.id);
          }) })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)(
      Card,
      {
        title: "\u5E95\u6A21\u7ED1\u5B9A",
        actions: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Button, { onClick: () => modelsResource.refresh(), children: "\u5237\u65B0" }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("p", { className: "mt-0 mb-2 leading-relaxed text-ws-dim", children: [
            "\u7ED1\u5B9A\u5199\u5728 ",
            /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("code", { children: "scripts/comic/models/<id>.json" }),
            " \u7684 ",
            /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("code", { children: "vae" }),
            " \u5B57\u6BB5\u3002\u8981\u6362 VAE \u5C31\u6539\u90A3\u4EFD\u6E05\u5355\uFF0C\u522B\u5728\u754C\u9762\u91CC\u4E34\u65F6\u6311\u2014\u2014\u5426\u5219\u540C\u4E00\u9875\u6362\u5E95\u6A21\u540E\u989C\u8272\u4F1A\u8DDF\u7740\u53D8\u3002"
          ] }),
          modelsResource.error ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageError, { children: modelsResource.error }) : null,
          modelsResource.data == null ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageLoading, { children: "\u8BFB\u53D6\u5E95\u6A21\u6E05\u5355\u2026" }) : null,
          modelsResource.data && !bases.length ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(PageEmpty, { action: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Link, { href: "/settings", children: "\u68C0\u67E5\u5DE5\u4F5C\u7AD9\u8DEF\u5F84" }), children: "\u8FD8\u6CA1\u6709\u5E95\u6A21\u6E05\u5355\uFF0C\u8BF7\u6838\u5BF9\u8D44\u6E90\u914D\u7F6E\u3002" }) : null,
          bases.length ? /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("table", { className: "w-full border-collapse text-left text-[12.5px]", children: [
            /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("tr", { className: "text-ws-dim", children: [
              /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("th", { className: "py-1 pr-3 font-normal", children: "\u5E95\u6A21" }),
              /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("th", { className: "py-1 pr-3 font-normal", children: "VAE \u6587\u4EF6" }),
              /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("th", { className: "py-1 font-normal", children: "\u72B6\u6001" })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("tbody", { children: bases.map((item) => /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("tr", { className: "border-t border-ws-border", children: [
              /* @__PURE__ */ (0, import_jsx_runtime49.jsxs)("td", { className: "py-1.5 pr-3", children: [
                item.label,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("code", { className: "text-ws-dim", children: item.id }),
                item.id === current ? /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("span", { className: "ml-2", children: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Pill, { state: "on", children: "\u5F53\u524D\u9ED8\u8BA4" }) }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("td", { className: "py-1.5 pr-3", children: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("code", { children: item.vae }) }),
              /* @__PURE__ */ (0, import_jsx_runtime49.jsx)("td", { className: "py-1.5", children: /* @__PURE__ */ (0, import_jsx_runtime49.jsx)(Pill, { state: item.files?.vae ? "on" : "off", children: item.files?.vae ? "\u5728" : "\u7F3A" }) })
            ] }, item.id)) })
          ] }) : null
        ]
      }
    )
  ] });
}

// packages/ui/src/app/models-page.tsx
var import_jsx_runtime50 = require("react/jsx-runtime");
function ModelsPage() {
  const route = useWorkspaceRoute();
  const shell = useShell();
  const [modelVersion, setModelVersion] = (0, import_react50.useState)("");
  const currentModel = useDomainResource(modelsClient.list, "models");
  const [modelTab, setModelTab] = (0, import_react50.useState)("base");
  (0, import_react49.useEffect)(() => {
    const key = new URL(route, "http://local").searchParams.get("tab");
    if (key && ["base", "files", "vae", "lora", "presets"].includes(key)) setModelTab(key);
  }, [route]);
  return /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabsScope, { value: modelTab, children: /* @__PURE__ */ (0, import_jsx_runtime50.jsxs)(PageFrame, { legacy: false, workspace: true, className: "gap-3 px-4 py-4", children: [
    /* @__PURE__ */ (0, import_jsx_runtime50.jsxs)("header", { className: "flex flex-col items-start gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime50.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime50.jsx)("h1", { className: "m-0 text-[18px]", children: "\u6A21\u578B\u7BA1\u7406" }),
        /* @__PURE__ */ (0, import_jsx_runtime50.jsx)("p", { className: "mt-1 mb-0 text-[12.5px] text-ws-dim", children: "\u5E95\u6A21 + \u6587\u672C\u7F16\u7801\u5668 + VAE + LoRA \u56DB\u4EF6\u5957\uFF0C\u6B63\u597D\u662F ComfyUI \u51FA\u56FE\u4E00\u6761\u94FE\u4E0A\u7684\u56DB\u4E2A\u52A0\u8F7D\u5668\uFF1B\u7F3A\u54EA\u4EF6\uFF0C\u54EA\u4E00\u9875\u4F1A\u6807\u300C\u7F3A\u300D\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(Tabs, { label: "\u6A21\u578B\u5206\u533A", value: modelTab, onChange: (key) => {
        setModelTab(key);
        const url = new URL(route, "http://local");
        url.searchParams.set("tab", key);
        shell.navigate("/models" + url.search);
      }, items: [{ key: "base", label: "\u5E95\u6A21" }, { key: "files", label: "\u6743\u91CD\u6587\u4EF6" }, { key: "vae", label: "VAE" }, { key: "lora", label: "LoRA" }, { key: "presets", label: "LoRA \u7EC4\u5408" }] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime50.jsxs)("div", { className: "min-h-0 flex-1 overflow-auto", children: [
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabPanel, { tab: "presets", children: modelTab === "presets" ? /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(LoraPresetsPage, {}) : null }),
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabPanel, { tab: "base", children: modelTab === "base" ? /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(ComicModels, { onCurrent: setModelVersion }) : null }),
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabPanel, { tab: "files", children: modelTab === "files" ? /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(ModelFiles, {}) : null }),
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabPanel, { tab: "vae", children: modelTab === "vae" ? /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(ComicVae, {}) : null }),
      /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(TabPanel, { tab: "lora", children: modelTab === "lora" ? /* @__PURE__ */ (0, import_jsx_runtime50.jsx)(ComicLoras, { baseModels: currentModel.data?.items?.map((item) => item.id), current: currentModel.data?.current ?? modelVersion }) : null })
    ] })
  ] }) });
}

// packages/ui/src/prompts/prompts-page.tsx
var import_react51 = require("react");

// packages/ui/src/prompts/prompts-client.ts
var PromptsApiError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
async function request2(suffix = "", body) {
  const response = await fetch(api(`/prompts${suffix}`), body === void 0 ? void 0 : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new PromptsApiError(data.error || "\u63D0\u793A\u8BCD\u8BF7\u6C42\u5931\u8D25", response.status);
  return data;
}
var promptsClient = {
  list: (query = "") => request2(query),
  change: (view, command) => request2("", { expected: { revision: view.library.revision, etag: view.etag }, command }),
  check: (content, id) => request2("/check", { content, id }),
  backups: () => request2("/backups"),
  previewBackup: (name) => request2(`/backup-preview?name=${encodeURIComponent(name)}`),
  previewImport: (persona) => request2(`/import-preview?persona=${persona}`)
};

// packages/ui/src/prompts/prompts-page.tsx
var import_jsx_runtime51 = require("react/jsx-runtime");
var dimensions = [{ key: "work", label: "\u4F5C\u54C1" }, { key: "character", label: "\u89D2\u8272" }, { key: "plot", label: "\u5267\u60C5" }];
var split = (s) => [...new Set(s.split(/[,，]/).map((s2) => s2.trim()).filter(Boolean))];
var fresh = () => ({ name: "", text: "", polarity: "positive", categories: { work: [], character: [], plot: [] }, tags: [], note: "", source: "", constraints: {} });
var formFor = (c) => ({ name: c.name, text: c.text, polarity: c.polarity, work: c.categories.work.join(", "), character: c.categories.character.join(", "), plot: c.categories.plot.join(", "), tags: c.tags.join(", "), note: c.note, source: c.source, baseModel: c.constraints.baseModel ?? "", lora: c.constraints.lora ?? "", trigger: c.constraints.trigger ?? "", triggerSource: c.constraints.triggerSource ?? "", fingerprint: c.constraints.fingerprint ?? "" });
var toContent = (f) => ({ name: f.name, text: f.text, polarity: f.polarity, categories: { work: split(f.work), character: split(f.character), plot: split(f.plot) }, tags: split(f.tags), note: f.note, source: f.source, constraints: Object.fromEntries(["baseModel", "lora", "trigger", "triggerSource", "fingerprint"].filter((k) => f[k]).map((k) => [k, f[k]])) });
function PromptsPage() {
  const [view, setView] = (0, import_react51.useState)(null);
  const [selected, setSelected] = (0, import_react51.useState)(null);
  const [form, setForm] = (0, import_react51.useState)(null);
  const [dirty, setDirty] = (0, import_react51.useState)(false);
  const [busy, setBusy] = (0, import_react51.useState)(false);
  const [error, setError] = (0, import_react51.useState)("");
  const [conflict, setConflict] = (0, import_react51.useState)(false);
  const [notice, setNotice] = (0, import_react51.useState)("");
  const [warnings, setWarnings] = (0, import_react51.useState)([]);
  const [duplicateIds, setDuplicateIds] = (0, import_react51.useState)([]);
  const [q, setQ] = (0, import_react51.useState)("");
  const [tags, setTags] = (0, import_react51.useState)("");
  const [filters, setFilters] = (0, import_react51.useState)({ work: [], character: [], plot: [] });
  const [archived, setArchived] = (0, import_react51.useState)(false);
  const [destination, setDestination] = (0, import_react51.useState)("");
  const [copyVersion, setCopyVersion] = (0, import_react51.useState)("published");
  const [copyFormat, setCopyFormat] = (0, import_react51.useState)("text");
  const [copyAck, setCopyAck] = (0, import_react51.useState)(false);
  const [pendingCopy, setPendingCopy] = (0, import_react51.useState)(null);
  const [backups, setBackups] = (0, import_react51.useState)(null);
  const [backupName, setBackupName] = (0, import_react51.useState)("");
  const [rollback, setRollback] = (0, import_react51.useState)(null);
  const [persona, setPersona] = (0, import_react51.useState)(false);
  const [importPreview, setImportPreview] = (0, import_react51.useState)(null);
  const [importOpen, setImportOpen] = (0, import_react51.useState)(false);
  const entry = view?.library.entries.find((e) => e.id === selected);
  const fail = (e) => {
    setError(e instanceof Error ? e.message : String(e));
    setConflict(e instanceof PromptsApiError && e.status === 409);
  };
  const select = (e) => {
    setSelected(e?.id ?? null);
    setForm(e ? formFor(e) : null);
    setDirty(false);
    setWarnings([]);
    setDuplicateIds([]);
    setCopyAck(false);
    setNotice("");
  };
  async function load2(preserve = false) {
    setBusy(true);
    setError("");
    try {
      const next = await promptsClient.list();
      setView(next);
      setConflict(false);
      if (!preserve) select(next.library.entries.find((e) => e.id === selected) ?? next.library.entries.find((e) => !e.archived));
      else setNotice("\u5DF2\u8F7D\u5165\u6700\u65B0\u5E93\uFF1B\u5F53\u524D\u7F16\u8F91\u5185\u5BB9\u4FDD\u7559\uFF0C\u8BF7\u6838\u5BF9\u540E\u518D\u4FDD\u5B58\u3002");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  (0, import_react51.useEffect)(() => {
    void load2();
  }, []);
  (0, import_react51.useEffect)(() => {
    if (!dirty) return;
    const prevent = (e) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  const canLeave = () => !dirty || window.confirm("\u5F53\u524D\u8F93\u5165\u5C1A\u672A\u4FDD\u5B58\uFF0C\u786E\u5B9A\u653E\u5F03\u8FD9\u4E9B\u8F93\u5165\uFF1F");
  const patch = (key, value) => {
    setForm((f) => f && { ...f, [key]: value });
    setDirty(true);
    setWarnings([]);
    setDuplicateIds([]);
  };
  async function change(command) {
    if (!view) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await promptsClient.change(view, command);
      setView(next);
      setConflict(false);
      const nextId = command.action === "create" ? next.library.entries[next.library.entries.length - 1]?.id : selected;
      select(next.library.entries.find((e) => e.id === nextId));
      setNotice("\u5DF2\u4FDD\u5B58");
      setRollback(null);
      setBackupName("");
      setBackups(null);
      setImportPreview(null);
      return next;
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!form || !view) return;
    setBusy(true);
    setError("");
    try {
      if (!form.name.trim()) throw new Error("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A\uFF0C\u8BF7\u586B\u5199\u540D\u79F0\u540E\u518D\u4FDD\u5B58");
      if (!form.text.trim()) throw new Error("\u6B63\u6587\u4E0D\u80FD\u4E3A\u7A7A\uFF0C\u8BF7\u586B\u5199\u6B63\u6587\u540E\u518D\u4FDD\u5B58");
      const c = toContent(form);
      const check = await promptsClient.check(c, selected ?? void 0);
      const result = await change(selected ? { action: "save", id: selected, content: c } : { action: "create", content: c });
      if (result) {
        setWarnings(check.warnings);
        setDuplicateIds(check.duplicates);
        setNotice("\u8349\u7A3F\u5DF2\u4FDD\u5B58\uFF1B\u53D1\u5E03\u540E\u6210\u4E3A\u9ED8\u8BA4\u53EF\u590D\u5236\u7248\u672C");
      }
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  const sourceVersion = entry ? copyVersion === "published" ? entry.published : entry : void 0;
  const copies = view?.library.copies.filter((c) => c.entryId === selected) ?? [];
  const staleCopies = copies.filter((c) => entry?.archived || c.snapshot.text !== entry?.text || JSON.stringify(c.snapshot.constraints) !== JSON.stringify(entry?.constraints));
  const rows = view?.library.entries.filter((e) => e.archived === archived && (!q || `${e.name}
${e.text}`.toLowerCase().includes(q.toLowerCase())) && dimensions.every((d) => !filters[d.key].length || filters[d.key].some((v) => e.categories[d.key].includes(v))) && split(tags).every((tag) => e.tags.includes(tag))) ?? [];
  async function copy() {
    if (!entry || !sourceVersion || !view) return;
    setBusy(true);
    setError("");
    setNotice("");
    let copied = false;
    const command = { action: "copy", id: entry.id, revision: sourceVersion.revision, version: copyVersion, destination, format: copyFormat, warningAcknowledged: true };
    try {
      if (dirty) throw new Error("\u8BF7\u5148\u4FDD\u5B58\u5F53\u524D\u8F93\u5165\uFF0C\u518D\u9009\u62E9\u8981\u590D\u5236\u7684\u5DF2\u4FDD\u5B58\u7248\u672C");
      if (!copyAck) throw new Error("\u8BF7\u5148\u786E\u8BA4\u89E6\u53D1\u8BCD\u8B66\u544A\u4E0E\u672A\u9A8C\u8BC1\u63D0\u793A");
      const check = await promptsClient.check(sourceVersion, entry.id);
      setWarnings(check.warnings);
      const text = copyFormat === "text" ? sourceVersion.text : JSON.stringify({ id: entry.id, ...toContent(formFor(sourceVersion)), revision: sourceVersion.revision, updatedAt: sourceVersion.updatedAt }, null, 2);
      await navigator.clipboard.writeText(text);
      copied = true;
      const next = await promptsClient.change(view, command);
      setView(next);
      setPendingCopy(null);
      setNotice("\u5DF2\u590D\u5236\uFF0C\u6A21\u5757\u5185\u590D\u5236\u6B21\u6570\u5DF2\u767B\u8BB0\uFF1B\u53BB\u5411\u4E3A\u7528\u6237\u767B\u8BB0\uFF0C\u7C98\u8D34\u540E\u7684\u526F\u672C\u72EC\u7ACB\u3002");
    } catch (e) {
      if (copied) {
        setPendingCopy(command);
        fail(new Error(`\u6B63\u6587\u5DF2\u590D\u5236\uFF0C\u4F46\u767B\u8BB0\u5931\u8D25\uFF1A${e instanceof Error ? e.message : String(e)}\u3002\u53EF\u91CD\u8BD5\u767B\u8BB0\uFF0C\u65E0\u9700\u518D\u6B21\u590D\u5236\u3002`));
      } else fail(e);
    } finally {
      setBusy(false);
    }
  }
  const locked = !!entry?.locked || !!entry?.archived;
  return /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageFrame, { legacy: false, className: "px-4 py-4", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "mx-auto flex max-w-[1600px] flex-col gap-4 text-[12.5px]", children: [
    /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("header", { className: "flex flex-wrap items-start justify-between gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h1", { className: "m-0 text-[18px] font-semibold", children: "\u63D0\u793A\u8BCD" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "mt-1 mb-0 text-ws-dim", children: "\u5168\u5C40\u7D20\u6750\u5E93\u3002\u7F16\u8F91\u3001\u4FDD\u5B58\uFF0C\u518D\u590D\u5236\u5230\u9700\u8981\u7684\u5730\u65B9\uFF1B\u590D\u5236\u540E\u7684\u526F\u672C\u72EC\u7ACB\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { tone: "primary", disabled: busy, onClick: () => {
          if (canLeave()) {
            select();
            setForm(formFor(fresh()));
          }
        }, children: "\u65B0\u5EFA\u8BCD\u6761" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy, onClick: () => {
          setImportOpen((v) => !v);
          setImportPreview(null);
        }, children: "\u5BFC\u5165\u65E7\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy, onClick: async () => {
          setError("");
          try {
            setBackups((await promptsClient.backups()).backups);
          } catch (e) {
            fail(e);
          }
        }, children: "\u5907\u4EFD\u4E0E\u56DE\u6EDA" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy, onClick: () => void load2(true), children: "\u91CD\u65B0\u8F7D\u5165" })
      ] })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageError, { task: "\u63D0\u793A\u8BCD\u64CD\u4F5C\u672A\u5B8C\u6210", recovery: conflict ? "\u5176\u4ED6\u7A97\u53E3\u5DF2\u4FEE\u6539\u8BCD\u5E93\u3002\u590D\u5236\u4FDD\u7559\u5F53\u524D\u8F93\u5165\u540E\uFF0C\u70B9\u51FB\u300C\u91CD\u65B0\u8F7D\u5165\u300D\u5E76\u6838\u5BF9\u6700\u65B0\u5185\u5BB9\uFF0C\u518D\u4FDD\u5B58\u3002" : error, children: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { role: "status", className: "m-0 text-ws-ok", children: notice }) : null,
    pendingCopy ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy, onClick: async () => {
      setBusy(true);
      try {
        const latest = await promptsClient.list();
        setView(await promptsClient.change(latest, pendingCopy));
        setPendingCopy(null);
        setError("");
        setNotice("\u590D\u5236\u767B\u8BB0\u5DF2\u8865\u8BB0\uFF0C\u526A\u8D34\u677F\u672A\u91CD\u590D\u5199\u5165\u3002");
      } catch (e) {
        fail(e);
      } finally {
        setBusy(false);
      }
    }, children: "\u91CD\u8BD5\u767B\u8BB0\u8FD9\u6B21\u590D\u5236" }) : null,
    !view && busy ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageLoading, { children: "\u6B63\u5728\u8BFB\u53D6\u63D0\u793A\u8BCD\u5E93\u2026" }) : null,
    importOpen ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("section", { "aria-label": "\u65E7\u5E93\u5BFC\u5165", className: "grid gap-3 rounded-lg border border-ws-border p-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h2", { className: "m-0 text-[14px]", children: "\u65E7\u5E93\u5BFC\u5165" }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0 text-ws-dim", children: "\u53EA\u8BFB\u56DB\u7EC4\u8BCD\u6761\uFF1B\u6765\u6E90\u952E\u51B2\u7A81\u5C06\u8DF3\u8FC7\uFF0C\u4FDD\u7559\u4EBA\u5DE5\u4FEE\u6539\u3002scene \u7559\u4E3A\u65E7\u5206\u7EC4\u6807\u7B7E\uFF0C\u5206\u7C7B\u5F85\u4EBA\u5DE5\u786E\u8BA4\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Checkbox, { label: "\u5355\u72EC\u786E\u8BA4\uFF1A\u4E5F\u5C06 _persona \u6B63\u8D1F\u6587\u672C\u4F5C\u4E3A\u666E\u901A\u8BCD\u6761\u5BFC\u5165", checked: persona, onChange: (e) => {
        setPersona(e.target.checked);
        setImportPreview(null);
      } }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy, onClick: async () => {
        try {
          setImportPreview(await promptsClient.previewImport(persona));
        } catch (e) {
          fail(e);
        }
      }, children: "\u9884\u89C8\u5BFC\u5165\u6570\u91CF\u4E0E\u51B2\u7A81" }),
      importPreview ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(import_jsx_runtime51.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("p", { className: "m-0", role: "status", children: [
          "\u5171 ",
          importPreview.total,
          " \u6761\uFF0C\u6765\u6E90\u51B2\u7A81 ",
          importPreview.conflicts,
          " \u6761\uFF1B\u5C06\u65B0\u589E ",
          importPreview.total - importPreview.conflicts,
          " \u6761\u3002"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("div", { className: "max-h-48 overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("ul", { children: importPreview.candidates.map((c) => /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("li", { children: [
          c.key,
          " \xB7 ",
          c.conflict ? "\u51B2\u7A81\uFF0C\u8DF3\u8FC7" : "\u65B0\u589E",
          c.duplicates.length ? " \xB7 \u6B63\u6587\u5B8C\u5168\u91CD\u590D\uFF0C\u4FDD\u7559\u72EC\u7ACB\u8BCD\u6761" : ""
        ] }, c.key)) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy || !view, onClick: () => {
          if (canLeave()) void change({ action: "import", includePersona: persona, sourceEtag: importPreview.sourceEtag });
        }, children: "\u786E\u8BA4\u5BFC\u5165\uFF08\u4E0D\u8986\u76D6\u51B2\u7A81\uFF09" })
      ] }) : null
    ] }) : null,
    backups ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("section", { "aria-label": "\u5907\u4EFD\u4E0E\u56DE\u6EDA", className: "grid gap-3 rounded-lg border border-ws-border p-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h2", { className: "m-0 text-[14px]", children: "\u5907\u4EFD\u4E0E\u56DE\u6EDA" }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0 text-ws-dim", children: "\u6574\u5E93\u6062\u590D\u5305\u542B\u590D\u5236\u767B\u8BB0\uFF1B\u6062\u590D\u524D\u5907\u4EFD\u5F53\u524D\u5E93\u3002\u4FDD\u7559\u6700\u8FD1 30 \u4EFD\u53CA\u8FD1 30 \u5929\u6BCF\u65E5\u6700\u540E\u4E00\u4EFD\u3002" }),
      backups.length ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(import_jsx_runtime51.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u9009\u62E9\u5907\u4EFD", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(Select, { value: backupName, onChange: async (e) => {
          const name = e.target.value;
          setBackupName(name);
          setRollback(null);
          if (name) try {
            setRollback(await promptsClient.previewBackup(name));
          } catch (e2) {
            fail(e2);
          }
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("option", { value: "", children: "\u8BF7\u9009\u62E9" }),
          backups.map((b) => /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("option", { value: b.name, children: [
            "r",
            b.revision,
            " \xB7 ",
            new Date(b.at).toLocaleString(),
            " \xB7 ",
            b.name.slice(-13)
          ] }, b.name))
        ] }) }),
        rollback ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(import_jsx_runtime51.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { role: "status", children: [
            "\u65B0\u589E\uFF1A",
            rollback.added.join("\u3001") || "\u65E0",
            "\uFF1B\u79FB\u9664\uFF1A",
            rollback.removed.join("\u3001") || "\u65E0",
            "\uFF1B\u53D8\u66F4\uFF1A",
            rollback.changed.join("\u3001") || "\u65E0",
            "\uFF1B\u590D\u5236\u767B\u8BB0 ",
            rollback.copiesBefore,
            " \u2192 ",
            rollback.copiesAfter
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("summary", { className: "cursor-pointer", children: "\u67E5\u770B\u8BCD\u6761\u5B57\u6BB5\u5DEE\u5F02" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("div", { className: "mt-3 grid gap-3", children: rollback.target.entries.filter((e) => {
              const current = view?.library.entries.find((c) => c.id === e.id);
              return !current || JSON.stringify(current) !== JSON.stringify(e);
            }).map((target) => {
              const current = view?.library.entries.find((c) => c.id === target.id);
              return /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("section", { className: "grid min-w-0 gap-2", children: [
                /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h3", { className: "m-0 text-[13px]", children: target.name }),
                /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "grid min-w-0 gap-3 sm:grid-cols-2", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("strong", { children: "\u5F53\u524D\u5185\u5BB9" }),
                    /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("pre", { className: "max-h-64 overflow-auto whitespace-pre-wrap break-words text-[11.5px]", children: current ? JSON.stringify(current, null, 2) : "\u5F53\u524D\u4E0D\u5B58\u5728" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("strong", { children: "\u5907\u4EFD\u5185\u5BB9" }),
                    /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("pre", { className: "max-h-64 overflow-auto whitespace-pre-wrap break-words text-[11.5px]", children: JSON.stringify(target, null, 2) })
                  ] })
                ] })
              ] }, target.id);
            }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { tone: "danger", disabled: busy, onClick: () => {
            if (canLeave() && window.confirm("\u5C06\u7528\u6B64\u5907\u4EFD\u66FF\u6362\u6574\u5E93\uFF0C\u5F53\u524D\u5E93\u4F1A\u5148\u81EA\u52A8\u5907\u4EFD\u3002\u786E\u5B9A\u56DE\u6EDA\uFF1F")) void change({ action: "rollback", backup: backupName });
          }, children: "\u786E\u8BA4\u6574\u5E93\u56DE\u6EDA" })
        ] }) : null
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageEmpty, { children: "\u8FD8\u6CA1\u6709\u5907\u4EFD\uFF0C\u9996\u6B21\u4FDD\u5B58\u65F6\u4F1A\u81EA\u52A8\u521B\u5EFA\u3002" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { role: "search", "aria-label": "\u68C0\u7D22\u63D0\u793A\u8BCD", className: "grid gap-3 sm:grid-cols-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u641C\u7D22\u540D\u79F0\u6216\u6B63\u6587", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { type: "search", placeholder: "\u8F93\u5165\u8BB0\u5F97\u7684\u4E00\u5C0F\u6BB5\u6587\u5B57", value: q, onChange: (e) => setQ(e.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u6807\u7B7E\u7CBE\u786E\u7B5B\u9009", hint: "\u9017\u53F7\u5206\u9694\uFF0C\u591A\u4E2A\u6807\u7B7E\u9700\u540C\u65F6\u6EE1\u8DB3", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { placeholder: "\u4F8B\u5982\uFF1A\u4EBA\u7269, \u5E38\u7528", value: tags, onChange: (e) => setTags(e.target.value) }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "grid min-w-0 items-start gap-4 lg:grid-cols-[180px_minmax(230px,0.7fr)_minmax(0,1.3fr)]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("aside", { "aria-label": "\u5206\u7C7B\u6811", className: "grid gap-4 rounded-lg border border-ws-border bg-ws-surface p-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h2", { className: "m-0 text-[14px]", children: "\u5206\u7C7B" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { onClick: () => {
          setFilters({ work: [], character: [], plot: [] });
          setQ("");
          setTags("");
        }, children: "\u6E05\u9664\u7B5B\u9009" }),
        dimensions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("fieldset", { className: "m-0 grid min-w-0 gap-2 border-0 p-0", children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("legend", { className: "mb-2 font-semibold", children: d.label }),
          [...new Set(view?.library.entries.flatMap((e) => e.categories[d.key]) ?? [])].sort().map((value) => /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Checkbox, { label: value, checked: filters[d.key].includes(value), onChange: (e) => setFilters((f) => ({ ...f, [d.key]: e.target.checked ? [...f[d.key], value] : f[d.key].filter((s) => s !== value) })) }, value)),
          !view?.library.entries.some((e) => e.categories[d.key].length) ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("span", { className: "text-ws-dim", children: "\u5C1A\u672A\u5206\u7C7B" }) : null
        ] }, d.key)),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0 text-ws-dim", children: "\u540C\u7C7B\u591A\u9009\u53D6\u5E76\u96C6\uFF0C\u4E0D\u540C\u7EF4\u5EA6\u53D6\u4EA4\u96C6\u3002\u5206\u7C7B\u7531\u4F60\u7EF4\u62A4\uFF0C\u4E0D\u6539\u53D8\u6B63\u6587\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Checkbox, { label: "\u67E5\u770B\u5F52\u6863", checked: archived, onChange: (e) => setArchived(e.target.checked) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("section", { "aria-label": "\u8BCD\u6761\u5217\u8868", className: "min-w-0 overflow-hidden rounded-lg border border-ws-border bg-ws-surface", children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("header", { className: "border-b border-ws-border p-3", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("h2", { className: "m-0 text-[14px]", children: [
          archived ? "\u5DF2\u5F52\u6863" : "\u8BCD\u6761",
          " \xB7 ",
          rows.length
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "max-h-[70vh] overflow-auto", children: [
          rows.map((e) => /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("button", { type: "button", "aria-pressed": selected === e.id, onClick: () => {
            if (canLeave()) select(e);
          }, className: `block w-full cursor-pointer border-0 border-b border-solid border-ws-border p-3 text-left text-ws-text focus-visible:outline-2 focus-visible:outline-ws-brand ${selected === e.id ? "bg-ws-raised" : "bg-transparent hover:bg-ws-raised"}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("span", { className: "block break-words font-semibold", children: e.name }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("span", { className: "mt-1 block text-[11.5px] text-ws-dim", children: [
              e.state === "published" ? "\u5DF2\u53D1\u5E03" : "\u8349\u7A3F",
              e.published && e.state === "draft" ? " \xB7 \u4FDD\u7559\u53D1\u5E03\u7248" : "",
              e.locked ? " \xB7 \u5DF2\u9501\u5B9A" : "",
              " \xB7 ",
              e.polarity === "positive" ? "\u6B63\u5411" : "\u8D1F\u5411",
              " \xB7 r",
              e.revision
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("span", { className: "mt-2 line-clamp-2 block break-words text-ws-dim", children: e.text })
          ] }, e.id)),
          !rows.length && view ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("div", { className: "p-3", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageEmpty, { title: "\u6CA1\u6709\u5339\u914D\u7684\u8BCD\u6761", children: "\u8BD5\u8BD5\u6E05\u9664\u7B5B\u9009\uFF0C\u6216\u65B0\u5EFA\u4E00\u6761\u63D0\u793A\u8BCD\u3002" }) }) : null
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("section", { "aria-label": "\u8BCD\u6761\u8BE6\u60C5", className: "min-w-0 rounded-lg border border-ws-border bg-ws-surface p-4", children: !form ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(PageEmpty, { title: "\u9009\u62E9\u6216\u65B0\u5EFA\u8BCD\u6761", children: "\u4ECE\u5217\u8868\u9009\u62E9\u4E00\u6761\u63D0\u793A\u8BCD\uFF0C\u5728\u8FD9\u91CC\u7F16\u8F91\u5E76\u4FDD\u5B58\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "grid min-w-0 gap-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("header", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("h2", { className: "m-0 text-[14px]", children: [
            selected ? "\u7F16\u8F91\u8BCD\u6761" : "\u65B0\u5EFA\u8BCD\u6761",
            dirty ? " \xB7 \u672A\u4FDD\u5B58" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("span", { className: "text-ws-dim", children: entry ? `${entry.state === "published" ? "\u5DF2\u53D1\u5E03" : "\u8349\u7A3F"} \xB7 r${entry.revision}` : "\u8349\u7A3F" })
        ] }),
        entry?.locked ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0 text-ws-warn", children: "\u5DF2\u9501\u5B9A\uFF0C\u89E3\u9501\u540E\u624D\u80FD\u7F16\u8F91\u3002" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("fieldset", { disabled: locked || busy, className: "m-0 grid min-w-0 gap-4 border-0 p-0", children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: form.name, onChange: (e) => patch("name", e.target.value) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u7528\u9014", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(Select, { value: form.polarity, onChange: (e) => patch("polarity", e.target.value), children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("option", { value: "positive", children: "\u6B63\u5411" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("option", { value: "negative", children: "\u8D1F\u5411" })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u6B63\u6587", hint: "\u6309\u539F\u6587\u4FDD\u5B58\u4E0E\u590D\u5236\uFF0C\u4E0D\u81EA\u52A8\u6539\u5199\u6216\u8C03\u6574\u987A\u5E8F", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Textarea, { rows: 7, value: form.text, onChange: (e) => patch("text", e.target.value) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "grid gap-3 sm:grid-cols-2", children: [
            dimensions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: `${d.label}\u5206\u7C7B`, hint: "\u591A\u4E2A\u503C\u7528\u9017\u53F7\u5206\u9694", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: form[d.key], onChange: (e) => patch(d.key, e.target.value) }) }, d.key)),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u6807\u7B7E", hint: "\u591A\u4E2A\u503C\u7528\u9017\u53F7\u5206\u9694", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: form.tags, onChange: (e) => patch("tags", e.target.value) }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u5907\u6CE8", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Textarea, { rows: 2, value: form.note, onChange: (e) => patch("note", e.target.value) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u6765\u6E90", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: form.source, onChange: (e) => patch("source", e.target.value) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("summary", { className: "cursor-pointer text-ws-dim", children: "\u6A21\u578B\u4E0E LoRA \u9002\u7528\u7EA6\u675F\uFF08\u53EF\u9009\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("div", { className: "mt-3 grid gap-3 sm:grid-cols-2", children: [{ key: "baseModel", label: "\u9002\u7528\u5E95\u6A21" }, { key: "lora", label: "LoRA \u6807\u8BC6" }, { key: "fingerprint", label: "LoRA \u7248\u672C\u6216\u6587\u4EF6\u6307\u7EB9" }, { key: "trigger", label: "\u89E6\u53D1\u8BCD" }, { key: "triggerSource", label: "\u89E6\u53D1\u8BCD\u6765\u6E90\uFF08\u5143\u6570\u636E\u6216\u4EBA\u5DE5\u786E\u8BA4\uFF09" }].map((f) => /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: f.label, children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: form[f.key], onChange: (e) => patch(f.key, e.target.value) }) }, f.key)) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { tone: "primary", busy, disabled: locked, onClick: () => void save(), children: "\u4FDD\u5B58\u8349\u7A3F" }),
          entry ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(import_jsx_runtime51.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy || locked || dirty, onClick: () => void change({ action: entry.state === "published" ? "draft" : "publish", id: entry.id }), children: entry.state === "published" ? "\u8F6C\u4E3A\u8349\u7A3F" : "\u53D1\u5E03\u5F53\u524D\u8349\u7A3F" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy || dirty || entry.archived, onClick: () => void change({ action: "lock", id: entry.id, locked: !entry.locked }), children: entry.locked ? "\u89E3\u9501" : "\u9501\u5B9A" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { tone: "danger", disabled: busy || entry.locked || dirty, onClick: () => {
              if (entry.archived || window.confirm(`\u5F52\u6863\u300C${entry.name}\u300D\uFF1F\u5DF2\u590D\u5236\u7684\u526F\u672C\u4E0D\u53D7\u5F71\u54CD\uFF0C\u767B\u8BB0\u53BB\u5411\u53EF\u80FD\u5DF2\u8FC7\u671F\u3002`)) void change({ action: entry.archived ? "restore" : "archive", id: entry.id });
            }, children: entry.archived ? "\u6062\u590D\u8BCD\u6761" : "\u5F52\u6863\u8BCD\u6761" })
          ] }) : null
        ] }),
        warnings.length ? /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("div", { role: "status", className: "grid gap-1 text-ws-warn", children: warnings.map((w) => /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0", children: w }, w)) }) : null,
        duplicateIds.length ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("p", { role: "status", className: "m-0 text-ws-warn", children: [
          "\u5B8C\u5168\u91CD\u590D\uFF1A",
          duplicateIds.map((id) => view?.library.entries.find((e) => e.id === id)?.name ?? id).join("\u3001"),
          "\u3002\u5DF2\u4FDD\u7559\u72EC\u7ACB\u8BCD\u6761\uFF0C\u53EF\u81EA\u884C\u6574\u7406\u5206\u7C7B\uFF1B\u4E0D\u4F1A\u81EA\u52A8\u5408\u5E76\u3002"
        ] }) : null,
        entry ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("section", { "aria-label": "\u590D\u5236\u4E0E\u7528\u6237\u767B\u8BB0", className: "grid gap-3 border-t border-ws-border pt-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("h3", { className: "m-0 text-[14px]", children: "\u590D\u5236\u4E0E\u7528\u6237\u767B\u8BB0" }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("p", { className: "m-0 text-ws-dim", children: [
            "\u6A21\u5757\u5185\u590D\u5236\u6B21\u6570\uFF1A",
            copies.length,
            "\u3002\u767B\u8BB0\u53BB\u5411\u4E0D\u4EE3\u8868\u771F\u5B9E\u4F7F\u7528\uFF1B\u672A\u767B\u8BB0\u7684\u7C98\u8D34\u65E0\u6CD5\u8FFD\u8E2A\u3002"
          ] }),
          entry.published && entry.state === "draft" ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("summary", { children: [
              "\u67E5\u770B\u4FDD\u7559\u7684\u53D1\u5E03\u7248 r",
              entry.published.revision
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "whitespace-pre-wrap break-words text-ws-dim", children: entry.published.text })
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("div", { className: "grid gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u590D\u5236\u7248\u672C", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(Select, { value: copyVersion, onChange: (e) => {
              setCopyVersion(e.target.value);
              setCopyAck(false);
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("option", { value: "published", children: [
                "\u53D1\u5E03\u7248\uFF08\u9ED8\u8BA4\uFF09",
                entry.published ? ` r${entry.published.revision}` : " \xB7 \u5C1A\u672A\u53D1\u5E03"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("option", { value: "draft", children: [
                "\u663E\u5F0F\u9009\u62E9\u5F53\u524D\u5DF2\u4FDD\u5B58\u8349\u7A3F r",
                entry.revision
              ] })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u590D\u5236\u683C\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)(Select, { value: copyFormat, onChange: (e) => setCopyFormat(e.target.value), children: [
              /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("option", { value: "text", children: "\u4EC5\u6B63\u6587" }),
              /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("option", { value: "snapshot", children: "\u5E26\u6765\u6E90\u7684\u72EC\u7ACB\u5FEB\u7167" })
            ] }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Field, { label: "\u767B\u8BB0\u53BB\u5411\uFF08\u7528\u6237\u767B\u8BB0\uFF0C\u53EF\u9009\uFF09", children: /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Input, { value: destination, onChange: (e) => setDestination(e.target.value), placeholder: "\u4F8B\u5982\uFF1A\u67D0\u6F2B\u753B / \u67D0\u811A\u672C" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("p", { className: "m-0 text-ws-warn", children: sourceVersion?.constraints.trigger && !sourceVersion.text.includes(sourceVersion.constraints.trigger) ? "\u5DF2\u77E5\u51B2\u7A81\uFF1A\u6B63\u6587\u7F3A\u5C11\u767B\u8BB0\u7684\u89E6\u53D1\u8BCD\u3002" : "\u672A\u9A8C\u8BC1\uFF1A\u8BF7\u6838\u5BF9\u6A21\u578B\u3001LoRA \u4E0E\u89E6\u53D1\u8BCD\u6765\u6E90\uFF1B\u6587\u672C\u5339\u914D\u4E0D\u4FDD\u8BC1\u51FA\u56FE\u6548\u679C\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Checkbox, { label: "\u6211\u5DF2\u4E86\u89E3\u8B66\u544A\u4E0E\u672A\u9A8C\u8BC1\u63D0\u793A\uFF0C\u4ECD\u8981\u590D\u5236", checked: copyAck, onChange: (e) => setCopyAck(e.target.checked) }),
          /* @__PURE__ */ (0, import_jsx_runtime51.jsx)(Button, { disabled: busy || dirty || !sourceVersion || entry.archived || !copyAck, onClick: () => void copy(), children: "\u590D\u5236\u5E76\u767B\u8BB0" }),
          staleCopies.length ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("p", { className: "m-0 text-ws-warn", children: [
            staleCopies.length,
            " \u6B21\u590D\u5236\u5BF9\u5E94\u7684\u767B\u8BB0\u53EF\u80FD\u5DF2\u8FC7\u671F\uFF1B\u539F\u526F\u672C\u4E0D\u4F1A\u66F4\u65B0\uFF0C\u8BF7\u81EA\u884C\u6838\u5BF9\u5E76\u91CD\u65B0\u590D\u5236\u3002"
          ] }) : null,
          copies.length ? /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("summary", { children: "\u67E5\u770B\u7528\u6237\u767B\u8BB0\u53BB\u5411" }),
            /* @__PURE__ */ (0, import_jsx_runtime51.jsx)("ul", { className: "break-words", children: copies.map((c) => /* @__PURE__ */ (0, import_jsx_runtime51.jsxs)("li", { children: [
              c.destination || "\u672A\u767B\u8BB0\u53BB\u5411",
              " \xB7 r",
              c.revision,
              " \xB7 ",
              new Date(c.at).toLocaleString(),
              staleCopies.includes(c) ? " \xB7 \u53EF\u80FD\u5DF2\u8FC7\u671F" : ""
            ] }, c.id)) })
          ] }) : null
        ] }) : null
      ] }) })
    ] })
  ] }) });
}

// packages/ui/src/app/section-route.tsx
var import_jsx_runtime52 = require("react/jsx-runtime");
var routes = {
  comic: ({ name }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { workspace: Boolean(name), className: name ? "px-4" : "", children: name ? /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(ComicWorkspace, { project: name }, name) : /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(ComicIndex, {}) }),
  script: ({ name }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { workspace: Boolean(name), children: name ? /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(ScriptWorkspacePage, { name }, name) : /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(ScriptIndex, {}) }),
  dub: ({ name }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { legacy: !name, workspace: Boolean(name), children: name ? /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(DubWorkspacePage, { name }, name) : /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(DubIndex, {}) }),
  animate: ({ name }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { legacy: false, workspace: Boolean(name), children: name ? /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(AnimateWorkspacePage, { name }, name) : /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(AnimateIndex, {}) }),
  cloud: () => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { legacy: false, children: /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(CloudIndex, {}) }),
  models: () => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(ModelsPage, {}),
  prompts: () => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PromptsPage, {}),
  jobs: ({ runtime, buildStamp }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(SingleJobPage, { runtime, buildStamp, buildId: "b15" }),
  settings: () => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(PageFrame, { legacy: false, children: /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(SettingsPage, {}) }),
  hub: ({ runtime, buildStamp }) => /* @__PURE__ */ (0, import_jsx_runtime52.jsx)(HubIndex, { runtime, buildStamp, buildId: "b15" })
};
function SectionRoute(props) {
  const name = parseRoute(props.state.paths[props.section]).name;
  return routes[props.section]({ ...props, name });
}

// packages/ui/src/app/workstation-app.tsx
var import_jsx_runtime53 = require("react/jsx-runtime");
function WorkstationApp({
  buildStamp = "",
  host,
  standalone = false
}) {
  const [state, dispatch] = (0, import_react53.useReducer)(routeReducer, void 0, restoreRouteState);
  const runtime = useWorkstationRuntime();
  const [serviceId, setServiceId] = (0, import_react53.useState)(() => serviceIdFromHash(window.location.hash));
  const [serviceVisited, setServiceVisited] = (0, import_react53.useState)({});
  const [serviceNotice, setServiceNotice] = (0, import_react53.useState)("");
  const dynamicTabs = runtimeTabs(runtime.services);
  const activeKey = serviceId ? "service-" + serviceId : state.active;
  const navKeys = [...SECTION_KEYS, ...dynamicTabs.map((tab) => tab.key)];
  const [popoutError, setPopoutError] = (0, import_react53.useState)("");
  const [popoutBlocked, setPopoutBlocked] = (0, import_react53.useState)(false);
  const [detached, setDetached] = (0, import_react53.useState)(false);
  const tabRefs = (0, import_react53.useRef)({});
  const popoutUrl = typeof window === "undefined" ? "/dsh-local/ws/window" : new URL("/dsh-local/ws/window", window.location.origin).toString();
  const navigate = (0, import_react53.useCallback)((next) => {
    setServiceId(null);
    window.history.pushState(null, "", routeHref(next));
    dispatch({ type: "navigate", href: next });
  }, []);
  const select = (0, import_react53.useCallback)((section) => {
    setServiceId(null);
    window.history.pushState(null, "", routeHref(state.paths[section]));
    dispatch({ type: "activate", section });
  }, [state.paths]);
  const selectTab = (0, import_react53.useCallback)((key) => {
    const tab = dynamicTabs.find((item) => item.key === key);
    if (!tab) {
      select(key);
      return;
    }
    setServiceId(tab.id);
    setServiceVisited((previous) => ({ ...previous, [tab.id]: true }));
    window.history.pushState(null, "", "#/service/" + encodeURIComponent(tab.id));
  }, [dynamicTabs, select]);
  (0, import_react52.useEffect)(() => {
    const restore = () => {
      setServiceId(serviceIdFromHash(window.location.hash));
      if (window.location.hash.startsWith("#/ws")) dispatch({ type: "navigate", href: parseRoute(window.location.hash).href });
    };
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    window.addEventListener("ws:route", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("ws:route", restore);
    };
  }, []);
  (0, import_react52.useEffect)(() => {
    if (serviceId) return;
    const href = routeHref(state.paths[state.active]);
    if (window.location.hash !== href) window.history.replaceState(null, "", href);
    try {
      sessionStorage.setItem("ws:routes:v1", JSON.stringify(state));
      localStorage.setItem("ws:last-route:v1", state.paths[state.active]);
    } catch {
    }
  }, [state, serviceId]);
  (0, import_react52.useEffect)(() => {
    if (!runtime.services) return;
    setServiceVisited((previous) => Object.fromEntries(dynamicTabs.filter((tab) => previous[tab.id] || tab.id === serviceId).map((tab) => [tab.id, true])));
    if (serviceId && !dynamicTabs.some((tab) => tab.id === serviceId)) {
      setServiceId(null);
      setServiceNotice(lt("serviceUnavailable"));
      dispatch({ type: "navigate", href: "/" });
      window.history.replaceState(null, "", routeHref("/"));
    }
  }, [runtime.services, serviceId]);
  const copyPopoutUrl = (0, import_react53.useCallback)(async () => {
    try {
      await navigator.clipboard.writeText(popoutUrl);
      setPopoutError("\u5730\u5740\u5DF2\u590D\u5236\u3002\u7C98\u8D34\u5230\u65B0\u7684\u6D4F\u89C8\u5668\u7A97\u53E3\u6253\u5F00\u5373\u53EF\u3002");
    } catch {
      window.prompt("\u590D\u5236\u8FD9\u4E2A\u5730\u5740\u5230\u65B0\u7684\u6D4F\u89C8\u5668\u7A97\u53E3\uFF1A", popoutUrl);
    }
  }, [popoutUrl]);
  const openPopout = (0, import_react53.useCallback)(async () => {
    try {
      const body = await host.openWindow();
      setPopoutBlocked(false);
      setDetached(true);
      setPopoutError(body.already ? "\u72EC\u7ACB\u7A97\u53E3\u5DF2\u7ECF\u5728\u8FD0\u884C\uFF0C\u53BB\u4EFB\u52A1\u680F\u627E\u4E00\u4E0B\u5373\u53EF\u3002" : "");
      host?.openConversation?.();
    } catch (problem) {
      setPopoutBlocked(true);
      setDetached(false);
      setPopoutError(
        `\u72EC\u7ACB\u7A97\u53E3\u6CA1\u6709\u6253\u5F00\uFF1A${problem instanceof Error ? problem.message : String(problem)}\u3002\u53EF\u4EE5\u76F4\u63A5\u5728\u65B0\u6807\u7B7E\u6253\u5F00\uFF0C\u6216\u590D\u5236\u5730\u5740\u3002`
      );
    }
  }, [host]);
  const onNavKeyDown = (0, import_react53.useCallback)(
    (event) => {
      const current = navKeys.indexOf(activeKey);
      let next = -1;
      if (event.key === "ArrowRight") next = (current + 1) % navKeys.length;
      else if (event.key === "ArrowLeft") next = (current - 1 + navKeys.length) % navKeys.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = navKeys.length - 1;
      if (next < 0) return;
      event.preventDefault();
      const key = navKeys[next];
      if (key === activeKey) {
        tabRefs.current[key]?.focus();
        return;
      }
      selectTab(key);
      tabRefs.current[key]?.focus();
    },
    [selectTab, activeKey, navKeys]
  );
  return /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(WorkstationRuntimeContext.Provider, { value: runtime, children: /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(ShellProvider, { navigate, children: /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(CurrentProjectProvider, { route: state.paths[state.active], children: /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "ws-scope flex h-full min-h-0 flex-col bg-ws-canvas font-ws-sans text-ws-text", children: [
    /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "flex min-h-0 items-stretch", children: [
      /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
        "nav",
        {
          role: "tablist",
          "aria-label": "\u5DE5\u4F5C\u7AD9\u5206\u533A",
          className: "ws-tabbar ws-tabnav min-w-0 max-w-full flex-1",
          onKeyDown: onNavKeyDown,
          children: [...SECTION_DEFS, ...dynamicTabs].map((def) => {
            const active = activeKey === def.key;
            return /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
              "button",
              {
                type: "button",
                role: "tab",
                id: `ws-section-${def.key}`,
                "aria-selected": active,
                "aria-controls": `ws-section-panel-${def.key}`,
                tabIndex: active ? 0 : -1,
                className: active ? "ws-tab is-active" : "ws-tab",
                onClick: () => selectTab(def.key),
                ref: (element) => {
                  tabRefs.current[def.key] = element;
                },
                children: def.label
              },
              def.key
            );
          })
        }
      ),
      standalone || !host ? null : /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("div", { className: "flex flex-none items-center border-b border-ws-border px-2", children: /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)(
        "button",
        {
          type: "button",
          onClick: openPopout,
          className: "inline-flex items-center gap-1 rounded-md border border-ws-border bg-transparent px-2 py-1 text-[11.5px] text-ws-dim transition-colors hover:border-ws-border-strong hover:bg-ws-raised hover:text-ws-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand",
          title: "\u5728\u72EC\u7ACB\u7684\u6D4F\u89C8\u5668\u7A97\u53E3\u6253\u5F00\u5DE5\u4F5C\u7AD9\uFF1B\u53EA\u5141\u8BB8\u4E00\u4E2A",
          "aria-label": "\u5728\u72EC\u7ACB\u7A97\u53E3\u6253\u5F00\u5DE5\u4F5C\u7AD9",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("svg", { viewBox: "0 0 16 16", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.4", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("path", { d: "M9 2.5h4.5V7M12.8 3.2L7 9M6 3.5H3.5v9h9V10", strokeLinecap: "round", strokeLinejoin: "round" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("span", { className: "hidden sm:inline", children: "\u5F39\u51FA" })
          ]
        }
      ) })
    ] }),
    !serviceId ? /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(ProjectNavigation, { route: state.paths[state.active] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(TaskCenter, { jobs: runtime.jobs, onPoll: runtime.load }),
    serviceNotice ? /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("div", { role: "status", children: serviceNotice }) : null,
    popoutError ? /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-ws-border bg-ws-surface px-3 py-1 text-[11.5px] text-ws-warn", children: [
      /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("span", { children: popoutError }),
      popoutBlocked ? /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("span", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
          "a",
          {
            href: popoutUrl,
            target: "local-ai-workstation-window",
            rel: "opener",
            onClick: () => host?.openConversation?.(),
            className: "text-ws-brand hover:underline",
            children: "\u5728\u65B0\u6807\u7B7E\u6253\u5F00"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("button", { type: "button", onClick: () => void copyPopoutUrl(), className: "text-ws-brand hover:underline", children: "\u590D\u5236\u5730\u5740" })
      ] }) : null
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "relative flex min-h-0 flex-1 flex-col overflow-hidden", children: [
      detached && !standalone ? /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("div", { className: "absolute inset-0 z-30 flex items-center justify-center bg-ws-canvas/95 p-4 backdrop-blur-sm", children: /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "w-full max-w-md rounded-xl border border-ws-border bg-ws-surface p-5 shadow-xl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("h2", { className: "m-0 text-[16px] font-[650]", children: "\u5DE5\u4F5C\u7AD9\u5DF2\u5728\u72EC\u7ACB\u7A97\u53E3\u6253\u5F00" }),
        /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("p", { className: "mt-2 mb-0 text-[12.5px] leading-relaxed text-ws-dim", children: "\u4E3A\u907F\u514D\u4E24\u8FB9\u540C\u65F6\u64CD\u4F5C\uFF0C\u8BF7\u5230\u72EC\u7ACB\u7A97\u53E3\u7EE7\u7EED\u3002\u8FD9\u91CC\u5148\u76D6\u4E0A\u8499\u5C42\uFF1B\u5173\u95ED\u72EC\u7ACB\u7A97\u53E3\u540E\u53EF\u70B9\u300C\u5728 DSH \u4E2D\u7EE7\u7EED\u300D\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime53.jsxs)("div", { className: "mt-4 flex flex-wrap gap-2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
            "button",
            {
              type: "button",
              onClick: () => void openPopout(),
              className: "rounded-lg border border-ws-brand bg-transparent px-3 py-1.5 text-[12px] text-ws-brand hover:bg-ws-raised",
              children: "\u56DE\u5230\u72EC\u7ACB\u7A97\u53E3"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
            "button",
            {
              type: "button",
              onClick: () => setDetached(false),
              className: "rounded-lg border border-ws-border bg-transparent px-3 py-1.5 text-[12px] text-ws-dim hover:border-ws-border-strong hover:text-ws-text",
              children: "\u5728 DSH \u4E2D\u7EE7\u7EED"
            }
          )
        ] })
      ] }) }) : null,
      dynamicTabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime53.jsx)("section", { role: "tabpanel", id: "ws-section-panel-" + tab.key, "aria-labelledby": "ws-section-" + tab.key, hidden: serviceId !== tab.id, className: "ws-section flex min-h-0 flex-1 flex-col overflow-hidden", children: serviceVisited[tab.id] ? /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(ServiceFrame, { tab, runtime }) : null }, tab.key)),
      SECTION_DEFS.map((def) => /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(
        "section",
        {
          role: "tabpanel",
          id: `ws-section-panel-${def.key}`,
          "aria-labelledby": `ws-section-${def.key}`,
          hidden: !!serviceId || state.active !== def.key,
          className: "ws-section ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden",
          children: /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(SectionActiveContext.Provider, { value: !serviceId && state.active === def.key, children: state.visited[def.key] ? /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(RouteContext.Provider, { value: state.paths[def.key], children: /* @__PURE__ */ (0, import_jsx_runtime53.jsx)(SectionRoute, { section: def.key, state, runtime, buildStamp }) }) : null })
        },
        def.key
      ))
    ] })
  ] }) }) }) });
}

// packages/plugin/.build/styles.ts
var STYLESHEET = '/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */\n@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){*,:before,:after,::backdrop{--tw-rotate-x:initial;--tw-rotate-y:initial;--tw-rotate-z:initial;--tw-skew-x:initial;--tw-skew-y:initial;--tw-border-style:solid;--tw-leading:initial;--tw-font-weight:initial;--tw-tracking:initial;--tw-ordinal:initial;--tw-slashed-zero:initial;--tw-numeric-figure:initial;--tw-numeric-spacing:initial;--tw-numeric-fraction:initial;--tw-shadow:0 0 #0000;--tw-shadow-color:initial;--tw-shadow-alpha:100%;--tw-inset-shadow:0 0 #0000;--tw-inset-shadow-color:initial;--tw-inset-shadow-alpha:100%;--tw-ring-color:initial;--tw-ring-shadow:0 0 #0000;--tw-inset-ring-color:initial;--tw-inset-ring-shadow:0 0 #0000;--tw-ring-inset:initial;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-offset-shadow:0 0 #0000;--tw-outline-style:solid;--tw-blur:initial;--tw-brightness:initial;--tw-contrast:initial;--tw-grayscale:initial;--tw-hue-rotate:initial;--tw-invert:initial;--tw-opacity:initial;--tw-saturate:initial;--tw-sepia:initial;--tw-drop-shadow:initial;--tw-drop-shadow-color:initial;--tw-drop-shadow-alpha:100%;--tw-drop-shadow-size:initial;--tw-backdrop-blur:initial;--tw-backdrop-brightness:initial;--tw-backdrop-contrast:initial;--tw-backdrop-grayscale:initial;--tw-backdrop-hue-rotate:initial;--tw-backdrop-invert:initial;--tw-backdrop-opacity:initial;--tw-backdrop-saturate:initial;--tw-backdrop-sepia:initial}}}@layer theme{.ws-app,.ws-scope{--color-black:#000;--color-white:#fff;--spacing:.25rem;--container-md:28rem;--text-xs:.75rem;--text-xs--line-height:calc(1 / .75);--text-lg:1.125rem;--text-lg--line-height:calc(1.75 / 1.125);--font-weight-normal:400;--font-weight-semibold:600;--tracking-normal:0em;--leading-tight:1.25;--leading-normal:1.5;--leading-relaxed:1.625;--radius-sm:.25rem;--radius-md:.375rem;--radius-lg:.5rem;--radius-xl:.75rem;--blur-sm:8px;--default-transition-duration:.15s;--default-transition-timing-function:cubic-bezier(.4, 0, .2, 1);--color-ws-bg:var(--dsw-alias-bg-base);--color-ws-surface:var(--dsw-alias-bg-layer-1);--color-ws-raised:var(--dsw-alias-bg-layer-2);--color-ws-border:var(--dsw-alias-border-l1);--color-ws-border-strong:var(--dsw-alias-border-l2);--color-ws-text:var(--dsw-alias-label-primary);--color-ws-dim:var(--dsw-alias-label-secondary);--color-ws-idle:var(--dsw-alias-state-idle-primary);--color-ws-ok:var(--dsw-alias-state-success-primary);--color-ws-bad:var(--dsw-alias-state-error-primary);--color-ws-warn:var(--dsw-alias-state-warn-primary);--color-ws-brand:var(--dsw-alias-brand-primary);--color-ws-canvas:var(--color-ws-bg);--font-ws-sans:"Segoe UI", "Microsoft YaHei", sans-serif;--font-ws-mono:Consolas, "Cascadia Mono", monospace}}@layer base{.ws-scope{--color-ws-canvas:var(--color-ws-bg)}@supports (color:color-mix(in lab, red, red)){.ws-scope{--color-ws-canvas:color-mix(in srgb, var(--color-ws-bg) 72%, var(--color-ws-surface) 28%)}}.ws-app{color:var(--color-ws-text);background:var(--color-ws-canvas);font-family:var(--font-ws-sans);--bg:var(--color-ws-bg);--panel:var(--color-ws-surface);--panel-2:var(--color-ws-raised);--line:var(--color-ws-border);--text:var(--color-ws-text);--muted:var(--color-ws-dim);--accent:var(--color-ws-brand);--ok:var(--color-ws-ok);--warn:var(--color-ws-warn);--bad:var(--color-ws-bad);--font:var(--font-ws-sans);--mono:var(--font-ws-mono);-webkit-font-smoothing:antialiased}.ws-app *,.ws-app :before,.ws-app :after{box-sizing:border-box}.ws-scope :focus-visible,.ws-app :focus-visible{outline:2px solid var(--color-ws-brand);outline-offset:2px}:where(.ws-window) :where(*){box-sizing:border-box}:where(.ws-window) :where(button,input,select,textarea){font:inherit;color:inherit;background-color:#0000;border-style:solid;border-width:0}:where(.ws-window) :where(h1,h2,h3,h4,h5,h6,p){margin:0}}@layer components{@keyframes ps-spin{to{transform:rotate(360deg)}}.ws-legacy *{box-sizing:border-box}.ws-legacy html,.ws-legacy body{background:var(--bg);min-height:100%;color:var(--text);font-family:var(--font);margin:0}.ws-legacy a{color:var(--accent);text-underline-offset:.18em;text-decoration:none}.ws-legacy a:hover{text-decoration:underline}.ws-legacy input,.ws-legacy textarea{caret-color:var(--text)}.ws-legacy .row.between{justify-content:space-between}.ws-legacy .pill-row{flex-wrap:wrap;gap:5px;display:flex}.ws-legacy main{max-width:1080px;margin-inline:auto;padding:22px 28px 48px}.ws-legacy h1{margin:0 0 8px;font-size:22px;font-weight:650}.ws-legacy h2{margin:22px 0 10px;font-size:16px}.ws-legacy .section-h{margin:12px 0 6px;font-size:14px}.ws-legacy p.lead{color:var(--muted);margin:0 0 18px}.ws-legacy .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}.ws-legacy label{color:var(--muted);gap:4px;font-size:13px;display:grid}.ws-legacy ::placeholder{color:var(--muted);opacity:1}.ws-legacy input,.ws-legacy textarea,.ws-legacy select,.ws-legacy button{font:inherit;color:var(--text);background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px}.ws-legacy textarea{resize:vertical;min-height:120px}.ws-legacy button{cursor:pointer;background:var(--panel-2)}.ws-legacy button:hover:not(:disabled){border-color:var(--accent)}.ws-legacy button:disabled{opacity:.55;cursor:not-allowed}.ws-legacy input.port{width:96px}.ws-legacy :focus-visible{outline:2px solid var(--accent);outline-offset:2px}.ws-legacy input:focus-visible,.ws-legacy textarea:focus-visible,.ws-legacy select:focus-visible{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}.ws-legacy button:active:not(:disabled){transform:translateY(1px)}.ws-legacy button:focus:not(:focus-visible){outline:none}.ws-legacy ::selection{background:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-legacy ::selection{background:color-mix(in srgb, var(--accent) 40%, transparent)}}.ws-legacy ::selection{color:var(--text)}.ws-legacy .sr-only{clip:rect(0, 0, 0, 0);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.ws-legacy *{scrollbar-color:var(--line) transparent;scrollbar-width:thin}.ws-legacy ::-webkit-scrollbar{width:10px;height:10px}.ws-legacy ::-webkit-scrollbar-track{background:0 0}.ws-legacy ::-webkit-scrollbar-thumb{background:var(--line);border:2px solid var(--bg);border-radius:999px}.ws-legacy ::-webkit-scrollbar-thumb:hover{background:#4b5343}.ws-legacy .clip{border-bottom:1px solid var(--line);grid-template-columns:24px 1fr;align-items:center;gap:8px;padding:8px 0;display:grid}.ws-legacy audio{width:100%;height:32px}.ws-legacy .launch-error{white-space:pre-wrap;max-height:160px;color:var(--bad);margin:0;font-size:12px;line-height:1.45;overflow:auto}.ws-legacy table{border-collapse:collapse;width:100%;font-size:14px}.ws-legacy td,.ws-legacy th{text-align:left;border-bottom:1px solid var(--line);padding:8px 6px}.ws-legacy form.stack{max-width:720px}.ws-legacy img.preview{border-radius:8px;max-width:100%}.ws-legacy .work-list,.ws-legacy .doc-list{margin:8px 0 0;padding:0;list-style:none}.ws-legacy .work-list li,.ws-legacy .doc-list li{border-bottom:1px solid var(--line);align-items:baseline;gap:8px 16px;padding:8px 0;display:grid}.ws-legacy .work-list li{grid-template-columns:minmax(0,1fr) auto auto}.ws-legacy .doc-list li{grid-template-columns:6.5em minmax(0,1fr)}.ws-legacy .doc-list code{overflow-wrap:anywhere}.ws-legacy code{font-family:var(--mono);background:var(--panel-2);border-radius:5px;padding:1px 5px;font-size:12px}.ws-legacy .create-form-inline{gap:9px;display:grid}.ws-legacy .create-form-inline header{margin-bottom:0}.ws-legacy main:has(.comic-shell){flex-direction:column;max-width:2200px;height:100vh;display:flex;overflow:hidden}.ws-legacy .comic-shell{flex:auto;grid-template:"head head""left right"minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr);gap:14px 18px;min-height:0;margin-top:14px;display:grid}.ws-legacy .comic-head{grid-area:head}.ws-legacy .ws-left{grid-area:left}.ws-legacy .ws-right{grid-area:right}.ws-legacy .ws-left,.ws-legacy .ws-right{overscroll-behavior:contain;align-content:start;gap:10px;min-width:0;min-height:0;display:grid;overflow-y:auto}.ws-legacy .ws-left{scrollbar-gutter:stable;grid-auto-rows:min-content}.ws-legacy .ws-right{scrollbar-gutter:stable;padding-left:12px;padding-right:12px}.ws-legacy .comic-main{min-width:0}.ws-legacy .ref-box input[type=file]{width:100%;min-width:0;font-size:12.5px}.ws-legacy .ref-box{border:1px solid var(--line);border-radius:10px;margin:12px 0 4px;padding:10px 12px 8px}.ws-legacy .ref-box legend{color:var(--muted);padding:0 6px;font-size:12.5px}.ws-legacy .ref-list{margin:4px 0 8px;padding:0;list-style:none}.ws-legacy .ref-list li{border-bottom:1px solid var(--line);flex-wrap:wrap;align-items:center;gap:8px;padding:4px 0;font-size:12.5px;display:flex}@supports (color:color-mix(in lab, red, red)){.ws-legacy .ref-list li{border-bottom:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-legacy .ref-list li:last-child{border-bottom:0}.ws-legacy .ref-list code{font-size:12px}.ws-legacy .lora-row{border-bottom:1px solid var(--line);grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 12px;padding:8px 0;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-legacy .lora-row{border-bottom:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-legacy .lora-row:last-of-type{border-bottom:0}.ws-legacy label.lora-on{align-items:center;gap:7px;min-width:0;font-size:12.5px;display:flex}.ws-legacy .lora-strength{flex-wrap:nowrap;align-items:center;gap:7px}.ws-legacy .lora-strength input[type=range]{width:140px}.ws-legacy .lora-strength code{text-align:right;min-width:3.2em;font-size:12px}.ws-legacy .lora-trigger,.ws-legacy .lora-note{grid-column:1/-1;font-size:12px;line-height:1.45}.ws-legacy .lora-note{opacity:.85}.ws-legacy .lora-group{margin-top:14px}.ws-legacy .lora-group:first-child{margin-top:4px}.ws-legacy .lora-group>strong{margin:0 0 2px;font-size:13px;display:block}.ws-legacy .denoise-row{align-items:center;gap:8px}.ws-legacy .denoise-row input[type=range]{flex:auto;min-width:0}.ws-legacy .denoise-row code{text-align:right;min-width:3.2em}.ws-legacy .queue-actions{align-items:center;gap:8px}.ws-legacy .queue-actions>button.primary{flex:0 auto}.ws-legacy .comic-shell .comic-actions{z-index:auto;width:auto;max-height:none;box-shadow:none;position:static;inset:auto;overflow:visible}.ws-legacy .comic-shell .acts-bottom{background:var(--bg);border-top:1px solid var(--line);z-index:3;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px;padding:8px 0;display:flex;position:sticky;bottom:0;box-shadow:0 -6px 12px #00000047}.ws-legacy .comic-shell .acts-bottom>button.primary,.ws-legacy .comic-shell .acts-bottom>button.big{flex:0 auto}.ws-legacy textarea.unfilled{border-color:var(--warn);color:var(--warn)}.ws-legacy .comic-head{flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;display:flex}.ws-legacy .comic-head h1{margin-bottom:4px}.ws-legacy .comic-primary-row{flex:1 0 100%;min-width:0}.ws-legacy .comic-shell .comic-primary-row .acts-bottom{margin:0;padding:6px 0;position:static}.ws-legacy .comic-actions{z-index:60;background:var(--panel);width:300px;max-height:58vh;position:fixed;bottom:14px;left:14px;overflow:auto}@supports (color:color-mix(in lab, red, red)){.ws-legacy .comic-actions{background:color-mix(in srgb, var(--panel) 94%, black)}}.ws-legacy .comic-actions{border:1px solid var(--line);border-radius:14px;gap:10px;padding:12px;display:grid;box-shadow:0 12px 34px #00000073}.ws-legacy .comic-actions.collapsed{width:auto;padding:8px 10px}.ws-legacy .comic-actions header{justify-content:space-between;align-items:center;display:flex}.ws-legacy .comic-actions .collapse-btn{border:1px solid var(--line);color:var(--muted);background:0 0;border-radius:8px;padding:4px 9px;font-size:13px}.ws-legacy .comic-actions .collapse-btn:hover{color:var(--text);border-color:var(--accent)}.ws-legacy .acts-status,.ws-legacy .acts-report{gap:3px;font-size:12px;display:grid}.ws-legacy .comic-actions button.wide{text-align:center;width:100%}.ws-legacy .comic-actions button.danger{border-color:var(--bad);color:var(--bad);background:0 0}.ws-legacy .comic-actions .hint{color:var(--muted);margin:0 0 7px;font-size:11.5px;line-height:1.5}.ws-legacy .comic-actions button.big{padding:11px 12px;font-size:14px;font-weight:600}.ws-legacy .acts-row{gap:6px;display:flex}.ws-legacy .acts-row button.grow{text-align:center;flex:1 1 0}.ws-legacy .comic-actions button.disclosure{color:var(--muted);background:0 0;border:none;justify-self:start;align-items:center;gap:6px;padding:2px 0;font-size:12.5px;display:flex}.ws-legacy .comic-actions button.disclosure:hover,.ws-legacy .comic-actions button.disclosure[aria-expanded=true]{color:var(--text)}.ws-legacy .collapsed-next{color:var(--accent);margin-left:8px;font-size:12px;font-weight:500}.ws-legacy .comic-actions .hint.on-demand{clip-path:inset(50%);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden}.ws-legacy .comic-actions:has(.acts-bottom:focus-within) .hint.on-demand,.ws-legacy .comic-actions .acts-group:focus-within .hint.on-demand{clip-path:none;white-space:normal;width:auto;height:auto;margin:0 0 7px;overflow:visible}@media (hover:hover){.ws-legacy .comic-actions:has(.acts-bottom:hover) .hint.on-demand,.ws-legacy .comic-actions .acts-group:hover .hint.on-demand{clip:auto;white-space:normal;width:auto;height:auto;margin:0 0 7px;position:static;overflow:visible}}@media (hover:none){.ws-legacy .comic-actions .hint.on-demand{clip:auto;white-space:normal;width:auto;height:auto;margin:0 0 7px;position:static;overflow:visible}}.ws-legacy .matrix-wrap{gap:8px;display:grid}.ws-legacy .matrix-hint{max-width:72ch;margin:0;font-size:12px}.ws-legacy .matrix-scroll{box-sizing:border-box;padding-bottom:6px;padding-left:7px;padding-right:7px;overflow-x:auto}.ws-legacy table.matrix{border-collapse:separate;border-spacing:6px;table-layout:fixed;width:100%;min-width:924px}.ws-legacy .mx-corner,.ws-legacy .mx-head,.ws-legacy .mx-row{color:var(--muted);text-align:left;vertical-align:bottom;white-space:nowrap;font-size:11.5px;font-weight:500}.ws-legacy .mx-corner{vertical-align:bottom;padding-bottom:4px}.ws-legacy .mx-head.current{color:var(--text)}.ws-legacy .mx-head.current .mx-head-name{color:var(--accent);font-weight:700}.ws-legacy .mx-head-name{color:var(--text);font-size:12.5px;font-weight:650;display:block}.ws-legacy .mx-head-style{font-family:var(--mono);color:var(--accent);font-size:11px;display:block}.ws-legacy .mx-head-count{font-size:11px;display:block}.ws-legacy .mx-head.current:after{content:"\u5F53\u524D";color:#1a1c14;background:var(--accent);border-radius:999px;margin-top:2px;padding:1px 6px;font-size:10px;display:inline-block}.ws-legacy .mx-row{vertical-align:middle}.ws-legacy .mx-row-id{color:var(--text);font-family:var(--mono);font-size:12.5px;font-weight:650;display:block}.ws-legacy .mx-cell{vertical-align:middle}.ws-legacy .mx-cell.current{background:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-legacy .mx-cell.current{background:color-mix(in srgb, var(--accent) 7%, transparent)}}.ws-legacy .mx-cell.current{border-radius:8px}.ws-legacy button.mx-thumb{border:1px solid var(--line);background:#10130d;border-radius:8px;width:100%;padding:0;line-height:0;display:block;overflow:hidden}.ws-legacy button.mx-thumb:hover{border-color:var(--accent)}.ws-legacy button.mx-thumb img{object-fit:cover;width:100%;height:104px;display:block}.ws-legacy .mx-empty{width:100%;height:104px;color:var(--muted);border:1px dashed var(--line);background:#10130d;place-items:center;font-size:11.5px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-legacy .mx-empty{border:1px dashed color-mix(in srgb, var(--line) 60%, transparent)}}.ws-legacy .mx-empty{border-radius:8px}@media (max-width:1100px){.ws-legacy table.matrix{min-width:0}}@media (max-width:700px){.ws-legacy table.matrix{border-spacing:3px}.ws-legacy .matrix-scroll{padding-left:4px;padding-right:4px}.ws-legacy button.mx-thumb img,.ws-legacy .mx-empty{height:72px}.ws-legacy .matrix-hint,.ws-legacy .mx-head-style{display:none}}.ws-legacy .tab-body{min-height:200px}.ws-legacy .prompt-block{gap:8px;margin-bottom:6px;display:grid}.ws-legacy .prompt-block header{flex-wrap:wrap;align-items:baseline}.ws-legacy .progress-strip{z-index:30;background:var(--panel);border:1px solid var(--line);border-radius:12px;gap:7px;margin:12px 0;padding:10px 12px;display:grid;position:sticky;top:0}.ws-legacy .progress-strip.live{border-color:var(--accent)}.ws-legacy .ps-head{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.ws-legacy .ps-count{color:var(--muted);font-size:13px}.ws-legacy .ps-count strong{color:var(--text);font-size:15px}.ws-legacy .ps-current{font-size:13px;font-family:var(--mono);color:var(--accent);align-items:center;gap:6px;display:inline-flex}.ws-legacy .ps-eta{color:var(--muted);font-size:13px}.ws-legacy .ps-cancel{margin-left:auto}.ws-legacy .ps-bar{background:var(--panel-2);border-radius:999px;height:6px;overflow:hidden}.ws-legacy .ps-bar span{background:var(--accent);height:100%;transition:width .3s;display:block}.ws-legacy .ps-cells{flex-wrap:wrap;gap:4px;display:flex}.ws-legacy .ps-cell{border:1px solid var(--line);background:var(--panel-2);border-radius:4px;width:14px;height:14px}.ws-legacy .ps-cell.queued{background:#4a4326;border-color:#6b5f31}.ws-legacy .ps-cell.running{background:var(--accent);border-color:var(--accent)}.ws-legacy .ps-cell.done{background:var(--ok);border-color:var(--ok)}.ws-legacy .ps-cell.failed{background:var(--bad);border-color:var(--bad)}.ws-legacy .ps-cell.skipped{background:var(--line)}.ws-legacy .ps-note{margin:0}.ws-legacy .ps-spinner{border:2px solid var(--accent);border-radius:50%;width:11px;height:11px;display:inline-block}@supports (color:color-mix(in lab, red, red)){.ws-legacy .ps-spinner{border:2px solid color-mix(in srgb, var(--accent) 35%, transparent)}}.ws-legacy .ps-spinner{border-top-color:var(--accent);animation:.7s linear infinite ps-spin}@media (prefers-reduced-motion:reduce){.ws-legacy .ps-spinner{animation:none}.ws-legacy .ps-bar span{transition:none}.ws-legacy button:active:not(:disabled){transform:none}}.ws-legacy .ov-card.rt-running{border-color:var(--accent)}.ws-legacy .ov-card.rt-failed{border-color:var(--bad)}.ws-legacy .ov-thumb{position:relative}.ws-legacy .ov-badge{border:1px solid var(--line);color:var(--text);background:#10130de0;border-radius:999px;align-items:center;gap:4px;padding:2px 7px;font-size:11px;font-weight:600;display:inline-flex;position:absolute;bottom:5px;left:5px}.ws-legacy .ov-badge.running{color:var(--accent);border-color:var(--accent)}.ws-legacy .ov-badge.done{color:var(--ok);border-color:#3f5a38}.ws-legacy .ov-badge.failed{color:var(--bad);border-color:var(--bad)}.ws-legacy .ov-badge.queued{color:var(--warn);border-color:#6b5f31}.ws-legacy .ov-takes{border:1px solid var(--accent);color:var(--accent);background:#10130de0;border-radius:999px;align-items:center;gap:3px;padding:2px 7px;font-size:11px;font-weight:600;display:inline-flex;position:absolute;top:5px;right:5px}.ws-legacy button.ov-rerun{min-width:30px;min-height:26px;color:var(--muted);border-color:var(--line);background:0 0;padding:4px 8px;font-size:13px;line-height:1.2}.ws-legacy button.ov-rerun:hover:not(:disabled){color:var(--accent);border-color:var(--accent)}.ws-legacy .validate-panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;gap:8px;margin:12px 0;padding:10px 12px;display:grid}.ws-legacy .validate-panel.bad{border-color:var(--bad)}@supports (color:color-mix(in lab, red, red)){.ws-legacy .validate-panel.bad{border-color:color-mix(in srgb, var(--bad) 55%, var(--line))}}.ws-legacy .vp-head{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.ws-legacy .vp-list{gap:5px;margin:0;padding:0;list-style:none;display:grid}.ws-legacy .vp-list li{align-items:baseline;gap:7px;font-size:13px;line-height:1.5;display:flex}.ws-legacy .vp-mark{text-align:center;color:#1a1c14;border-radius:4px;flex:none;width:15px;height:15px;font-size:11px;font-weight:700;line-height:15px}.ws-legacy .vp-mark.bad{background:var(--bad)}.ws-legacy .vp-mark.warn{background:var(--warn)}.ws-legacy .vp-warn{gap:6px;display:grid}.ws-legacy button.vp-toggle{color:var(--muted);background:0 0;border:none;justify-self:start;padding:0;font-size:12.5px}.ws-legacy button.vp-toggle:hover{color:var(--text)}.ws-legacy .takes{gap:6px;margin-top:4px;display:grid}.ws-legacy .takes-head{flex-wrap:wrap;align-items:baseline;gap:8px;font-size:12.5px;display:flex}.ws-legacy .takes-head .muted{font-size:12.5px}.ws-legacy .takes-strip{flex-wrap:wrap;gap:8px;padding:2px 0 6px;display:flex}.ws-legacy .take{background:var(--panel-2);border:1px solid var(--line);border-radius:8px;flex:104px;gap:4px;max-width:140px;margin:0;padding:5px;display:grid}.ws-legacy .take img{background:#10130d;border-radius:5px;width:100%;display:block}.ws-legacy .take figcaption{gap:1px;font-size:11px;line-height:1.35;display:grid}.ws-legacy .take-actions{flex-wrap:wrap;gap:4px;display:flex}.ws-legacy .take-actions button{padding:1px 6px;font-size:11.5px}.ws-legacy .view-strip{flex-wrap:wrap;gap:8px;display:flex}.ws-legacy .style-string{max-width:68ch}.ws-legacy .view-card{text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:12px;flex:none;gap:0;width:168px;padding:0;display:grid;overflow:hidden}@media (max-width:700px){.ws-legacy .view-card{width:128px}.ws-legacy .vc-when{display:none}}.ws-legacy .view-card:hover{border-color:var(--accent)}.ws-legacy .view-card.active{border-color:var(--accent);background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--accent)}.ws-legacy .vc-cover{aspect-ratio:4/3;border-bottom:1px solid var(--line);background:#10130d;display:block;position:relative}.ws-legacy .vc-cover img{object-fit:cover;width:100%;height:100%;display:block}.ws-legacy .vc-cover-empty{height:100%;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line);background:#10130d;place-items:center;font-size:12px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-legacy .vc-cover-empty{box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--line) 45%, transparent)}}.ws-legacy .vc-here{color:#1a1c14;background:var(--accent);border-radius:999px;padding:2px 7px;font-size:11px;font-weight:600;position:absolute;top:6px;left:6px}.ws-legacy .vc-body{gap:5px;padding:8px 9px 9px;display:grid}.ws-legacy .vc-title{justify-content:space-between;align-items:baseline;gap:6px;display:flex}.ws-legacy .vc-when{color:var(--muted);flex:none;font-size:11px}.ws-legacy .vc-progress{align-items:center;gap:7px;display:flex}.ws-legacy .vc-bar{background:var(--panel-2);border-radius:999px;flex:auto;height:4px;overflow:hidden}.ws-legacy .vc-bar>span{background:var(--accent);height:100%;display:block}.ws-legacy .vc-count{color:var(--muted);font-variant-numeric:tabular-nums;flex:none;font-size:11.5px}.ws-legacy .vc-count.full{color:var(--ok)}.ws-legacy .vc-meta{color:var(--muted);font-size:11.5px}.ws-legacy .view-name{font-size:13.5px;font-weight:650}.ws-legacy .view-style{color:var(--accent);font-size:11.5px;font-family:var(--mono)}.ws-legacy .create-runs{gap:9px;display:grid}.ws-legacy .create-runs header{align-items:baseline;margin-bottom:0}.ws-legacy .style-picker{flex-wrap:wrap;gap:6px;display:flex}.ws-legacy button.style-chip{background:var(--panel-2);color:var(--muted);border-radius:999px;align-items:center;gap:4px;padding:5px 10px;font-size:12.5px;display:inline-flex}.ws-legacy button.style-chip.on{border-color:var(--accent);color:var(--accent);background:0 0}.ws-legacy .warn-dot{background:var(--warn);color:#1a1c14;border-radius:50%;place-items:center;width:14px;height:14px;font-size:11px;font-weight:700;display:inline-grid}.ws-legacy .settings-block{gap:8px;margin-bottom:6px;display:grid}.ws-legacy .settings-block header{flex-wrap:wrap;align-items:baseline}.ws-legacy .settings-block .two{gap:10px}.ws-legacy .cfg-bar{z-index:25;background:var(--panel);flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0;padding:6px 8px;display:flex;position:sticky;top:0}@supports (color:color-mix(in lab, red, red)){.ws-legacy .cfg-bar{background:color-mix(in srgb, var(--panel) 92%, transparent)}}.ws-legacy .cfg-bar{-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid var(--line);border-radius:10px}.ws-legacy .cfg-bar>button{color:var(--text);background:0 0;border:1px solid #0000;border-radius:8px;align-items:center;gap:5px;padding:3px 8px;font-size:12px;display:inline-flex}.ws-legacy .cfg-bar>button:hover{border-color:var(--accent);background:var(--panel-2)}.ws-legacy .cfg-k{color:var(--muted);font-size:11.5px}.ws-legacy .cfg-v{font-family:var(--mono);font-size:12px}.ws-legacy .cfg-v.warn{color:var(--warn)}.ws-legacy button.block-toggle{color:var(--text);background:0 0;border:none;align-items:center;gap:6px;padding:2px 0;font-size:15px;display:inline-flex}.ws-legacy button.block-toggle:hover{color:var(--accent)}.ws-legacy .block-caret{color:var(--muted);width:11px;font-size:11px}.ws-legacy .block-body[hidden]{display:none}.ws-legacy .prompt-block,.ws-legacy .settings-block{padding-bottom:10px}.ws-legacy .grid.overview{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}.ws-legacy .ov-card{background:var(--panel);border:1px solid var(--line);border-radius:10px;align-content:start;gap:6px;padding:8px;display:grid}.ws-legacy .ov-card.checked{border-color:var(--accent)}.ws-legacy .ov-thumb{aspect-ratio:3/4;cursor:zoom-in;width:100%;max-height:min(210px,22vh);font:inherit;color:inherit;background:#10130d;border:1px solid #0000;border-radius:7px;place-items:center;padding:0;display:grid;overflow:hidden}.ws-legacy .ov-thumb:hover:not(:disabled){border-color:var(--accent)}.ws-legacy .ov-thumb:disabled{cursor:default;opacity:1}.ws-legacy .ov-thumb img{object-fit:cover;width:100%;height:100%;display:block}.ws-legacy .ov-meta{justify-content:space-between;align-items:center;gap:6px;font-size:13px;display:flex}.ws-legacy .ov-scene{color:var(--text);-webkit-line-clamp:5;-webkit-box-orient:vertical;margin:0;font-size:12px;line-height:1.45;display:-webkit-box;overflow:hidden}.ws-legacy .ov-sub{margin:0}.ws-legacy .detail-layout{grid-template-columns:minmax(240px,340px) minmax(0,1fr);align-items:start;gap:18px;display:grid}.ws-legacy .detail-left{gap:6px;display:grid;position:sticky;top:14px}.ws-legacy .detail-preview{border:1px solid var(--line);background:#10130d;border-radius:10px;place-items:center;min-height:200px;display:grid;overflow:hidden}.ws-legacy .detail-preview img{width:100%;display:block}.ws-legacy .cmp-bar{flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:6px;display:flex}.ws-legacy .cmp-spacer{flex:auto}.ws-legacy .cmp-chip.rerun{border-color:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-legacy .cmp-chip.rerun{border-color:color-mix(in srgb, var(--accent) 55%, var(--line))}}.ws-legacy .cmp-chip.rerun{color:var(--accent)}.ws-legacy .cmp-chip.rerun:hover:not(:disabled){border-color:var(--accent)}.ws-legacy button.cmp-chip.on{color:var(--accent);border-color:var(--accent);background:0 0;font-weight:600}.ws-legacy button.cmp-chip.adopt{color:var(--ok);border-color:#3f5a38}.ws-legacy button.cmp-chip.adopt:hover{border-color:var(--ok)}.ws-legacy .cmp-grid{grid-template-columns:1fr 1fr;align-items:start;gap:8px;display:grid}.ws-legacy .detail-layout.comparing{grid-template-columns:minmax(0,1.35fr) minmax(320px,1fr)}.ws-legacy .bubble-stage.readonly .guide-box,.ws-legacy .bubble-stage.readonly .bubble-tail-dot,.ws-legacy .bubble-stage.readonly .guide-handle{pointer-events:none}.ws-legacy .bubble-stage.readonly{cursor:default}.ws-legacy .detail-right{gap:10px;display:grid}.ws-legacy .detail-right textarea{min-height:60px}.ws-legacy .detail-right>label{color:var(--text);font-size:12.5px}.ws-legacy .detail-right>label .text-ws-dim{color:var(--muted);font-size:12px}.ws-legacy .dialogue-block{border-top:1px solid var(--line);padding-top:10px}.ws-legacy .dialogue-block h3{margin:0 0 8px;font-size:14px}.ws-legacy details.compiled summary{cursor:pointer;color:var(--muted);min-height:26px;padding:4px 0;font-size:13px}.ws-legacy .bubble-stage{width:100%;line-height:0;position:relative}.ws-legacy .bubble-stage img{-webkit-user-select:none;user-select:none;width:100%;display:block}.ws-legacy .bubble-stage.dragging{cursor:grabbing}.ws-legacy .bubble-stage.dragging.resize-n,.ws-legacy .bubble-stage.dragging.resize-s{cursor:ns-resize}.ws-legacy .bubble-stage.dragging.resize-e,.ws-legacy .bubble-stage.dragging.resize-w{cursor:ew-resize}.ws-legacy .bubble-stage.dragging.resize-ne,.ws-legacy .bubble-stage.dragging.resize-sw{cursor:nesw-resize}.ws-legacy .bubble-stage.dragging.resize-nw,.ws-legacy .bubble-stage.dragging.resize-se{cursor:nwse-resize}.ws-legacy .bubble-stage.dragging .bubble-guides{touch-action:none}.ws-legacy .bubble-guides{pointer-events:none;position:absolute}.ws-legacy .bubble-shot{pointer-events:none;will-change:transform;position:absolute}.ws-legacy .bubble-shot img{width:100%;height:100%;display:block}.ws-legacy .bubble-shot.following{opacity:.92}.ws-legacy .bubble-tail-svg{pointer-events:none;position:absolute;inset:0;overflow:visible}.ws-legacy .guide-box{pointer-events:auto;cursor:grab;background:0 0;border:1px dashed #e0a45ab3;border-radius:8px;align-items:flex-start;gap:4px;padding:4px 6px;line-height:1.3;display:flex;position:absolute;overflow:hidden}.ws-legacy .guide-box:hover,.ws-legacy .guide-box:focus-visible{border-color:var(--accent);background:#e0a45a1a}.ws-legacy .guide-box:active{cursor:grabbing}.ws-legacy .guide-box:focus-visible{outline:2px solid var(--text);outline-offset:2px;z-index:5}.ws-legacy .guide-box.narration{border-style:solid;border-color:var(--ok);background:0 0;border-radius:3px}.ws-legacy .guide-box.narration:hover,.ws-legacy .guide-box.narration:focus-visible{background:#8fbf7a1a}.ws-legacy .guide-box.bare{background:#a0a0a01a;border-style:dotted;border-color:#8c8c8c;border-radius:4px}.ws-legacy .guide-box.readonly{pointer-events:none;border-style:none}.ws-legacy .guide-warn{color:#ffe9e9;white-space:nowrap;background:#7a2f2f;border:1px solid #b45555;border-radius:4px;padding:0 5px;font-size:11px;line-height:15px;position:absolute;bottom:4px;right:4px}.ws-legacy .stage-tag.preview-busy{opacity:.85;left:auto;right:8px}.ws-legacy .guide-mark{color:#1a1c14;background:var(--accent);border-radius:4px;flex:none;padding:0 4px;font-size:11px;font-weight:700;line-height:15px}.ws-legacy .guide-box.narration .guide-mark{background:var(--ok)}.ws-legacy .guide-center{width:7px;height:7px;box-shadow:0 0 0 1.5px var(--accent);pointer-events:none;background:#fff;border-radius:50%;margin:-3.5px 0 0 -3.5px;position:absolute;top:50%;left:50%}.ws-legacy .guide-box.narration .guide-center{box-shadow:0 0 0 1.5px var(--ok)}.ws-legacy .guide-handle{z-index:4;box-sizing:border-box;border:2px solid var(--accent);pointer-events:auto;touch-action:none;background:#fff;border-radius:2px;width:11px;height:11px;position:absolute;transform:translate(-50%,-50%)}.ws-legacy .guide-handle.n,.ws-legacy .guide-handle.s{cursor:ns-resize;width:22px;height:8px}.ws-legacy .guide-handle.e,.ws-legacy .guide-handle.w{cursor:ew-resize;width:8px;height:22px}.ws-legacy .guide-handle.ne,.ws-legacy .guide-handle.sw{cursor:nesw-resize}.ws-legacy .guide-handle.nw,.ws-legacy .guide-handle.se{cursor:nwse-resize}.ws-legacy .guide-handle.narration{border-color:var(--ok)}.ws-legacy .bubble-tail-dot{z-index:5}.ws-legacy .bubble-tail-dot.from{background:var(--panel,#1b1e24);cursor:move;border-color:#4c8dd6;box-shadow:0 0 0 2px #4c8dd6}.ws-legacy .bubble-tail-dot.unset{border-style:dashed;border-color:var(--accent);box-shadow:none;background:0 0}.ws-legacy .bubble-tail-dot{background:var(--accent);width:13px;height:13px;box-shadow:0 0 0 2px var(--accent);pointer-events:auto;cursor:crosshair;border:2px solid #1a1c14;border-radius:50%;margin:-6.5px 0 0 -6.5px;position:absolute}.ws-legacy .bubble-tail-dot:before{content:"";width:26px;height:26px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}.ws-legacy .bubble-tail-dot:focus-visible{outline:2px solid var(--text);outline-offset:3px;z-index:6;transform:scale(1.6)}.ws-legacy button.toggle{background:var(--panel-2)}.ws-legacy button.toggle.on{border-color:var(--accent);color:var(--accent);background:0 0}.ws-legacy .seed-row .row,.ws-legacy .seed-row{align-items:center}.ws-legacy .seed-row input{flex:1;min-width:90px}.ws-legacy .seed-row button{white-space:nowrap}.ws-legacy .bubble-edit{border-top:1px solid var(--line);gap:5px;padding-top:6px;display:grid}.ws-legacy .bubble-edit .row>input{flex:1;min-width:90px}.ws-legacy .coords{grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:6px;display:grid}.ws-legacy label.coord{gap:2px;font-size:11px}.ws-legacy label.coord input{width:100%;padding:4px 6px;font-size:12px}.ws-legacy p.coord-hint{margin:0;font-size:11.5px}.ws-legacy .page-fig{gap:6px;margin:0;display:grid}.ws-legacy .page-fig img{border:1px solid var(--line);border-radius:8px;width:100%;display:block}.ws-legacy .page-fig a{display:block}.ws-legacy .page-empty{border:1px dashed var(--line);border-radius:8px;place-items:center;min-height:160px;display:grid}.ws-legacy img.contact-img{border:1px solid var(--line);border-radius:8px;width:100%;display:block}.ws-legacy .export-bar{gap:8px;margin-bottom:4px;display:grid}.ws-legacy .export-bar header{align-items:baseline;margin-bottom:0}.ws-legacy label.check{color:var(--text);align-items:center;gap:6px;font-size:13px}.ws-legacy label.check input{margin:0}@media (max-width:700px){.ws-legacy main:has(.comic-shell){height:auto;min-height:100vh;overflow:visible}.ws-legacy .comic-shell{grid-template-rows:auto auto auto;min-height:0}.ws-legacy .ws-left,.ws-legacy .ws-right{max-height:none;overflow:visible}.ws-legacy .comic-shell .acts-bottom{position:static}}@media (max-width:1100px){.ws-legacy .comic-shell{grid-template:"head""right"minmax(120px,1fr)"left"minmax(120px,1fr)/1fr;gap:12px;min-height:0}.ws-legacy .ws-left,.ws-legacy .ws-right{min-height:0;max-height:none;overflow-y:auto}.ws-legacy .detail-layout{grid-template-columns:1fr}.ws-legacy .detail-left{position:static}.ws-legacy button.cmp-chip.cmp-side{display:none}}.ws-legacy button.icon{color:var(--muted);background:0 0;padding:4px 9px;line-height:1}.ws-legacy button.icon:hover{color:var(--bad)}.ws-legacy .left-tabs{flex-wrap:wrap}.ws-legacy .left-tabs button{padding:5px 10px;font-size:12px}.ws-legacy .left-tabbody>.card,.ws-legacy .left-tabbody>.view-block{margin-top:0}@media (max-width:860px){.work-list li,.doc-list li{grid-template-columns:1fr}}.desk .lead{max-width:62ch;line-height:1.55}.desk a.hub-card,.desk a.proj-card{flex-direction:column;min-width:0;height:100%;transition:border-color .16s ease-out,background-color .16s ease-out,box-shadow .16s ease-out;display:flex;box-shadow:0 16px 28px -20px #070806}.desk a.hub-card .muted{overflow-wrap:break-word}.desk a.hub-card .hub-stat,.desk a.proj-card .proj-meta{margin-top:auto}.desk .hub-stat{border-top:1px solid var(--line);margin-top:14px;padding-top:10px}@supports (color:color-mix(in lab, red, red)){.desk .hub-stat{border-top:1px solid color-mix(in srgb, var(--line) 42%, transparent)}}.desk .hub-stat{font-variant-numeric:tabular-nums}.desk a.hub-card:hover,.desk a.proj-card:hover{box-shadow:0 18px 32px -16px #070806}.desk .work-list{font-variant-numeric:tabular-nums}.desk .work-list a:first-child{font-weight:650}.flash{color:var(--ok);margin:0}.stage-frame{justify-content:center;display:flex}.layer-stage{background-color:#2a2e24;background-image:linear-gradient(45deg,#3a4034 25%,#0000 25%),linear-gradient(-45deg,#3a4034 25%,#0000 25%),linear-gradient(45deg,#0000 75%,#3a4034 75%),linear-gradient(-45deg,#0000 75%,#3a4034 75%);background-position:0 0,0 8px,8px -8px,-8px 0;background-size:16px 16px;border-radius:8px;width:min(100%,360px);position:relative;overflow:hidden}.layer-stage img{object-fit:contain;width:100%;height:100%;position:absolute;inset:0}.stage-empty{text-align:center;place-items:center;margin:0;padding:16px;display:grid;position:absolute;inset:0}.layer-index{grid-template-columns:1fr 1fr;gap:6px;display:grid}.part-compare{grid-template-columns:1fr 1fr;gap:10px;display:grid}.part-compare figure{gap:6px;margin:0;display:grid}.part-compare figcaption{color:var(--muted);font-size:13px}.part-compare .layer-stage{width:100%}.part-prompt{gap:6px;display:grid}.part-prompt summary{cursor:pointer}.part-prompt p{margin:0;line-height:1.5}.part-thumb{object-fit:contain;background:#2a2e24;border-radius:4px;width:36px;height:46px}.layer-pick>span:not(.pill){min-width:0;display:grid}.motion-list{gap:6px;margin:0;padding:0;list-style:none;display:grid}.motion-list li{justify-content:space-between;align-items:baseline;gap:12px;display:flex}.layer-pick{text-align:left;border-color:var(--line);background:0 0;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:8px;width:100%;min-height:40px;display:grid}@supports (color:color-mix(in lab, red, red)){.layer-pick{border-color:color-mix(in srgb, var(--line) 55%, transparent)}}.layer-pick code{color:var(--muted);text-overflow:ellipsis;white-space:nowrap;font-size:12px;overflow:hidden}.layer-pick[aria-pressed=true]{background:var(--panel-2);border-color:var(--accent)}.layer-edit{border-top:1px solid var(--line);gap:8px;padding-top:12px;display:grid}@supports (color:color-mix(in lab, red, red)){.layer-edit{border-top:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.create-form input[type=file]::file-selector-button{font:inherit;color:var(--text);background:var(--panel-2);border:1px solid var(--line);cursor:pointer;border-radius:8px;margin-right:10px;padding:8px 10px}.create-form input[type=file]::file-selector-button:hover{border-color:var(--accent)}@media (max-width:720px){.layer-index{grid-template-columns:1fr}}@media (max-width:640px){.create-form .two,.part-compare{grid-template-columns:1fr}}}@layer utilities{.collapse{visibility:collapse}.invisible{visibility:hidden}.visible{visibility:visible}.sr-only{clip-path:inset(50%);white-space:nowrap;border-width:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.absolute{position:absolute}.fixed{position:fixed}.relative{position:relative}.static{position:static}.sticky{position:sticky}.inset-0{inset:0}.inset-y-0{inset-block:0}.top-0{top:0}.top-1\\.5{top:calc(var(--spacing) * 1.5)}.top-2{top:calc(var(--spacing) * 2)}.top-3{top:calc(var(--spacing) * 3)}.right-0{right:0}.right-2{right:calc(var(--spacing) * 2)}.right-3{right:calc(var(--spacing) * 3)}.bottom-0{bottom:0}.bottom-2{bottom:calc(var(--spacing) * 2)}.left-1\\.5{left:calc(var(--spacing) * 1.5)}.left-auto{left:auto}.isolate{isolation:isolate}.z-10{z-index:10}.z-30{z-index:30}.z-50{z-index:50}.z-\\[3\\]{z-index:3}.z-\\[9999\\]{z-index:9999}.col-span-full{grid-column:1/-1}.col-start-1{grid-column-start:1}.col-start-2{grid-column-start:2}.row-start-1{grid-row-start:1}.m-0{margin:0}.mx-auto{margin-inline:auto}.my-1{margin-block:var(--spacing)}.my-1\\.5{margin-block:calc(var(--spacing) * 1.5)}.my-2{margin-block:calc(var(--spacing) * 2)}.my-3{margin-block:calc(var(--spacing) * 3)}.mt-0{margin-top:0}.mt-0\\.5{margin-top:calc(var(--spacing) * .5)}.mt-1{margin-top:var(--spacing)}.mt-2{margin-top:calc(var(--spacing) * 2)}.mt-3{margin-top:calc(var(--spacing) * 3)}.mt-3\\.5{margin-top:calc(var(--spacing) * 3.5)}.mt-4{margin-top:calc(var(--spacing) * 4)}.mt-5{margin-top:calc(var(--spacing) * 5)}.mt-auto{margin-top:auto}.mt-px{margin-top:1px}.mr-1\\.5{margin-right:calc(var(--spacing) * 1.5)}.mb-0{margin-bottom:0}.mb-1{margin-bottom:var(--spacing)}.mb-2{margin-bottom:calc(var(--spacing) * 2)}.mb-3{margin-bottom:calc(var(--spacing) * 3)}.mb-4{margin-bottom:calc(var(--spacing) * 4)}.mb-5{margin-bottom:calc(var(--spacing) * 5)}.mb-\\[7px\\]{margin-bottom:7px}.ml-2{margin-left:calc(var(--spacing) * 2)}.ml-auto{margin-left:auto}.box-border{box-sizing:border-box}.line-clamp-2{-webkit-line-clamp:2;-webkit-box-orient:vertical;display:-webkit-box;overflow:hidden}.block{display:block}.contents{display:contents}.flex{display:flex}.grid{display:grid}.hidden{display:none}.inline{display:inline}.inline-block{display:inline-block}.inline-flex{display:inline-flex}.table{display:table}.aspect-\\[3\\/4\\]{aspect-ratio:3/4}.size-1\\.5{width:calc(var(--spacing) * 1.5);height:calc(var(--spacing) * 1.5)}.size-3\\.5{width:calc(var(--spacing) * 3.5);height:calc(var(--spacing) * 3.5)}.size-8{width:calc(var(--spacing) * 8);height:calc(var(--spacing) * 8)}.size-10{width:calc(var(--spacing) * 10);height:calc(var(--spacing) * 10)}.size-\\[7px\\]{width:7px;height:7px}.h-2{height:calc(var(--spacing) * 2)}.h-9{height:calc(var(--spacing) * 9)}.h-16{height:calc(var(--spacing) * 16)}.h-20{height:calc(var(--spacing) * 20)}.h-32{height:calc(var(--spacing) * 32)}.h-44{height:calc(var(--spacing) * 44)}.h-\\[100dvh\\]{height:100dvh}.h-auto{height:auto}.h-full{height:100%}.h-screen{height:100vh}.max-h-40{max-height:calc(var(--spacing) * 40)}.max-h-48{max-height:calc(var(--spacing) * 48)}.max-h-60{max-height:calc(var(--spacing) * 60)}.max-h-64{max-height:calc(var(--spacing) * 64)}.max-h-80{max-height:calc(var(--spacing) * 80)}.max-h-\\[18vh\\]{max-height:18vh}.max-h-\\[46vh\\]{max-height:46vh}.max-h-\\[70vh\\]{max-height:70vh}.max-h-\\[100dvh\\]{max-height:100dvh}.max-h-\\[180px\\]{max-height:180px}.max-h-\\[240px\\]{max-height:240px}.max-h-\\[280px\\]{max-height:280px}.max-h-\\[320px\\]{max-height:320px}.max-h-\\[min\\(78vh\\,100\\%\\)\\]{max-height:min(78vh,100%)}.max-h-full{max-height:100%}.min-h-0{min-height:0}.min-h-11{min-height:calc(var(--spacing) * 11)}.min-h-\\[26px\\]{min-height:26px}.min-h-\\[44px\\]{min-height:44px}.min-h-\\[200px\\]{min-height:200px}.w-16{width:calc(var(--spacing) * 16)}.w-20{width:calc(var(--spacing) * 20)}.w-24{width:calc(var(--spacing) * 24)}.w-\\[92px\\]{width:92px}.w-\\[480px\\]{width:480px}.w-auto{width:auto}.w-full{width:100%}.max-w-\\[52ch\\]{max-width:52ch}.max-w-\\[62ch\\]{max-width:62ch}.max-w-\\[65ch\\]{max-width:65ch}.max-w-\\[68ch\\]{max-width:68ch}.max-w-\\[72ch\\]{max-width:72ch}.max-w-\\[560px\\]{max-width:560px}.max-w-\\[620px\\]{max-width:620px}.max-w-\\[1600px\\]{max-width:1600px}.max-w-\\[1680px\\]{max-width:1680px}.max-w-\\[min\\(720px\\,92vw\\)\\]{max-width:min(720px,92vw)}.max-w-full{max-width:100%}.max-w-md{max-width:var(--container-md)}.min-w-0{min-width:0}.min-w-28{min-width:calc(var(--spacing) * 28)}.flex-1{flex:1}.flex-none{flex:none}.shrink-0{flex-shrink:0}.basis-5{flex-basis:calc(var(--spacing) * 5)}.basis-64{flex-basis:calc(var(--spacing) * 64)}.border-collapse{border-collapse:collapse}.transform{transform:var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,)}.cursor-default{cursor:default}.cursor-pointer{cursor:pointer}.cursor-zoom-in{cursor:zoom-in}.resize{resize:both}.list-none{list-style-type:none}.appearance-none{appearance:none}.grid-cols-1{grid-template-columns:repeat(1,minmax(0,1fr))}.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid-cols-\\[92px_minmax\\(0\\,1fr\\)\\]{grid-template-columns:92px minmax(0,1fr)}.grid-cols-\\[minmax\\(0\\,1fr\\)_300px\\]{grid-template-columns:minmax(0,1fr) 300px}.grid-cols-\\[repeat\\(auto-fill\\,minmax\\(96px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.grid-cols-\\[repeat\\(auto-fill\\,minmax\\(190px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}.grid-cols-\\[repeat\\(auto-fill\\,minmax\\(300px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.flex-col{flex-direction:column}.flex-row{flex-direction:row}.flex-wrap{flex-wrap:wrap}.content-start{align-content:flex-start}.items-baseline{align-items:baseline}.items-center{align-items:center}.items-end{align-items:flex-end}.items-start{align-items:flex-start}.items-stretch{align-items:stretch}.justify-between{justify-content:space-between}.justify-center{justify-content:center}.justify-end{justify-content:flex-end}.justify-start{justify-content:flex-start}.justify-items-start{justify-items:start}.gap-0\\.5{gap:calc(var(--spacing) * .5)}.gap-1{gap:var(--spacing)}.gap-1\\.5{gap:calc(var(--spacing) * 1.5)}.gap-2{gap:calc(var(--spacing) * 2)}.gap-2\\.5{gap:calc(var(--spacing) * 2.5)}.gap-3{gap:calc(var(--spacing) * 3)}.gap-3\\.5{gap:calc(var(--spacing) * 3.5)}.gap-4{gap:calc(var(--spacing) * 4)}.gap-\\[3px\\]{gap:3px}.gap-\\[5px\\]{gap:5px}.gap-\\[7px\\]{gap:7px}.gap-\\[9px\\]{gap:9px}.gap-\\[10px\\]{gap:10px}.gap-\\[22px\\]{gap:22px}.gap-px{gap:1px}.gap-x-1\\.5{column-gap:calc(var(--spacing) * 1.5)}.gap-x-2{column-gap:calc(var(--spacing) * 2)}.gap-x-3{column-gap:calc(var(--spacing) * 3)}.gap-x-4{column-gap:calc(var(--spacing) * 4)}.gap-x-\\[5px\\]{column-gap:5px}.gap-y-1{row-gap:var(--spacing)}.gap-y-2{row-gap:calc(var(--spacing) * 2)}.gap-y-3{row-gap:calc(var(--spacing) * 3)}.gap-y-\\[3px\\]{row-gap:3px}.justify-self-start{justify-self:flex-start}.truncate{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.overflow-auto{overflow:auto}.overflow-hidden{overflow:hidden}.overflow-x-auto{overflow-x:auto}.overflow-x-hidden{overflow-x:hidden}.overflow-y-auto{overflow-y:auto}.rounded{border-radius:.25rem}.rounded-\\[10px\\]{border-radius:10px}.rounded-full{border-radius:3.40282e38px}.rounded-lg{border-radius:var(--radius-lg)}.rounded-md{border-radius:var(--radius-md)}.rounded-sm{border-radius:var(--radius-sm)}.rounded-xl{border-radius:var(--radius-xl)}.rounded-r-lg{border-top-right-radius:var(--radius-lg);border-bottom-right-radius:var(--radius-lg)}.border{border-style:var(--tw-border-style);border-width:1px}.border-0{border-style:var(--tw-border-style);border-width:0}.border-t{border-top-style:var(--tw-border-style);border-top-width:1px}.border-r{border-right-style:var(--tw-border-style);border-right-width:1px}.border-b{border-bottom-style:var(--tw-border-style);border-bottom-width:1px}.border-l-\\[3px\\]{border-left-style:var(--tw-border-style);border-left-width:3px}.border-solid{--tw-border-style:solid;border-style:solid}.border-\\[\\#3f5a38\\]{border-color:#3f5a38}.border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_28\\%\\,var\\(--color-ws-border\\)\\)\\]{border-color:var(--color-ws-brand)}@supports (color:color-mix(in lab, red, red)){.border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_28\\%\\,var\\(--color-ws-border\\)\\)\\]{border-color:color-mix(in srgb,var(--color-ws-brand) 28%,var(--color-ws-border))}}.border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_55\\%\\,var\\(--color-ws-dim\\)\\)\\]{border-color:var(--color-ws-ok)}@supports (color:color-mix(in lab, red, red)){.border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_55\\%\\,var\\(--color-ws-dim\\)\\)\\]{border-color:color-mix(in srgb,var(--color-ws-ok) 55%,var(--color-ws-dim))}}.border-transparent{border-color:#0000}.border-white\\/15{border-color:#ffffff26}@supports (color:color-mix(in lab, red, red)){.border-white\\/15{border-color:color-mix(in oklab, var(--color-white) 15%, transparent)}}.border-ws-bad{border-color:var(--color-ws-bad)}.border-ws-border,.border-ws-border\\/55{border-color:var(--color-ws-border)}@supports (color:color-mix(in lab, red, red)){.border-ws-border\\/55{border-color:color-mix(in oklab, var(--color-ws-border) 55%, transparent)}}.border-ws-brand{border-color:var(--color-ws-brand)}.border-ws-ok{border-color:var(--color-ws-ok)}.border-ws-warn,.border-ws-warn\\/45{border-color:var(--color-ws-warn)}@supports (color:color-mix(in lab, red, red)){.border-ws-warn\\/45{border-color:color-mix(in oklab, var(--color-ws-warn) 45%, transparent)}}.bg-\\[\\#10130d\\]{background-color:#10130d}.bg-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_5\\%\\,var\\(--color-ws-surface\\)\\)\\]{background-color:var(--color-ws-brand)}@supports (color:color-mix(in lab, red, red)){.bg-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_5\\%\\,var\\(--color-ws-surface\\)\\)\\]{background-color:color-mix(in srgb,var(--color-ws-brand) 5%,var(--color-ws-surface))}}.bg-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_8\\%\\,var\\(--color-ws-surface\\)\\)\\]{background-color:var(--color-ws-brand)}@supports (color:color-mix(in lab, red, red)){.bg-\\[color-mix\\(in_srgb\\,var\\(--color-ws-brand\\)_8\\%\\,var\\(--color-ws-surface\\)\\)\\]{background-color:color-mix(in srgb,var(--color-ws-brand) 8%,var(--color-ws-surface))}}.bg-\\[rgb\\(180_85_85_\\/_10\\%\\)\\]{background-color:#b455551a}.bg-black{background-color:var(--color-black)}.bg-black\\/45{background-color:#00000073}@supports (color:color-mix(in lab, red, red)){.bg-black\\/45{background-color:color-mix(in oklab, var(--color-black) 45%, transparent)}}.bg-black\\/60{background-color:#0009}@supports (color:color-mix(in lab, red, red)){.bg-black\\/60{background-color:color-mix(in oklab, var(--color-black) 60%, transparent)}}.bg-black\\/90{background-color:#000000e6}@supports (color:color-mix(in lab, red, red)){.bg-black\\/90{background-color:color-mix(in oklab, var(--color-black) 90%, transparent)}}.bg-transparent{background-color:#0000}.bg-ws-bad{background-color:var(--color-ws-bad)}.bg-ws-bg{background-color:var(--color-ws-bg)}.bg-ws-canvas,.bg-ws-canvas\\/95{background-color:var(--color-ws-canvas)}@supports (color:color-mix(in lab, red, red)){.bg-ws-canvas\\/95{background-color:color-mix(in oklab, var(--color-ws-canvas) 95%, transparent)}}.bg-ws-idle{background-color:var(--color-ws-idle)}.bg-ws-ok{background-color:var(--color-ws-ok)}.bg-ws-raised{background-color:var(--color-ws-raised)}.bg-ws-surface,.bg-ws-surface\\/55{background-color:var(--color-ws-surface)}@supports (color:color-mix(in lab, red, red)){.bg-ws-surface\\/55{background-color:color-mix(in oklab, var(--color-ws-surface) 55%, transparent)}}.bg-ws-warn,.bg-ws-warn\\/10{background-color:var(--color-ws-warn)}@supports (color:color-mix(in lab, red, red)){.bg-ws-warn\\/10{background-color:color-mix(in oklab, var(--color-ws-warn) 10%, transparent)}}.bg-\\[linear-gradient\\(180deg\\,color-mix\\(in_srgb\\,var\\(--color-ws-surface\\)_96\\%\\,var\\(--color-ws-brand\\)_4\\%\\)\\,var\\(--color-ws-surface\\)\\)\\]{background-image:linear-gradient(180deg,var(--color-ws-surface),var(--color-ws-surface))}@supports (color:color-mix(in lab, red, red)){.bg-\\[linear-gradient\\(180deg\\,color-mix\\(in_srgb\\,var\\(--color-ws-surface\\)_96\\%\\,var\\(--color-ws-brand\\)_4\\%\\)\\,var\\(--color-ws-surface\\)\\)\\]{background-image:linear-gradient(180deg,color-mix(in srgb,var(--color-ws-surface) 96%,var(--color-ws-brand) 4%),var(--color-ws-surface))}}.object-contain{object-fit:contain}.object-cover{object-fit:cover}.p-0{padding:0}.p-1{padding:var(--spacing)}.p-1\\.5{padding:calc(var(--spacing) * 1.5)}.p-2{padding:calc(var(--spacing) * 2)}.p-2\\.5{padding:calc(var(--spacing) * 2.5)}.p-3{padding:calc(var(--spacing) * 3)}.p-3\\.5{padding:calc(var(--spacing) * 3.5)}.p-4{padding:calc(var(--spacing) * 4)}.p-5{padding:calc(var(--spacing) * 5)}.p-6{padding:calc(var(--spacing) * 6)}.px-0\\.5{padding-inline:calc(var(--spacing) * .5)}.px-1{padding-inline:var(--spacing)}.px-2{padding-inline:calc(var(--spacing) * 2)}.px-2\\.5{padding-inline:calc(var(--spacing) * 2.5)}.px-3{padding-inline:calc(var(--spacing) * 3)}.px-3\\.5{padding-inline:calc(var(--spacing) * 3.5)}.px-4{padding-inline:calc(var(--spacing) * 4)}.px-7{padding-inline:calc(var(--spacing) * 7)}.px-\\[7px\\]{padding-inline:7px}.px-\\[9px\\]{padding-inline:9px}.py-0\\.5{padding-block:calc(var(--spacing) * .5)}.py-1{padding-block:var(--spacing)}.py-1\\.5{padding-block:calc(var(--spacing) * 1.5)}.py-2{padding-block:calc(var(--spacing) * 2)}.py-2\\.5{padding-block:calc(var(--spacing) * 2.5)}.py-3{padding-block:calc(var(--spacing) * 3)}.py-4{padding-block:calc(var(--spacing) * 4)}.py-5{padding-block:calc(var(--spacing) * 5)}.py-\\[1px\\]{padding-block:1px}.py-\\[3px\\]{padding-block:3px}.py-\\[7px\\]{padding-block:7px}.py-px{padding-block:1px}.pt-1{padding-top:var(--spacing)}.pt-2{padding-top:calc(var(--spacing) * 2)}.pt-2\\.5{padding-top:calc(var(--spacing) * 2.5)}.pt-3{padding-top:calc(var(--spacing) * 3)}.pt-3\\.5{padding-top:calc(var(--spacing) * 3.5)}.pt-4{padding-top:calc(var(--spacing) * 4)}.pt-5{padding-top:calc(var(--spacing) * 5)}.pt-\\[5px\\]{padding-top:5px}.pt-\\[9px\\]{padding-top:9px}.pt-px{padding-top:1px}.pr-1{padding-right:var(--spacing)}.pr-2{padding-right:calc(var(--spacing) * 2)}.pr-3{padding-right:calc(var(--spacing) * 3)}.pb-1{padding-bottom:var(--spacing)}.pb-2{padding-bottom:calc(var(--spacing) * 2)}.pb-4{padding-bottom:calc(var(--spacing) * 4)}.pb-10{padding-bottom:calc(var(--spacing) * 10)}.pl-\\[18px\\]{padding-left:18px}.text-center{text-align:center}.text-left{text-align:left}.font-ws-mono{font-family:var(--font-ws-mono)}.font-ws-sans{font-family:var(--font-ws-sans)}.text-lg{font-size:var(--text-lg);line-height:var(--tw-leading,var(--text-lg--line-height))}.text-xs{font-size:var(--text-xs);line-height:var(--tw-leading,var(--text-xs--line-height))}.text-\\[10px\\]{font-size:10px}.text-\\[11\\.5px\\]{font-size:11.5px}.text-\\[11px\\]{font-size:11px}.text-\\[12\\.5px\\]{font-size:12.5px}.text-\\[12px\\]{font-size:12px}.text-\\[13\\.5px\\]{font-size:13.5px}.text-\\[13px\\]{font-size:13px}.text-\\[14px\\]{font-size:14px}.text-\\[15px\\]{font-size:15px}.text-\\[16px\\]{font-size:16px}.text-\\[18px\\]{font-size:18px}.text-\\[22px\\]{font-size:22px}.leading-\\[1\\.3\\]{--tw-leading:1.3;line-height:1.3}.leading-\\[1\\.4\\]{--tw-leading:1.4;line-height:1.4}.leading-\\[1\\.5\\]{--tw-leading:1.5;line-height:1.5}.leading-\\[1\\.35\\]{--tw-leading:1.35;line-height:1.35}.leading-\\[1\\.45\\]{--tw-leading:1.45;line-height:1.45}.leading-\\[1\\.55\\]{--tw-leading:1.55;line-height:1.55}.leading-normal{--tw-leading:var(--leading-normal);line-height:var(--leading-normal)}.leading-relaxed{--tw-leading:var(--leading-relaxed);line-height:var(--leading-relaxed)}.leading-tight{--tw-leading:var(--leading-tight);line-height:var(--leading-tight)}.font-\\[650\\]{--tw-font-weight:650;font-weight:650}.font-normal{--tw-font-weight:var(--font-weight-normal);font-weight:var(--font-weight-normal)}.font-semibold{--tw-font-weight:var(--font-weight-semibold);font-weight:var(--font-weight-semibold)}.tracking-\\[0\\.08em\\]{--tw-tracking:.08em;letter-spacing:.08em}.tracking-normal{--tw-tracking:var(--tracking-normal);letter-spacing:var(--tracking-normal)}.break-words{overflow-wrap:break-word}.break-all{word-break:break-all}.whitespace-nowrap{white-space:nowrap}.whitespace-pre-wrap{white-space:pre-wrap}.text-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_55\\%\\,var\\(--color-ws-text\\)\\)\\]{color:var(--color-ws-ok)}@supports (color:color-mix(in lab, red, red)){.text-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_55\\%\\,var\\(--color-ws-text\\)\\)\\]{color:color-mix(in srgb,var(--color-ws-ok) 55%,var(--color-ws-text))}}.text-\\[color-mix\\(in_srgb\\,var\\(--color-ws-warn\\)_55\\%\\,var\\(--color-ws-text\\)\\)\\]{color:var(--color-ws-warn)}@supports (color:color-mix(in lab, red, red)){.text-\\[color-mix\\(in_srgb\\,var\\(--color-ws-warn\\)_55\\%\\,var\\(--color-ws-text\\)\\)\\]{color:color-mix(in srgb,var(--color-ws-warn) 55%,var(--color-ws-text))}}.text-white\\/85{color:#ffffffd9}@supports (color:color-mix(in lab, red, red)){.text-white\\/85{color:color-mix(in oklab, var(--color-white) 85%, transparent)}}.text-ws-bad{color:var(--color-ws-bad)}.text-ws-brand{color:var(--color-ws-brand)}.text-ws-dim{color:var(--color-ws-dim)}.text-ws-ok{color:var(--color-ws-ok)}.text-ws-text{color:var(--color-ws-text)}.text-ws-warn{color:var(--color-ws-warn)}.normal-case{text-transform:none}.uppercase{text-transform:uppercase}.tabular-nums{--tw-numeric-spacing:tabular-nums;font-variant-numeric:var(--tw-ordinal,) var(--tw-slashed-zero,) var(--tw-numeric-figure,) var(--tw-numeric-spacing,) var(--tw-numeric-fraction,)}.no-underline{text-decoration-line:none}.accent-\\[var\\(--color-ws-brand\\)\\]{accent-color:var(--color-ws-brand)}.shadow-ws-card{--tw-shadow:0 1px 2px var(--tw-shadow-color,#0000000f), 0 12px 28px var(--tw-shadow-color,#00000012);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.shadow-ws-soft{--tw-shadow:0 1px 2px var(--tw-shadow-color,#00000012);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.shadow-xl{--tw-shadow:0 20px 25px -5px var(--tw-shadow-color,#0000001a), 0 8px 10px -6px var(--tw-shadow-color,#0000001a);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.ring,.ring-1{--tw-ring-shadow:var(--tw-ring-inset,) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color,currentcolor);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.ring-ws-brand{--tw-ring-color:var(--color-ws-brand)}.outline,.outline-1{outline-style:var(--tw-outline-style);outline-width:1px}.outline-ws-brand{outline-color:var(--color-ws-brand)}.filter{filter:var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,)}.backdrop-blur-sm{--tw-backdrop-blur:blur(var(--blur-sm));-webkit-backdrop-filter:var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);backdrop-filter:var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,)}.transition{transition-property:color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,--tw-gradient-from,--tw-gradient-via,--tw-gradient-to,opacity,box-shadow,transform,translate,scale,rotate,filter,-webkit-backdrop-filter,backdrop-filter,display,content-visibility,overlay,pointer-events;transition-timing-function:var(--tw-ease,var(--default-transition-timing-function));transition-duration:var(--tw-duration,var(--default-transition-duration))}.transition-colors{transition-property:color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,--tw-gradient-from,--tw-gradient-via,--tw-gradient-to;transition-timing-function:var(--tw-ease,var(--default-transition-timing-function));transition-duration:var(--tw-duration,var(--default-transition-duration))}.outline-dashed{--tw-outline-style:dashed;outline-style:dashed}.outline-none{--tw-outline-style:none;outline-style:none}.select-none{-webkit-user-select:none;user-select:none}.ring-inset{--tw-ring-inset:inset}@media (hover:hover){.group-hover\\:text-ws-brand:is(:where(.group):hover *){color:var(--color-ws-brand)}}.group-data-\\[state\\=loading\\]\\:font-normal:is(:where(.group)[data-state=loading] *){--tw-font-weight:var(--font-weight-normal);font-weight:var(--font-weight-normal)}.group-data-\\[state\\=loading\\]\\:text-ws-dim:is(:where(.group)[data-state=loading] *){color:var(--color-ws-dim)}.group-data-\\[state\\=stopped\\]\\:font-normal:is(:where(.group)[data-state=stopped] *){--tw-font-weight:var(--font-weight-normal);font-weight:var(--font-weight-normal)}.group-data-\\[state\\=stopped\\]\\:text-ws-dim:is(:where(.group)[data-state=stopped] *){color:var(--color-ws-dim)}.backdrop\\:bg-ws-bg\\/70::backdrop{background-color:var(--color-ws-bg)}@supports (color:color-mix(in lab, red, red)){.backdrop\\:bg-ws-bg\\/70::backdrop{background-color:color-mix(in oklab, var(--color-ws-bg) 70%, transparent)}}.last\\:border-0:last-child{border-style:var(--tw-border-style);border-width:0}@media (hover:hover){.hover\\:border-ws-border-strong:hover{border-color:var(--color-ws-border-strong)}.hover\\:border-ws-brand:hover{border-color:var(--color-ws-brand)}.hover\\:bg-ws-raised:hover{background-color:var(--color-ws-raised)}.hover\\:bg-ws-surface:hover{background-color:var(--color-ws-surface)}.hover\\:text-ws-brand:hover{color:var(--color-ws-brand)}.hover\\:text-ws-text:hover{color:var(--color-ws-text)}.hover\\:no-underline:hover{text-decoration-line:none}.hover\\:underline:hover{text-decoration-line:underline}}.focus-visible\\:outline:focus-visible,.focus-visible\\:outline-1:focus-visible{outline-style:var(--tw-outline-style);outline-width:1px}.focus-visible\\:outline-2:focus-visible{outline-style:var(--tw-outline-style);outline-width:2px}.focus-visible\\:outline-offset-1:focus-visible{outline-offset:1px}.focus-visible\\:outline-offset-2:focus-visible{outline-offset:2px}.focus-visible\\:outline-white:focus-visible{outline-color:var(--color-white)}.focus-visible\\:outline-ws-brand:focus-visible{outline-color:var(--color-ws-brand)}@media (hover:hover){.enabled\\:hover\\:border-ws-border-strong:enabled:hover{border-color:var(--color-ws-border-strong)}.enabled\\:hover\\:bg-ws-raised:enabled:hover{background-color:var(--color-ws-raised)}}.disabled\\:cursor-not-allowed:disabled{cursor:not-allowed}.disabled\\:text-ws-dim:disabled{color:var(--color-ws-dim)}.disabled\\:text-ws-idle:disabled{color:var(--color-ws-idle)}.disabled\\:no-underline:disabled{text-decoration-line:none}.disabled\\:opacity-45:disabled{opacity:.45}.data-\\[state\\=listening\\]\\:border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_30\\%\\,var\\(--color-ws-border\\)\\)\\][data-state=listening]{border-color:var(--color-ws-ok)}@supports (color:color-mix(in lab, red, red)){.data-\\[state\\=listening\\]\\:border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-ok\\)_30\\%\\,var\\(--color-ws-border\\)\\)\\][data-state=listening]{border-color:color-mix(in srgb,var(--color-ws-ok) 30%,var(--color-ws-border))}}.data-\\[state\\=listening\\]\\:bg-ws-ok[data-state=listening]{background-color:var(--color-ws-ok)}.data-\\[state\\=pinned\\]\\:border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-warn\\)_34\\%\\,var\\(--color-ws-border\\)\\)\\][data-state=pinned]{border-color:var(--color-ws-warn)}@supports (color:color-mix(in lab, red, red)){.data-\\[state\\=pinned\\]\\:border-\\[color-mix\\(in_srgb\\,var\\(--color-ws-warn\\)_34\\%\\,var\\(--color-ws-border\\)\\)\\][data-state=pinned]{border-color:color-mix(in srgb,var(--color-ws-warn) 34%,var(--color-ws-border))}}.data-\\[state\\=pinned\\]\\:bg-ws-warn[data-state=pinned]{background-color:var(--color-ws-warn)}@media not all and (min-width:1240px){.max-\\[1240px\\]\\:whitespace-normal{white-space:normal}}@media not all and (min-width:860px){.max-\\[860px\\]\\:static{position:static}.max-\\[860px\\]\\:col-start-1{grid-column-start:1}.max-\\[860px\\]\\:row-start-1{grid-row-start:1}.max-\\[860px\\]\\:row-start-2{grid-row-start:2}.max-\\[860px\\]\\:grid-cols-1{grid-template-columns:repeat(1,minmax(0,1fr))}}@media not all and (min-width:600px){.max-\\[600px\\]\\:break-words{overflow-wrap:break-word}}@media (min-width:800px){.min-\\[800px\\]\\:grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (min-width:1241px){.min-\\[1241px\\]\\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (min-width:1700px){.min-\\[1700px\\]\\:grid-cols-5{grid-template-columns:repeat(5,minmax(0,1fr))}}@media (min-width:40rem){.sm\\:top-5{top:calc(var(--spacing) * 5)}.sm\\:right-5{right:calc(var(--spacing) * 5)}.sm\\:inline{display:inline}.sm\\:w-\\[420px\\]{width:420px}.sm\\:grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.sm\\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.sm\\:p-8{padding:calc(var(--spacing) * 8)}}@media (min-width:64rem){.lg\\:grid-cols-\\[180px_minmax\\(230px\\,0\\.7fr\\)_minmax\\(0\\,1\\.3fr\\)\\]{grid-template-columns:180px minmax(230px,.7fr) minmax(0,1.3fr)}}@media (min-width:80rem){.xl\\:grid{display:grid}.xl\\:min-w-0{min-width:0}.xl\\:grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.xl\\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}.xl\\:grid-cols-6{grid-template-columns:repeat(6,minmax(0,1fr))}.xl\\:grid-cols-\\[minmax\\(0\\,1\\.1fr\\)_minmax\\(280px\\,0\\.9fr\\)\\]{grid-template-columns:minmax(0,1.1fr) minmax(280px,.9fr)}.xl\\:grid-cols-\\[minmax\\(0\\,1fr\\)_minmax\\(320px\\,460px\\)\\]{grid-template-columns:minmax(0,1fr) minmax(320px,460px)}.xl\\:grid-cols-\\[minmax\\(0\\,1fr\\)_minmax\\(360px\\,460px\\)\\]{grid-template-columns:minmax(0,1fr) minmax(360px,460px)}}@media (min-width:96rem){.\\32 xl\\:grid-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}}}.ws-tabbar{min-width:0;margin:var(--ws-tabbar-margin,0);border-bottom:1px solid var(--color-ws-border);overscroll-behavior-x:contain;scrollbar-width:none;align-items:stretch;gap:2px;padding:0;display:flex;overflow:auto hidden}.ws-tabbar::-webkit-scrollbar{display:none}.ws-app .tabs{--ws-tabbar-margin:20px 0 14px}.ws-app .left-tabs{--ws-tabbar-margin:4px 0 10px}.ws-app .script-tabs .tabs{--ws-tabbar-margin:0}.ws-app .live2d-steps.tabs{--ws-tabbar-margin:0 0 14px}.ws-tabnav{background:var(--color-ws-canvas);flex:none;padding:6px 16px 0}.ws-tabbar .ws-tab{min-width:0;color:var(--color-ws-dim);font:inherit;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;background:0 0;border:0;border-bottom:2px solid #0000;border-radius:8px 8px 0 0;flex:none;justify-content:center;align-items:center;gap:6px;margin-bottom:-1px;padding:8px 12px;font-size:12.5px;line-height:1.2;transition:color .14s,background-color .14s,border-color .14s;display:inline-flex;position:relative}.ws-tabbar .ws-tab:hover:not(:disabled){background:var(--color-ws-text)}@supports (color:color-mix(in lab, red, red)){.ws-tabbar .ws-tab:hover:not(:disabled){background:color-mix(in srgb, var(--color-ws-text) 6%, transparent)}}.ws-tabbar .ws-tab:hover:not(:disabled){color:var(--color-ws-text)}.ws-tabbar .ws-tab:active:not(:disabled){background:var(--color-ws-text);transform:none}@supports (color:color-mix(in lab, red, red)){.ws-tabbar .ws-tab:active:not(:disabled){background:color-mix(in srgb, var(--color-ws-text) 10%, transparent)}}.ws-tabbar .ws-tab[aria-selected=true],.ws-tabbar .ws-tab.is-active{background:var(--color-ws-brand)}@supports (color:color-mix(in lab, red, red)){.ws-tabbar .ws-tab[aria-selected=true],.ws-tabbar .ws-tab.is-active{background:color-mix(in srgb, var(--color-ws-brand) 8%, transparent)}}.ws-tabbar .ws-tab[aria-selected=true],.ws-tabbar .ws-tab.is-active{border-bottom-color:var(--color-ws-brand);color:var(--color-ws-text)}.ws-tabbar .ws-tab:disabled{color:var(--color-ws-idle);cursor:not-allowed}.ws-tabbar .ws-tab .ws-tab-count{color:var(--color-ws-dim);font-variant-numeric:tabular-nums}.ws-tabbar .ws-tab[aria-selected=true] .ws-tab-count,.ws-tabbar .ws-tab.is-active .ws-tab-count{color:var(--color-ws-text)}@supports (color:color-mix(in lab, red, red)){.ws-tabbar .ws-tab[aria-selected=true] .ws-tab-count,.ws-tabbar .ws-tab.is-active .ws-tab-count{color:color-mix(in srgb, var(--color-ws-text) 64%, var(--color-ws-dim))}}.ws-tabbar .ws-tab:focus-visible{outline:2px solid var(--color-ws-brand);outline-offset:-3px}.ws-section[hidden]{display:none}@media (prefers-reduced-motion:reduce){.ws-tabbar .ws-tab{transition:none}}.ws-route-step{min-width:0;position:relative}.ws-route-step+.ws-route-step{padding-top:18px}.ws-route-step+.ws-route-step:before{background:var(--color-ws-text);width:1px;height:18px;position:absolute;top:0;left:50%}@supports (color:color-mix(in lab, red, red)){.ws-route-step+.ws-route-step:before{background:color-mix(in srgb, var(--color-ws-text) 22%, transparent)}}.ws-route-step+.ws-route-step:before{content:""}.ws-route-step+.ws-route-step:after{border-right:1px solid var(--color-ws-text);width:5px;height:5px;position:absolute;top:12px;left:50%}@supports (color:color-mix(in lab, red, red)){.ws-route-step+.ws-route-step:after{border-right:1px solid color-mix(in srgb, var(--color-ws-text) 22%, transparent)}}.ws-route-step+.ws-route-step:after{border-bottom:1px solid var(--color-ws-text)}@supports (color:color-mix(in lab, red, red)){.ws-route-step+.ws-route-step:after{border-bottom:1px solid color-mix(in srgb, var(--color-ws-text) 22%, transparent)}}.ws-route-step+.ws-route-step:after{content:"";transform:translate(-50%)rotate(45deg)}@media (max-width:700px){.ws-tabnav{padding:6px 8px 0}.ws-tabnav .ws-tab{padding-left:7px;padding-right:7px;font-size:12px}}body:not([data-dsh-theme]) .ws-window{--dsw-alias-bg-base:#f5f4ef;--dsw-alias-bg-layer-1:#fff;--dsw-alias-bg-layer-2:#ecebe5;--dsw-alias-border-l1:#d8d6cd;--dsw-alias-border-l2:#b9b5a8;--dsw-alias-label-primary:#1b1b18;--dsw-alias-label-secondary:#6d6a60;--dsw-alias-state-idle-primary:#a5a197;--dsw-alias-state-success-primary:#3d8b5f;--dsw-alias-state-error-primary:#b4372e;--dsw-alias-state-warn-primary:#a86b1f;--dsw-alias-brand-primary:#8a6a3b;background:var(--color-ws-canvas);color:var(--color-ws-text);color-scheme:light}@media (prefers-color-scheme:dark){body:not([data-dsh-theme]) .ws-window{--dsw-alias-bg-base:#151715;--dsw-alias-bg-layer-1:#1c1f1c;--dsw-alias-bg-layer-2:#252923;--dsw-alias-border-l1:#333a33;--dsw-alias-border-l2:#4a5348;--dsw-alias-label-primary:#e8eadf;--dsw-alias-label-secondary:#9aa394;--dsw-alias-state-idle-primary:#6b7469;--dsw-alias-state-success-primary:#6fbf8f;--dsw-alias-state-error-primary:#e07a6e;--dsw-alias-state-warn-primary:#d9a45b;--dsw-alias-brand-primary:#d6b26a;color-scheme:dark}}@media (prefers-reduced-motion:no-preference){.ws-lora-drawer[open]{animation:.16s ease-out ws-lora-drawer-in}}@keyframes ws-lora-drawer-in{0%{transform:translate(100%)}to{transform:translate(0)}}.ws-app .btn-strong{border:1px solid var(--color-ws-brand);color:var(--color-ws-brand);background:0 0;font-weight:600}.ws-app .btn-strong:hover:not(:disabled){background:var(--color-ws-raised)}.ws-app .btn-danger{border:1px solid var(--color-ws-bad);color:var(--color-ws-bad);background:0 0}.ws-app .btn-danger:hover:not(:disabled){background:var(--color-ws-raised)}.ws-app [hidden],.ws-scope [hidden],.ws-window [hidden]{display:none!important}.create-runs label.run-choice{align-items:flex-start;gap:8px;min-width:0;display:flex}.create-runs label.run-choice input[type=checkbox]{flex:none;width:14px;height:14px;margin:3px 0 0}.create-runs label.run-choice span{overflow-wrap:anywhere;min-width:0}@property --tw-rotate-x{syntax:"*";inherits:false}@property --tw-rotate-y{syntax:"*";inherits:false}@property --tw-rotate-z{syntax:"*";inherits:false}@property --tw-skew-x{syntax:"*";inherits:false}@property --tw-skew-y{syntax:"*";inherits:false}@property --tw-border-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-leading{syntax:"*";inherits:false}@property --tw-font-weight{syntax:"*";inherits:false}@property --tw-tracking{syntax:"*";inherits:false}@property --tw-ordinal{syntax:"*";inherits:false}@property --tw-slashed-zero{syntax:"*";inherits:false}@property --tw-numeric-figure{syntax:"*";inherits:false}@property --tw-numeric-spacing{syntax:"*";inherits:false}@property --tw-numeric-fraction{syntax:"*";inherits:false}@property --tw-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-shadow-color{syntax:"*";inherits:false}@property --tw-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-inset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-shadow-color{syntax:"*";inherits:false}@property --tw-inset-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-ring-color{syntax:"*";inherits:false}@property --tw-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-ring-color{syntax:"*";inherits:false}@property --tw-inset-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-ring-inset{syntax:"*";inherits:false}@property --tw-ring-offset-width{syntax:"<length>";inherits:false;initial-value:0}@property --tw-ring-offset-color{syntax:"*";inherits:false;initial-value:#fff}@property --tw-ring-offset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-outline-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-blur{syntax:"*";inherits:false}@property --tw-brightness{syntax:"*";inherits:false}@property --tw-contrast{syntax:"*";inherits:false}@property --tw-grayscale{syntax:"*";inherits:false}@property --tw-hue-rotate{syntax:"*";inherits:false}@property --tw-invert{syntax:"*";inherits:false}@property --tw-opacity{syntax:"*";inherits:false}@property --tw-saturate{syntax:"*";inherits:false}@property --tw-sepia{syntax:"*";inherits:false}@property --tw-drop-shadow{syntax:"*";inherits:false}@property --tw-drop-shadow-color{syntax:"*";inherits:false}@property --tw-drop-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-drop-shadow-size{syntax:"*";inherits:false}@property --tw-backdrop-blur{syntax:"*";inherits:false}@property --tw-backdrop-brightness{syntax:"*";inherits:false}@property --tw-backdrop-contrast{syntax:"*";inherits:false}@property --tw-backdrop-grayscale{syntax:"*";inherits:false}@property --tw-backdrop-hue-rotate{syntax:"*";inherits:false}@property --tw-backdrop-invert{syntax:"*";inherits:false}@property --tw-backdrop-opacity{syntax:"*";inherits:false}@property --tw-backdrop-saturate{syntax:"*";inherits:false}@property --tw-backdrop-sepia{syntax:"*";inherits:false}';

// packages/plugin/src/client/panel.tsx
var import_jsx_runtime54 = require("react/jsx-runtime");
var BUILD_STAMP = "b15 \xB7 \u72EC\u7ACB\u7A97\u53E3";
function PanelIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime54.jsxs)(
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
        /* @__PURE__ */ (0, import_jsx_runtime54.jsx)("rect", { x: "1.6", y: "2.4", width: "12.8", height: "11.2", rx: "1.8" }),
        /* @__PURE__ */ (0, import_jsx_runtime54.jsx)("path", { d: "M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" })
      ]
    }
  );
}

// packages/plugin/src/client/workstation-root.tsx
var import_react54 = require("react");
var import_jsx_runtime55 = require("react/jsx-runtime");
function collectDshTheme() {
  const reads = [
    ["--dsw-alias-bg-base", "background-color"],
    ["--dsw-alias-bg-layer-1", "background-color"],
    ["--dsw-alias-bg-layer-2", "background-color"],
    ["--dsw-alias-border-l1", "border-top-color"],
    ["--dsw-alias-border-l2", "border-top-color"],
    ["--dsw-alias-label-primary", "color"],
    ["--dsw-alias-label-secondary", "color"],
    ["--dsw-alias-state-idle-primary", "color"],
    ["--dsw-alias-state-success-primary", "color"],
    ["--dsw-alias-state-error-primary", "color"],
    ["--dsw-alias-state-warn-primary", "color"],
    ["--dsw-alias-brand-primary", "color"]
  ];
  const required = [
    "--dsw-alias-bg-base",
    "--dsw-alias-bg-layer-1",
    "--dsw-alias-border-l1",
    "--dsw-alias-label-primary",
    "--dsw-alias-brand-primary"
  ];
  const hosts = [
    document.querySelector(".ws-scope"),
    document.querySelector(".ws-app"),
    document.body
  ].filter((item) => item instanceof HTMLElement);
  for (const host of hosts) {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;border:1px solid transparent";
    host.appendChild(probe);
    const result = {};
    try {
      for (const [token, property] of reads) {
        probe.style.setProperty(property, `var(${token})`);
        const value = getComputedStyle(probe).getPropertyValue(property).trim();
        if (value && value !== "rgba(0, 0, 0, 0)") result[token] = value;
      }
    } finally {
      probe.remove();
    }
    if (required.every((key) => key in result)) return result;
  }
  return {};
}
function WorkstationRoot({ buildStamp = "", onOpenConversation, standalone = false }) {
  const host = (0, import_react54.useMemo)(() => ({
    windowUrl: typeof window === "undefined" ? "/dsh-local/ws/window" : new URL("/dsh-local/ws/window", window.location.origin).toString(),
    openConversation: onOpenConversation,
    async openWindow() {
      const response = await fetch(api("/window/open"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ theme: collectDshTheme() })
      });
      const body = await response.json();
      if (!response.ok || !body.ok) throw new Error(body.error || "HTTP " + response.status);
      return body;
    }
  }), [onOpenConversation]);
  return /* @__PURE__ */ (0, import_jsx_runtime55.jsx)(WorkstationApp, { buildStamp, host, standalone });
}

// packages/plugin/src/client/index.tsx
var import_jsx_runtime56 = require("react/jsx-runtime");
var NS = "local-ai-workstation";
var PANEL_ID = "local-ai-workstation";
var STYLE_ID = `${PANEL_ID}:stylesheet`;
var API_PREFIX = "/dsh-local/ws";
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
var translate2 = (key) => key;
var t = (key) => {
  try {
    return translate2(key) ?? key;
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
function registerPanels(ctx, onOpenConversation) {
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
      () => slots.register({ name: "main", key: PANEL_ID }, () => /* @__PURE__ */ (0, import_jsx_runtime56.jsx)(WorkstationRoot, { buildStamp: BUILD_STAMP, onOpenConversation }))
    )
  );
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}
var inject = ["slots", "locale", "layout"];
function apply(ctx) {
  setApiBase(API_PREFIX);
  ctx.effect(installStyles, "local-ai-workstation: stylesheet");
  ctx.effect(() => {
    try {
      return ctx.locale.register(NS, { zh: { ...zh, ...loraZh }, en: { ...en, ...loraEn } });
    } catch {
      return () => {
      };
    }
  }, "local-ai-workstation: dictionaries");
  try {
    translate2 = ctx.locale.bind(NS);
    setLoraTranslate(translate2);
  } catch {
  }
  const openConversation = () => {
    try {
      ctx.layout?.selectPanel?.("conversation");
    } catch {
    }
  };
  const disposePanels = registerPanels(ctx, openConversation);
  ctx.effect(() => disposePanels, "local-ai-workstation: panels");
}

    return module.exports;
  },
});
