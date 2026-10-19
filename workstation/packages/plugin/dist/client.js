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
function Input({ className, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: cx("ws-field", className), ...rest });
}
function Textarea({ className, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: cx("ws-field font-ws-sans leading-relaxed", className), ...rest });
}
function Select({ className, children, ...rest }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { className: cx("ws-field cursor-pointer", className), ...rest, children });
}
function Field({ label, htmlFor, hint, error, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "flex flex-col gap-1.5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor, className: "text-[12px] text-ws-dim", children: label }),
    children,
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "m-0 text-[11.5px] text-ws-bad", children: error }) : null,
    !error && hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "m-0 text-[11.5px] text-ws-dim", children: hint }) : null
  ] });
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
      href,
      onClick: (event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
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

// packages/ui/src/comic/comic-workspace.tsx
var import_react8 = require("react");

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
var import_jsx_runtime3 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "coord", children: [
    label,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "row between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "muted", children: [
        "\u5BF9\u767D ",
        dialogue.length,
        " \u6761\uFF08\u843D\u7248\u65F6\u53E0\u52A0\uFF09"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bubble-edit", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "select",
            {
              value: bubble2.kind ?? "speech",
              onChange: (e) => patch(i, { kind: e.target.value }),
              "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u7C7B\u578B`,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "speech", children: "\u5BF9\u8BDD" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "thought", children: "\u5FC3\u91CC\u8BDD" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "narration", children: "\u65C1\u767D" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              value: bubble2.text,
              onChange: (e) => patch(i, { text: e.target.value }),
              placeholder: "\u4E2D\u6587\u53F0\u8BCD",
              "aria-label": `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u7684\u4E2D\u6587\u53F0\u8BCD`
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { className: "icon", title: "\u5220\u9664\u8FD9\u6761", onClick: () => onChange(dialogue.filter((_, j) => j !== i)), children: "\xD7" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "coords", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Coord, { label: "\u4F4D\u7F6E x/y", value: bubble2.at ?? [0.06, 0.05], onChange: (v) => patch(i, { at: v }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Coord, { label: "\u5BBD\u9AD8", value: bubble2.size ?? [0.58, 0.18], onChange: (v) => patch(i, { size: v }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "row check", title: "\u4E0D\u52FE = \u4E0D\u753B\u6C14\u6CE1\uFF0C\u6587\u5B57\u5E26\u767D\u63CF\u8FB9\u76F4\u63A5\u538B\u5728\u753B\u9762\u4E0A", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !bubble2.no_fill,
                onChange: (e) => patch(i, { no_fill: e.target.checked ? void 0 : true })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u767D\u5E95" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "row check", title: "\u4E0D\u52FE = \u8FD9\u4E00\u6761\u4E0D\u753B\u5C3E\u5DF4\uFF08\u5750\u6807\u4FDD\u7559\uFF0C\u968F\u65F6\u52FE\u56DE\u6765\uFF09", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                type: "checkbox",
                checked: !bubble2.no_tail,
                onChange: (e) => patch(i, { no_tail: e.target.checked ? void 0 : true })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u5C3E\u5DF4" })
          ] }),
          bubble2.no_tail ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Coord,
              {
                label: "\u5C3E\u5DF4\u8D77\u70B9 x/y",
                value: bubble2.tail_from ?? [gx + gw / 2, gy + gh / 2],
                onChange: (v) => patch(i, { tail_from: v })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Coord, { label: "\u5C3E\u5DF4\u7EC8\u70B9 x/y", value: bubble2.tail ?? [0.5, 0.5], onChange: (v) => patch(i, { tail: v }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "coord", title: "\u5C3E\u5DF4\u6839\u90E8\u5BBD\u5EA6\uFF0C\u5360\u683C\u5B50\u5BBD\u5EA6\u7684\u6BD4\u4F8B\u3002600px \u5BBD\u7684\u683C\u5B50\u4E0B 0.06 = 36px\u3002\u7559\u7A7A = \u81EA\u52A8", children: [
              "\u5C3E\u5DF4\u7C97\u7EC6",
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
        bubble2.no_tail ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "muted coord-hint", children: "\u5C3E\u5DF4\u8D77\u70B9 / \u7EC8\u70B9 / \u7C97\u7EC6\u5728\u8FD9\u6761\u5173\u6389\u5C3E\u5DF4\u65F6\u5148\u85CF\u8D77\u6765\uFF0C\u52FE\u4E0A\u300C\u5C3E\u5DF4\u300D\u5C31\u56DE\u6765\u3002" }) : !bubble2.tail_from ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "muted coord-hint", children: "\u5C3E\u5DF4\u8D77\u70B9\u8FD8\u6CA1\u5B9A\u8FC7\uFF1A\u6210\u54C1\u4F1A\u81EA\u52A8\u8D34\u300C\u79BB\u7EC8\u70B9\u6700\u8FD1\u7684\u90A3\u6761\u8FB9\u300D\uFF0C\u56FE\u4E0A\u90A3\u4E2A\u5706\u70B9\u5C31\u662F\u5B83 \u2014\u2014 \u62D6\u4E00\u4E0B\u5C31\u56FA\u5B9A\u4E0B\u6765\u3002 \u8D77\u70B9\u5230\u7EC8\u70B9\u90A3\u6761\u865A\u7EBF\u5C31\u662F\u5C3E\u5DF4\u4E09\u89D2\u5F62\u7684\u6B63\u4E2D\u7EBF\u3002" }) : null
      ] }, i);
    }),
    !dialogue.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "muted", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u5BF9\u767D\u3002" }) : null
  ] });
}

// packages/ui/src/comic/comic-actions.tsx
var import_react3 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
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
  const [open, setOpen] = (0, import_react3.useState)(true);
  const [reshuffle, setReshuffle] = (0, import_react3.useState)(true);
  const [showDiagnostics, setShowDiagnostics] = (0, import_react3.useState)(false);
  const [showRerun, setShowRerun] = (0, import_react3.useState)(false);
  (0, import_react3.useEffect)(() => {
    const stored = window.localStorage.getItem("comic.actions.collapsed");
    if (stored !== null) setOpen(stored !== "1");
    setReshuffle(window.localStorage.getItem("comic.rerun.reshuffle") !== "0");
  }, []);
  const hasErrors = Boolean(state.report && state.report.errors.length);
  (0, import_react3.useEffect)(() => {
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
    hint: `\u8FD8\u6709 ${missing} \u683C\u6CA1\u51FA\u56FE\uFF0C\u51FA\u56FE\u5FC5\u987B\u5148\u542F ComfyUI\u3002\u53BB\u300C\u670D\u52A1\u76D1\u542C\u300D\u628A\u5B83\u542F\u52A8\u518D\u56DE\u6765\u3002`,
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
  if (!open) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "comic-actions collapsed", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        className: "collapse-btn",
        onClick: () => setOpenPersist(true),
        title: `\u5C55\u5F00\u64CD\u4F5C\u533A\uFF08\u5F53\u524D\uFF1A${primary.label}\uFF09`,
        children: [
          "\xAB \u64CD\u4F5C",
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "collapsed-next", children: primary.label })
        ]
      }
    ) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-bottom", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          className: primary.tone === "primary" ? "primary big" : "big",
          disabled: primary.disabled,
          onClick: primary.run,
          title: primary.hint,
          "aria-describedby": "act-primary-hint",
          children: primary.label
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          disabled: !state.dirty || state.busy === "save",
          onClick: onSave,
          title: HELP.save,
          children: state.busy === "save" ? "\u4FDD\u5B58\u4E2D\u2026" : state.dirty ? "\u4FDD\u5B58" : "\u5DF2\u4FDD\u5B58"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { disabled: blocked, onClick: onContact, title: HELP.contact, children: "\u8054\u7EDC\u8868" }),
      state.dirty ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "pill wait", children: "\u672A\u4FDD\u5B58" }) : null,
      hasErrors ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "pill bad", children: [
        state.report.errors.length,
        " \u4E2A\u9519\u8BEF"
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "comic-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: "\u64CD\u4F5C" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "collapse-btn", onClick: () => setOpenPersist(false), title: "\u6298\u53E0\u64CD\u4F5C\u533A", children: "\xBB" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "hint on-demand", id: "act-primary-hint", children: primary.hint }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: state.comfyOnline ? "pill on" : "pill bad", children: [
          "ComfyUI ",
          state.comfyOnline ? "\u5728\u542C" : "\u6CA1\u5728\u542C"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "muted", children: [
          state.generatedCount,
          "/",
          state.panelCount,
          " \u683C\u5DF2\u51FA\u56FE"
        ] }),
        state.selectedCount ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "pill wait", children: [
          "\u9009\u4E2D ",
          state.selectedCount,
          " \u683C"
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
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
        showRerun ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-sub", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("label", { className: "row reshuffle-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "input",
              {
                type: "checkbox",
                checked: reshuffle,
                onChange: (e) => setReshufflePersist(e.target.checked)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "\u91CD\u8DD1\u65F6\u6362\u65B0\u79CD\u5B50" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "hint", children: HELP.reshuffle }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { className: "wide", disabled: !state.comfyOnline || blocked, onClick: () => onRerun(reshuffle), title: HELP.rerun, children: [
            state.selectedCount ? `\u91CD\u8DD1\u9009\u4E2D\u7684 ${state.selectedCount} \u683C` : "\u5168\u90E8\u91CD\u8DD1",
            reshuffle ? "\uFF08\u6362\u79CD\u5B50\uFF09" : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "hint", children: HELP.rerun })
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-group separated", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
          "button",
          {
            className: "disclosure",
            onClick: () => setShowDiagnostics((v) => !v),
            "aria-expanded": showDiagnostics,
            children: [
              showDiagnostics ? "\u25BE" : "\u25B8",
              " \u8BCA\u65AD",
              hasErrors ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "pill bad", children: "\u6709\u9519\u8BEF" }) : null
            ]
          }
        ),
        showDiagnostics ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-sub", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "acts-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "grow", disabled: blocked, onClick: onValidate, title: HELP.validate, children: "\u6821\u9A8C" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "grow", disabled: blocked, onClick: onDrift, title: HELP.drift, children: "\u6F02\u79FB" })
          ] }),
          state.report ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: "hint", children: [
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
      state.running ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "acts-group separated", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "wide danger", onClick: onCancel, title: "\u6253\u65AD\u6B63\u5728\u8DD1\u7684\u90A3\u4E00\u683C\uFF0C\u5DF2\u51FA\u7684\u56FE\u4FDD\u7559\u3002", children: "\u53D6\u6D88\u5F53\u524D\u4F5C\u4E1A" }) }) : null
    ] })
  ] });
}

// packages/ui/src/comic/comic-panels.tsx
var import_react4 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { onClick: onSelectAll, children: "\u5168\u9009" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { onClick: onClearSelection, disabled: !selected.length, children: "\u6E05\u7A7A\u9009\u62E9" }),
      failed.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "button",
        {
          type: "button",
          className: "primary",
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
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "muted", children: [
        panels.filter((p) => p.generated).length,
        "/",
        panels.length,
        " \u683C\u5DF2\u51FA\u56FE \xB7 \u70B9\u7F29\u7565\u56FE\u8FDB\u8BE6\u7EC6\u7F16\u8F91 \xB7 \u5361\u7247\u64CD\u4F5C\u884C\u53EF\u5355\u72EC\u91CD\u8DD1"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "grid overview", children: panels.map((panel, index) => {
      const c = byId.get(panel.id);
      const rt = runtime.get(panel.id);
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "div",
        {
          className: [
            "ov-card",
            selectedSet.has(panel.id) ? "checked" : "",
            rt ? `rt-${rt}` : ""
          ].filter(Boolean).join(" "),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "button",
              {
                type: "button",
                className: "ov-thumb",
                onClick: () => onOpen(panel.id),
                title: panel.thumb ? `\u6253\u5F00 ${panel.id} \u7684\u8BE6\u7EC6\u7F16\u8F91` : `\u6253\u5F00 ${panel.id} \u7684\u8BE6\u7EC6\u7F16\u8F91\uFF08\u8FD8\u6CA1\u51FA\u56FE\uFF0C\u53EF\u4EE5\u5148\u586B\u753B\u9762\u63CF\u8FF0\uFF09`,
                "aria-label": `\u6253\u5F00\u7B2C ${index + 1} \u683C\uFF08${panel.id}\uFF09\u7684\u8BE6\u7EC6\u7F16\u8F91`,
                children: [
                  panel.thumb ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { alt: panel.id, src: panel.thumb, loading: "lazy" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "muted", children: "\u65E0\u56FE" }),
                  rt ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: `ov-badge ${rt}`, children: [
                    rt === "running" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ps-spinner", "aria-hidden": "true" }) : null,
                    RUNTIME_LABEL[rt]
                  ] }) : null,
                  panel.takes?.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "ov-takes", title: `\u8FD9\u683C\u6709 ${panel.takes.length} \u4E2A\u65E7\u7248\u672C\uFF0C\u8FDB\u8BE6\u7EC6\u7F16\u8F91\u53EF\u4EE5\u6362\u56DE`, children: [
                    "\u21B6 ",
                    panel.takes.length
                  ] }) : null
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ov-meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "row tight", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    checked: selectedSet.has(panel.id),
                    onChange: () => onToggle(panel.id),
                    "aria-label": `\u9009\u4E2D ${panel.id}`
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: panel.id }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "muted", children: [
                  "#",
                  index + 1
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "row snug", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "span",
                  {
                    className: panel.generated ? "pill on" : panel.unfilled ? "pill wait" : "pill off",
                    children: panel.generated ? "\u5DF2\u51FA\u56FE" : panel.unfilled ? "\u672A\u586B\u5199" : "\u5F85\u751F\u6210"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                panel.generated && panel.takes?.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "ov-scene", title: panel.scene, children: panel.unfilled ? "\uFF08\u8FD8\u6CA1\u586B\u753B\u9762\u63CF\u8FF0\uFF09" : panel.scene }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "muted ov-sub", children: [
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
  const [confirming, setConfirming] = (0, import_react4.useState)(null);
  if (!takes.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "takes", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "takes-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: "\u5386\u53F2\u7248\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "muted", children: "\u91CD\u8DD1\u524D\u7684\u65E7\u56FE\uFF0C\u6700\u591A\u7559 5 \u7248\u3002\u70B9\u300C\u91C7\u7528\u300D\u628A\u8FD9\u4E00\u7248\u6362\u56DE\u5F53\u524D\u3002" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "takes-strip", children: takes.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("figure", { className: "take", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { src: t2.thumb, alt: `${panelId} \u7684\u5386\u53F2\u7248\u672C\uFF0C\u79CD\u5B50 ${t2.seed ?? "\u672A\u77E5"}`, loading: "lazy" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("figcaption", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "muted", children: [
          "\u79CD\u5B50 ",
          t2.seed ?? "\u672A\u77E5"
        ] }),
        t2.at ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "muted", children: new Date(t2.at).toLocaleString("zh-CN", { hour12: false }) }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "take-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            className: "vp-jump",
            onClick: () => onAdopt(t2.id),
            title: "\u628A\u8FD9\u4E00\u7248\u6362\u56DE\u5F53\u524D\uFF08\u65E7\u7684\u5F53\u524D\u7248\u4F1A\u7559\u5728\u5386\u53F2\u91CC\uFF09",
            children: "\u91C7\u7528"
          }
        ),
        confirming === t2.id ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "vp-jump", onClick: () => onRemove(t2.id), title: "\u786E\u8BA4\u5220\u9664\u8FD9\u4E00\u7248", children: "\u786E\u8BA4\u5220" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "vp-jump", onClick: () => setConfirming(null), children: "\u53D6\u6D88" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            className: "vp-jump",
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
  const [showBubbles, setShowBubbles] = (0, import_react4.useState)(true);
  const takes = panel.takes ?? [];
  const [display, setDisplay] = (0, import_react4.useState)(() => {
    if (typeof window === "undefined") return null;
    const want = new URLSearchParams(window.location.search).get("take");
    return want && takes.some((t2) => t2.id === want) ? want : null;
  });
  const [comparePane, setComparePane] = (0, import_react4.useState)(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("cmp") === "1";
  });
  const onDisplayChange = (takeId) => setDisplay(takeId);
  const prevPanelRef = (0, import_react4.useRef)(null);
  (0, import_react4.useEffect)(() => {
    if (prevPanelRef.current === null) {
      prevPanelRef.current = panel.id;
      return;
    }
    if (prevPanelRef.current !== panel.id) {
      prevPanelRef.current = panel.id;
      setDisplay(null);
      setComparePane(false);
    }
  }, [panel.id]);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: comparePane ? "detail-layout comparing" : "detail-layout", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "detail-left", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "cmp-bar", children: [
        takes.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cmp-label", children: "\u7248\u672C" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "button",
            {
              type: "button",
              className: display === null ? "cmp-chip on" : "cmp-chip",
              onClick: () => onDisplayChange(null),
              "aria-pressed": display === null,
              children: "\u5F53\u524D"
            }
          ),
          takes.map((t2, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "button",
            {
              type: "button",
              className: display === t2.id ? "cmp-chip on" : "cmp-chip",
              onClick: () => onDisplayChange(t2.id),
              "aria-pressed": display === t2.id,
              title: `\u7B2C ${i + 1} \u4E2A\u65E7\u7248\u672C \xB7 \u79CD\u5B50 ${t2.seed ?? "\u672A\u77E5"}${t2.at ? ` \xB7 ${new Date(t2.at).toLocaleString("zh-CN", { hour12: false })}` : ""}`,
              children: i === 0 ? "\u4E0A\u4E00\u7248" : `\u66F4\u65E9 ${i}`
            },
            t2.id
          ))
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cmp-label", children: "\u8FD8\u6CA1\u6709\u65E7\u7248\u672C\uFF08\u6362\u79CD\u5B50\u91CD\u8DD1\u4E00\u6B21\u5C31\u4F1A\u51FA\u73B0\uFF09" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "cmp-spacer" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            className: "cmp-chip rerun",
            disabled: busy || panel.unfilled,
            onClick: onRerunOne,
            title: panel.unfilled ? "\u5148\u586B\u753B\u9762\u63CF\u8FF0" : `\u91CD\u8DD1 ${panel.id}\uFF1A\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u7EA6 1 \u5206\u949F\u3002\u5F53\u524D\u8FD9\u4E00\u7248\u4F1A\u5148\u8FDB\u5386\u53F2\uFF0C\u53EF\u4EE5\u6362\u56DE\u6765\u3002`,
            "aria-label": `\u91CD\u8DD1 ${panel.id}\uFF0C\u6362\u65B0\u968F\u673A\u79CD\u5B50\uFF0C\u5F53\u524D\u7248\u4F1A\u5148\u5F52\u6863\u8FDB\u5386\u53F2`,
            children: busy ? "\u91CD\u8DD1\u4E2D\u2026" : "\u21BB \u91CD\u8DD1\u8FD9\u4E00\u683C"
          }
        ),
        takes.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "button",
            {
              type: "button",
              className: "cmp-chip cmp-side",
              onClick: () => setComparePane((v) => !v),
              "aria-pressed": comparePane,
              title: "\u5DE6\u53F3\u5E76\u6392\u770B\u4E24\u7248\uFF08\u7A84\u5C4F\u4E0D\u53EF\u7528\uFF0C\u7528\u7248\u672C\u5207\u6362\u95EA\u5207\u66F4\u6709\u6548\uFF09",
              children: comparePane ? "\u5355\u680F" : "\u5E76\u6392"
            }
          ),
          display ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "button",
              {
                type: "button",
                className: "cmp-chip",
                onClick: () => onDisplayChange(null),
                title: "\u770B\u56DE\u5F53\u524D\u7248",
                children: "\u770B\u5F53\u524D"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "button",
              {
                type: "button",
                className: "cmp-chip adopt",
                onClick: () => onAdoptTake(display),
                title: "\u628A\u6B63\u5728\u770B\u7684\u8FD9\u4E00\u7248\u6362\u6210\u6B63\u5F0F\u7248\uFF08\u5F53\u524D\u7248\u4F1A\u8FDB\u5386\u53F2\uFF0C\u53EF\u518D\u6362\u56DE\uFF09",
                children: "\u7528\u8FD9\u4E00\u7248"
              }
            )
          ] }) : null
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: comparePane ? "cmp-grid" : void 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "detail-preview", children: panel.image ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          BubblePreview,
          {
            panel,
            visible: showBubbles,
            onDialogue,
            display,
            project,
            run
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "muted", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u56FE" }) }),
        comparePane && takes.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "detail-preview", children: panel.image ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          BubblePreview,
          {
            panel,
            visible: showBubbles,
            onDialogue: () => {
            },
            display: display ? null : takes[0].id,
            readOnly: true,
            project,
            run
          }
        ) : null }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "muted", children: [
          panel.dialogue.length,
          " \u6761"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "muted", children: [
        "\u7B2C ",
        index + 1,
        " / ",
        total,
        " \u683C \xB7 ",
        panel.id,
        panel.bytes ? ` \xB7 ${(panel.bytes / 1024).toFixed(0)} KB` : ""
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "detail-right", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "row between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { onClick: onBack, title: "\u56DE\u6982\u89C8", children: "\u2190 \u6982\u89C8" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { onClick: onPrev, disabled: index <= 0, children: "\u4E0A\u4E00\u683C" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { onClick: onNext, disabled: index >= total - 1, children: "\u4E0B\u4E00\u683C" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: panel.generated ? "pill on" : panel.unfilled ? "pill wait" : "pill off", children: panel.generated ? "\u5DF2\u51FA\u56FE" : panel.unfilled ? "\u672A\u586B\u5199" : "\u5F85\u751F\u6210" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u5907\u6CE8\uFF08\u4E0D\u53C2\u4E0E\u51FA\u56FE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: panel.title, onChange: (e) => onEdit({ title: e.target.value }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u753B\u9762\u63CF\u8FF0\uFF08\u82F1\u6587\u77ED\u53E5\uFF0C\u4E00\u683C\u91CC\u53EA\u653E\u4E00\u4E2A\u955C\u5934\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "textarea",
          {
            className: panel.unfilled ? "unfilled" : "",
            rows: 3,
            value: panel.scene,
            onChange: (e) => onEdit({ scene: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { htmlFor: `seed-${panel.id}`, children: "\u79CD\u5B50\uFF08\u7559\u7A7A = \u7EE7\u627F\u5168\u7BC7\uFF09" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "row seed-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "input",
          {
            id: `seed-${panel.id}`,
            value: ownSeed,
            onChange: (e) => onSeed(e.target.value),
            placeholder: compiled ? `\u7EE7\u627F\u5168\u7BC7 ${compiled.seed}` : "\u7EE7\u627F\u5168\u7BC7",
            "aria-describedby": `seed-hint-${panel.id}`
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            onClick: onSeedRandom,
            title: panel.fixed?.seed != null ? "\u586B\u5165\u4E00\u4E2A\u968F\u673A\u79CD\u5B50\uFF0C\u5E76\u89E3\u9664 fixes.json \u5BF9\u8FD9\u4E00\u683C\u7684\u9501\u5B9A\uFF08\u5426\u5219\u6539\u4E86\u4E5F\u4E0D\u4F1A\u751F\u6548\uFF09" : "\u586B\u5165\u4E00\u4E2A\u968F\u673A\u79CD\u5B50",
            "aria-label": `\u7ED9 ${panel.id} \u586B\u5165\u968F\u673A\u79CD\u5B50`,
            children: "\u968F\u673A"
          }
        ),
        ownSeed ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => onSeed(""), title: "\u6E05\u7A7A\uFF0C\u56DE\u5230\u7EE7\u627F\u5168\u7BC7", "aria-label": `\u6E05\u7A7A ${panel.id} \u7684\u79CD\u5B50`, children: "\u6E05\u9664" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { id: `seed-hint-${panel.id}`, className: "sr-only", children: [
          "\u7559\u7A7A\u8868\u793A\u6CBF\u7528\u5168\u7BC7\u79CD\u5B50",
          compiled ? ` ${compiled.seed}` : "",
          "\uFF1B\u586B\u5165\u6570\u5B57\u5219\u8FD9\u4E00\u683C\u5355\u72EC\u4F7F\u7528\u8BE5\u79CD\u5B50\u3002"
        ] })
      ] }),
      panel.fixed?.seed != null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "warn-line seed-locked", children: [
        "\u8FD9\u4E00\u683C\u7684\u79CD\u5B50\u88AB ",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("code", { children: "fixes.json" }),
        " \u9501\u5B9A\u4E3A ",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("code", { children: String(panel.fixed.seed) }),
        "\uFF0C \u4F18\u5148\u7EA7\u9AD8\u4E8E ",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("code", { children: "comic.json" }),
        " \u2014\u2014 \u5728\u8FD9\u91CC\u76F4\u63A5\u6539",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: "\u4E0D\u4F1A\u751F\u6548" }),
        "\u3002",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "vp-jump", onClick: onClearFix, children: "\u89E3\u9664\u9501\u5B9A" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(TakesStrip, { panelId: panel.id, takes: panel.takes ?? [], onAdopt: onAdoptTake, onRemove: onRemoveTake }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u672C\u683C\u4EBA\u8BBE\u6BB5\uFF08\u7559\u7A7A = \u7528\u5168\u7BC7\u4EBA\u8BBE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
      pageRef ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u672C\u9875\u7EDF\u4E00\u53C2\u8003\uFF08",
        pageRef.page,
        "\uFF0C\u8986\u76D6 ",
        pageRef.panels.join("\u3001"),
        "\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("select", { value: pageRef.value, onChange: (e) => pageRef.onChange(e.target.value), children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "", children: "\u4E0D\u8BBE\uFF08\u5404\u683C\u81EA\u5DF1\u51B3\u5B9A\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("optgroup", { label: "\u53D6\u67D0\u4E00\u683C", children: pageRef.panels.map((id) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("option", { value: id, children: [
            "\u53C2\u8003 ",
            id
          ] }, id)) }),
          (refList ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("optgroup", { label: "\u53D6\u89D2\u8272\u8BBE\u5B9A\u56FE", children: (refList ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("option", { value: `ref:${r.id}`, children: [
            "\u53C2\u8003\u8BBE\u5B9A\u56FE ",
            r.label || r.id
          ] }, r.id)) }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "muted", children: "\u672C\u9875\u6240\u6709\u683C\u5171\u7528\u540C\u4E00\u4E2A\u53C2\u8003\uFF1B\u67D0\u4E00\u683C\u81EA\u5DF1\u586B\u4E86 reference_panel \u5219\u4EE5\u9010\u683C\u4E3A\u51C6\u3002" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u8FD9\u4E00\u683C\u7684\u751F\u6210\u65B9\u5F0F",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "select",
          {
            value: panel.mode ?? "",
            onChange: (e) => {
              const v = e.target.value;
              onEdit({
                mode: v || null,
                // 本格没填过 denoise 就落一个和全篇相同的起点，免得显示成继承值却算不出来
                denoise: v === "img2img" ? panel.denoise ?? panel.resolvedDenoise ?? 0.55 : panel.denoise
              });
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("option", { value: "", children: [
                "\u8DDF\u968F\u5168\u7BC7\uFF08",
                panel.resolvedMode === "img2img" ? "\u56FE\u751F\u56FE" : "\u6587\u751F\u56FE",
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "t2i", children: "\u672C\u683C\uFF1A\u6587\u751F\u56FE" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "img2img", children: "\u672C\u683C\uFF1A\u56FE\u751F\u56FE" })
            ]
          }
        )
      ] }),
      panel.resolvedMode === "img2img" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
          "\u53C2\u8003\u56FE\u53D6\u81EA\uFF08\u7559\u7A7A = \u8FD9\u4E00\u683C\u81EA\u5DF1\u7684\u56FE\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "select",
            {
              value: panel.reference_panel ?? "",
              onChange: (e) => onEdit({ reference_panel: e.target.value }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "", children: "\u8FD9\u4E00\u683C\u81EA\u5DF1\u7684\u5F53\u524D\u56FE\uFF08\uFF1D\u628A\u8FD9\u5F20\u91CD\u753B\u4E00\u904D\uFF09" }),
                (refOptions ?? []).filter((o) => o.id !== panel.id).map((o) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("option", { value: o.id, children: [
                  "\u53C2\u8003 ",
                  o.id,
                  o.title ? `\uFF08${o.title}\uFF09` : ""
                ] }, o.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
          "\u6539\u52A8\u5E45\u5EA6 denoise\uFF08",
          panel.resolvedDenoise?.toFixed(2),
          "\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
        !panel.generated && !(panel.reference_panel ?? "") ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "warn-line", children: "\u8FD9\u4E00\u683C\u8FD8\u6CA1\u6709\u56FE\uFF0C\u4E5F\u6CA1\u6709\u6307\u5B9A\u53C2\u8003\u683C \u2014\u2014 \u56FE\u751F\u56FE\u65E0\u5904\u53EF\u4F9D\uFF0C\u5148\u53BB\u51FA\u56FE\u6216\u6307\u5B9A\u4E00\u4E2A\u53C2\u8003\u683C\u3002" }) : null
      ] }) : null,
      (compiled?.loras?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u672C\u683C LoRA \u5F3A\u5EA6\u7F29\u653E\uFF08",
        panel.lora_scale ?? 1,
        "\xD7\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "muted", children: [
          "\u5B9E\u5F97\uFF1A",
          compiled?.loras?.map((l) => `${l.label || l.name} ${l.strength_model.toFixed(2)}`).join("\u3001"),
          panel.lora_scale == null ? "\uFF08\u672A\u8986\u76D6\uFF0C\u8DDF\u968F\u5168\u7BC7\uFF09" : ""
        ] })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { children: [
        "\u672C\u683C\u8D1F\u5411\u63D0\u793A\u8BCD\uFF08\u7559\u7A7A = \u7528\u5168\u7BC7\u4EBA\u8BBE\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "textarea",
          {
            rows: 2,
            value: panel.negative,
            onChange: (e) => onEdit({ negative: e.target.value }),
            placeholder: "\u7559\u7A7A\u5373\u7528\u5168\u7BC7\u4EBA\u8BBE\u8D1F\u5411"
          }
        )
      ] }),
      compiled ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("details", { className: "compiled", open: true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("summary", { children: "\u8FD9\u4E00\u683C\u6700\u7EC8\u63D0\u4EA4\u7684\u63D0\u793A\u8BCD" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "muted", children: [
          "\u79CD\u5B50 ",
          compiled.seed,
          " \xB7 \u4EBA\u8BBE\u6BB5\u6765\u81EA",
          compiled.personaSource === "panel" ? "\u672C\u683C\u8986\u76D6" : compiled.personaSource === "spec" ? "\u5168\u7BC7\u6846" : "\u8BCD\u5E93\u9ED8\u8BA4"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("pre", { className: "log", children: `[POSITIVE]
${compiled.persona}
+ ${compiled.scene}
+ ${compiled.style}

= ${compiled.positive}

[NEGATIVE]
${compiled.negative}` })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogueBlock, { dialogue: panel.dialogue, onChange: onDialogue })
    ] })
  ] });
}
function DialogueBlock({ dialogue, onChange }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dialogue-block", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h2", { className: "section-h", children: "\u5BF9\u767D" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogueEditor, { dialogue, onChange })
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
  run
}) {
  const imgRef = (0, import_react4.useRef)(null);
  const [box, setBox] = (0, import_react4.useState)({ left: 0, top: 0, width: 0, height: 0 });
  const [drag, setDrag] = (0, import_react4.useState)(null);
  const [shot, setShot] = (0, import_react4.useState)(null);
  const [shotBusy, setShotBusy] = (0, import_react4.useState)(false);
  const dlgKey = JSON.stringify(panel.dialogue);
  const shotSeq = (0, import_react4.useRef)(0);
  const panelRef = (0, import_react4.useRef)(panel);
  panelRef.current = panel;
  const loadShot = (0, import_react4.useCallback)(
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
  (0, import_react4.useEffect)(() => {
    if (!visible || box.width <= 0) return;
    if (shot?.key === dlgKey) return;
    if (drag) return;
    const timer = window.setTimeout(() => void loadShot(dlgKey), 250);
    return () => window.clearTimeout(timer);
  }, [dlgKey, visible, box.width, drag, shot?.key, loadShot]);
  (0, import_react4.useEffect)(
    () => () => {
      shotSeq.current += 1;
    },
    []
  );
  const takes = panel.takes ?? [];
  const shown = display ? takes.find((t2) => t2.id === display) ?? null : null;
  const shownImage = shown ? shown.full : panel.image;
  const measure = (0, import_react4.useCallback)(() => {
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
  (0, import_react4.useEffect)(() => {
    setBox({ left: 0, top: 0, width: 0, height: 0 });
    measure();
    const img = imgRef.current;
    if (!img) return;
    const observer = new ResizeObserver(measure);
    observer.observe(img);
    return () => observer.disconnect();
  }, [measure, shownImage, panel.image]);
  const clientToNorm = (0, import_react4.useCallback)(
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
    active ? "dragging" : "",
    drag?.kind === "resize" ? `resize-${drag.edge}` : "",
    readOnly ? "readonly" : ""
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "div",
    {
      className: stageClass,
      onPointerMove: readOnly ? void 0 : onPointerMove,
      onPointerUp: readOnly ? void 0 : endDrag,
      onPointerCancel: readOnly ? void 0 : endDrag,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "img",
          {
            ref: imgRef,
            alt: shown ? `${panel.id} \u7684\u5386\u53F2\u7248\u672C` : panel.id,
            src: shownImage ?? "",
            draggable: false,
            onLoad: measure
          }
        ),
        shown ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "stage-tag", children: "\u5386\u53F2\u7248" }) : null,
        shotBusy && visible ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "stage-tag preview-busy", children: "\u9884\u89C8\u66F4\u65B0\u4E2D\u2026" }) : null,
        overlaid ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
              return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
                thisShot ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                    children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { alt: "", src: thisShot.url, draggable: false })
                  }
                ) : null,
                !tailOff && tail && lineFrom ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("svg", { className: "bubble-tail-svg", width: box.width, height: box.height, "aria-hidden": "true", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                  ts && !shotStale ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                tipX !== null && tipY !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                      children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "sr-only", id: `tail-hint-${i}`, children: [
                        "\u5F53\u524D x ",
                        tail?.[0]?.toFixed(2) ?? "0.50",
                        "\uFF0Cy ",
                        tail?.[1]?.toFixed(2) ?? "0.50",
                        "\u3002 \u65B9\u5411\u952E\u5FAE\u8C03 0.01\uFF0C\u6309\u4F4F Shift \u4E3A 0.05\u3002"
                      ] })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                      children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "sr-only", id: `tail-from-hint-${i}`, children: [
                        "\u5F53\u524D x ",
                        (lineFrom[0] / Math.max(1, box.width)).toFixed(2),
                        "\uFF0C y ",
                        (lineFrom[1] / Math.max(1, box.height)).toFixed(2),
                        "\u3002\u65B9\u5411\u952E\u5FAE\u8C03 0.01\uFF0C\u6309\u4F4F Shift \u4E3A 0.05\u3002"
                      ] })
                    }
                  )
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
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
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "guide-mark", "aria-hidden": "true", children: mark }),
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "guide-center", "aria-hidden": "true" }),
                      thisShot?.clipped ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                        "span",
                        {
                          className: "guide-warn",
                          title: `\u8FD9\u6761\u53F0\u8BCD\u653E\u4E0D\u8FDB\u6846\uFF1A${Math.round(thisShot.need_h)}px \u7684\u5B57\u8981\u88C5\u5728 ${Math.round(thisShot.box_h)}px \u7684\u6846\u91CC\uFF0C\u8D85\u51FA\u7684\u90E8\u5206\u6210\u54C1\u91CC\u4E0D\u753B\u3002\u628A\u6846\u62D6\u9AD8\u4E00\u70B9\u6216\u7F29\u77ED\u53F0\u8BCD\u3002`,
                          children: "\u653E\u4E0D\u4E0B"
                        }
                      ) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "sr-only", id: `box-hint-${i}`, children: [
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
                readOnly ? null : RESIZE_EDGES.map((edge) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
var import_react5 = require("react");
var import_jsx_runtime6 = require("react/jsx-runtime");
function PagesTab({
  pages,
  project,
  run,
  pagesStale = false,
  staleReason = null
}) {
  const done = pages.filter((p) => p.image).length;
  const [includePanels, setIncludePanels] = (0, import_react5.useState)(false);
  const [includeSpec, setIncludeSpec] = (0, import_react5.useState)(true);
  const [busy, setBusy] = (0, import_react5.useState)(false);
  const [error, setError] = (0, import_react5.useState)("");
  const [notice, setNotice] = (0, import_react5.useState)("");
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
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "card export-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: "\u5BFC\u51FA\u6210\u54C1" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: done ? "pill on" : "pill off", children: [
          done,
          "/",
          pages.length,
          " \u9875\u53EF\u5BFC\u51FA"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("p", { className: "muted", children: [
        "\u6253\u5305\u6210 zip \u4E0B\u8F7D\uFF1A\u6210\u54C1\u9875 + ",
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("code", { children: "manifest.txt" }),
        "\uFF08\u8BB0\u7740\u89D2\u8272/\u98CE\u683C/\u79CD\u5B50/\u6BCF\u683C\u5267\u60C5\u4E0E\u5BF9\u767D\uFF0C\u8FC7\u51E0\u5929\u8FD8\u80FD\u67E5\u51FA\u8FD9\u7248\u662F\u7528\u4EC0\u4E48\u51FA\u7684\uFF09\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { className: "row check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            "input",
            {
              type: "checkbox",
              checked: includePanels,
              onChange: (e) => setIncludePanels(e.target.checked)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: "\u8FDE\u5206\u683C\u539F\u56FE\u4E00\u8D77\u6253" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { className: "row check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { type: "checkbox", checked: includeSpec, onChange: (e) => setIncludeSpec(e.target.checked) }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: "\u8FDE comic.json / layout.json \u4E00\u8D77\u6253" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "button",
          {
            className: pagesStale ? "wide" : "primary",
            disabled: !done || busy || pagesStale,
            onClick: exportNow,
            title: pagesStale ? `${staleReason ?? "\u6210\u54C1\u9875\u8FC7\u671F\u4E86"}\u3002\u73B0\u5728\u5BFC\u51FA\u4F1A\u62FF\u5230\u8FC7\u671F\u7684\u90A3\u4E00\u7248\uFF0C\u5148\u53BB\u62FC\u9875\u3002` : void 0,
            children: busy ? "\u6B63\u5728\u6253\u5305\u2026" : pagesStale ? `\u91CD\u65B0\u62FC\u9875\u540E\u518D\u5BFC\u51FA\uFF08${done} \u9875\uFF09` : `\u5BFC\u51FA\u6210\u54C1\uFF08${done} \u9875\uFF09`
          }
        ),
        pagesStale ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "pill wait", children: "\u5DF2\u8FC7\u671F" }) : null,
        !done ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "muted", children: "\u8FD8\u6CA1\u6709\u6210\u54C1\u9875\uFF0C\u5148\u70B9\u64CD\u4F5C\u533A\u7684\u300C\u62FC\u9875\u300D\u3002" }) : null,
        pagesStale && done ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "muted", children: [
          staleReason ?? "\u6210\u54C1\u9875\u8FC7\u671F\u4E86",
          " \u2014\u2014 \u5148\u62FC\u9875\uFF0C\u5426\u5219\u5BFC\u51FA\u7684\u662F\u6539\u52A8\u4E4B\u524D\u90A3\u4E00\u7248\u3002"
        ] }) : null
      ] }),
      error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "error", role: "alert", children: error }) : null,
      notice ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "muted", role: "status", "aria-live": "polite", children: notice }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("p", { className: "muted", children: [
      "\u6210\u54C1\u9875 ",
      done,
      "/",
      pages.length,
      "\u3002\u6BCF\u9875\u662F\u300C\u4E24\u683C\u7AD6\u6392 + \u9876\u90E8\u6807\u9898\u5E26\u300D\uFF0C\u4E2D\u6587\u5BF9\u767D\u7531\u843D\u7248\u65F6\u53E0\u4E0A\u53BB\u3002 \u521A\u91CD\u8DD1\u5B8C\u5206\u683C\u7684\u8BDD\uFF0C\u8FD9\u91CC\u8981\u6309\u4E00\u6B21\u300C\u62FC\u9875\u300D\u624D\u4F1A\u66F4\u65B0\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "grid pages", children: pages.map((page) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("figure", { className: "page-fig", children: [
      page.image ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("a", { href: page.image, target: "_blank", rel: "noreferrer", title: "\u70B9\u5F00\u770B\u539F\u56FE", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("img", { alt: page.caption || `\u7B2C${page.page}\u9875`, src: page.thumb ?? page.image, loading: "lazy" }) }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "page-empty muted", children: [
        "\u8FD8\u6CA1\u62FC\u7B2C",
        page.page,
        "\u9875"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("figcaption", { className: "muted", children: [
        page.caption,
        " \xB7 ",
        page.panels.join(" + "),
        page.mtime ? ` \xB7 ${new Date(page.mtime).toLocaleString()}` : ""
      ] })
    ] }, page.page)) })
  ] });
}
function ContactTab({ thumb, full }) {
  if (!full) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "stack", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u8054\u7EDC\u8868\u3002\u70B9\u64CD\u4F5C\u533A\u7684\u300C\u8054\u7EDC\u8868\u300D\u4F1A\u5168\u90E8\u91CD\u65B0\u751F\u6210 \u2014\u2014 \u5B83\u4F1A\u6309\u5F53\u524D panels/ \u76EE\u5F55\u91CC\u7684\u56FE\u91CD\u62FC\uFF0C\u6240\u4EE5\u91CD\u8DD1\u8FC7\u67D0\u51E0\u683C\u4E4B\u540E\u8981\u518D\u70B9\u4E00\u6B21\u624D\u4F1A\u53CD\u6620\u51FA\u6765\u3002" }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "muted", children: "\u5168\u90E8\u5206\u683C\u7684\u603B\u89C8\u56FE\uFF0C\u7528\u6765\u4E00\u773C\u627E\u51FA\u54EA\u683C\u6784\u56FE\u5D29\u4E86\uFF0C\u597D\u51B3\u5B9A\u91CD\u8DD1\u54EA\u51E0\u683C\u3002\u5B83\u4E0D\u6539\u52A8\u4EFB\u4F55\u539F\u56FE\u3002 \u91CD\u8DD1\u5206\u683C\u540E\u9700\u8981\u91CD\u65B0\u70B9\u300C\u8054\u7EDC\u8868\u300D\u624D\u4F1A\u66F4\u65B0\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("a", { href: full, target: "_blank", rel: "noreferrer", title: "\u70B9\u5F00\u770B\u539F\u56FE", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("img", { className: "contact-img", alt: "\u8054\u7EDC\u8868", src: thumb ?? full }) })
  ] });
}

// packages/ui/src/comic/comic-runs.tsx
var import_react6 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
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
      style: v.styleTag,
      panelCount: v.panelCount,
      generated: v.generated,
      composed: v.composed,
      exports: v.exports,
      cover: v.cover ?? null
    }))
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "view-strip", children: cards.map((card) => {
    const active = card.run === current;
    const full = card.panelCount > 0 && card.generated === card.panelCount;
    return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      "button",
      {
        type: "button",
        className: active ? "view-card active" : "view-card",
        onClick: () => onSelect(card.run),
        "aria-current": active ? "true" : void 0,
        "aria-label": `${card.name}${card.when ? `\uFF08\u521B\u5EFA\u4E8E ${card.when}\uFF09` : ""}\uFF0C\u98CE\u683C ${card.style}\uFF0C\u5DF2\u51FA\u56FE ${card.generated}/${card.panelCount} \u683C\uFF0C\u6210\u54C1 ${card.composed} \u9875` + (active ? "\uFF0C\u5F53\u524D\u6240\u5728\u5206\u7EC4" : "") + (card.run ? `\u3002\u5B8C\u6574\u6807\u8BC6 ${card.run}` : ""),
        title: card.run ? `\u5207\u5230\u8FD9\u4E00\u7EC4\uFF1A${card.run}` : "\u5207\u56DE\u57FA\u51C6\u9879\u76EE",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "vc-cover", children: [
            card.cover ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("img", { src: card.cover.thumb, alt: "", loading: "lazy" }) : (
              /* 没出过图的组：虚线占位，明确表示"还没跑"，而不是"跑失败了" */
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "vc-cover-empty", children: "\u672A\u51FA\u56FE" })
            ),
            active ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "vc-here", children: "\u5F53\u524D" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "vc-body", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "vc-title", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "view-name", children: card.name }),
              card.when ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "vc-when", children: card.when }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "view-style", children: card.style }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "vc-progress", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "vc-bar", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { width: `${card.panelCount ? Math.round(card.generated / card.panelCount * 100) : 0}%` } }) }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: full ? "vc-count full" : "vc-count", children: [
                card.generated,
                "/",
                card.panelCount,
                " \u683C"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "vc-meta", children: [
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
  onCreated,
  onClose
}) {
  const recommended = styles.filter((s) => s !== "comic_page");
  const [picked, setPicked] = (0, import_react6.useState)(recommended.slice(0, 2));
  const [copyScenes, setCopyScenes] = (0, import_react6.useState)(true);
  const [reshuffleSeed, setReshuffleSeed] = (0, import_react6.useState)(false);
  const [busy, setBusy] = (0, import_react6.useState)(false);
  const [error, setError] = (0, import_react6.useState)("");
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
        body: JSON.stringify({ styles: picked, copyScenes, reshuffleSeed })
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "card create-runs", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: "\u6309\u98CE\u683C\u5EFA\u7EC4" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { onClick: onClose, children: "\u6536\u8D77" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { className: "muted", children: [
      "\u6BCF\u79CD\u98CE\u683C\u5EFA\u4E00\u7EC4\uFF1A\u5404\u81EA\u6709\u72EC\u7ACB\u7684 ",
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "panels/" }),
      "\u3001",
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "pages/" }),
      "\u3001",
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "exports/" }),
      "\uFF0C\u6240\u4EE5\u5404\u7EC4\u51FA\u56FE\u3001\u62FC\u9875\u3001\u5BFC\u51FA\u4E92\u4E0D\u8986\u76D6\u3002\u5EFA\u597D\u540E\u5728\u4E0B\u9762\u5207\u7EC4\u7F16\u8F91\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "style-picker", children: styles.map((style) => {
      const on = picked.includes(style);
      return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
        "button",
        {
          type: "button",
          className: on ? "style-chip on" : "style-chip",
          onClick: () => toggle(style),
          "aria-pressed": on,
          "aria-label": style === "comic_page" ? `${style}\uFF08\u6574\u9875\u56DB\u683C\u98CE\u683C\uFF0C\u4E0E\u4E00\u683C\u4E00\u56FE\u6D41\u7A0B\u76F8\u51B2\uFF09` : style,
          children: [
            style,
            style === "comic_page" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "warn-dot", "aria-hidden": "true", children: "!" }) : null
          ]
        },
        style
      );
    }) }),
    picked.includes("comic_page") ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { className: "warn-line", children: [
      "\u4F60\u9009\u4E86 ",
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: "comic_page" }),
      "\uFF1A\u5B83\u8BA9\u6A21\u578B\u81EA\u5DF1\u753B\u4E00\u6574\u9875\u56DB\u683C\uFF0C\u683C\u6570\u6BCF\u6B21\u90FD\u4E0D\u4E00\u6837\uFF0C \u8DDF\u672C\u6D41\u7A0B\u300C\u4E00\u683C\u4E00\u56FE + \u7A0B\u5E8F\u62FC\u9875\u300D\u76F8\u51B2\u3002\u53EF\u4EE5\u5EFA\u6765\u5BF9\u6BD4\uFF0C\u4F46\u522B\u6307\u671B\u80FD\u5BF9\u9F50\u683C\u5B50\u3002"
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "row check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { type: "checkbox", checked: copyScenes, onChange: (e) => setCopyScenes(e.target.checked) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "\u590D\u5236\u57FA\u51C6\u7684\u5267\u60C5\u4E0E\u5BF9\u767D\uFF08\u53EA\u6362\u98CE\u683C\uFF0C\u4FBF\u4E8E\u5BF9\u6BD4\uFF09" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "row check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { type: "checkbox", checked: reshuffleSeed, onChange: (e) => setReshuffleSeed(e.target.checked) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "\u7ED9\u6BCF\u683C\u6362\u65B0\u968F\u673A\u79CD\u5B50" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { className: "primary", disabled: busy || !picked.length, onClick: () => void submit(), children: busy ? "\u5EFA\u7ACB\u4E2D\u2026" : `\u5EFA ${picked.length} \u7EC4` }),
      !picked.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "muted", children: "\u5148\u9009\u81F3\u5C11\u4E00\u79CD\u98CE\u683C\u3002" }) : null
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "error", children: error }) : null
  ] });
}

// packages/ui/src/comic/comic-progress.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: running ? "progress-strip live" : "progress-strip", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ps-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { "aria-live": "polite", "aria-atomic": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { children: ACTION_LABEL[job.action] ?? job.action }),
        isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "ps-count", children: [
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { children: done }),
          "/",
          total,
          " \u683C"
        ] }) : null,
        running && progress.current ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "ps-current", title: "\u6B63\u5728\u751F\u6210\u7684\u683C", children: [
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "ps-spinner", "aria-hidden": "true" }),
          progress.current
        ] }) : null,
        running && isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "ps-eta", children: [
          " \u9884\u8BA1\u8FD8\u9700 ",
          humanDuration(progress.etaSec)
        ] }) : null,
        !running ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
          "span",
          {
            className: job.status === "succeeded" ? "pill on" : job.status === "cancelled" ? "pill off" : "pill bad",
            children: [
              " ",
              job.status === "succeeded" ? "\u5B8C\u6210" : job.status === "cancelled" ? "\u5DF2\u53D6\u6D88" : "\u5931\u8D25"
            ]
          }
        ) : null
      ] }),
      running ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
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
    isGenerate && total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "div",
        {
          className: "ps-bar",
          role: "progressbar",
          "aria-valuemin": 0,
          "aria-valuemax": total,
          "aria-valuenow": done,
          "aria-label": `\u51FA\u56FE\u8FDB\u5EA6 ${done}/${total} \u683C`,
          children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { width: `${pct}%` } })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "ps-cells", children: job.events.filter((e, i, arr) => e.panelId && arr.findIndex((x) => x.panelId === e.panelId) === i).map((e) => {
        const state = cellState(job, e.panelId);
        return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: `ps-cell ${state}`, title: `${e.panelId}\uFF1A${CELL_LABEL[state]}`, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "sr-only", children: [
          e.panelId,
          "\uFF1A",
          CELL_LABEL[state]
        ] }) }, e.panelId);
      }) })
    ] }) : null,
    !running && job.result?.failed ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { className: "muted ps-note", children: [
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
var import_react7 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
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
  const [showWarnings, setShowWarnings] = (0, import_react7.useState)(false);
  const errors = parseAll(report.errors);
  const warnings = parseAll(report.warnings);
  if (!errors.length && !warnings.length) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: errors.length ? "validate-panel bad" : "validate-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "vp-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "\u6821\u9A8C" }),
      errors.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "pill bad", children: [
        errors.length,
        " \u4E2A\u9519\u8BEF"
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "pill on", children: "\u5951\u7EA6\u6210\u7ACB" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "muted", children: [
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
    errors.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ul", { className: "vp-list", children: errors.map((issue, i) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("li", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "vp-mark bad", "aria-hidden": "true", children: "!" }),
      issue.panelId ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          "button",
          {
            type: "button",
            className: "vp-jump",
            onClick: () => onJump(issue.panelId),
            title: `\u8DF3\u5230 ${issue.panelId} \u7684\u8BE6\u7EC6\u7F16\u8F91`,
            children: issue.panelId
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: issue.text })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: issue.text })
    ] }, `e${i}`)) }) : null,
    warnings.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "vp-warn", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { type: "button", className: "vp-toggle", onClick: () => setShowWarnings((v) => !v), "aria-expanded": showWarnings, children: [
        showWarnings ? "\u25BE" : "\u25B8",
        " ",
        warnings.length,
        " \u6761\u8B66\u544A"
      ] }),
      showWarnings ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ul", { className: "vp-list", children: warnings.map((issue, i) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("li", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "vp-mark warn", "aria-hidden": "true", children: "?" }),
        issue.panelId ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "button",
            {
              type: "button",
              className: "vp-jump",
              onClick: () => onJump(issue.panelId),
              title: `\u8DF3\u5230 ${issue.panelId} \u7684\u8BE6\u7EC6\u7F16\u8F91`,
              children: issue.panelId
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: issue.text })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: issue.text })
      ] }, `w${i}`)) }) : null
    ] }) : null
  ] });
}

// packages/ui/src/comic/comic-matrix.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function ComicMatrix({
  columns,
  panelIds,
  cells,
  currentRun,
  onOpen
}) {
  const index = /* @__PURE__ */ new Map();
  for (const c of cells) index.set(`${c.panelId}\0${c.runId}`, c);
  if (!columns.length || !panelIds.length) {
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u53EF\u4EE5\u5BF9\u6BD4\u7684\u5206\u683C\u3002" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "matrix-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "muted matrix-hint", children: "\u884C = \u5206\u683C\uFF0C\u5217 = \u7EC4\uFF08\u57FA\u51C6 + \u5404\u53D8\u4F53\uFF09\u3002\u70B9\u4EFB\u610F\u4E00\u683C\u8DF3\u5230\u90A3\u4E00\u7EC4\u7684\u8FD9\u4E00\u683C \u2014\u2014 \u77E9\u9635\u53EA\u7528\u6765\u5BF9\u6BD4\uFF0C \u4E0D\u505A\u8DE8\u7EC4\u6539\u5199\uFF08\u8DE8\u7EC4\u91C7\u7528\u4F1A\u8FDE\u98CE\u683C\u6BB5\u4E00\u8D77\u6362\u6389\uFF0C\u8981\u6362\u8BF7\u5230\u90A3\u4E00\u7EC4\u91CC\u53BB\u6362\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "matrix-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("table", { className: "matrix", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("th", { scope: "col", className: "mx-corner", children: "\u683C \\ \u7EC4" }),
        columns.map((col) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
          "th",
          {
            scope: "col",
            className: col.runId === currentRun ? "mx-head current" : "mx-head",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "mx-head-name", children: col.label }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "mx-head-style", children: col.style }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "mx-head-count", children: [
                col.generated,
                "/",
                col.total
              ] })
            ]
          },
          col.runId || "__base__"
        ))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("tbody", { children: panelIds.map((pid, rowIndex) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("th", { scope: "row", className: "mx-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "mx-row-id", children: pid }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "muted", children: [
            "#",
            rowIndex + 1
          ] })
        ] }),
        columns.map((col) => {
          const cell = index.get(`${pid}\0${col.runId}`);
          const isCurrent = col.runId === currentRun;
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("td", { className: isCurrent ? "mx-cell current" : "mx-cell", children: cell ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "button",
            {
              type: "button",
              className: "mx-thumb",
              onClick: () => onOpen(col.runId, pid),
              title: `\u6253\u5F00 ${col.label} \u7684 ${pid}` + (isCurrent ? "\uFF08\u5C31\u662F\u5F53\u524D\u8FD9\u4E00\u7EC4\uFF09" : ""),
              "aria-label": `\u6253\u5F00 ${col.label} \u7684 ${pid}`,
              children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("img", { src: cell.thumb, alt: `${col.label} \u7684 ${pid}`, loading: "lazy" })
            }
          ) : (
            /* 没出图：明确的空缺，不是错误 */
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "mx-empty", title: `${col.label} \u7684 ${pid} \u8FD8\u6CA1\u51FA\u56FE`, children: "\u672A\u51FA\u56FE" })
          ) }, col.runId || "__base__");
        })
      ] }, pid)) })
    ] }) })
  ] });
}

// packages/ui/src/comic/comic-queue.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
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
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "queue done", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "queue-head", children: "\u5168\u90E8\u51FA\u9F50" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "muted", children: "\u6240\u6709\u5206\u7EC4\u90FD\u5DF2\u6709\u5B8C\u6574\u5206\u683C\u56FE\uFF0C\u63A5\u4E0B\u6765\u662F\u62FC\u9875 / \u5BFC\u51FA\u3002" })
    ] });
  }
  const totalMissing = entries.reduce((n, e) => n + e.missing.length, 0);
  const minutes = Math.max(1, Math.round(totalMissing * secondsPerPanel / 60));
  const running = queued.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "queue", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "queue-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: "\u5F85\u529E" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "muted", children: [
        entries.length,
        " \u7EC4\u8FD8\u7F3A\u56FE \xB7 \u5171 ",
        totalMissing,
        " \u683C \xB7 \u7EA6 ",
        minutes,
        " \u5206\u949F"
      ] })
    ] }),
    running ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "row queue-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "pill on", children: [
        "\u6392\u961F\u4E2D \xB7 \u8FD8\u5269 ",
        queued.length,
        " \u7EC4"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", onClick: onClearQueue, children: "\u505C\u6B62\u6392\u961F" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "row queue-actions", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("button", { type: "button", onClick: onQueueAll, disabled: !entries.length, children: [
      "\u4F9D\u6B21\u8DD1\u5B8C\u8FD9 ",
      entries.length,
      " \u7EC4\uFF08\u7EA6 ",
      minutes,
      " \u5206\u949F\uFF09"
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "queue-live", role: "status", "aria-live": "polite", children: running ? `\u6B63\u5728\u8DD1 ${runningLabel ?? "\uFF08\u8BFB\u4E0D\u5230\uFF09"}\uFF1B\u8FD8\u5269 ${queued.length} \u7EC4\uFF0C\u7ED3\u675F\u540E\u81EA\u52A8\u5F00\u59CB\u4E0B\u4E00\u7EC4\u3002\u8BF7\u4FDD\u6301\u8FD9\u4E2A\u6807\u7B7E\u9875\u5F00\u7740\u3002` : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { className: "queue-list", children: entries.map((e) => {
      const mins = Math.max(1, Math.round(e.missing.length * secondsPerPanel / 60));
      const isQueued = queued.includes(e.runId);
      const isDone = done.includes(e.runId);
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
        "button",
        {
          type: "button",
          className: "queue-item",
          onClick: () => onOpen(e.runId),
          title: `\u5207\u5230${e.label}\uFF0C\u8FD8\u5DEE ${e.missing.join("\u3001")}`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "queue-name", children: e.label }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "queue-missing", children: [
              "\u7F3A ",
              e.missing.join("\u3001")
            ] }),
            isDone ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "pill on", children: "\u5DF2\u8DD1" }) : null,
            isQueued ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "pill wait", children: "\u6392\u961F\u4E2D" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "queue-eta", children: [
              "\u7EA6 ",
              mins,
              " \u5206"
            ] })
          ]
        }
      ) }, e.runId || "__base__");
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "muted queue-note", children: running ? "\u6392\u961F\u671F\u95F4\u8BF7\u4FDD\u6301\u8FD9\u4E2A\u6807\u7B7E\u9875\u5F00\u7740 \u2014\u2014 \u4F5C\u4E1A\u5728\u670D\u52A1\u7AEF\u8DD1\uFF0C\u4F46\u300C\u4E0B\u4E00\u7EC4\u4EC0\u4E48\u65F6\u5019\u5F00\u59CB\u300D\u7531\u8FD9\u4E2A\u9875\u9762\u9A71\u52A8\u3002" : "\u70B9\u4EFB\u4E00\u9879\u5207\u5230\u90A3\u4E00\u7EC4\uFF0C\u518D\u5728\u7EC4\u5185\u751F\u6210\u3002\u6392\u961F\u4F1A\u4F9D\u6B21\u66FF\u4F60\u505A\u8FD9\u4EF6\u4E8B\uFF0C\u4E0D\u4F1A\u6539\u52A8\u4EFB\u4F55\u7EC4\u7684\u98CE\u683C\u6BB5\u3002" })
  ] });
}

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

// packages/ui/src/comic/view-match.ts
function specDirOf(p) {
  return p.replace(/\\/g, "/").replace(/\/?comic\.json$/i, "").replace(/\/+$/, "").toLowerCase();
}
function sameView(jobSpecPath, viewDir) {
  if (!jobSpecPath || !viewDir) return false;
  return specDirOf(jobSpecPath) === specDirOf(viewDir);
}

// packages/ui/src/comic/comic-workspace.tsx
var import_jsx_runtime12 = require("react/jsx-runtime");
var PHASE_LABEL = {
  start: "\u5F00\u59CB",
  submitted: "\u5DF2\u63D0\u4EA4",
  done: "\u5B8C\u6210",
  skipped: "\u8DF3\u8FC7",
  failed: "\u5931\u8D25",
  log: "\u65E5\u5FD7"
};
function ComicWorkspace({ project }) {
  const [detail, setDetail] = (0, import_react8.useState)(null);
  const [draft, setDraft] = (0, import_react8.useState)(null);
  const [dirty, setDirty] = (0, import_react8.useState)(false);
  const [job, setJob] = (0, import_react8.useState)(null);
  const [drift, setDrift] = (0, import_react8.useState)(null);
  const [busy, setBusy] = (0, import_react8.useState)("");
  const [error, setError] = (0, import_react8.useState)("");
  const [notice, setNotice] = (0, import_react8.useState)("");
  const [selectedPanels, setSelectedPanels] = (0, import_react8.useState)([]);
  const [tab, setTabState] = (0, import_react8.useState)(() => {
    if (typeof window === "undefined") return "panels";
    const t2 = new URLSearchParams(window.location.search).get("tab");
    return t2 === "pages" || t2 === "contact" || t2 === "matrix" ? t2 : "panels";
  });
  function setTab(next) {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "panels") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }
  const [openPanel, setOpenPanel] = (0, import_react8.useState)(null);
  const [leftTab, setLeftTab] = (0, import_react8.useState)("group");
  const leftTabRefs = (0, import_react8.useRef)({});
  const [currentRun, setCurrentRun] = (0, import_react8.useState)(null);
  const [creatingRuns, setCreatingRuns] = (0, import_react8.useState)(false);
  const tabRefs = (0, import_react8.useRef)({});
  const pendingDeepLink = (0, import_react8.useRef)(null);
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
  const dirtyRef = (0, import_react8.useRef)(dirty);
  dirtyRef.current = dirty;
  const savingRef = (0, import_react8.useRef)(false);
  const currentRunRef = (0, import_react8.useRef)(currentRun);
  currentRunRef.current = currentRun;
  const jobRef = (0, import_react8.useRef)(null);
  jobRef.current = job;
  const jobId = job?.id;
  const jobStatus = job?.status;
  (0, import_react8.useEffect)(() => {
    const params = new URLSearchParams(window.location.search);
    const run2 = params.get("run");
    setCurrentRun(run2 && run2.trim() ? run2 : null);
    const panel = params.get("panel");
    if (panel && panel.trim()) {
      pendingDeepLink.current = panel.trim();
    }
  }, []);
  const runQuery = currentRun ? `?run=${encodeURIComponent(currentRun)}` : "";
  const loadDetail = (0, import_react8.useCallback)(async () => {
    const res = await fetch(api(`/comic/${encodeURIComponent(project)}/detail${runQuery}`), {
      cache: "no-store"
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "\u8BFB\u53D6\u9879\u76EE\u5931\u8D25");
    const next = data;
    setDetail(next);
    if (jobRef.current?.status !== "running") setJob(next.runningJob ?? null);
    return next;
  }, [project, runQuery]);
  (0, import_react8.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadDetail();
        if (cancelled) return;
        setDraft(structuredClone(next.spec));
        setDirty(false);
        setOpenPanel(pendingDeepLink.current);
        pendingDeepLink.current = null;
        setSelectedPanels([]);
        setDrift(null);
        setNotice("");
        setError("");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDetail]);
  (0, import_react8.useEffect)(() => {
    let stop = false;
    let timer;
    const pull = async () => {
      const cleanAtRequest = !dirtyRef.current && !savingRef.current;
      try {
        const next = await loadDetail();
        if (stop || !cleanAtRequest) return;
        if (dirtyRef.current || savingRef.current) return;
        if (next.spec) {
          setDraft(
            (prev) => prev && JSON.stringify(prev) === JSON.stringify(next.spec) ? prev : structuredClone(next.spec)
          );
        }
      } catch {
      }
      if (!stop) timer = setTimeout(pull, jobStatus === "running" ? 1500 : 5e3);
    };
    timer = setTimeout(pull, jobStatus === "running" ? 1500 : 5e3);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [loadDetail, jobStatus]);
  async function takeAction(action, panelId, takeId) {
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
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
        api(`/comic/${encodeURIComponent(project)}${runQuery ? `${runQuery}&` : "?"}clearFix=${encodeURIComponent(panelId)}`),
        { method: "PUT" }
      );
      if (!res.ok) throw new Error((await res.json()).error ?? "\u89E3\u9664\u9501\u5B9A\u5931\u8D25");
      setNotice(`\u5DF2\u89E3\u9664 ${panelId} \u5728 fixes.json \u91CC\u7684\u9501\u5B9A\uFF0C\u73B0\u5728\u6539\u8FD9\u4E00\u683C\u7684\u79CD\u5B50\u4F1A\u751F\u6548`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }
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
    setBusy("save");
    setError("");
    savingRef.current = true;
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: draft })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u4FDD\u5B58\u5931\u8D25");
      setDirty(false);
      setNotice(`\u5DF2\u4FDD\u5B58 ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}`);
      await loadDetail();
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
      const res = await fetch(api("/comic/jobs"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 带上 run，作业才会落在这一组自己的目录里
        body: JSON.stringify({ project, run: currentRun, action, ...extra })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `${action} \u5931\u8D25`);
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
    await fetch(api(`/comic/jobs/${job.id}`), { method: "DELETE" });
  }
  async function stopAll() {
    if (queue.length) setQueue([]);
    setQueueRunning(null);
    await cancel();
  }
  (0, import_react8.useEffect)(() => {
    if (!jobId || jobStatus !== "running") return;
    let stop = false;
    const source = new EventSource(api(`/comic/jobs/${jobId}/stream`));
    source.addEventListener("job", (event) => {
      const next = JSON.parse(event.data);
      if (!stop) setJob(next);
    });
    source.addEventListener("end", () => {
      source.close();
      if (!stop) void loadDetail();
    });
    source.onerror = () => {
      source.close();
      if (stop) return;
      void (async () => {
        const res = await fetch(api(`/comic/jobs/${jobId}`), { cache: "no-store" });
        if (res.ok) setJob((await res.json()).job);
      })();
    };
    return () => {
      stop = true;
      source.close();
    };
  }, [jobId, jobStatus, loadDetail]);
  function editPanel(panelId, patch) {
    setDraft((prev) => {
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
    });
    setDirty(true);
  }
  const panels = detail?.panels ?? [];
  const compiledById = (0, import_react8.useMemo)(
    () => new Map((detail?.compiled ?? []).map((c) => [c.id, c])),
    [detail?.compiled]
  );
  const draftPanel = draft?.panels.find((p) => p.id === openPanel) ?? null;
  const panelState = panels.find((p) => p.id === openPanel) ?? null;
  const running = jobStatus === "running";
  const generatedCount = panels.filter((p) => p.generated).length;
  const persona = detail?.options.persona;
  const jobInThisView = Boolean(job && detail && sameView(job.specPath, detail.view.dir));
  const panelRuntime = (0, import_react8.useMemo)(() => {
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
  const progress = (0, import_react8.useMemo)(() => {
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
  const [queue, setQueue] = (0, import_react8.useState)([]);
  const [queueDone, setQueueDone] = (0, import_react8.useState)([]);
  const [queueRunning, setQueueRunning] = (0, import_react8.useState)(null);
  const queueInitRef = (0, import_react8.useRef)(false);
  const kickedRef = (0, import_react8.useRef)(null);
  const [refFile, setRefFile] = (0, import_react8.useState)(null);
  const [refPreview, setRefPreview] = (0, import_react8.useState)("");
  const [refId, setRefId] = (0, import_react8.useState)("");
  const [refMsg, setRefMsg] = (0, import_react8.useState)("");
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
  (0, import_react8.useEffect)(() => {
    if (queueInitRef.current) return;
    queueInitRef.current = true;
    try {
      const raw = window.localStorage.getItem(`comic.queue.${project}`);
      if (raw) setQueue(JSON.parse(raw));
    } catch {
    }
  }, [project]);
  (0, import_react8.useEffect)(() => {
    if (!queueInitRef.current) return;
    try {
      window.localStorage.setItem(`comic.queue.${project}`, JSON.stringify(queue));
    } catch {
    }
  }, [queue, project]);
  (0, import_react8.useEffect)(() => {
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
  const queueEntries = (0, import_react8.useMemo)(() => {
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
  (0, import_react8.useEffect)(() => {
    const base2 = detail?.spec.title ?? project;
    if (jobStatus === "running" && progress.total > 0) {
      document.title = `\u23F3 ${progress.done}/${progress.total} \xB7 ${base2}`;
    } else {
      document.title = base2;
    }
  }, [jobStatus, progress.done, progress.total, detail?.spec.title, project]);
  (0, import_react8.useEffect)(() => {
    return () => {
      document.title = "Local_AI \u5DE5\u4F5C\u7AD9";
    };
  }, []);
  function openPanelAt(panelId) {
    setOpenPanel(panelId);
    const url = new URL(window.location.href);
    if (panelId) url.searchParams.set("panel", panelId);
    else url.searchParams.delete("panel");
    window.history.replaceState(null, "", url);
  }
  function switchView(run2) {
    if (run2 === currentRun) return;
    if (dirty && !window.confirm("\u5F53\u524D\u6709\u672A\u4FDD\u5B58\u7684\u7F16\u8F91\u3002\u5207\u6362\u5206\u7EC4\u4F1A\u4E22\u5F03\u5B83\u4EEC\uFF0C\u7EE7\u7EED\uFF1F")) return;
    const url = new URL(window.location.href);
    if (run2) url.searchParams.set("run", run2);
    else url.searchParams.delete("run");
    url.searchParams.delete("panel");
    window.history.pushState(null, "", url);
    setDirty(false);
    dirtyRef.current = false;
    setOpenPanel(null);
    setCurrentRun(run2);
  }
  (0, import_react8.useEffect)(() => {
    const onPop = () => {
      const run2 = new URLSearchParams(window.location.search).get("run");
      if (dirtyRef.current && !window.confirm("\u5F53\u524D\u6709\u672A\u4FDD\u5B58\u7684\u7F16\u8F91\u3002\u540E\u9000\u4F1A\u4E22\u5F03\u5B83\u4EEC\uFF0C\u7EE7\u7EED\uFF1F")) {
        const back = new URL(window.location.href);
        const wanted = new URLSearchParams(window.location.search).get("run");
        if (currentRunRef.current) back.searchParams.set("run", currentRunRef.current);
        else back.searchParams.delete("run");
        if (wanted !== currentRunRef.current) window.history.pushState(null, "", back);
        return;
      }
      setDirty(false);
      dirtyRef.current = false;
      setCurrentRun(run2 && run2.trim() ? run2 : null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  (0, import_react8.useEffect)(() => {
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
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}${runQuery}`), {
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
  const [confirmDeleteRun, setConfirmDeleteRun] = (0, import_react8.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "comic-shell", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { className: "comic-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("h1", { children: [
          detail?.spec.title ?? project,
          currentRun ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill wait spaced", children: "\u53D8\u4F53\u7EC4" }) : null
        ] }),
        detail ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
          project,
          currentRun ? ` / ${currentRun}` : "\uFF08\u57FA\u51C6\uFF09",
          " \xB7 \u89D2\u8272 ",
          detail.spec.character_tag,
          " \xB7 \u98CE\u683C",
          " ",
          detail.spec.style_tag,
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
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: project })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Link, { href: "/comic", children: "\u2190 \u6F2B\u753B\u5217\u8868" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Link, { href: "/", children: "\u9996\u9875" })
      ] })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "error", role: "alert", children: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", role: "status", "aria-live": "polite", children: notice }) : null,
    !detail || !draft ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("section", { className: "comic-main", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: error ? error : "\u8BFB\u53D6\u9879\u76EE\u2026" }) }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ws-left", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "tabs left-tabs", role: "tablist", "aria-label": "\u5DE6\u680F\u5206\u533A", onKeyDown: onLeftTabKeyDown, children: LEFT_TABS.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            id: "lefttab-" + t2.key,
            "aria-selected": leftTab === t2.key,
            "aria-controls": "leftpanel-" + t2.key,
            tabIndex: leftTab === t2.key ? 0 : -1,
            className: leftTab === t2.key ? "active" : "",
            onClick: () => setLeftTab(t2.key),
            ref: (el) => {
              leftTabRefs.current[t2.key] = el;
            },
            children: [
              t2.label,
              t2.key === "lora" && (draft.loras?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "lora-tabcount", children: draft.loras.length }) : null
            ]
          },
          t2.key
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body left-tabbody",
            role: "tabpanel",
            id: "leftpanel-group",
            "aria-labelledby": "lefttab-group",
            hidden: leftTab !== "group",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "view-block", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "row between baseline", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u98CE\u683C\u5206\u7EC4" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { onClick: () => setCreatingRuns((v) => !v), children: creatingRuns ? "\u6536\u8D77" : "\uFF0B \u6309\u98CE\u683C\u5EFA\u7EC4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "muted", children: [
                    "\u5171 ",
                    detail.runs.length,
                    " \u7EC4 \xB7 \u5404\u7EC4\u56FE/\u6210\u54C1/\u5BFC\u51FA\u4E92\u76F8\u9694\u79BB"
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                ViewSwitcher,
                {
                  views: detail.runs,
                  base: baseStats,
                  baseCover: detail.baseCover ?? null,
                  current: currentRun,
                  onSelect: switchView
                }
              ),
              creatingRuns ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                CreateRunsForm,
                {
                  project,
                  styles: detail.options.styles,
                  onCreated: (ids) => void afterCreateRuns(ids),
                  onClose: () => setCreatingRuns(false)
                }
              ) : null,
              currentRun ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "row", children: confirmDeleteRun ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
                  "button",
                  {
                    className: "danger",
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
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { disabled: Boolean(busy), onClick: () => setConfirmDeleteRun(false), children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: "\u8FD9\u4E00\u7EC4\u7684\u5206\u683C\u56FE\u3001\u6210\u54C1\u9875\u3001\u5BFC\u51FA\u4F1A\u4E00\u8D77\u5220\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "button",
                  {
                    className: "danger",
                    disabled: Boolean(busy),
                    onClick: () => setConfirmDeleteRun(true),
                    children: "\u5220\u9664\u8FD9\u4E00\u7EC4"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: "\u6574\u7EC4\u5220\u6389\uFF1A\u5B83\u7684\u5206\u683C\u56FE\u3001\u6210\u54C1\u9875\u3001\u5BFC\u51FA\u90FD\u4F1A\u4E00\u8D77\u5220\u9664\u3002" })
              ] }) }) : null
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
          "div",
          {
            className: "tab-body left-tabbody",
            role: "tabpanel",
            id: "leftpanel-settings",
            "aria-labelledby": "lefttab-settings",
            hidden: leftTab !== "settings",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card settings-block", id: "block-settings", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u9879\u76EE\u8BBE\u5B9A" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "muted", children: [
                    "\u6539\u89D2\u8272/\u98CE\u683C\u4F1A\u6539\u53D8",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u8FD8\u6CA1\u51FA\u56FE" }),
                    "\u7684\u683C\u7684\u63D0\u793A\u8BCD\uFF1B\u5DF2\u7ECF\u51FA\u597D\u7684\u56FE\u4E0D\u4F1A\u81EA\u52A8\u91CD\u753B"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { id: "block-settings-body", className: "block-body", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "two", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u6807\u9898\uFF08\u53EA\u5F71\u54CD\u754C\u9762\u663E\u793A\uFF09",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u8D1F\u5411 tag\uFF08\u8BCD\u5E93\u9884\u8BBE\uFF1B\u5168\u7BC7\u8D1F\u5411\u6846\u7559\u7A7A\u65F6\u751F\u6548\uFF09",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                        "select",
                        {
                          value: draft.negative_tag,
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, negative_tag: e.target.value } : prev);
                            setDirty(true);
                          },
                          children: detail.options.negatives.map((n) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { children: n }, n))
                        }
                      )
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "two", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u89D2\u8272 tag",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                        "select",
                        {
                          value: draft.character_tag,
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, character_tag: e.target.value } : prev);
                            setDirty(true);
                          },
                          children: detail.options.characters.map((c) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { children: c }, c))
                        }
                      )
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u98CE\u683C tag",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                        "select",
                        {
                          value: draft.style_tag,
                          onChange: (e) => {
                            setDraft((prev) => prev ? { ...prev, style_tag: e.target.value } : prev);
                            setDirty(true);
                          },
                          children: detail.options.styles.map((s) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { children: s }, s))
                        }
                      )
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted style-string", children: [
                    "\u5F53\u524D\u98CE\u683C\u4E32\uFF08",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u7F16\u8F91\u6001" }),
                    "\uFF0C\u5207\u6362\u5373\u53D8\uFF09\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: detail.options.styleStrings[draft.style_tag] ?? "\uFF08\u8FD9\u4E2A\u8BCD\u5E93\u91CC\u6CA1\u6709\uFF09" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                    "\u6CE8\u610F\uFF1A\u8FD9\u91CC\u53EA\u662F\u9884\u89C8\u3002\u771F\u6B63\u7684\u63D0\u793A\u8BCD\u8981",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u4FDD\u5B58\u4E4B\u540E" }),
                    "\u624D\u4F1A\u66F4\u65B0\uFF0C \u5DF2\u51FA\u56FE\u7684\u683C\u4E5F\u4E0D\u4F1A\u81EA\u52A8\u91CD\u753B\u3002"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "two", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u751F\u6210\u65B9\u5F0F",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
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
                            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "t2i", children: "\u6587\u751F\u56FE\uFF08\u9ED8\u8BA4\uFF09" }),
                            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "img2img", children: "\u56FE\u751F\u56FE\uFF08\u53C2\u8003\u5DF2\u6709\u56FE\u91CD\u753B\uFF09" })
                          ]
                        }
                      )
                    ] }),
                    (draft.generation?.mode ?? "t2i") === "img2img" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                      "\u6539\u52A8\u5E45\u5EA6 denoise",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "row denoise-row", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: (draft.generation?.denoise ?? 0.55).toFixed(2) })
                      ] })
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: "\u9010\u683C\u51FA\u56FE\uFF0C\u9760\u79CD\u5B50\u4E0E\u63D0\u793A\u8BCD\u63A7\u5236\u3002\u8981\u300C\u4EE5\u67D0\u5F20\u56FE\u4E3A\u57FA\u7840\u91CD\u753B\u300D\u518D\u5207\u5230\u56FE\u751F\u56FE\u3002" })
                  ] }),
                  (draft.generation?.mode ?? "t2i") === "img2img" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u4F4E" }),
                    "\uFF08\u7EA6 0.3\uFF09\uFF1D \u57FA\u672C\u4FDD\u7559\u539F\u56FE\uFF0C\u4F1A\u8FDE\u7455\u75B5\u4E00\u8D77\u7EE7\u627F\uFF1B",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u9AD8" }),
                    "\uFF08\u7EA6 0.8\uFF09\uFF1D \u8D8B\u8FD1\u6587\u751F\u56FE\uFF0C\u53C2\u8003\u7684\u4F5C\u7528\u63A5\u8FD1\u6D88\u5931\u3002 \u53C2\u8003\u56FE\u9ED8\u8BA4\u53D6",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u8FD9\u4E00\u683C\u81EA\u5DF1\u5DF2\u6709\u7684\u56FE" }),
                    "\uFF08\u7B49\u4E8E\u300C\u628A\u8FD9\u5F20\u91CD\u753B\u4E00\u904D\u300D\uFF09\uFF1B \u60F3\u8BA9\u67D0\u683C\u951A\u5B9A\u53E6\u4E00\u683C\uFF08\u4F8B\u5982 p02 \u53C2\u8003 p01 \u4FDD\u6301\u8FDE\u8D2F\uFF09\uFF0C\u5728\u8BE5\u683C\u8BE6\u60C5\u91CC\u6307\u5B9A\u3002 \u8FD8\u6CA1\u6709\u56FE\u7684\u683C\u5FC5\u987B\u5148\u51FA\u4E00\u6B21\u56FE\uFF0C\u5426\u5219\u56FE\u751F\u56FE\u65E0\u5904\u53EF\u4F9D\u3002"
                  ] }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("fieldset", { className: "ref-box", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("legend", { children: "\u89D2\u8272\u8BBE\u5B9A\u56FE\uFF08\u53EF\u590D\u7528\u53C2\u8003\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                      "\u628A\u5916\u90E8\u56FE\u7247\uFF08\u7ACB\u7ED8\u3001\u8BBE\u5B9A\u56FE\u3001\u624B\u7ED8\u8349\u56FE\uFF09\u767B\u8BB0\u8FDB\u9879\u76EE\uFF0C\u5C31\u80FD\u5728",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u56FE\u751F\u56FE" }),
                      "\u91CC\u5F53\u53C2\u8003 \u2014\u2014 \u5305\u62EC",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u7B2C\u4E00\u683C" }),
                      "\uFF0C \u4EE5\u53CA\u5168\u7BC7\u951A\u5B9A\u540C\u4E00\u5F20\u8138\u3002"
                    ] }),
                    (draft.references ?? []).length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("ul", { className: "ref-list", children: (draft.references ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("li", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("code", { children: [
                        "ref:",
                        r.id
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: r.label || r.id }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: r.file }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: Boolean(busy),
                          onClick: () => void removeReference(r.id),
                          title: `\u4ECE\u9879\u76EE\u91CC\u79FB\u9664\u8BBE\u5B9A\u56FE ${r.id}\uFF08\u9879\u76EE\u5185\u7684\u90A3\u4EFD\u56FE\u7247\u4E5F\u5220\u6389\uFF09`,
                          children: "\u79FB\u9664"
                        }
                      )
                    ] }, r.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u767B\u8BB0\u8BBE\u5B9A\u56FE\u3002" }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "two", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                        "\u9009\u62E9\u56FE\u7247",
                        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                          "input",
                          {
                            type: "file",
                            accept: "image/png,image/jpeg,image/webp",
                            onChange: (e) => pickRefFile(e.target.files?.[0] ?? null)
                          }
                        )
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                        "\u5F15\u7528\u540D",
                        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                    refFile && refPreview ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ref-picked", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { src: refPreview, alt: `\u5F85\u767B\u8BB0\u7684\u8BBE\u5B9A\u56FE ${refFile.name}` }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "muted", children: [
                        refFile.name,
                        " \xB7 ",
                        (refFile.size / 1024).toFixed(0),
                        " KB"
                      ] })
                    ] }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "row", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: Boolean(busy) || !refFile,
                          onClick: () => void addReference(),
                          children: "\u767B\u8BB0\u8FD9\u5F20\u8BBE\u5B9A\u56FE"
                        }
                      ),
                      refMsg ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: refMsg }) : null
                    ] })
                  ] }),
                  draft.style_tag === "comic_page" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "warn-line", children: [
                    "\u6CE8\u610F\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "comic_page" }),
                    " \u662F\u300C\u8BA9\u6A21\u578B\u753B\u4E00\u6574\u9875\u56DB\u683C\u300D\u7684\u98CE\u683C\uFF0C\u4E0E\u672C\u6D41\u7A0B \u300C\u4E00\u683C\u4E00\u56FE + \u7A0B\u5E8F\u62FC\u9875\u300D\u76F8\u51B2 \u2014\u2014 \u6A21\u578B\u4F1A\u81EA\u5DF1\u6392\u7248\uFF0C\u683C\u6570\u6BCF\u6B21\u90FD\u4E0D\u4E00\u6837\u3002\u5EFA\u8BAE\u6539\u7528",
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "comic_panel" }),
                    "\u3002"
                  ] }) : null
                ] })
              ] }),
              needsSeedCleanup ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u8FD9\u4E2A\u9879\u76EE\u5E26\u7740\u65E7\u7248\u9057\u7559" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill wait", children: "\u5EFA\u8BAE\u6E05\u7406" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                  "\u65E7\u7248\u65B0\u5EFA\u9879\u76EE\u65F6\u4F1A\u628A\u5168\u7BC7\u79CD\u5B50\u6284\u8FDB\u6BCF\u4E00\u683C\uFF08",
                  seedCleanupPanels.join("\u3001"),
                  "\uFF09\uFF0C \u5BFC\u81F4\u300C\u7559\u7A7A = \u7EE7\u627F\u5168\u7BC7\u300D\u5931\u6548\uFF1A\u6539\u5168\u7BC7\u79CD\u5B50\u5E26\u4E0D\u52A8\u5B83\u4EEC\uFF0C\u800C\u4E14\u540C\u79CD\u5B50 + \u540C\u63D0\u793A\u8BCD\u4F1A\u51FA\u4E00\u6837\u7684\u56FE\u3002 \u6E05\u7406\u540E\u8FD9\u4E9B\u683C\u6539\u4E3A\u7EE7\u627F\u5168\u7BC7\u79CD\u5B50\uFF1B\u8981\u8BA9\u6BCF\u683C\u62FF\u5230\u4E0D\u540C\u79CD\u5B50\uFF0C\u7528\u64CD\u4F5C\u533A\u7684\u300C\u91CD\u8DD1 / \u6362\u79CD\u5B50\u300D\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { className: "primary", disabled: Boolean(busy), onClick: () => void cleanupSeeds(), children: "\u6E05\u7406\u5404\u683C\u91CD\u590D\u7684\u79CD\u5B50" })
              ] }) : null
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body left-tabbody",
            role: "tabpanel",
            id: "leftpanel-lora",
            "aria-labelledby": "lefttab-lora",
            hidden: leftTab !== "lora",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card settings-block", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "LoRA" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: "\u53EF\u540C\u65F6\u52FE\u591A\u6761\uFF0C\u6309\u52FE\u9009\u987A\u5E8F\u53E0\u52A0\u3002\u4FDD\u5B58\u540E\u624D\u4F1A\u8FDB\u4E0B\u4E00\u6B21\u51FA\u56FE" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "block-body", children: [
                (draft.loras?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                  "\u5F53\u524D ",
                  draft.loras.length,
                  " \u6761\uFF1A",
                  draft.loras.map((l) => {
                    const label = detail.options.lora.available.find((o) => o.name === l.name)?.label || l.name;
                    return `${label} ${l.strength_model.toFixed(2)}`;
                  }).join("\u3001")
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: "\u5F53\u524D\u6CA1\u6709\u6302\u4EFB\u4F55 LoRA\uFF0C\u51FA\u56FE\u53EA\u7528\u5E95\u6A21\u548C\u63D0\u793A\u8BCD\u3002" }),
                detail.options.lora.available.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                  "\u8BCD\u5E93\u91CC\u8FD8\u6CA1\u6709\u58F0\u660E\u53EF\u9009\u7684 LoRA\u3002\u628A ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: ".safetensors" }),
                  " \u653E\u8FDB",
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "models/comfyui/loras/" }),
                  " \u540E\uFF0C\u5728",
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "scripts/comic/loras.json" }),
                  " \u91CC\u767B\u8BB0\u6587\u4EF6\u540D\u5373\u53EF\u51FA\u73B0\u5728\u8FD9\u91CC\u3002"
                ] }) : ["style", "character", "other"].map((kind) => {
                  const title = kind === "style" ? "\u753B\u98CE" : kind === "character" ? "\u89D2\u8272" : "\u5176\u4ED6";
                  const items = detail.options.lora.available.filter(
                    (opt) => kind === "other" ? opt.kind !== "style" && opt.kind !== "character" : opt.kind === kind
                  );
                  if (items.length === 0) return null;
                  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "lora-group", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: title }),
                    items.map((opt) => {
                      const on = (draft.loras ?? []).find((l) => l.name === opt.name);
                      return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "lora-row", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "lora-on", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                            "input",
                            {
                              type: "checkbox",
                              checked: Boolean(on),
                              onChange: (e) => {
                                const cur = draft.loras ?? [];
                                const next = e.target.checked ? [...cur, { name: opt.name, strength_model: 0.8, strength_clip: 0.8 }] : cur.filter((l) => l.name !== opt.name);
                                setDraft((prev) => prev ? { ...prev, loras: next } : prev);
                                setDirty(true);
                              }
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: opt.label || opt.name })
                        ] }),
                        on ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "row lora-strength", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                            "input",
                            {
                              type: "range",
                              min: 0,
                              max: 1.2,
                              step: 0.05,
                              "aria-label": `${opt.label || opt.name} \u5F3A\u5EA6`,
                              value: on.strength_model,
                              onChange: (e) => {
                                const v = Number(e.target.value);
                                const cur = draft.loras ?? [];
                                setDraft(
                                  (prev) => prev ? {
                                    ...prev,
                                    loras: cur.map(
                                      (l) => l.name === opt.name ? { ...l, strength_model: v, strength_clip: v } : l
                                    )
                                  } : prev
                                );
                                setDirty(true);
                              }
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: on.strength_model.toFixed(2) })
                        ] }) : null,
                        opt.trigger ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "muted lora-trigger", children: [
                          "\u89E6\u53D1\u8BCD ",
                          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: opt.trigger }),
                          "\uFF08\u81EA\u52A8\u52A0\u8FDB\u4EBA\u8BBE\u6BB5\u6700\u524D\u9762\uFF09"
                        ] }) : null,
                        opt.note ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted lora-note", children: opt.note }) : null
                      ] }, opt.name);
                    })
                  ] }, kind);
                }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                  "\u9010\u683C\u53EA\u6709",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u5F3A\u5EA6\u7F29\u653E" }),
                  "\uFF0C\u4E0D\u80FD\u9010\u683C\u6362 LoRA\u3002\u5355\u683C\u7F29\u653E\u5728\u8BE5\u683C\u8BE6\u60C5\u91CC\u3002"
                ] })
              ] })
            ] })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body left-tabbody",
            role: "tabpanel",
            id: "leftpanel-persona",
            "aria-labelledby": "lefttab-persona",
            hidden: leftTab !== "persona",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card prompt-block", id: "block-persona", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u4EBA\u8BBE\u63D0\u793A\u8BCD\uFF08\u5168\u7BC7\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", children: "\u6BCF\u4E00\u683C\u90FD\u4F1A\u628A\u5B83\u62FC\u5728\u6700\u524D\u9762\uFF0C\u540E\u9762\u624D\u63A5\u8FD9\u4E00\u683C\u7684\u5267\u60C5\u6BB5\u548C\u98CE\u683C\u6BB5" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { id: "block-persona-body", className: "block-body", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
                  "\u62FC\u88C5\u89C4\u5219\uFF1A",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "\u4EBA\u8BBE\u6BB5 + \u5267\u60C5\u6BB5 + \u98CE\u683C\u6BB5" }),
                  "\u3002\u4EBA\u8BBE\u6BB5\u5C31\u662F\u4E0B\u9762\u8FD9\u4E2A\u6846\uFF0C \u5267\u60C5\u6BB5\u5728\u6BCF\u683C\u7684\u300C\u753B\u9762/\u5267\u60C5\u300D\u91CC\u6539 \u2014\u2014 ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u51FA\u56FE\u7684\u5DEE\u5F02\u5168\u90E8\u6765\u81EA\u5267\u60C5\u6BB5" }),
                  "\u3002 \u9ED8\u8BA4\u4EBA\u8BBE\u53D6\u81EA ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "promptlib.json" }),
                  " \u7684 ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "_persona" }),
                  "\uFF08\u5373 ComfyUI ",
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("code", { children: "\u57FA\u672C\u56FE\u7247\u751F\u6210.json" }),
                  " \u4E24\u4E2A CLIPTextEncode \u8282\u70B9\u7684\u5185\u5BB9\uFF09\u3002"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                  "\u5168\u7BC7\u4EBA\u8BBE\u6BB5",
                  " ",
                  positiveOverridden ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill wait", children: "\u5DF2\u8986\u76D6\u9ED8\u8BA4" }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill off", children: "\u7528\u8BCD\u5E93\u9ED8\u8BA4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
                  "\u5168\u7BC7\u8D1F\u5411\u63D0\u793A\u8BCD",
                  " ",
                  negativeOverridden ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill wait", children: "\u5DF2\u8986\u76D6\u9ED8\u8BA4" }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill off", children: "\u7528\u8BCD\u5E93\u9ED8\u8BA4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body left-tabbody",
            role: "tabpanel",
            id: "leftpanel-actions",
            "aria-labelledby": "lefttab-actions",
            hidden: leftTab !== "actions",
            children: detail && draft ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              ComicActions,
              {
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
            ) : null
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "comic-main ws-right", children: [
        jobInThisView && job && (jobStatus === "running" || progress.total > 0) ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          ProgressStrip,
          {
            job,
            progress,
            onCancel: () => void stopAll()
          }
        ) : null,
        job && !jobInThisView && jobStatus === "running" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "validate-panel", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "vp-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "pill wait", children: "\u522B\u5904\u6709\u4F5C\u4E1A\u5728\u8DD1" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "muted", children: [
            job.project,
            " \u6B63\u5728\u8DD1\u300C",
            job.action,
            "\u300D\uFF0C\u6240\u4EE5\u8FD9\u4E00\u7EC4\u6682\u65F6\u4E0D\u80FD\u63D0\u4EA4\u65B0\u4F5C\u4E1A\u3002"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "button",
            {
              className: "vp-jump",
              onClick: () => void stopAll(),
              title: "\u505C\u6389\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1B\u6392\u961F\u7684\u7EC4\u4E5F\u4E0D\u4F1A\u518D\u81EA\u52A8\u5F00\u59CB",
              children: "\u505C\u6B62"
            }
          )
        ] }) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          ValidationPanel,
          {
            report: detail.validation,
            onJump: (id) => {
              setTab("panels");
              setOpenPanel(id);
            }
          }
        ),
        job ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(JobPanel, { job }) : null,
        drift ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(DriftPanel, { report: drift }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "tabs", role: "tablist", "aria-label": "\u6F2B\u753B\u5DE5\u4F5C\u53F0\u89C6\u56FE", onKeyDown: onTabKeyDown, children: TABS.map((t2) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            id: `tab-${t2.key}`,
            "aria-selected": tab === t2.key,
            "aria-controls": `tabpanel-${t2.key}`,
            tabIndex: tab === t2.key ? 0 : -1,
            className: tab === t2.key ? "active" : "",
            onClick: () => setTab(t2.key),
            ref: (el) => {
              tabRefs.current[t2.key] = el;
            },
            children: [
              t2.label,
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "muted", "aria-hidden": "true", children: t2.count }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "sr-only", children: t2.srCount })
            ]
          },
          t2.key
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body",
            role: "tabpanel",
            id: "tabpanel-panels",
            "aria-labelledby": "tab-panels",
            hidden: tab !== "panels",
            children: draftPanel && panelState ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
            ) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body",
            role: "tabpanel",
            id: "tabpanel-pages",
            "aria-labelledby": "tab-pages",
            hidden: tab !== "pages",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              PagesTab,
              {
                pages: detail.pages,
                project,
                run: currentRun,
                pagesStale: pagesStaleNow,
                staleReason: detail.pagesStaleReason ?? null
              }
            )
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body",
            role: "tabpanel",
            id: "tabpanel-contact",
            "aria-labelledby": "tab-contact",
            hidden: tab !== "contact",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(ContactTab, { thumb: detail.contactSheetThumb, full: detail.contactSheet })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "div",
          {
            className: "tab-body",
            role: "tabpanel",
            id: "tabpanel-matrix",
            "aria-labelledby": "tab-matrix",
            hidden: tab !== "matrix",
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("strong", { children: [
        "\u4F5C\u4E1A ",
        job.action,
        " \xB7 ",
        job.project
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: job.status === "running" ? "pill wait" : job.status === "succeeded" ? "pill on" : "pill bad", children: job.status === "running" ? `\u8FDB\u884C\u4E2D ${job.progress.done}/${job.progress.total || "?"}` : job.status === "succeeded" ? "\u5B8C\u6210" : job.status === "cancelled" ? "\u5DF2\u53D6\u6D88" : "\u5931\u8D25" })
    ] }),
    job.error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "error", children: job.error }) : null,
    job.result ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
      job.result.generated != null ? `\u65B0\u751F\u6210 ${job.result.generated} \u683C \xB7 \u5931\u8D25 ${job.result.failed ?? 0} \u683C \xB7 ` : "",
      job.result.pages != null ? `${job.result.pages} \u9875 \xB7 ` : "",
      job.result.seconds != null ? `${job.result.seconds}s` : ""
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("pre", { className: "log", children: tail.map((e) => {
      const head = e.panelId ? `[${e.index}/${e.total}] ${e.panelId}` : "";
      const phase = PHASE_LABEL[e.phase] ?? e.phase;
      return `${head} ${phase}${e.seconds != null ? ` ${e.seconds}s` : ""} ${e.message ?? e.error ?? ""}`.trim();
    }).join("\n") })
  ] });
}
function DriftPanel({ report }) {
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("strong", { children: "\u914D\u8272\u6F02\u79FB" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: report.verdict === "\u4E00\u81F4" ? "pill on" : report.verdict === "\u6709\u6F02\u79FB" ? "pill bad" : "pill off", children: report.verdict })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { className: "muted", children: [
      "\u7EA2\u68D5\u53D1\u50CF\u7D20\u7684\u8272\u76F8\u5706\u7EDF\u8BA1\uFF0C\u53EA\u5728\u53D1\u50CF\u7D20\u5360\u6BD4\u591F\u9AD8\u7684\u683C\u4E4B\u95F4\u6BD4\u8F83\u3002\u5224\u636E\uFF1A\u5706\u6807\u51C6\u5DEE \u2264 ",
      report.thresholdDeg,
      "\xB0 \u4E3A\u4E00\u81F4\u3002",
      report.hairHueCircularSd != null ? ` \u672C\u6B21 ${report.hairHueCircularSd}\xB0\uFF0C\u96C6\u4E2D\u5EA6 R=${report.concentration}\u3002` : "",
      report.distinctSeeds > 1 ? ` \u7528\u4E86 ${report.distinctSeeds} \u4E2A\u79CD\u5B50\uFF0C\u72EC\u7ACB\u79CD\u5B50\u7684\u683C\u6700\u53EF\u80FD\u6F02\u3002` : ""
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("table", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: "\u683C" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: "\u79CD\u5B50" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: "\u53D1\u50CF\u7D20%" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: "\u8272\u76F8" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("th", { children: "\u96C6\u4E2D\u5EA6" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("tbody", { children: report.panels.map((p) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("tr", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("td", { children: p.panel }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("td", { className: "muted", children: p.seed }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("td", { children: p.hairPct.toFixed(2) }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("td", { children: p.hue == null ? "\u2014" : `${p.hue}\xB0` }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("td", { children: p.concentration })
      ] }, p.panel)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "muted", children: "\u8272\u76F8\u7D27\u53EA\u8BF4\u660E\u914D\u8272\u4E00\u81F4\uFF1B\u53D1\u578B\u7ED3\u6784\u3001\u8138\u578B\u3001\u6BD4\u4F8B\u4E0D\u5728\u6307\u6807\u5185\uFF0C\u90A3\u90E8\u5206\u9760\u4EBA\u773C\u770B\u8054\u7EDC\u8868\u3002" })
  ] });
}

// packages/ui/src/comic/comic-new-project.tsx
var import_react9 = require("react");
var import_jsx_runtime13 = require("react/jsx-runtime");
function NewComicProject() {
  const { navigate } = useShell();
  const [open, setOpen] = (0, import_react9.useState)(false);
  const [options, setOptions] = (0, import_react9.useState)(null);
  const [busy, setBusy] = (0, import_react9.useState)(false);
  const [error, setError] = (0, import_react9.useState)("");
  const [name, setName] = (0, import_react9.useState)("");
  const [title, setTitle] = (0, import_react9.useState)("");
  const [character, setCharacter] = (0, import_react9.useState)("");
  const [style, setStyle] = (0, import_react9.useState)("");
  const [negative, setNegative] = (0, import_react9.useState)("");
  const [panels, setPanels] = (0, import_react9.useState)(8);
  const [seed, setSeed] = (0, import_react9.useState)("20260214");
  (0, import_react9.useEffect)(() => {
    if (!open || options) return;
    void (async () => {
      try {
        const res = await fetch(api("/comic"), { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "\u8BFB\u4E0D\u5230\u89D2\u8272/\u753B\u98CE\u5217\u8868");
        const o = data.options;
        setOptions(o);
        setCharacter(o.characters[0] ?? "");
        setStyle(o.styles[0] ?? "");
        setNegative(o.negatives.includes("panel") ? "panel" : o.negatives[0] ?? "");
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [open, options]);
  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/comic"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name,
          title,
          characterTag: character,
          styleTag: style,
          negativeTag: negative,
          panelCount: panels,
          seed
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u65B0\u5EFA\u5931\u8D25");
      navigate(`/comic/${encodeURIComponent(data.project.name)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  if (!open) {
    return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { className: "primary", onClick: () => setOpen(true), children: "\uFF0B \u65B0\u5EFA\u6F2B\u753B\u9879\u76EE" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "card create-form create-form-inline", children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("strong", { children: "\u65B0\u5EFA\u6F2B\u753B\u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { onClick: () => setOpen(false), children: "\u6536\u8D77" })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "error", children: error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "two", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
        "\u9879\u76EE\u540D\uFF08= \u76EE\u5F55\u540D\uFF0C\u5EFA\u597D\u4E0D\u80FD\u6539\uFF09",
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { value: name, onChange: (e) => setName(e.target.value), placeholder: "my_comic" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
        "\u6807\u9898",
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "\u7559\u7A7A\u5C31\u7528\u9879\u76EE\u540D" })
      ] })
    ] }),
    options ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "two", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
          "\u89D2\u8272",
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("select", { value: character, onChange: (e) => setCharacter(e.target.value), children: options.characters.map((c) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("option", { children: c }, c)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
          "\u753B\u98CE",
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("select", { value: style, onChange: (e) => setStyle(e.target.value), children: options.styles.map((s) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("option", { children: s }, s)) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "two", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
          "\u8D1F\u5411",
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("select", { value: negative, onChange: (e) => setNegative(e.target.value), children: options.negatives.map((n) => /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("option", { children: n }, n)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
          "\u603B\u683C\u6570\uFF08\u4E24\u683C\u4E00\u9875\uFF09",
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            "input",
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
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "muted", children: "\u6B63\u5728\u8BFB\u53D6\u89D2\u8272/\u753B\u98CE\u5217\u8868\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("label", { children: [
      "\u79CD\u5B50\uFF08\u5168\u7BC7\u7EDF\u4E00\uFF09",
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("input", { value: seed, onChange: (e) => setSeed(e.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "muted", children: "\u5EFA\u597D\u540E\u6BCF\u683C\u662F\u7A7A\u7684\uFF0C\u5199\u4E86\u753B\u9762\u63CF\u8FF0\u624D\u80FD\u51FA\u56FE\uFF08\u6821\u9A8C\u4F1A\u628A\u7A7A\u683C\u6321\u4E0B\u6765\uFF0C\u907F\u514D\u62FF\u5360\u4F4D\u6587\u5B57\u767D\u70E7 GPU\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "row", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { className: "primary", disabled: busy || !name.trim() || !options, onClick: () => void create(), children: busy ? "\u5EFA\u7ACB\u4E2D\u2026" : "\u5EFA\u7ACB\u5E76\u8FDB\u5165" }) })
  ] });
}

// packages/ui/src/comic/comic-index.tsx
var import_react10 = require("react");
var import_jsx_runtime14 = require("react/jsx-runtime");
function ComicIndex() {
  const [projects, setProjects] = (0, import_react10.useState)(null);
  const [error, setError] = (0, import_react10.useState)("");
  (0, import_react10.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/comic"), { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (!cancelled) setProjects(data.projects ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "px-7 pt-5 pb-10", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h1", { children: "\u6F2B\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Link, { href: "/", children: "\u2190 \u670D\u52A1\u53F0" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "lead", children: "\u4E00\u90E8\u6F2B\u753B = \u4E00\u4E2A\u9879\u76EE\u76EE\u5F55\u3002\u70B9\u8FDB\u53BB\u7F16\u8F91\u5206\u683C\u3001\u51FA\u56FE\u3001\u62FC\u9875\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "stack", style: { marginBottom: 14 }, children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(NewComicProject, {}) }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "error", children: [
      "\u8BFB\u4E0D\u5230\u9879\u76EE\u5217\u8868\uFF1A",
      error
    ] }) : null,
    projects == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "muted", children: "\u8BFB\u53D6\u9879\u76EE\u2026" }) : null,
    projects?.length ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "grid proj-grid", children: projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Link, { className: "card proj-card", href: `/comic/${encodeURIComponent(project.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("strong", { children: project.title }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: project.generated === project.panelCount && project.panelCount > 0 ? "pill on" : "pill off", children: [
          project.generated,
          "/",
          project.panelCount,
          " \u683C"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "muted proj-meta", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("code", { children: project.name }) }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "muted proj-meta", children: [
        "\u89D2\u8272 ",
        project.characterTag,
        " \xB7 \u98CE\u683C ",
        project.styleTag
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "proj-bar", title: `\u5DF2\u51FA\u56FE ${project.generated}/${project.panelCount} \u683C`, children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { style: { width: `${project.panelCount ? project.generated / project.panelCount * 100 : 0}%` } }) }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "muted proj-meta", children: [
        "\u6210\u54C1 ",
        project.composed,
        "/",
        project.pageCount,
        " \u9875 \xB7 \u6539\u52A8 ",
        new Date(project.updatedAt).toLocaleString()
      ] })
    ] }, project.name)) }) : projects ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u6F2B\u753B\u9879\u76EE\uFF0C\u70B9\u4E0A\u9762\u7684\u300C\u65B0\u5EFA\u6F2B\u753B\u9879\u76EE\u300D\u3002" }) : null
  ] });
}

// packages/ui/src/comic/comic-models.tsx
var import_react11 = require("react");
var import_jsx_runtime15 = require("react/jsx-runtime");
function samplingText(item) {
  const sampling = item.sampling;
  if (!sampling) return "\u2014";
  return `${sampling.steps ?? "?"} \u6B65 \xB7 cfg ${sampling.cfg ?? "?"} \xB7 ${sampling.sampler_name ?? "?"}/${sampling.scheduler ?? "?"} \xB7 denoise ${sampling.denoise ?? "?"}`;
}
function FileMark({ name, ok }) {
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "inline-flex items-center gap-1", children: [
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("code", { children: name }),
    /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Pill, { state: ok ? "on" : "off", children: ok ? "\u5728" : "\u7F3A" })
  ] });
}
function ComicModels({ onCurrent }) {
  const [models, setModels] = (0, import_react11.useState)(null);
  const [error, setError] = (0, import_react11.useState)("");
  const [busy, setBusy] = (0, import_react11.useState)("");
  const load2 = (0, import_react11.useCallback)(async () => {
    setError("");
    try {
      const response = await fetch(api("/models"), { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
      setModels(body);
      onCurrent?.(body.current ?? "");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, [onCurrent]);
  (0, import_react11.useEffect)(() => {
    void load2();
  }, [load2]);
  async function useModel(id) {
    setBusy(id);
    setError("");
    try {
      const response = await fetch(api("/models"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "use", id })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
      setModels(body);
      onCurrent?.(body.current ?? id);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }
  const current = models?.current ?? "";
  const issues = models?.issues ?? [];
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "flex flex-col gap-3", children: [
    error ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-[12.5px]", children: error }) : null,
    issues.length ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "flex flex-col gap-1", children: issues.map((issue, index) => /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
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
    /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(Card, { title: "\u5E95\u6A21", children: [
      models == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "m-0 text-ws-dim", children: "\u8BFB\u53D6\u5E95\u6A21\u2026" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "flex flex-col gap-2", children: (models?.items ?? []).map((item) => {
        const active = item.id === current;
        return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
          "div",
          {
            className: active ? "rounded-[10px] border border-ws-brand bg-ws-surface px-3 py-2" : "rounded-[10px] border border-ws-border px-3 py-2",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { className: "flex items-center justify-between gap-3", children: [
                /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("strong", { children: item.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "ml-2 text-ws-dim", children: item.id }),
                  active ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "ml-2", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Pill, { state: "on", children: "\u5F53\u524D\u9ED8\u8BA4" }) }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(Button, { tone: "primary", busy: busy === item.id, disabled: active, onClick: () => void useModel(item.id), children: "\u8BBE\u4E3A\u9ED8\u8BA4" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("p", { className: "mt-2 mb-0 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]", children: [
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(FileMark, { name: item.checkpoint, ok: !!item.files?.checkpoint }),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(FileMark, { name: item.clip_name, ok: !!item.files?.clip }),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(FileMark, { name: item.vae, ok: !!item.files?.vae })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("p", { className: "mt-1 mb-0 text-[12px] text-ws-dim", children: samplingText(item) })
            ]
          },
          item.id
        );
      }) })
    ] })
  ] });
}

// packages/ui/src/comic/comic-loras.tsx
var import_react12 = require("react");
var import_jsx_runtime16 = require("react/jsx-runtime");
function ComicLoras({ current }) {
  const [items, setItems] = (0, import_react12.useState)(null);
  const [error, setError] = (0, import_react12.useState)("");
  (0, import_react12.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/loras"), { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setItems(body.items ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(Card, { title: "LoRA", children: [
    error ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("p", { className: "m-0 text-[12.5px] text-ws-bad", children: error }) : null,
    items == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("p", { className: "m-0 text-ws-dim", children: "\u8BFB\u53D6 LoRA\u2026" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("table", { className: "w-full border-collapse text-left text-[12.5px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("tr", { className: "text-ws-dim", children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u540D\u79F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u7C7B\u578B" }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u89E6\u53D1\u8BCD" }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u517C\u5BB9\u5E95\u6A21" }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u6587\u4EF6" }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("th", { className: "px-2 py-1 font-medium", children: "\u88AB\u54EA\u4E9B\u9879\u76EE\u5F15\u7528" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("tbody", { children: (items ?? []).map((item) => {
        const compatible = item.baseModels.includes("*") || current !== "" && item.baseModels.includes(current);
        return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("tr", { className: compatible ? "border-t border-ws-border" : "border-t border-ws-border opacity-50", children: [
          /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("td", { className: "px-2 py-1.5", children: [
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { children: item.label || item.name }),
            item.label ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("code", { className: "text-[11px] text-ws-dim", children: item.name }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: "px-2 py-1.5", children: item.kind || "\u2014" }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: "px-2 py-1.5", children: item.trigger || "\u2014" }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: "px-2 py-1.5", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "flex flex-wrap gap-1", children: item.baseModels.length ? item.baseModels.map((base2) => /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Pill, { state: base2 === "*" || base2 === current ? "on" : "off", children: base2 }, base2)) : /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Pill, { state: "off", children: "\u7A7A" }) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: "px-2 py-1.5", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Pill, { state: item.present ? "on" : "off", children: item.present ? "\u5728" : "\u7F3A" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("td", { className: "px-2 py-1.5", children: item.usedBy.length ? item.usedBy.join("\u3001") : "\u2014" })
        ] }, item.name);
      }) })
    ] }) })
  ] });
}

// packages/ui/src/script/script-index.tsx
var import_react14 = require("react");

// packages/ui/src/script/script-create.tsx
var import_react13 = require("react");
var import_jsx_runtime17 = require("react/jsx-runtime");
function ScriptCreate() {
  const { navigate, refresh } = useShell();
  const [name, setName] = (0, import_react13.useState)("");
  const [error, setError] = (0, import_react13.useState)("");
  const [busy, setBusy] = (0, import_react13.useState)(false);
  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/script"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u5F00\u9898\u5931\u8D25");
      navigate(`/script/${encodeURIComponent(data.name ?? name)}`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "card create-form create-form-inline", children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("strong", { children: "\u5F00\u9898" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "muted", children: "\u9879\u76EE\u540D\u5C31\u662F\u76EE\u5F55\u540D\uFF0C\u5EFA\u597D\u4E0D\u80FD\u6539\u3002\u5DF2\u6709\u7A3F\u4F1A\u76F4\u63A5\u6253\u5F00\u3002\u5DF2\u6709\u6F2B\u753B\u3001\u4F46\u6CA1\u6709\u8FD9\u4EFD\u7A3F\u7684\u540D\u5B57\u4E0D\u80FD\u7528\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("p", { className: "error", children: error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("label", { children: [
        "\u9879\u76EE\u540D",
        /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("input", { value: name, onChange: (e) => setName(e.target.value), placeholder: "my_comic" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("button", { className: "primary", type: "button", disabled: busy || !name.trim(), onClick: () => void create(), children: busy ? "\u6B63\u5728\u5EFA\u7ACB\u2026" : "\u5EFA\u7ACB\u811A\u672C" })
    ] })
  ] });
}

// packages/ui/src/script/script-index.tsx
var import_jsx_runtime18 = require("react/jsx-runtime");
function ScriptIndex() {
  const [scripts, setScripts] = (0, import_react14.useState)(null);
  const [error, setError] = (0, import_react14.useState)("");
  (0, import_react14.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/script"), { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (!cancelled) setScripts(data.scripts ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "px-7 pt-5 pb-10", children: [
    /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h1", { children: "\u6F2B\u753B\u811A\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Link, { href: "/", children: "\u2190 \u670D\u52A1\u53F0" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "lead", children: "\u5148\u786E\u8BA4\u4E3B\u9898\u3001\u5927\u7EB2\u3001\u6BCF\u9875\u5267\u60C5\u548C\u6BCF\u683C\u63D0\u793A\u8BCD\uFF0C\u518D\u4EA4\u7ED9\u6F2B\u753B\u6784\u5EFA\u51FA\u56FE\u3002\u8FD9\u91CC\u4E0D\u5199\u5BF9\u767D\uFF0C\u4E5F\u4E0D\u51FA\u56FE\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(ScriptCreate, {}),
    error ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "error", children: [
      "\u8BFB\u4E0D\u5230\u811A\u672C\u5217\u8868\uFF1A",
      error
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("h2", { children: "\u7A3F" }),
    scripts == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "muted", children: "\u8BFB\u53D6\u811A\u672C\u2026" }) : null,
    scripts?.length ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { className: "grid proj-grid", children: scripts.map((script) => /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(Link, { className: "card proj-card", href: `/script/${encodeURIComponent(script.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("strong", { children: script.title || script.name }),
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: script.handedOff ? "pill on" : "pill wait", children: script.handedOff ? "\u5DF2\u4EA4\u63A5" : "\u672A\u4EA4\u63A5" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("p", { className: "muted proj-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("code", { children: script.name }),
        " \xB7 ",
        script.pageCount,
        " \u9875 \xB7 ",
        script.panelCount,
        " \u683C"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "muted", children: script.label })
    ] }, script.name)) }) : scripts ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u811A\u672C\u3002\u4E0A\u9762\u5F00\u4E00\u4E2A\u9898\u3002" }) : null
  ] });
}

// packages/ui/src/script/script-view.tsx
var import_react16 = require("react");

// packages/ui/src/script/script-editor.tsx
var import_react15 = require("react");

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
var import_jsx_runtime19 = require("react/jsx-runtime");
function clone(script) {
  return structuredClone(script);
}
function ScriptEditor({ name, initial, initialHandedOff, options }) {
  const [draft, setDraft] = (0, import_react15.useState)(initial);
  const [saved, setSaved] = (0, import_react15.useState)(initial);
  const [handedOff, setHandedOff] = (0, import_react15.useState)(initialHandedOff);
  const [error, setError] = (0, import_react15.useState)("");
  const [notice, setNotice] = (0, import_react15.useState)("");
  const [busy, setBusy] = (0, import_react15.useState)(null);
  const [tab, setTab] = (0, import_react15.useState)("theme");
  const tabRefs = (0, import_react15.useRef)({});
  const flags = nextConfirmed(saved, draft);
  const dirty = JSON.stringify({ ...draft, confirmed: saved.confirmed }) !== JSON.stringify(saved);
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
      const res = await fetch(api(`/script/${encodeURIComponent(name)}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, step, draft })
      });
      const data = await res.json();
      if (data.script) {
        const next = clone(data.script);
        setDraft(next);
        setSaved(next);
      }
      if (typeof data.handedOff === "boolean") setHandedOff(data.handedOff);
      if (!res.ok) throw new Error(data.error ?? "\u6CA1\u6709\u5199\u6210");
      setNotice(action === "save" ? "\u5DF2\u4FDD\u5B58" : step === "prompts" ? "\u5DF2\u4EA4\u63A5\u7ED9\u6F2B\u753B\u6784\u5EFA" : `\u5DF2\u786E\u8BA4${stepName(step)}`);
      if (action === "confirm" && step && step !== "prompts") {
        const order = ["theme", "outline", "plot", "prompts"];
        const next = order[order.indexOf(step) + 1];
        if (next) setTab(next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "row script-head", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("code", { children: name }),
      dirty ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "pill wait", children: "\u672A\u4FDD\u5B58" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: handedOff ? "pill on" : "pill off", children: handedOff ? "\u5DF2\u4EA4\u63A5" : "\u672A\u4EA4\u63A5" }),
      handedOff ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Link, { href: `/comic/${encodeURIComponent(name)}`, children: "\u5230\u6F2B\u753B\u6784\u5EFA\u91CC\u51FA\u56FE" }) : null
    ] }) }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(ErrorLines, { message: error }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "flash", role: "status", children: notice }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "card script-tabs", children: [
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-sticky", children: [
        /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "tabs", role: "tablist", "aria-label": "\u6F2B\u753B\u811A\u672C\u7684\u56DB\u6B65", onKeyDown: onTabKeyDown, children: steps.map((step) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
          "button",
          {
            type: "button",
            role: "tab",
            id: `script-tab-${step}`,
            "aria-selected": tab === step,
            "aria-controls": `script-panel-${step}`,
            tabIndex: tab === step ? 0 : -1,
            className: tab === step ? "active" : "",
            onClick: () => setTab(step),
            ref: (el) => {
              tabRefs.current[step] = el;
            },
            children: [
              stepName(step),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: flags[step] ? "script-flag on" : "script-flag wait", children: flags[step] ? "\u5DF2\u786E\u8BA4" : "\u5F85\u786E\u8BA4" })
            ]
          },
          step
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", disabled: busy !== null || !dirty, onClick: () => void send("save"), children: busy === "save" ? "\u6B63\u5728\u4FDD\u5B58\u2026" : "\u4FDD\u5B58" }),
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Confirm, { busy, step: tab, flags, handedOff, onConfirm: (step) => void send("confirm", step) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
        "section",
        {
          className: "script-step",
          role: "tabpanel",
          id: "script-panel-theme",
          "aria-labelledby": "script-tab-theme",
          hidden: tab !== "theme",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
              "\u4E3B\u9898\uFF08\u4E2D\u6587\uFF0C\u4E0D\u8FDB\u63D0\u793A\u8BCD\uFF09",
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("textarea", { value: draft.theme, onChange: (e) => setDraft((prev) => ({ ...prev, theme: e.target.value })) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "cmp-label", children: "\u89D2\u8272\uFF0C\u6309\u52FE\u9009\u987A\u5E8F" }),
              draft.characterTags.length ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "muted script-order", children: [
                "\u5F53\u524D\u987A\u5E8F\uFF1A",
                draft.characterTags.join("\uFF0C")
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u9009\u3002\u81F3\u5C11\u4E00\u540D\u3002\u53D6\u6D88\u518D\u52FE\u53EF\u4EE5\u6539\u987A\u5E8F\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "script-cast", children: options.characters.map((character) => {
                const order = draft.characterTags.indexOf(character.tag);
                return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { className: "check", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      checked: order >= 0,
                      onChange: () => toggleCharacter(character.tag)
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "script-ord", "aria-hidden": "true", children: order >= 0 ? order + 1 : "" }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { children: [
                    character.tag,
                    order >= 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("span", { className: "sr-only", children: [
                      "\uFF0C\u987A\u5E8F ",
                      order + 1
                    ] }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "persona", children: character.text })
                  ] })
                ] }) }, character.tag);
              }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "two", children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                "\u753B\u98CE",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("select", { value: draft.styleTag, onChange: (e) => setDraft((prev) => ({ ...prev, styleTag: e.target.value })), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: "", children: "\u9009\u62E9\u753B\u98CE" }),
                  options.styles.map((style) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: style, children: style }, style))
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                "\u8D1F\u5411",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
                  "select",
                  {
                    value: draft.negativeTag,
                    onChange: (e) => setDraft((prev) => ({ ...prev, negativeTag: e.target.value })),
                    children: options.negatives.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: tag, children: tag }, tag))
                  }
                )
              ] })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
        "section",
        {
          className: "script-step",
          role: "tabpanel",
          id: "script-panel-outline",
          "aria-labelledby": "script-tab-outline",
          hidden: tab !== "outline",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "muted", children: [
              "\u6BCF\u9875 1 \u683C\u6216 2 \u683C\uFF0C\u9ED8\u8BA4 2\u3002\u6392\u8FDB\u9875\u7684\u683C\u73B0\u5728\u662F ",
              total,
              "\uFF0C\u6700\u591A 64\u3002",
              handedOff ? " \u5DF2\u7ECF\u4EA4\u63A5\uFF0C\u53EA\u80FD\u5728\u672B\u5C3E\u52A0\u51CF\u9875\uFF0C\u6216\u6539\u6700\u540E\u4E00\u9875\u7684\u683C\u6570\u3002" : " \u8FD8\u6CA1\u4EA4\u63A5\uFF0C\u9875\u53EF\u4EE5\u8C03\u6362\u3002"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
              "\u6807\u9898",
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("input", { value: draft.title, onChange: (e) => setDraft((prev) => ({ ...prev, title: e.target.value })) })
            ] }),
            draft.pages.map((page, index) => {
              const lockedCount = handedOff && index !== last;
              return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-page", children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-page-head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "script-page-title", children: [
                    "\u7B2C ",
                    index + 1,
                    " \u9875"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { className: "script-count", children: [
                    "\u683C\u6570",
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
                      "select",
                      {
                        value: page.panels.length,
                        disabled: lockedCount,
                        onChange: (e) => setCount(index, Number(e.target.value)),
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: 1, children: "1" }),
                          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("option", { value: 2, children: "2" })
                        ]
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                  "\u4E00\u53E5\u63D0\u8981",
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("input", { value: page.beat, onChange: (e) => patchPage(index, { ...page, beat: e.target.value }) })
                ] }),
                !handedOff || index === last ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "row", children: [
                  handedOff ? null : /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", disabled: index === 0, onClick: () => movePage(index, -1), children: "\u4E0A\u79FB" }),
                    /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", disabled: index === last, onClick: () => movePage(index, 1), children: "\u4E0B\u79FB" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", disabled: draft.pages.length === 1, onClick: () => removePage(index), children: "\u53BB\u6389\u8FD9\u9875" })
                ] }) : null
              ] }, `page-${index}`);
            }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", disabled: total >= 64, onClick: addPage, children: "\u5728\u672B\u5C3E\u52A0\u4E00\u9875" })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
        "section",
        {
          className: "script-step",
          role: "tabpanel",
          id: "script-panel-plot",
          "aria-labelledby": "script-tab-plot",
          hidden: tab !== "plot",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "muted", children: "\u6269\u5199\u4E0A\u9762\u7684\u63D0\u8981\u3002\u8FD9\u6BB5\u4E0D\u8FDB\u753B\u9762\u63CF\u8FF0\uFF0C\u4E5F\u4E0D\u5370\u5728\u9875\u7709\u4E0A\u3002" }),
            draft.pages.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-page", children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "script-page-title", children: [
                "\u7B2C ",
                index + 1,
                " \u9875"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "muted script-ref", children: page.beat.trim() || "\u8FD8\u6CA1\u6709\u63D0\u8981" }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                "\u5267\u60C5",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("textarea", { value: page.plot, onChange: (e) => patchPage(index, { ...page, plot: e.target.value }) })
              ] })
            ] }, `plot-${index}`))
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
        "section",
        {
          className: "script-step",
          role: "tabpanel",
          id: "script-panel-prompts",
          "aria-labelledby": "script-tab-prompts",
          hidden: tab !== "prompts",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "muted", children: "\u82F1\u6587\u77ED\u53E5\uFF0C\u4E00\u683C\u4E00\u4E2A\u955C\u5934\u3002\u8FD9\u4E00\u683C\u8C01\u51FA\u573A\uFF0C\u5199\u5728\u8FD9\u53E5\u8BDD\u91CC\u3002" }),
            draft.pages.map((page, index) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-scene", children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "script-ref-col", children: [
                /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("p", { className: "script-page-title", children: [
                  "\u7B2C ",
                  index + 1,
                  " \u9875"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "script-ref", children: page.plot.trim() || "\u8FD9\u4E00\u9875\u8FD8\u6CA1\u6709\u5267\u60C5\u3002" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "script-fields", children: page.panels.map((panel, panelIndex) => /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("label", { children: [
                panel.id || "\u65B0\u683C",
                " \u7684\u753B\u9762",
                /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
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
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "primary", disabled: busy !== null || blocked, onClick: () => onConfirm(step), children: busy === step ? "\u6B63\u5728\u786E\u8BA4\u2026" : blocked && prior ? `\u5148\u786E\u8BA4${stepName(prior)}` : label });
}
function ErrorLines({ message }) {
  const lines = message.split("\n").filter(Boolean);
  if (lines.length < 2) return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "error", role: "alert", children: message });
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("ul", { className: "error", role: "alert", children: lines.map((line, index) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("li", { children: line }, `${index}-${line}`)) });
}

// packages/ui/src/script/script-view.tsx
var import_jsx_runtime20 = require("react/jsx-runtime");
function ScriptView({ name }) {
  const [state, setState] = (0, import_react16.useState)(null);
  const [error, setError] = (0, import_react16.useState)("");
  (0, import_react16.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [detailRes, listRes] = await Promise.all([
          fetch(api(`/script/${encodeURIComponent(name)}`), { cache: "no-store" }),
          fetch(api("/script"), { cache: "no-store" })
        ]);
        const detail = await detailRes.json();
        const list = await listRes.json();
        if (!detailRes.ok || !detail.script) {
          throw new Error(routeMissingMessage(detail) || detail.error || `HTTP ${detailRes.status}`);
        }
        if (cancelled) return;
        setState({
          script: detail.script,
          handedOff: Boolean(detail.handedOff),
          options: list.options ?? { characters: [], styles: [], negatives: [] }
        });
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name]);
  if (error) {
    return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "px-7 pt-5 pb-10", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "row between baseline", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h1", { children: "\u6F2B\u753B\u811A\u672C" }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Link, { href: "/script", children: "\u2190 \u5168\u90E8\u811A\u672C" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "error", children: error })
    ] });
  }
  if (!state) return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "muted px-7 pt-5", children: "\u8BFB\u53D6\u811A\u672C\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "h-full overflow-auto", children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "row between baseline px-7 pt-5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("h1", { children: state.script.title.trim() || name }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Link, { href: "/script", children: "\u2190 \u5168\u90E8\u811A\u672C" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      ScriptEditor,
      {
        name,
        initial: state.script,
        initialHandedOff: state.handedOff,
        options: state.options
      }
    )
  ] });
}

// packages/ui/src/dub/dub-index.tsx
var import_react18 = require("react");

// packages/ui/src/dub/dub-library.tsx
var import_react17 = require("react");
var import_jsx_runtime21 = require("react/jsx-runtime");
function DubLibrary({ speakers, weights, refMissing }) {
  const [list, setList] = (0, import_react17.useState)(speakers);
  const [id, setId] = (0, import_react17.useState)("");
  const [name, setName] = (0, import_react17.useState)("");
  const [gpt, setGpt] = (0, import_react17.useState)(weights.gpt[0]?.file ?? "");
  const [sovits, setSovits] = (0, import_react17.useState)("");
  const [error, setError] = (0, import_react17.useState)("");
  const [busy, setBusy] = (0, import_react17.useState)(false);
  const [pendingDelete, setPendingDelete] = (0, import_react17.useState)("");
  const gptVersion = weights.gpt.find((item) => item.file === gpt)?.version ?? "";
  const sovitsChoices = (0, import_react17.useMemo)(
    () => weights.sovits.filter((item) => !gptVersion || item.version === gptVersion),
    [weights.sovits, gptVersion]
  );
  async function addSpeaker(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api("/dub"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name, gpt, sovits })
      });
      const body = await response.json();
      if (!response.ok || !body.speakers) throw new Error(body.error || "\u767B\u8BB0\u5931\u8D25");
      setList(body.speakers);
      setId("");
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(speakerId) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api("/dub"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: speakerId })
      });
      const body = await response.json();
      if (!response.ok || !body.speakers) throw new Error(body.error || "\u5220\u9664\u5931\u8D25");
      setList(body.speakers);
      setPendingDelete("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("section", { className: "card stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: "\u89D2\u8272\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("span", { className: "muted", children: "\u5168\u5C40\u3002\u4E00\u4E2A\u4EBA\u662F\u4E00\u5BF9\u5DF2\u7ECF\u8BAD\u597D\u7684\u6743\u91CD\u3002" })
    ] }),
    refMissing.length ? /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("p", { className: "error", children: [
      "\u8FD8\u4E0D\u80FD\u5F00\u58F0\uFF1A",
      refMissing.join("\uFF1B"),
      "\u3002\u628A\u56FA\u5B9A\u53C2\u8003\u97F3\u5199\u8FDB",
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("code", { children: "tools/GPT-SoVITS/GPT_SoVITS/configs/tts_infer.yaml" }),
      " \u7684 custom \u6BB5\u3002"
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "muted", children: "\u63A8\u7406\u914D\u7F6E\u91CC\u7684\u56FA\u5B9A\u53C2\u8003\u97F3\u5DF2\u5C31\u7EEA\u3002\u754C\u9762\u4E0D\u7BA1\u7406 wav\u3002" }),
    !weights.gpt.length || !weights.sovits.length ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "muted", children: "\u6743\u91CD\u76EE\u5F55\u662F\u7A7A\u7684\u3002\u5148\u5728 GPT-SoVITS \u539F\u6765\u7684 WebUI \u91CC\u8BAD\u7EC3\uFF0C\u8BAD\u5B8C\u518D\u56DE\u5230\u8FD9\u91CC\u767B\u8BB0\u3002" }) : null,
    Object.keys(list).length ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("ul", { className: "stack dub-speakers", children: Object.entries(list).map(([speakerId, speaker]) => /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("li", { className: "row between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("strong", { children: speaker.name }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("code", { children: speakerId })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)(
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
    ] }, speakerId)) }) : /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u8BF4\u8BDD\u4EBA\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("details", { className: "dub-register", children: [
      /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("summary", { children: "\u767B\u8BB0\u65B0\u7684\u8BF4\u8BDD\u4EBA" }),
      /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("form", { className: "stack", onSubmit: addSpeaker, children: [
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("div", { className: "row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
            "id",
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("input", { value: id, onChange: (event) => setId(event.target.value), placeholder: "ume", required: true })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
            "\u663E\u793A\u540D",
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("input", { value: name, onChange: (event) => setName(event.target.value), placeholder: "\u4F51\u82BD", required: true })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
          "GPT \u6743\u91CD",
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("select", { value: gpt, onChange: (event) => setGpt(event.target.value), required: true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: "", children: "\u9009\u62E9" }),
            weights.gpt.map((item) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: item.file, children: item.label }, item.file))
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("label", { children: [
          "SoVITS \u6743\u91CD",
          /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("select", { value: sovits, onChange: (event) => setSovits(event.target.value), required: true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("option", { value: "", children: [
              "\u9009\u62E9",
              gptVersion ? `\uFF08${gptVersion}\uFF09` : ""
            ] }),
            sovitsChoices.map((item) => /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("option", { value: item.file, children: item.label }, item.file))
          ] })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("p", { className: "error", children: error }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("button", { className: "primary", type: "submit", disabled: busy || !weights.gpt.length || !weights.sovits.length, children: "\u767B\u8BB0\u8BF4\u8BDD\u4EBA" }) })
      ] })
    ] })
  ] });
}

// packages/ui/src/dub/dub-index.tsx
var import_jsx_runtime22 = require("react/jsx-runtime");
function DubIndex() {
  const [data, setData] = (0, import_react18.useState)(null);
  const [error, setError] = (0, import_react18.useState)("");
  (0, import_react18.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/dub"), { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setData(body);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "desk px-7 pt-5 pb-10", children: [
    /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("h1", { children: "\u6709\u58F0\u6F2B\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(Link, { href: "/", children: "\u2190 \u670D\u52A1\u53F0" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "lead", children: "\u9009\u4E00\u90E8\u5DF2\u7ECF\u51FA\u597D\u7684\u6F2B\u753B\uFF0C\u7ED9\u6BCF\u6761\u6C14\u6CE1\u6307\u5B9A\u8BF4\u8BDD\u4EBA\uFF0C\u518D\u5BFC\u51FA 1080\xD71920 \u7684\u7AD6\u5C4F\u89C6\u9891\u3002\u53F0\u8BCD\u4ECD\u5728\u6F2B\u753B\u9879\u76EE\u91CC\u6539\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("p", { className: "error", children: [
      "\u8BFB\u4E0D\u5230\u6709\u58F0\u6F2B\u753B\uFF1A",
      error
    ] }) : null,
    data == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "muted", children: "\u8BFB\u53D6\u6709\u58F0\u6F2B\u753B\u2026" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("h2", { children: "\u6F2B\u753B" }),
    data?.projects.length ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: "grid proj-grid", children: data.projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)(Link, { className: "card proj-card", href: `/dub/${encodeURIComponent(project.name)}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("strong", { children: project.title }),
        /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("span", { className: "pill off", children: [
          project.generated,
          "/",
          project.panelCount,
          " \u683C"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime22.jsxs)("p", { className: "muted proj-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("code", { children: project.name }),
        " \xB7 ",
        project.pageCount,
        " \u9875"
      ] })
    ] }, project.name)) }) : data ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u6F2B\u753B\u9879\u76EE\u3002\u5148\u5728\u6F2B\u753B\u6784\u5EFA\u91CC\u51FA\u56FE\u3002" }) : null,
    data ? /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(DubLibrary, { speakers: data.speakers, weights: data.weights, refMissing: data.summary.refMissing }) : null
  ] });
}

// packages/ui/src/dub/dub-view.tsx
var import_react20 = require("react");

// packages/ui/src/dub/dub-project.tsx
var import_react19 = require("react");
var import_jsx_runtime23 = require("react/jsx-runtime");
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
  const [view, setView] = (0, import_react19.useState)(initial);
  const [mode, setMode] = (0, import_react19.useState)("bubble");
  const [failure, setFailure] = (0, import_react19.useState)(null);
  const [notice, setNotice] = (0, import_react19.useState)("");
  const [job, setJob] = (0, import_react19.useState)(null);
  const [audio, setAudio] = (0, import_react19.useState)("");
  const [audioKey, setAudioKey] = (0, import_react19.useState)("");
  const pages = (0, import_react19.useMemo)(() => groupRows(view.rows), [view.rows]);
  const busy = job?.status === "running";
  const lastLog = job?.logs.length ? job.logs[job.logs.length - 1] : "";
  const videoName = mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4";
  const videoStamp = mode === "bubble" ? view.videos.bubble : view.videos.subtitle;
  const otherStamp = mode === "bubble" ? view.videos.subtitle : view.videos.bubble;
  async function bind(panel, index, speaker, tone = "") {
    setFailure(null);
    const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ panel, index, speaker, tone })
    });
    const body = await response.json();
    if (!response.ok || body.error) throw new Error(body.error || "\u4FDD\u5B58\u5931\u8D25");
    setView(body);
  }
  async function poll(id) {
    for (; ; ) {
      await new Promise((resolve) => setTimeout(resolve, 1e3));
      const response = await fetch(api(`/dub/jobs/${encodeURIComponent(id)}`));
      const body = await response.json();
      if (!body.job) throw new Error(body.error || "\u4F5C\u4E1A\u4E22\u4E86");
      setJob(body.job);
      if (body.job.status !== "running") {
        if (body.job.status !== "failed") {
          if (body.job.audio) setAudio(body.job.audio);
          if (body.job.video) {
            const fresh = await fetch(api(`/dub/${encodeURIComponent(view.name)}`));
            const next = await fresh.json();
            if (fresh.ok) setView(next);
          }
        }
        return body.job;
      }
    }
  }
  async function preview(panel, index) {
    const key = `${panel}-${index}`;
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey(key);
    try {
      const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}/preview`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ panel, index })
      });
      const body = await response.json();
      if (!response.ok || !body.job) throw new Error(body.error || "\u8BD5\u542C\u6CA1\u5F00\u59CB");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "preview", key, message: done.error || "\u8BD5\u542C\u5931\u8D25", blocker: done.blocker });
      }
    } catch (err) {
      setFailure({
        scope: "preview",
        key,
        message: err instanceof Error ? err.message : String(err)
      });
    }
  }
  async function yieldGpu(blocker) {
    const probe = await fetch(api("/services"));
    const status = await probe.json();
    const active = (status.jobs ?? []).filter((item) => item.status === "running" || item.status === "queued");
    if (active.length) {
      const names = [...new Set(active.map((item) => item.type ?? "\u4F5C\u4E1A"))].join("\u3001");
      throw new Error(
        `\u5DE5\u4F5C\u7AD9\u8FD8\u6709 ${active.length} \u4E2A\u4F5C\u4E1A\u5728\u8DD1\uFF08${names}\uFF09\uFF0C\u5F88\u53EF\u80FD\u6B63\u5360\u7740 ComfyUI\u3002\u7B49\u5B83\u8DD1\u5B8C\u518D\u8BA9\u51FA\u663E\u5361 \u2014\u2014 \u4E2D\u9014\u505C\u6389\u4F1A\u628A\u5B83\u6253\u65AD\u3002`
      );
    }
    const response = await fetch(api("/services"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: blocker.id, action: "stop" })
    });
    const body = await response.json();
    if (!response.ok || body.error) throw new Error(body.error || `\u505C ${blocker.label} \u5931\u8D25`);
    setNotice(`\u5DF2\u505C\u6389 ${blocker.label}\uFF0C\u663E\u5361\u7A7A\u51FA\u6765\u4E86\u3002`);
  }
  async function retryPreview(panel, index, blocker) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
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
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey("");
    try {
      const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}/export`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode })
      });
      const body = await response.json();
      if (!response.ok || !body.job) throw new Error(body.error || "\u5BFC\u51FA\u6CA1\u5F00\u59CB");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "export", message: done.error || "\u5BFC\u51FA\u5931\u8D25", blocker: done.blocker });
      }
    } catch (err) {
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
    }
  }
  async function retryExport(blocker) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
      return;
    }
    await exportVideo();
  }
  const exportLabel = busy && job?.kind === "export" ? "\u6B63\u5728\u5BFC\u51FA\u2026" : mode === "bubble" ? "\u5BFC\u51FA\u6C14\u6CE1\u6210\u7247" : "\u5BFC\u51FA\u5B57\u5E55\u6210\u7247";
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-work", children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("section", { className: "card stack dub-stage", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "row between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("strong", { children: "\u6210\u7247" }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "muted", children: "1080\xD71920\uFF0C\u53EA\u6709\u4EBA\u58F0" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("label", { children: [
        "\u753B\u9762",
        /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("select", { value: mode, onChange: (event) => setMode(event.target.value), disabled: busy, children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("option", { value: "bubble", children: "\u6C14\u6CE1\uFF08\u5F53\u524D\u53E5\u6E05\u6670\uFF0C\u5176\u4F59\u53D8\u6DE1\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("option", { value: "subtitle", children: "\u5B57\u5E55\uFF08\u4E0B\u65B9\u886C\u5E95\u5199\u300C\u89D2\u8272\u540D\uFF1A\u53F0\u8BCD\u300D\uFF09" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("button", { className: "primary", type: "button", disabled: busy || view.blockers.length > 0, onClick: exportVideo, children: exportLabel }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { "aria-live": "polite", children: [
        view.blockers.length ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("ul", { className: "dub-blockers", children: view.blockers.map((item) => /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("li", { children: item }, item)) }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", children: "\u53EF\u4EE5\u5BFC\u51FA\u3002" }),
        view.warnings.map((item) => /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", children: item }, item)),
        otherStamp ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "muted", children: [
          mode === "bubble" ? "\u5B57\u5E55\u6210\u7247\u4E5F\u5728\u3002" : "\u6C14\u6CE1\u6210\u7247\u4E5F\u5728\u3002",
          "\u6362\u4E0A\u9762\u7684\u753B\u9762\u5C31\u80FD\u770B\u3002"
        ] }) : null,
        notice ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", role: "status", "aria-live": "polite", children: notice }) : null,
        failure?.scope === "export" ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-fail", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "error", children: failure.message }),
          failure.blocker ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "muted", children: [
              "\u6DF7\u97F3\u8981\u72EC\u5360\u663E\u5361\uFF088GB \u53EA\u8DD1\u5F97\u4E0B\u4E00\u4E2A\u670D\u52A1\uFF09\uFF0C\u73B0\u5728 ",
              failure.blocker.label,
              " \u5360\u7740\u3002"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("button", { type: "button", onClick: () => void retryExport(failure.blocker), children: [
              "\u505C\u6389 ",
              failure.blocker.label,
              "\uFF0C\u8BA9\u51FA\u663E\u5361\u518D\u5BFC\u51FA"
            ] })
          ] }) : null
        ] }) : null,
        busy ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", children: job?.kind === "export" ? "\u6B63\u5728\u5BFC\u51FA\uFF0C\u8FD9\u4E00\u9875\u5148\u7559\u7740\u3002" : "\u6B63\u5728\u8BD5\u542C\u3002" }) : null
      ] }),
      videoStamp ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
        "video",
        {
          controls: true,
          preload: "metadata",
          src: api(`/dub/${encodeURIComponent(view.name)}/media?file=${videoName}&v=${videoStamp}`)
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709\u8FD9\u4E00\u7248\u6210\u7247\u3002" }),
      job ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("pre", { className: "dub-log", children: job.logs.join("\n") || (busy ? "\u8FDB\u884C\u4E2D\u2026" : "") }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "stack dub-script", children: pages.map((page) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("article", { className: "card dub-page", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("h2", { children: [
        "\u7B2C ",
        page.page,
        " \u9875",
        page.caption ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { className: "muted", children: [
          " ",
          page.caption
        ] }) : null
      ] }) }),
      page.shots.map((shot) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-shot", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          "img",
          {
            alt: shot.panel,
            src: api(`/comic/${encodeURIComponent(view.name)}/assets?name=${encodeURIComponent(shot.imageRel)}&w=160`),
            width: 76,
            height: 98
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "stack", children: shot.lines.map((row) => {
          const key = `${row.panel}-${row.index}`;
          const state = STATUS[row.status];
          const previewing = busy && job?.kind === "preview" && audioKey === key;
          return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-line", children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "row between", children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("span", { className: "muted", children: [
                shot.panel,
                shot.lines.length > 1 ? ` \xB7 \u7B2C ${row.index + 1} \u53E5` : "",
                row.kind !== "speech" && !row.silent ? ` \xB7 ${KIND[row.kind] ?? "\u5BF9\u767D"}` : ""
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: `pill ${state.pill}`, children: state.label })
            ] }),
            row.silent ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted", children: row.reason }) : /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "dub-say", children: row.text }),
              row.zh ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "muted dub-zh", children: [
                "\u5B57\u5E55 ",
                row.zh
              ] }) : null,
              row.lead ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "muted", children: [
                "\u5FF5\u4E4B\u524D\u505C ",
                row.lead,
                " \u79D2"
              ] }) : null,
              row.reason ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "error", children: row.reason }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-controls", children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("label", { children: [
                  "\u8BF4\u8BDD\u4EBA",
                  /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
                    "select",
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
                        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("option", { value: "", children: "\u672A\u6307\u5B9A" }),
                        view.speakers.map((speaker) => /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("option", { value: speaker.id, children: [
                          speaker.name,
                          speaker.ready ? "" : "\uFF08\u6743\u91CD\u4E0D\u89C1\u4E86\uFF09"
                        ] }, speaker.id))
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("label", { children: [
                  "\u8BED\u6C14",
                  /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
                    "select",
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
                        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("option", { value: "", children: "\u9ED8\u8BA4" }),
                        (view.speakers.find((speaker) => speaker.id === row.speaker)?.tones ?? []).map((tone) => /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("option", { value: tone, children: tone }, tone))
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
                  "button",
                  {
                    type: "button",
                    disabled: busy || row.status !== "ready",
                    title: row.status !== "ready" ? `\u8FD9\u6761\u8FD8\u4E0D\u80FD\u8BD5\u542C\uFF1A${row.reason || state.label}` : "\u5408\u6210\u8FD9\u4E00\u53E5\u5E76\u64AD\u653E\uFF08\u8981\u72EC\u5360\u663E\u5361\uFF09",
                    onClick: () => preview(row.panel, row.index),
                    children: previewing ? "\u6B63\u5728\u8BD5\u542C\u2026" : "\u8BD5\u542C\u8FD9\u53E5"
                  }
                )
              ] }),
              previewing ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "muted dub-live", role: "status", "aria-live": "polite", children: lastLog || "\u6B63\u5728\u51C6\u5907 GPT-SoVITS\uFF08\u9996\u6B21\u7EA6 1~2 \u5206\u949F\uFF09\u2026" }) : null,
              (failure?.scope === "preview" || failure?.scope === "bind") && failure.key === key ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "dub-fail", role: "alert", children: [
                /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "error", children: failure.message }),
                failure.blocker ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(import_jsx_runtime23.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "muted", children: [
                    "\u8BD5\u542C\u8981\u72EC\u5360\u663E\u5361\uFF088GB \u53EA\u8DD1\u5F97\u4E0B\u4E00\u4E2A\u670D\u52A1\uFF09\uFF0C\u73B0\u5728 ",
                    failure.blocker.label,
                    " \u5360\u7740\u3002"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(
                    "button",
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
              audio && audioKey === key ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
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
    ] }, page.page)) })
  ] });
}

// packages/ui/src/dub/dub-view.tsx
var import_jsx_runtime24 = require("react/jsx-runtime");
function DubView({ name }) {
  const [view, setView] = (0, import_react20.useState)(null);
  const [error, setError] = (0, import_react20.useState)("");
  (0, import_react20.useEffect)(() => {
    let cancelled = false;
    setView(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(api(`/dub/${encodeURIComponent(name)}`), { cache: "no-store" });
        const body = await response.json();
        if (!response.ok || !body.rows) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setView(body);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name]);
  if (error) {
    return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "desk px-7 pt-5 pb-10", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "row between baseline", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h1", { children: name }),
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Link, { href: "/dub", children: "\u2190 \u6709\u58F0\u6F2B\u753B" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "error", children: error })
    ] });
  }
  if (!view) return /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "muted px-7 pt-5", children: "\u8BFB\u53D6\u914D\u97F3\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "desk h-full overflow-auto px-7 pt-5 pb-10", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("h1", { children: view.title || name }),
      /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("span", { className: "muted", children: [
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Link, { href: "/dub", children: "\u2190 \u6709\u58F0\u6F2B\u753B" }),
        " \xB7 ",
        /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(Link, { href: `/comic/${encodeURIComponent(name)}`, children: "\u6539\u53F0\u8BCD" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("p", { className: "lead", children: "\u5BF9\u767D\u662F\u53EA\u8BFB\u7684\u3002\u6539\u5B57\u56DE\u5230\u6F2B\u753B\u9879\u76EE\uFF0C\u6539\u5B8C\u540E\u8FD9\u4E00\u53E5\u4F1A\u53D8\u6210\u5F85\u786E\u8BA4\uFF0C\u9700\u8981\u91CD\u65B0\u9009\u4E00\u6B21\u8BF4\u8BDD\u4EBA\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(DubProject, { initial: view })
  ] });
}

// packages/ui/src/live2d/live2d-index.tsx
var import_react22 = require("react");

// packages/ui/src/live2d/live2d-create.tsx
var import_react21 = require("react");
var import_jsx_runtime25 = require("react/jsx-runtime");
function Live2dCreate() {
  const { navigate } = useShell();
  const [open, setOpen] = (0, import_react21.useState)(false);
  const [presets, setPresets] = (0, import_react21.useState)([]);
  const [name, setName] = (0, import_react21.useState)("");
  const [title, setTitle] = (0, import_react21.useState)("");
  const [prompt, setPrompt] = (0, import_react21.useState)("1girl, solo, red hair, blue eyes");
  const [seed, setSeed] = (0, import_react21.useState)("20261014");
  const [preset, setPreset] = (0, import_react21.useState)("chibi");
  const [file, setFile] = (0, import_react21.useState)(null);
  const [busy, setBusy] = (0, import_react21.useState)(false);
  const [error, setError] = (0, import_react21.useState)("");
  (0, import_react21.useEffect)(() => {
    if (!open || presets.length) return;
    void (async () => {
      try {
        const res = await fetch(api("/live2d"), { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "\u8BFB\u4E0D\u5230\u9884\u8BBE");
        setPresets(data.presets);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [open, presets.length]);
  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/live2d"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name, title, prompt, preset, seed })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u65B0\u5EFA\u5931\u8D25");
      const project = data.project.name;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        const uploaded = await fetch(api(`/live2d/${encodeURIComponent(project)}/reference`), {
          method: "POST",
          body: form
        });
        const uploadedData = await uploaded.json();
        if (!uploaded.ok) throw new Error(uploadedData.error ?? "\u53C2\u8003\u56FE\u6CA1\u4F20\u4E0A");
      }
      navigate(`/live2d/${encodeURIComponent(project)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  if (!open) {
    return /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("button", { className: "primary", onClick: () => setOpen(true), children: "\uFF0B \u65B0\u5EFA Live2D \u9879\u76EE" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "card create-form create-form-inline", children: [
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("strong", { children: "\u65B0\u5EFA Live2D \u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("button", { onClick: () => setOpen(false), children: "\u6536\u8D77" })
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("p", { className: "error", children: error }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "two", children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
        "\u9879\u76EE\u540D",
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("input", { value: name, onChange: (e) => setName(e.target.value), placeholder: "chibi_01" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
        "\u6807\u9898",
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("input", { value: title, onChange: (e) => setTitle(e.target.value), placeholder: "\u7559\u7A7A\u5C31\u7528\u9879\u76EE\u540D" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
      "\u89D2\u8272\u63D0\u793A\u8BCD",
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("textarea", { value: prompt, onChange: (e) => setPrompt(e.target.value), rows: 3 })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "two", children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
        "\u9884\u8BBE",
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("select", { value: preset, onChange: (e) => setPreset(e.target.value), children: presets.map((item) => /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("option", { value: item.id, disabled: !item.available, children: [
          item.label,
          item.available ? "" : "\uFF08\u4E0B\u4E00\u671F\uFF09"
        ] }, item.id)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
        "\u79CD\u5B50",
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("input", { value: seed, onChange: (e) => setSeed(e.target.value), inputMode: "numeric" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("p", { className: "muted", children: presets.find((item) => item.id === preset)?.note }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("label", { children: [
      "\u53EF\u9009\u53C2\u8003\u56FE PNG\u3002\u4E0D\u4F20\u5C31\u6309\u63D0\u793A\u8BCD\u751F\u6210\u3002",
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
        "input",
        {
          type: "file",
          accept: "image/png",
          onChange: (e) => setFile(e.target.files?.[0] ?? null)
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("button", { className: "primary", disabled: busy, onClick: () => void create(), children: busy ? "\u6B63\u5728\u5EFA\u7ACB\u2026" : "\u5EFA\u7ACB\u9879\u76EE" })
  ] });
}

// packages/ui/src/live2d/live2d-index.tsx
var import_jsx_runtime26 = require("react/jsx-runtime");
function asset(url) {
  const path = url.startsWith("/api/") ? url.slice(4) : url;
  return api(path);
}
function Live2dIndex() {
  const [projects, setProjects] = (0, import_react22.useState)(null);
  const [presets, setPresets] = (0, import_react22.useState)([]);
  const [error, setError] = (0, import_react22.useState)("");
  (0, import_react22.useEffect)(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/live2d"), { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (cancelled) return;
        setProjects(data.projects ?? []);
        setPresets(data.presets ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "desk px-7 pt-5 pb-10", children: [
    /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h1", { children: "Live2D" }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Link, { href: "/", children: "\u2190 \u670D\u52A1\u53F0" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { className: "lead", children: "\u7528 ComfyUI \u6309\u56FE\u5C42\u753B\u51FA Q \u7248\u5168\u8EAB\uFF0C\u5408\u6210 PSD\uFF0C\u518D\u4EA4\u7ED9 PSD2Live \u5BFC\u51FA\u53EF\u64AD\u653E\u6A21\u578B\u3002\u6807\u51C6\u534A\u8EAB\u662F\u4E0B\u4E00\u671F\u3002" }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { className: "error", children: [
      "\u8BFB\u4E0D\u5230 Live2D\uFF1A",
      error
    ] }) : null,
    projects == null && !error ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { className: "muted", children: "\u8BFB\u53D6 Live2D\u2026" }) : null,
    presets.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { className: "muted", children: [
      "\u9884\u8BBE\uFF1A",
      presets.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("span", { children: [
        " ",
        preset.label,
        preset.available ? "" : "\uFF08\u4E0B\u4E00\u671F\uFF09"
      ] }, preset.id))
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h2", { children: "\u9879\u76EE" }),
    projects?.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: "grid proj-grid", children: projects.map((project) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(Link, { className: "card proj-card", href: `/live2d/${encodeURIComponent(project.name)}`, children: [
      project.thumbs.length ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
        "div",
        {
          className: "layer-stage live2d-thumb",
          style: { aspectRatio: `${project.canvas.width} / ${project.canvas.height}` },
          children: project.thumbs.map((url) => /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("img", { src: asset(url), alt: "" }, url))
        }
      ) : null,
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("strong", { children: project.title }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("span", { className: project.exported ? "pill on" : "pill off", children: [
          project.ready,
          "/",
          project.total,
          " \u5C42"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { className: "muted proj-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("code", { children: project.name }),
        " \xB7 ",
        project.preset,
        project.exported ? " \xB7 \u5DF2\u5BFC\u51FA" : ""
      ] })
    ] }, project.name)) }) : projects ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("p", { className: "muted", children: "\u8FD8\u6CA1\u6709 Live2D \u9879\u76EE\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: "stack", style: { marginTop: 14 }, children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Live2dCreate, {}) })
  ] });
}

// packages/ui/src/live2d/live2d-view.tsx
var import_react24 = require("react");

// packages/ui/src/live2d/live2d-project.tsx
var import_react23 = require("react");
var import_jsx_runtime27 = require("react/jsx-runtime");
function asset2(url) {
  const path = url.startsWith("/api/") ? url.slice(4) : url;
  return api(path);
}
var STEPS2 = [
  { id: 1, label: "\u751F\u6210\u53C2\u8003\u56FE" },
  { id: 2, label: "\u53C2\u8003\u56FE\u5206\u4EF6" },
  { id: 3, label: "\u62FC\u63A5\u5230\u6A21\u578B\u4E0A" },
  { id: 4, label: "\u5BFC\u51FA\u6A21\u578B" }
];
var MOTIONS = [
  { key: "idle.motion3.json", label: "\u5F85\u673A" },
  { key: "blink.motion3.json", label: "\u7728\u773C" },
  { key: "nod.motion3.json", label: "\u70B9\u5934" },
  { key: "shake.motion3.json", label: "\u6447\u5934" }
];
function openingStep(view) {
  if (!view.referenceUrl) return 1;
  if (view.layers.some((layer) => !layer.ready)) return 2;
  if (!view.project.confirmed) return 3;
  return 4;
}
function Live2dProject({ initial }) {
  const [view, setView] = (0, import_react23.useState)(initial);
  const [prompt, setPrompt] = (0, import_react23.useState)(initial.project.prompt);
  const [negative, setNegative] = (0, import_react23.useState)(initial.project.negative);
  const [seed, setSeed] = (0, import_react23.useState)(String(initial.project.seed));
  const [title, setTitle] = (0, import_react23.useState)(initial.project.title);
  const [denoise, setDenoise] = (0, import_react23.useState)(
    () => Object.fromEntries(initial.layers.map((layer) => [layer.id, String(layer.denoise)]))
  );
  const [selected, setSelected] = (0, import_react23.useState)(
    () => initial.layers.find((layer) => !layer.ready)?.id ?? initial.layers[0]?.id ?? ""
  );
  const [step, setStep] = (0, import_react23.useState)(() => openingStep(initial));
  const [job, setJob] = (0, import_react23.useState)(null);
  const [error, setError] = (0, import_react23.useState)("");
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const name = view.project.name;
  const running = job?.status === "running";
  (0, import_react23.useEffect)(() => {
    if (!view.jobId || job) return;
    void poll(view.jobId);
  }, [view.jobId]);
  (0, import_react23.useEffect)(() => {
    if (!job || job.status !== "running") return;
    const timer = setInterval(() => void poll(job.id), 1500);
    return () => clearInterval(timer);
  }, [job]);
  async function refresh() {
    const res = await fetch(api(`/live2d/${encodeURIComponent(name)}`), { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "\u8BFB\u4E0D\u5230\u9879\u76EE");
    const next = data;
    setView(next);
    setDenoise((prev) => {
      const merged = { ...prev };
      for (const layer of next.layers) {
        if (!(layer.id in merged)) merged[layer.id] = String(layer.denoise);
      }
      return merged;
    });
    return next;
  }
  async function poll(id) {
    const res = await fetch(api(`/live2d/jobs/${id}`), { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) return;
    const next = data.job;
    setJob(next);
    try {
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }
  async function post(body) {
    setError("");
    const res = await fetch(api(`/live2d/${encodeURIComponent(name)}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "\u64CD\u4F5C\u5931\u8D25");
    return data;
  }
  async function save(extra) {
    setBusy(true);
    try {
      const numbers = {};
      for (const [id, value] of Object.entries(denoise)) numbers[id] = Number(value);
      const data = await post({
        action: "update",
        title,
        prompt,
        negative,
        seed,
        confirmed: extra?.confirmed ?? view.project.confirmed,
        denoise: numbers
      });
      setView(data);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function start(action, only, forceRun = false) {
    setBusy(true);
    setError("");
    try {
      if (action === "generate") {
        const saved = await save();
        if (!saved) return;
      }
      const data = await post({ action, only: only ?? [], force: forceRun });
      setJob(data.job);
      if (data.view) setView(data.view);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  async function upload(url, file, fields) {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      for (const [key, value] of Object.entries(fields ?? {})) form.set(key, value);
      const res = await fetch(url, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "\u4E0A\u4F20\u5931\u8D25");
      setView(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }
  const ready = view.layers.filter((layer) => layer.ready).length;
  const current = view.layers.find((layer) => layer.id === selected) ?? view.layers[0] ?? null;
  const preview = view.project.export?.preview ? api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(view.project.export.preview)}`) : null;
  const files = view.project.export?.files ?? [];
  const motions = MOTIONS.map((item) => ({
    ...item,
    file: files.find((file) => file.endsWith(item.key)) ?? null
  }));
  const otherFiles = files.filter((file) => !MOTIONS.some((item) => file.endsWith(item.key)));
  const jobName = job?.action === "export" ? "\u5BFC\u51FA" : job?.action === "generate" ? "\u751F\u6210" : "\u4F5C\u4E1A";
  const jobState = job?.status === "running" ? "\u8FDB\u884C\u4E2D" : job?.status === "succeeded" ? "\u5B8C\u6210" : job?.status === "failed" ? "\u5931\u8D25" : job?.status === "cancelled" ? "\u5DF2\u53D6\u6D88" : "";
  const ratio = `${view.canvas.width} / ${view.canvas.height}`;
  return /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "desk", children: [
    /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "row between baseline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("h1", { children: view.project.title }),
      /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Link, { href: "/live2d", children: "\u2190 Live2D" }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("p", { className: "lead", children: [
      view.preset.label,
      /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "live2d-meta", children: [
        " ",
        "\xB7 ",
        view.canvas.width,
        "\xD7",
        view.canvas.height,
        " \xB7 \u90E8\u4EF6 ",
        ready,
        "/",
        view.layers.length
      ] })
    ] }),
    view.preset.note ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted live2d-note", children: view.preset.note }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "tabs live2d-steps", role: "tablist", "aria-label": "Live2D \u6B65\u9AA4", children: STEPS2.map((item) => /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": step === item.id,
        className: step === item.id ? "active" : "",
        onClick: () => setStep(item.id),
        children: [
          item.id,
          " ",
          item.label
        ]
      },
      item.id
    )) }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "error", children: error }) : null,
    job?.status === "failed" && job.error ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "error", children: job.error }) : null,
    job ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "live2d-status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("strong", { children: [
        jobName,
        jobState
      ] }),
      job.progress.total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "muted", children: [
        job.progress.done,
        "/",
        job.progress.total
      ] }) : null,
      running ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
        "button",
        {
          type: "button",
          onClick: () => {
            void fetch(api(`/live2d/jobs/${job.id}/cancel`), { method: "POST" }).then(() => poll(job.id));
          },
          children: "\u53D6\u6D88"
        }
      ) : null,
      job.events.length ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("pre", { className: "log", children: job.events.map((event) => event.message).join("\n") }) : null
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "live2d-layout", children: [
      step === 1 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(import_jsx_runtime27.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-stage", children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: "\u53C2\u8003\u56FE" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "stage-frame", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "layer-stage", style: { aspectRatio: ratio }, children: view.referenceUrl ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { src: asset2(view.referenceUrl), alt: "\u53C2\u8003\u7ACB\u7ED8" }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "stage-empty", children: "\u751F\u6210\u540E\uFF0C\u6B63\u7ACB\u5168\u8EAB\u4F1A\u663E\u793A\u5728\u8FD9\u91CC\u3002" }) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u8FD9\u5F20\u56FE\u53EA\u7528\u6765\u9501\u59FF\u52BF\u548C\u753B\u98CE\u3002\u4E0B\u4E00\u6B65\u4ECE\u5B83\u4E0A\u9762\u628A\u5934\u53D1\u3001\u8138\u3001\u8863\u670D\u5207\u5F00\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-prompt", children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "two", children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
              "\u6807\u9898",
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("input", { value: title, onChange: (e) => setTitle(e.target.value) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
              "\u79CD\u5B50",
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("input", { value: seed, onChange: (e) => setSeed(e.target.value), inputMode: "numeric" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
            "\u89D2\u8272\u63D0\u793A\u8BCD",
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("textarea", { value: prompt, onChange: (e) => setPrompt(e.target.value), rows: 4 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
            "\u989D\u5916\u8D1F\u5411",
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("input", { value: negative, onChange: (e) => setNegative(e.target.value) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
            "\u6362\u6210\u81EA\u5DF1\u7684\u53C2\u8003\u56FE PNG",
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
              "input",
              {
                type: "file",
                accept: "image/png",
                onChange: (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void upload(api(`/live2d/${encodeURIComponent(name)}/reference`), file);
                }
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("button", { className: "primary", disabled: busy || running, onClick: () => void start("generate", ["reference"], true), children: running && job?.action === "generate" ? "\u6B63\u5728\u751F\u6210\u2026" : view.referenceUrl ? "\u91CD\u65B0\u751F\u6210\u53C2\u8003\u56FE" : "\u751F\u6210\u53C2\u8003\u56FE" }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("button", { disabled: busy || running, onClick: () => void save(), children: "\u4FDD\u5B58\u63D0\u793A\u8BCD" }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("button", { disabled: !view.referenceUrl, onClick: () => setStep(2), children: "\u4E0B\u4E00\u6B65" })
          ] })
        ] })
      ] }) : null,
      step === 2 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(import_jsx_runtime27.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-stage", children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: current ? current.label : "\u90E8\u4EF6" }),
            current ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("code", { children: current.name }) : null
          ] }),
          view.referenceUrl ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "part-compare", children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("figure", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "layer-stage", style: { aspectRatio: ratio }, children: current?.rawUrl ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { src: asset2(current.rawUrl), alt: `${current.label}\u8FD9\u4E00\u5C42` }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "stage-empty", children: "\u5207\u5F00\u540E\uFF0C\u8FD9\u91CC\u53EA\u663E\u793A\u8FD9\u4E00\u5C42\u3002" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("figcaption", { children: "\u8FD9\u4E00\u5C42\uFF0C\u7EFF\u5E95" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("figure", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "layer-stage", style: { aspectRatio: ratio }, children: current?.url ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { src: asset2(current.url), alt: `${current.label}\u900F\u660E\u4EF6` }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "stage-empty", children: "\u5207\u5F00\u7684\u900F\u660E\u4EF6\u4F1A\u663E\u793A\u5728\u8FD9\u91CC\u3002" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("figcaption", { children: "\u8FD9\u4E00\u5C42\uFF0C\u900F\u660E" })
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u5148\u5728\u7B2C 1 \u6B65\u751F\u6210\u53C2\u8003\u56FE\uFF0C\u518D\u62C6\u90E8\u4EF6\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u4ECE\u53C2\u8003\u56FE\u4E0A\u628A\u50CF\u7D20\u5207\u5F00\uFF0C\u4E0D\u518D\u91CD\u753B\u3002\u70B9\u53F3\u8FB9\u7684\u90E8\u4F4D\u67E5\u770B\u8FD9\u4E00\u5C42\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-layers", children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: "\u90E8\u4EF6" }),
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: ready === view.layers.length ? "pill on" : "pill off", children: [
              ready,
              "/",
              view.layers.length
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "layer-index", children: view.layers.map((layer) => /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(
            "button",
            {
              type: "button",
              className: "layer-pick",
              "aria-pressed": current?.id === layer.id,
              onClick: () => setSelected(layer.id),
              children: [
                layer.url ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { className: "part-thumb", alt: "", src: asset2(layer.url) }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "part-thumb" }),
                /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: layer.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("code", { children: layer.name })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: layer.ready ? "pill on" : "pill off", children: layer.ready ? "\u5DF2\u6709" : "\u672A\u751F\u6210" })
              ]
            },
            layer.id
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "layer-edit", id: "layer-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u4E00\u6B21\u5207\u5F00\u5168\u90E8\u90E8\u4F4D\u3002\u67D0\u4E00\u5C42\u4E0D\u5BF9\u65F6\uFF0C\u53EF\u4EE5\u6362\u6210\u81EA\u5DF1\u7684 PNG\u3002" }),
            current ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { children: [
              "\u6362\u6210 ",
              current.label,
              " \u7684 PNG",
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
                "input",
                {
                  type: "file",
                  accept: "image/png",
                  onChange: (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void upload(api(`/live2d/${encodeURIComponent(name)}/layer`), file, { layer: current.id });
                  }
                }
              )
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
                "button",
                {
                  className: "primary",
                  disabled: busy || running || !view.referenceUrl || ready === view.layers.length,
                  onClick: () => void start("generate", view.layers.map((layer) => layer.id), false),
                  children: "\u4ECE\u53C2\u8003\u56FE\u5207\u5F00"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
                "button",
                {
                  disabled: busy || running || !view.referenceUrl,
                  onClick: () => void start("generate", view.layers.map((layer) => layer.id), true),
                  children: "\u91CD\u65B0\u5207\u5F00"
                }
              )
            ] })
          ] })
        ] })
      ] }) : null,
      step === 3 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-stage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("header", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: "\u62FC\u63A5" }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: ready === view.layers.length ? "pill on" : "pill off", children: [
            ready,
            "/",
            view.layers.length
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "stage-frame", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "layer-stage", style: { aspectRatio: ratio }, children: [
          view.layers.map(
            (layer) => layer.url ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { src: asset2(layer.url), alt: "" }, layer.id) : null
          ),
          ready === 0 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "stage-empty", children: "\u90E8\u4EF6\u9F50\u4E86\u4E4B\u540E\uFF0C\u4F1A\u6309\u4ECE\u5E95\u5230\u9876\u53E0\u5728\u8FD9\u91CC\u3002" }) : null
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u900F\u660E\u4EF6\u6309 PSD2Live \u7684\u56FE\u5C42\u987A\u5E8F\u53E0\u6210\u4E00\u5F20 PSD\u3002\u4F4D\u7F6E\u5BF9\u4E0D\u4E0A\u65F6\uFF0C\u56DE\u5230\u7B2C 2 \u6B65\u91CD\u65B0\u5207\u5F00\uFF0C\u6216\u6362\u6210\u81EA\u5DF1\u7684 PNG\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("label", { className: "row tight", children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
            "input",
            {
              type: "checkbox",
              checked: view.project.confirmed,
              onChange: (e) => void save({ confirmed: e.target.checked })
            }
          ),
          "\u53E0\u56FE\u5DF2\u786E\u8BA4"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("button", { className: "primary", disabled: ready !== view.layers.length || !view.project.confirmed, onClick: () => setStep(4), children: "\u4E0B\u4E00\u6B65" })
      ] }) : null,
      step === 4 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "card live2d-stage", children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("header", { children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("strong", { children: "\u5BFC\u51FA" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: "\u5BFC\u51FA\u4F1A\u5E26\u4E0A\u9ED8\u8BA4\u52A8\u4F5C\uFF1A\u5F85\u673A\u3001\u7728\u773C\u3001\u70B9\u5934\u3001\u6447\u5934\u3002\u5DE5\u4F5C\u7AD9\u91CC\u4E0D\u64AD\u653E\u6A21\u578B\uFF0C\u52A8\u4F5C\u6587\u4EF6\u5728\u6A21\u578B\u5305\u91CC\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          "button",
          {
            className: "primary live2d-export",
            disabled: busy || running || Boolean(view.exportBlocker),
            onClick: () => void start("export"),
            children: running && job?.action === "export" ? "\u6B63\u5728\u5BFC\u51FA\u2026" : "\u5BFC\u51FA\u6A21\u578B"
          }
        ),
        view.exportBlocker ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "muted", children: view.exportBlocker }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("ul", { className: "motion-list", children: motions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("li", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { children: item.label }),
          item.file ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("a", { href: api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(item.file)}&download=1`), children: item.file.replace(/^output\//, "") }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "muted", children: "\u5BFC\u51FA\u540E\u51FA\u73B0" })
        ] }, item.key)) }),
        view.project.export ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(import_jsx_runtime27.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { children: view.project.export.note }),
          preview ? preview.endsWith(".gif") || view.project.export.preview?.endsWith(".gif") ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("img", { src: preview, alt: "\u5F85\u673A\u9884\u89C8" }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("video", { src: preview, controls: true, loop: true, playsInline: true }) : null,
          otherFiles.length ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("ul", { className: "live2d-files", children: otherFiles.map((file) => /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("a", { href: api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(file)}&download=1`), children: file.replace(/^output\//, "") }) }, file)) }) : null
        ] }) : null
      ] }) : null
    ] })
  ] });
}

// packages/ui/src/live2d/live2d-view.tsx
var import_jsx_runtime28 = require("react/jsx-runtime");
function Live2dView({ name }) {
  const [view, setView] = (0, import_react24.useState)(null);
  const [error, setError] = (0, import_react24.useState)("");
  (0, import_react24.useEffect)(() => {
    let cancelled = false;
    setView(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(api(`/live2d/${encodeURIComponent(name)}`), { cache: "no-store" });
        const body = await response.json();
        if (!response.ok || !body.project) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setView(body);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name]);
  if (error) {
    return /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("div", { className: "desk px-7 pt-5 pb-10", children: [
      /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("div", { className: "row between baseline", children: [
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("h1", { children: name }),
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("span", { className: "muted", children: /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Link, { href: "/live2d", children: "\u2190 Live2D" }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("p", { className: "error", children: error })
    ] });
  }
  if (!view) return /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("p", { className: "muted px-7 pt-5", children: "\u8BFB\u53D6 Live2D\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime28.jsx)("div", { className: "h-full overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Live2dProject, { initial: view }) });
}

// packages/ui/src/hub/hub-index.tsx
var import_react25 = require("react");
var import_jsx_runtime29 = require("react/jsx-runtime");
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
  if (state.status === "error") return "\u8BFB\u53D6\u5931\u8D25";
  return text;
}
function HubIndex() {
  const [comic, setComic] = (0, import_react25.useState)({ status: "loading" });
  const [script, setScript] = (0, import_react25.useState)({ status: "loading" });
  const [dub, setDub] = (0, import_react25.useState)({ status: "loading" });
  const [live, setLive] = (0, import_react25.useState)({ status: "loading" });
  const [services, setServices] = (0, import_react25.useState)({ status: "loading" });
  (0, import_react25.useEffect)(() => {
    let cancelled = false;
    void Promise.all([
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
        return {
          speakers: Number(summary.speakerCount ?? 0),
          refMissing: Array.isArray(summary.refMissing) ? summary.refMissing.length : 0
        };
      }),
      load("/live2d", (body) => {
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          exported: projects.filter((item) => Boolean(item.exported)).length
        };
      }),
      load("/services", (body) => {
        const list = Array.isArray(body.services) ? body.services : [];
        return {
          total: list.length,
          listening: list.filter((item) => Boolean(item.listening)).length
        };
      })
    ]).then(([comicState, scriptState, dubState, liveState, serviceState]) => {
      if (cancelled) return;
      setComic(comicState);
      setScript(scriptState);
      setDub(dubState);
      setLive(liveState);
      setServices(serviceState);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const listening = services.status === "ok" ? services.data.listening : 0;
  return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "h-full overflow-auto bg-ws-bg px-7 pt-5 pb-10 font-ws-sans text-ws-text", children: [
    /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h1", { className: "m-0 text-[22px] font-semibold", children: "\u6982\u89C8" }),
    /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "mt-2 mb-5 text-[13px] text-ws-dim", children: "\u672C\u673A\u8FD9\u51E0\u5757\u5DE5\u5177\u73B0\u5728\u7684\u6570\u91CF\u3002\u70B9\u8FDB\u4E00\u5F20\u5361\u7EE7\u7EED\u505A\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/comic", className: "block text-ws-text no-underline", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Card, { title: "\u6F2B\u753B", actions: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pill, { children: "\u51FA\u56FE" }), children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: statLine(
        comic,
        comic.status === "ok" ? `${comic.data.projects} \u4E2A\u9879\u76EE \xB7 \u5DF2\u51FA\u56FE ${comic.data.generated} \u683C \xB7 \u6210\u54C1 ${comic.data.pages} \u9875` : ""
      ) }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/script", className: "block text-ws-text no-underline", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Card, { title: "\u811A\u672C", actions: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pill, { children: "\u5199\u7A3F" }), children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: statLine(
        script,
        script.status === "ok" ? `${script.data.scripts} \u4EFD\u7A3F \xB7 \u5DF2\u4EA4\u63A5 ${script.data.handedOff}` : ""
      ) }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/dub", className: "block text-ws-text no-underline", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Card, { title: "\u6709\u58F0", actions: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pill, { children: "\u914D\u97F3" }), children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: statLine(
        dub,
        dub.status === "ok" ? `${dub.data.speakers} \u4E2A\u8BF4\u8BDD\u4EBA \xB7 \u7F3A\u53C2\u8003\u97F3 ${dub.data.refMissing}` : ""
      ) }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/live2d", className: "block text-ws-text no-underline", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Card, { title: "Live2D", actions: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pill, { children: "\u6A21\u578B" }), children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: statLine(
        live,
        live.status === "ok" ? `${live.data.projects} \u4E2A\u9879\u76EE \xB7 \u5DF2\u5BFC\u51FA ${live.data.exported}` : ""
      ) }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Link, { href: "/services", className: "block text-ws-text no-underline", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
        Card,
        {
          title: "\u670D\u52A1",
          actions: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pill, { state: listening > 0 ? "on" : "off", children: listening > 0 ? `${listening} \u4E2A\u5728\u542C` : "\u670D\u52A1" }),
          children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: statLine(services, services.status === "ok" ? `${services.data.listening} \u4E2A\u5728\u542C` : "") })
        }
      ) })
    ] })
  ] });
}

// packages/plugin/.build/styles.ts
var STYLESHEET = '/*! tailwindcss v4.3.3 | MIT License | https://tailwindcss.com */\n@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b)))){*,:before,:after,::backdrop{--tw-rotate-x:initial;--tw-rotate-y:initial;--tw-rotate-z:initial;--tw-skew-x:initial;--tw-skew-y:initial;--tw-border-style:solid;--tw-leading:initial;--tw-font-weight:initial;--tw-tracking:initial;--tw-shadow:0 0 #0000;--tw-shadow-color:initial;--tw-shadow-alpha:100%;--tw-inset-shadow:0 0 #0000;--tw-inset-shadow-color:initial;--tw-inset-shadow-alpha:100%;--tw-ring-color:initial;--tw-ring-shadow:0 0 #0000;--tw-inset-ring-color:initial;--tw-inset-ring-shadow:0 0 #0000;--tw-ring-inset:initial;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-offset-shadow:0 0 #0000;--tw-outline-style:solid;--tw-blur:initial;--tw-brightness:initial;--tw-contrast:initial;--tw-grayscale:initial;--tw-hue-rotate:initial;--tw-invert:initial;--tw-opacity:initial;--tw-saturate:initial;--tw-sepia:initial;--tw-drop-shadow:initial;--tw-drop-shadow-color:initial;--tw-drop-shadow-alpha:100%;--tw-drop-shadow-size:initial}}}@layer theme{.ws-app,.ws-scope{--color-black:#000;--spacing:.25rem;--font-weight-medium:500;--font-weight-semibold:600;--tracking-normal:0em;--leading-relaxed:1.625;--radius-sm:.25rem;--radius-lg:.5rem;--radius-xl:.75rem;--color-ws-bg:var(--dsw-alias-bg-base);--color-ws-surface:var(--dsw-alias-bg-layer-1);--color-ws-raised:var(--dsw-alias-bg-layer-2);--color-ws-border:var(--dsw-alias-border-l1);--color-ws-text:var(--dsw-alias-label-primary);--color-ws-dim:var(--dsw-alias-label-secondary);--color-ws-idle:var(--dsw-alias-state-idle-primary);--color-ws-ok:var(--dsw-alias-state-success-primary);--color-ws-bad:var(--dsw-alias-state-error-primary);--color-ws-warn:var(--dsw-alias-state-warn-primary);--color-ws-brand:var(--dsw-alias-brand-primary);--font-ws-sans:"Segoe UI", "Microsoft YaHei", sans-serif;--font-ws-mono:Consolas, "Cascadia Mono", monospace}}@layer base{.ws-app{color:var(--color-ws-text);background:var(--color-ws-bg);font-family:var(--font-ws-sans);--bg:var(--color-ws-bg);--panel:var(--color-ws-surface);--panel-2:var(--color-ws-raised);--line:var(--color-ws-border);--text:var(--color-ws-text);--muted:var(--color-ws-dim);--accent:var(--color-ws-brand);--ok:var(--color-ws-ok);--warn:var(--color-ws-warn);--bad:var(--color-ws-bad);--font:var(--font-ws-sans);--mono:var(--font-ws-mono);-webkit-font-smoothing:antialiased}.ws-app *,.ws-app :before,.ws-app :after{box-sizing:border-box}.ws-app :focus-visible{outline:2px solid var(--color-ws-brand);outline-offset:2px}}@layer components{.ws-card{border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);background-color:var(--color-ws-surface);padding-inline:calc(var(--spacing) * 3.5);padding-block:calc(var(--spacing) * 3);border-radius:10px}.ws-btn{appearance:none;justify-content:center;align-items:center;gap:calc(var(--spacing) * 1.5);border-radius:var(--radius-lg);border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);padding-inline:calc(var(--spacing) * 3.5);color:var(--color-ws-text);background-color:#0000;padding-block:7px;font-size:12.5px;display:inline-flex}.ws-btn-primary{border-color:var(--color-ws-brand);color:var(--color-ws-brand)}.ws-btn-danger{border-color:var(--color-ws-bad);color:var(--color-ws-bad)}.ws-field{box-sizing:border-box;appearance:none;border-radius:var(--radius-lg);border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);background-color:var(--color-ws-bg);width:100%;padding-inline:calc(var(--spacing) * 2.5);padding-block:calc(var(--spacing) * 1.5);font-family:var(--font-ws-mono);color:var(--color-ws-text);font-size:12.5px}.ws-eyebrow{margin-bottom:calc(var(--spacing) * 2);--tw-font-weight:var(--font-weight-semibold);font-size:11px;font-weight:var(--font-weight-semibold);--tw-tracking:.08em;letter-spacing:.08em;color:var(--color-ws-dim);text-transform:uppercase;align-items:center;display:flex}.ws-pill{border-style:var(--tw-border-style);border-width:1px;border-color:var(--color-ws-border);padding-inline:calc(var(--spacing) * 2);color:var(--color-ws-dim);border-radius:3.40282e38px;align-items:center;padding-block:1px;font-size:11px;display:inline-flex}.ws-pill-on{border-color:var(--color-ws-ok);color:var(--color-ws-ok)}.ws-pill-off{border-color:var(--color-ws-idle);color:var(--color-ws-idle)}}@layer utilities{.collapse{visibility:collapse}.invisible{visibility:hidden}.visible{visibility:visible}.sr-only{clip-path:inset(50%);white-space:nowrap;border-width:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.fixed{position:fixed}.relative{position:relative}.static{position:static}.sticky{position:sticky}.inset-0{inset:0}.z-50{z-index:50}.m-0{margin:0}.mt-0\\.5{margin-top:calc(var(--spacing) * .5)}.mt-1{margin-top:var(--spacing)}.mt-1\\.5{margin-top:calc(var(--spacing) * 1.5)}.mt-2{margin-top:calc(var(--spacing) * 2)}.mt-3{margin-top:calc(var(--spacing) * 3)}.mt-4{margin-top:calc(var(--spacing) * 4)}.mr-1\\.5{margin-right:calc(var(--spacing) * 1.5)}.-mb-px{margin-bottom:-1px}.mb-0{margin-bottom:0}.mb-3{margin-bottom:calc(var(--spacing) * 3)}.mb-4{margin-bottom:calc(var(--spacing) * 4)}.mb-5{margin-bottom:calc(var(--spacing) * 5)}.ml-1\\.5{margin-left:calc(var(--spacing) * 1.5)}.ml-2{margin-left:calc(var(--spacing) * 2)}.box-border{box-sizing:border-box}.block{display:block}.flex{display:flex}.grid{display:grid}.hidden{display:none}.inline{display:inline}.inline-block{display:inline-block}.inline-flex{display:inline-flex}.table{display:table}.size-3\\.5{width:calc(var(--spacing) * 3.5);height:calc(var(--spacing) * 3.5)}.size-\\[7px\\]{width:7px;height:7px}.h-10{height:calc(var(--spacing) * 10)}.h-full{height:100%}.max-h-48{max-height:calc(var(--spacing) * 48)}.min-h-0{min-height:0}.w-10{width:calc(var(--spacing) * 10)}.w-\\[54px\\]{width:54px}.w-\\[60px\\]{width:60px}.w-\\[140px\\]{width:140px}.w-full{width:100%}.max-w-\\[560px\\]{max-width:560px}.min-w-0{min-width:0}.flex-1{flex:1}.flex-none{flex:none}.grow{flex-grow:1}.border-collapse{border-collapse:collapse}.transform{transform:var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,)}.cursor-default{cursor:default}.cursor-pointer{cursor:pointer}.resize{resize:both}.\\[grid-template-columns\\:repeat\\(auto-fit\\,minmax\\(220px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.\\[grid-template-columns\\:repeat\\(auto-fit\\,minmax\\(320px\\,1fr\\)\\)\\]{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}.grid-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}.flex-col{flex-direction:column}.flex-wrap{flex-wrap:wrap}.items-baseline{align-items:baseline}.items-center{align-items:center}.items-start{align-items:flex-start}.justify-between{justify-content:space-between}.justify-center{justify-content:center}.justify-end{justify-content:flex-end}.gap-1{gap:var(--spacing)}.gap-1\\.5{gap:calc(var(--spacing) * 1.5)}.gap-2{gap:calc(var(--spacing) * 2)}.gap-2\\.5{gap:calc(var(--spacing) * 2.5)}.gap-3{gap:calc(var(--spacing) * 3)}.gap-3\\.5{gap:calc(var(--spacing) * 3.5)}.gap-4{gap:calc(var(--spacing) * 4)}.gap-x-3{column-gap:calc(var(--spacing) * 3)}.gap-y-1{row-gap:var(--spacing)}.truncate{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.overflow-auto{overflow:auto}.overflow-hidden{overflow:hidden}.rounded-\\[10px\\]{border-radius:10px}.rounded-full{border-radius:3.40282e38px}.rounded-lg{border-radius:var(--radius-lg)}.rounded-sm{border-radius:var(--radius-sm)}.rounded-xl{border-radius:var(--radius-xl)}.border{border-style:var(--tw-border-style);border-width:1px}.border-t{border-top-style:var(--tw-border-style);border-top-width:1px}.border-b{border-bottom-style:var(--tw-border-style);border-bottom-width:1px}.border-b-2{border-bottom-style:var(--tw-border-style);border-bottom-width:2px}.border-transparent{border-color:#0000}.border-ws-bad{border-color:var(--color-ws-bad)}.border-ws-border{border-color:var(--color-ws-border)}.border-ws-brand{border-color:var(--color-ws-brand)}.border-ws-ok{border-color:var(--color-ws-ok)}.border-ws-warn{border-color:var(--color-ws-warn)}.bg-black\\/45{background-color:#00000073}@supports (color:color-mix(in lab, red, red)){.bg-black\\/45{background-color:color-mix(in oklab, var(--color-black) 45%, transparent)}}.bg-ws-bad{background-color:var(--color-ws-bad)}.bg-ws-bg{background-color:var(--color-ws-bg)}.bg-ws-ok{background-color:var(--color-ws-ok)}.bg-ws-surface{background-color:var(--color-ws-surface)}.object-cover{object-fit:cover}.p-5{padding:calc(var(--spacing) * 5)}.p-6{padding:calc(var(--spacing) * 6)}.px-2{padding-inline:calc(var(--spacing) * 2)}.px-3{padding-inline:calc(var(--spacing) * 3)}.px-4{padding-inline:calc(var(--spacing) * 4)}.px-7{padding-inline:calc(var(--spacing) * 7)}.px-8{padding-inline:calc(var(--spacing) * 8)}.py-1{padding-block:var(--spacing)}.py-1\\.5{padding-block:calc(var(--spacing) * 1.5)}.py-2{padding-block:calc(var(--spacing) * 2)}.py-2\\.5{padding-block:calc(var(--spacing) * 2.5)}.py-4{padding-block:calc(var(--spacing) * 4)}.pt-5{padding-top:calc(var(--spacing) * 5)}.pt-7{padding-top:calc(var(--spacing) * 7)}.pb-1\\.5{padding-bottom:calc(var(--spacing) * 1.5)}.pb-10{padding-bottom:calc(var(--spacing) * 10)}.text-left{text-align:left}.font-ws-mono{font-family:var(--font-ws-mono)}.font-ws-sans{font-family:var(--font-ws-sans)}.text-\\[11\\.5px\\]{font-size:11.5px}.text-\\[11px\\]{font-size:11px}.text-\\[12\\.5px\\]{font-size:12.5px}.text-\\[12px\\]{font-size:12px}.text-\\[13px\\]{font-size:13px}.text-\\[15px\\]{font-size:15px}.text-\\[18px\\]{font-size:18px}.text-\\[20px\\]{font-size:20px}.text-\\[22px\\]{font-size:22px}.leading-relaxed{--tw-leading:var(--leading-relaxed);line-height:var(--leading-relaxed)}.font-medium{--tw-font-weight:var(--font-weight-medium);font-weight:var(--font-weight-medium)}.font-semibold{--tw-font-weight:var(--font-weight-semibold);font-weight:var(--font-weight-semibold)}.tracking-normal{--tw-tracking:var(--tracking-normal);letter-spacing:var(--tracking-normal)}.whitespace-pre-wrap{white-space:pre-wrap}.text-ws-bad{color:var(--color-ws-bad)}.text-ws-brand{color:var(--color-ws-brand)}.text-ws-dim{color:var(--color-ws-dim)}.text-ws-text{color:var(--color-ws-text)}.text-ws-warn{color:var(--color-ws-warn)}.normal-case{text-transform:none}.no-underline{text-decoration-line:none}.accent-\\[var\\(--color-ws-brand\\)\\]{accent-color:var(--color-ws-brand)}.opacity-50{opacity:.5}.ring{--tw-ring-shadow:var(--tw-ring-inset,) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color,currentcolor);box-shadow:var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)}.outline{outline-style:var(--tw-outline-style);outline-width:1px}.filter{filter:var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,)}.outline-none{--tw-outline-style:none;outline-style:none}.last\\:border-b-0:last-child{border-bottom-style:var(--tw-border-style);border-bottom-width:0}}@keyframes ps-spin{to{transform:rotate(360deg)}}.ws-app *{box-sizing:border-box}.ws-app html,.ws-app body{background:var(--bg);min-height:100%;color:var(--text);font-family:var(--font);margin:0}.ws-app a{color:var(--accent);text-underline-offset:.18em;text-decoration:none}.ws-app a:hover{text-decoration:underline}.ws-app input,.ws-app textarea{caret-color:var(--text)}.ws-app .row.between{justify-content:space-between}.ws-app .row.baseline{align-items:baseline}.ws-app .row.tight{gap:5px}.ws-app .row.snug{gap:4px}.ws-app .pill.spaced{margin-left:8px}.ws-app .pill-row{flex-wrap:wrap;gap:5px;display:flex}.ws-app main{max-width:1080px;margin-inline:auto;padding:22px 28px 48px}.ws-app h1{margin:0 0 8px;font-size:22px;font-weight:650}.ws-app h2{margin:22px 0 10px;font-size:16px}.ws-app .section-h{margin:12px 0 6px;font-size:14px}.ws-app p.lead{color:var(--muted);margin:0 0 18px}.ws-app .grid{gap:12px;display:grid}.ws-app .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px}.ws-app .card header{justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;display:flex}.ws-app .muted{color:var(--muted);font-size:13px}.ws-app .row{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.ws-app .stack{gap:8px;display:grid}.ws-app label{color:var(--muted);gap:4px;font-size:13px;display:grid}.ws-app ::placeholder{color:var(--muted);opacity:1}.ws-app input,.ws-app textarea,.ws-app select,.ws-app button{font:inherit;color:var(--text);background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px}.ws-app textarea{resize:vertical;min-height:120px}.ws-app button{cursor:pointer;background:#3a3324}.ws-app button.primary{background:#8a5a22;border-color:#a56b2c}.ws-app button:hover:not(:disabled){border-color:var(--accent)}.ws-app button.primary:hover:not(:disabled){background:#9a6830}.ws-app button:disabled{opacity:.55;cursor:not-allowed}.ws-app input.port{width:96px}.ws-app :focus-visible{outline:2px solid var(--accent);outline-offset:2px}.ws-app input:focus-visible,.ws-app textarea:focus-visible,.ws-app select:focus-visible{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}.ws-app button:active:not(:disabled){transform:translateY(1px)}.ws-app button:focus:not(:focus-visible){outline:none}.ws-app ::selection{background:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-app ::selection{background:color-mix(in srgb, var(--accent) 40%, transparent)}}.ws-app ::selection{color:var(--text)}.ws-app .sr-only{clip:rect(0, 0, 0, 0);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.ws-app *{scrollbar-color:var(--line) transparent;scrollbar-width:thin}.ws-app ::-webkit-scrollbar{width:10px;height:10px}.ws-app ::-webkit-scrollbar-track{background:0 0}.ws-app ::-webkit-scrollbar-thumb{background:var(--line);border:2px solid var(--bg);border-radius:999px}.ws-app ::-webkit-scrollbar-thumb:hover{background:#4b5343}.ws-app .pill{border:1px solid var(--line);white-space:nowrap;border-radius:999px;flex-shrink:0;padding:2px 8px;font-size:12px}.ws-app .pill.on{color:var(--ok);border-color:#3f5a38}.ws-app .pill.off{color:var(--muted)}.ws-app .pill.wait{color:var(--warn)}.ws-app .pill.bad{color:var(--bad)}.ws-app .log{font-family:var(--mono);white-space:pre-wrap;background:#10130d;border-radius:8px;max-height:280px;margin:0;padding:10px;font-size:12px;overflow:auto}.ws-app .clip{border-bottom:1px solid var(--line);grid-template-columns:24px 1fr;align-items:center;gap:8px;padding:8px 0;display:grid}.ws-app audio{width:100%;height:32px}.ws-app .error{color:var(--bad)}.ws-app .launch-error{white-space:pre-wrap;max-height:160px;color:var(--bad);margin:0;font-size:12px;line-height:1.45;overflow:auto}.ws-app table{border-collapse:collapse;width:100%;font-size:14px}.ws-app td,.ws-app th{text-align:left;border-bottom:1px solid var(--line);padding:8px 6px}.ws-app form.stack{max-width:720px}.ws-app .two{grid-template-columns:1fr 1fr;gap:8px;display:grid}.ws-app img.preview{border-radius:8px;max-width:100%}.ws-app .hub{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}.ws-app a.hub-card{color:var(--text);border-color:var(--line);display:block}.ws-app a.hub-card:hover{border-color:var(--accent);background:var(--panel-2);text-decoration:none}.ws-app a.hub-card header strong{font-size:17px}.ws-app .hub-stat{color:var(--muted);margin:10px 0 0;font-size:13px}.ws-app .hub-stat strong{color:var(--text)}.ws-app .work-list,.ws-app .doc-list{margin:8px 0 0;padding:0;list-style:none}.ws-app .work-list li,.ws-app .doc-list li{border-bottom:1px solid var(--line);align-items:baseline;gap:8px 16px;padding:8px 0;display:grid}.ws-app .work-list li{grid-template-columns:minmax(0,1fr) auto auto}.ws-app .doc-list li{grid-template-columns:6.5em minmax(0,1fr)}.ws-app .doc-list code{overflow-wrap:anywhere}.ws-app code{font-family:var(--mono);background:var(--panel-2);border-radius:5px;padding:1px 5px;font-size:12px}.ws-app .proj-grid{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}.ws-app a.proj-card{color:var(--text);border-color:var(--line);gap:6px;display:grid}.ws-app a.proj-card:hover{border-color:var(--accent);background:var(--panel-2);text-decoration:none}.ws-app a.proj-card header{margin-bottom:0}.ws-app .proj-meta{margin:0}.ws-app .proj-bar{background:var(--panel-2);border-radius:999px;height:5px;overflow:hidden}.ws-app .proj-bar span{background:var(--accent);height:100%;display:block}.ws-app .create-form-inline{gap:9px;display:grid}.ws-app .create-form-inline header{margin-bottom:0}.ws-app main:has(.comic-shell){flex-direction:column;max-width:2200px;height:100vh;display:flex;overflow:hidden}.ws-app .comic-shell{flex:auto;grid-template:"head head""left right"minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr);gap:14px 18px;min-height:0;margin-top:14px;display:grid}.ws-app .comic-head{grid-area:head}.ws-app .ws-left{grid-area:left}.ws-app .ws-right{grid-area:right}.ws-app .ws-left,.ws-app .ws-right{overscroll-behavior:contain;align-content:start;gap:10px;min-width:0;min-height:0;display:grid;overflow-y:auto}.ws-app .ws-left{scrollbar-gutter:stable;grid-auto-rows:min-content}.ws-app .ws-right{scrollbar-gutter:stable;padding-left:12px;padding-right:12px}.ws-app .comic-main{min-width:0}.ws-app .queue{background:var(--panel);border:1px solid var(--line);border-radius:10px;gap:7px;padding:11px 12px;display:grid}.ws-app .queue-head{flex-wrap:wrap;align-items:baseline;gap:8px;display:flex}.ws-app .queue-live{color:var(--accent);margin:0;font-size:12.5px}.ws-app .queue-live:empty{display:none}.ws-app .ref-picked{align-items:center;gap:10px;margin:6px 0 2px;font-size:12.5px;display:flex}.ws-app .ref-picked img{border:1px solid var(--line);background:#10130d;border-radius:6px;width:72px;height:auto}.ws-app .ref-box input[type=file]{width:100%;min-width:0;font-size:12.5px}.ws-app .ref-box{border:1px solid var(--line);border-radius:10px;margin:12px 0 4px;padding:10px 12px 8px}.ws-app .ref-box legend{color:var(--muted);padding:0 6px;font-size:12.5px}.ws-app .ref-list{margin:4px 0 8px;padding:0;list-style:none}.ws-app .ref-list li{border-bottom:1px solid var(--line);flex-wrap:wrap;align-items:center;gap:8px;padding:4px 0;font-size:12.5px;display:flex}@supports (color:color-mix(in lab, red, red)){.ws-app .ref-list li{border-bottom:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .ref-list li:last-child{border-bottom:0}.ws-app .ref-list code{font-size:12px}.ws-app .ref-list span.muted{flex:auto}.ws-app .lora-row{border-bottom:1px solid var(--line);grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 12px;padding:8px 0;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .lora-row{border-bottom:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .lora-row:last-of-type{border-bottom:0}.ws-app label.lora-on{align-items:center;gap:7px;min-width:0;font-size:12.5px;display:flex}.ws-app .lora-strength{flex-wrap:nowrap;align-items:center;gap:7px}.ws-app .lora-strength input[type=range]{width:140px}.ws-app .lora-strength code{text-align:right;min-width:3.2em;font-size:12px}.ws-app .lora-trigger,.ws-app .lora-note{grid-column:1/-1;font-size:12px;line-height:1.45}.ws-app .lora-note{opacity:.85}.ws-app .lora-group{margin-top:14px}.ws-app .lora-group:first-child{margin-top:4px}.ws-app .lora-group>strong{margin:0 0 2px;font-size:13px;display:block}.ws-app .lora-tabcount{font-variant-numeric:tabular-nums;margin-left:6px}.ws-app .denoise-row{align-items:center;gap:8px}.ws-app .denoise-row input[type=range]{flex:auto;min-width:0}.ws-app .denoise-row code{text-align:right;min-width:3.2em}.ws-app .queue-actions{align-items:center;gap:8px}.ws-app .queue-actions>button.primary{flex:0 auto}.ws-app .queue-list{gap:4px;margin:0;padding:0;list-style:none;display:grid}.ws-app button.queue-item{text-align:left;background:var(--panel-2);width:100%;color:var(--text);border:1px solid #0000;border-radius:8px;align-items:baseline;gap:8px;padding:5px 8px;font-size:12.5px;display:flex}.ws-app button.queue-item:hover{border-color:var(--accent)}.ws-app .queue-name{font-weight:650;font-family:var(--mono);flex:none;font-size:12px}.ws-app .queue-missing{color:var(--muted);font-family:var(--mono);flex:auto;font-size:12px}.ws-app .queue-eta{color:var(--muted);flex:none;font-size:11.5px}.ws-app .queue-note{margin:0;font-size:12.5px}.ws-app .comic-shell .comic-actions{z-index:auto;width:auto;max-height:none;box-shadow:none;position:static;inset:auto;overflow:visible}.ws-app .comic-shell .acts-bottom{background:var(--bg);border-top:1px solid var(--line);z-index:3;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px;padding:8px 0;display:flex;position:sticky;bottom:0;box-shadow:0 -6px 12px #00000047}.ws-app .comic-shell .acts-bottom>button.primary,.ws-app .comic-shell .acts-bottom>button.big{flex:0 auto}.ws-app .comic-main .muted{line-height:1.5}.ws-app textarea.unfilled{border-color:var(--warn);color:var(--warn)}.ws-app .comic-head{flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;display:flex}.ws-app .comic-head h1{margin-bottom:4px}.ws-app .comic-actions{z-index:60;background:var(--panel);width:300px;max-height:58vh;position:fixed;bottom:14px;left:14px;overflow:auto}@supports (color:color-mix(in lab, red, red)){.ws-app .comic-actions{background:color-mix(in srgb, var(--panel) 94%, black)}}.ws-app .comic-actions{border:1px solid var(--line);border-radius:14px;gap:10px;padding:12px;display:grid;box-shadow:0 12px 34px #00000073}.ws-app .comic-actions.collapsed{width:auto;padding:8px 10px}.ws-app .comic-actions header{justify-content:space-between;align-items:center;display:flex}.ws-app .comic-actions .collapse-btn{border:1px solid var(--line);color:var(--muted);background:0 0;border-radius:8px;padding:4px 9px;font-size:13px}.ws-app .comic-actions .collapse-btn:hover{color:var(--text);border-color:var(--accent)}.ws-app .acts-status,.ws-app .acts-report{gap:3px;font-size:12px;display:grid}.ws-app .acts-group{gap:3px;display:grid}.ws-app .acts-group.separated{border-top:1px solid var(--line);padding-top:9px}.ws-app .comic-actions button.wide{text-align:center;width:100%}.ws-app .comic-actions button.danger{background:#5a2a22;border-color:#7d3a2c}.ws-app .comic-actions .hint{color:var(--muted);margin:0 0 7px;font-size:11.5px;line-height:1.5}.ws-app .comic-actions button.big{padding:11px 12px;font-size:14px;font-weight:600}.ws-app .acts-row{gap:6px;display:flex}.ws-app .acts-row button.grow{text-align:center;flex:1 1 0}.ws-app .acts-sub{background:var(--panel-2);gap:3px;padding:6px 8px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .acts-sub{background:color-mix(in srgb, var(--panel-2) 55%, transparent)}}.ws-app .acts-sub{border-radius:8px}.ws-app .comic-actions button.disclosure{color:var(--muted);background:0 0;border:none;justify-self:start;align-items:center;gap:6px;padding:2px 0;font-size:12.5px;display:flex}.ws-app .comic-actions button.disclosure:hover,.ws-app .comic-actions button.disclosure[aria-expanded=true]{color:var(--text)}.ws-app .collapsed-next{color:var(--accent);margin-left:8px;font-size:12px;font-weight:500}.ws-app .comic-actions .hint.on-demand{clip-path:inset(50%);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden}.ws-app .comic-actions:has(.acts-bottom:focus-within) .hint.on-demand,.ws-app .comic-actions .acts-group:focus-within .hint.on-demand{clip-path:none;white-space:normal;width:auto;height:auto;margin:0 0 7px;overflow:visible}@media (hover:hover){.ws-app .comic-actions:has(.acts-bottom:hover) .hint.on-demand,.ws-app .comic-actions .acts-group:hover .hint.on-demand{clip:auto;white-space:normal;width:auto;height:auto;margin:0 0 7px;position:static;overflow:visible}}@media (hover:none){.ws-app .comic-actions .hint.on-demand{clip:auto;white-space:normal;width:auto;height:auto;margin:0 0 7px;position:static;overflow:visible}}.ws-app .matrix-wrap{gap:8px;display:grid}.ws-app .matrix-hint{max-width:72ch;margin:0;font-size:12px}.ws-app .matrix-scroll{box-sizing:border-box;padding-bottom:6px;padding-left:7px;padding-right:7px;overflow-x:auto}.ws-app table.matrix{border-collapse:separate;border-spacing:6px;table-layout:fixed;width:100%;min-width:924px}.ws-app .mx-corner,.ws-app .mx-head,.ws-app .mx-row{color:var(--muted);text-align:left;vertical-align:bottom;white-space:nowrap;font-size:11.5px;font-weight:500}.ws-app .mx-corner{vertical-align:bottom;padding-bottom:4px}.ws-app .mx-head.current{color:var(--text)}.ws-app .mx-head.current .mx-head-name{color:var(--accent);font-weight:700}.ws-app .mx-head-name{color:var(--text);font-size:12.5px;font-weight:650;display:block}.ws-app .mx-head-style{font-family:var(--mono);color:var(--accent);font-size:11px;display:block}.ws-app .mx-head-count{font-size:11px;display:block}.ws-app .mx-head.current:after{content:"\u5F53\u524D";color:#1a1c14;background:var(--accent);border-radius:999px;margin-top:2px;padding:1px 6px;font-size:10px;display:inline-block}.ws-app .mx-row{vertical-align:middle}.ws-app .mx-row-id{color:var(--text);font-family:var(--mono);font-size:12.5px;font-weight:650;display:block}.ws-app .mx-cell{vertical-align:middle}.ws-app .mx-cell.current{background:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-app .mx-cell.current{background:color-mix(in srgb, var(--accent) 7%, transparent)}}.ws-app .mx-cell.current{border-radius:8px}.ws-app button.mx-thumb{border:1px solid var(--line);background:#10130d;border-radius:8px;width:100%;padding:0;line-height:0;display:block;overflow:hidden}.ws-app button.mx-thumb:hover{border-color:var(--accent)}.ws-app button.mx-thumb img{object-fit:cover;width:100%;height:104px;display:block}.ws-app .mx-empty{width:100%;height:104px;color:var(--muted);border:1px dashed var(--line);background:#10130d;place-items:center;font-size:11.5px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .mx-empty{border:1px dashed color-mix(in srgb, var(--line) 60%, transparent)}}.ws-app .mx-empty{border-radius:8px}@media (max-width:1100px){.ws-app table.matrix{min-width:0}}@media (max-width:700px){.ws-app table.matrix{border-spacing:3px}.ws-app .matrix-scroll{padding-left:4px;padding-right:4px}.ws-app button.mx-thumb img,.ws-app .mx-empty{height:72px}.ws-app .matrix-hint,.ws-app .mx-head-style{display:none}}.ws-app .tabs{border-bottom:1px solid var(--line);gap:4px;margin:20px 0 14px;padding:0;display:flex}.ws-app .tabs button{color:var(--muted);background:0 0;border:1px solid #0000;border-bottom-width:2px;border-radius:8px 8px 0 0;padding:8px 14px}.ws-app .tabs button.active{color:var(--text);border-bottom-color:var(--accent);background:var(--panel)}.ws-app .tab-body{min-height:200px}.ws-app .prompt-block{gap:8px;margin-bottom:6px;display:grid}.ws-app .prompt-block header{flex-wrap:wrap;align-items:baseline}.ws-app .progress-strip{z-index:30;background:var(--panel);border:1px solid var(--line);border-radius:12px;gap:7px;margin:12px 0;padding:10px 12px;display:grid;position:sticky;top:0}.ws-app .progress-strip.live{border-color:var(--accent)}.ws-app .ps-head{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.ws-app .ps-count{color:var(--muted);font-size:13px}.ws-app .ps-count strong{color:var(--text);font-size:15px}.ws-app .ps-current{font-size:13px;font-family:var(--mono);color:var(--accent);align-items:center;gap:6px;display:inline-flex}.ws-app .ps-eta{color:var(--muted);font-size:13px}.ws-app .ps-cancel{margin-left:auto}.ws-app .ps-bar{background:var(--panel-2);border-radius:999px;height:6px;overflow:hidden}.ws-app .ps-bar span{background:var(--accent);height:100%;transition:width .3s;display:block}.ws-app .ps-cells{flex-wrap:wrap;gap:4px;display:flex}.ws-app .ps-cell{border:1px solid var(--line);background:var(--panel-2);border-radius:4px;width:14px;height:14px}.ws-app .ps-cell.queued{background:#4a4326;border-color:#6b5f31}.ws-app .ps-cell.running{background:var(--accent);border-color:var(--accent)}.ws-app .ps-cell.done{background:var(--ok);border-color:var(--ok)}.ws-app .ps-cell.failed{background:var(--bad);border-color:var(--bad)}.ws-app .ps-cell.skipped{background:var(--line)}.ws-app .ps-note{margin:0}.ws-app .ps-spinner{border:2px solid var(--accent);border-radius:50%;width:11px;height:11px;display:inline-block}@supports (color:color-mix(in lab, red, red)){.ws-app .ps-spinner{border:2px solid color-mix(in srgb, var(--accent) 35%, transparent)}}.ws-app .ps-spinner{border-top-color:var(--accent);animation:.7s linear infinite ps-spin}@media (prefers-reduced-motion:reduce){.ws-app .ps-spinner{animation:none}.ws-app .ps-bar span{transition:none}.ws-app button:active:not(:disabled){transform:none}}.ws-app .ov-card.rt-running{border-color:var(--accent)}.ws-app .ov-card.rt-failed{border-color:var(--bad)}.ws-app .ov-thumb{position:relative}.ws-app .ov-badge{border:1px solid var(--line);color:var(--text);background:#10130de0;border-radius:999px;align-items:center;gap:4px;padding:2px 7px;font-size:11px;font-weight:600;display:inline-flex;position:absolute;bottom:5px;left:5px}.ws-app .ov-badge.running{color:var(--accent);border-color:var(--accent)}.ws-app .ov-badge.done{color:var(--ok);border-color:#3f5a38}.ws-app .ov-badge.failed{color:var(--bad);border-color:var(--bad)}.ws-app .ov-badge.queued{color:var(--warn);border-color:#6b5f31}.ws-app .ov-takes{border:1px solid var(--accent);color:var(--accent);background:#10130de0;border-radius:999px;align-items:center;gap:3px;padding:2px 7px;font-size:11px;font-weight:600;display:inline-flex;position:absolute;top:5px;right:5px}.ws-app button.ov-rerun{min-width:30px;min-height:26px;color:var(--muted);border-color:var(--line);background:0 0;padding:4px 8px;font-size:13px;line-height:1.2}.ws-app button.ov-rerun:hover:not(:disabled){color:var(--accent);border-color:var(--accent)}.ws-app .validate-panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;gap:8px;margin:12px 0;padding:10px 12px;display:grid}.ws-app .validate-panel.bad{border-color:var(--bad)}@supports (color:color-mix(in lab, red, red)){.ws-app .validate-panel.bad{border-color:color-mix(in srgb, var(--bad) 55%, var(--line))}}.ws-app .vp-head{flex-wrap:wrap;align-items:center;gap:10px;display:flex}.ws-app .vp-list{gap:5px;margin:0;padding:0;list-style:none;display:grid}.ws-app .vp-list li{align-items:baseline;gap:7px;font-size:13px;line-height:1.5;display:flex}.ws-app .vp-mark{text-align:center;color:#1a1c14;border-radius:4px;flex:none;width:15px;height:15px;font-size:11px;font-weight:700;line-height:15px}.ws-app .vp-mark.bad{background:var(--bad)}.ws-app .vp-mark.warn{background:var(--warn)}.ws-app button.vp-jump{font-size:12px;font-family:var(--mono);background:var(--panel-2);border:1px solid var(--line);color:var(--accent);flex:none;padding:1px 7px}.ws-app button.vp-jump:hover{border-color:var(--accent);background:#3a3324}.ws-app .vp-warn{gap:6px;display:grid}.ws-app button.vp-toggle{color:var(--muted);background:0 0;border:none;justify-self:start;padding:0;font-size:12.5px}.ws-app button.vp-toggle:hover{color:var(--text)}.ws-app .takes{gap:6px;margin-top:4px;display:grid}.ws-app .takes-head{flex-wrap:wrap;align-items:baseline;gap:8px;font-size:12.5px;display:flex}.ws-app .takes-head .muted{font-size:12.5px}.ws-app .takes-strip{flex-wrap:wrap;gap:8px;padding:2px 0 6px;display:flex}.ws-app .take{background:var(--panel-2);border:1px solid var(--line);border-radius:8px;flex:104px;gap:4px;max-width:140px;margin:0;padding:5px;display:grid}.ws-app .take img{background:#10130d;border-radius:5px;width:100%;display:block}.ws-app .take figcaption{gap:1px;font-size:11px;line-height:1.35;display:grid}.ws-app .take-actions{flex-wrap:wrap;gap:4px;display:flex}.ws-app .take-actions button{padding:1px 6px;font-size:11.5px}.ws-app .view-block{gap:8px;margin:14px 0 4px;display:grid}.ws-app .view-strip{flex-wrap:wrap;gap:8px;display:flex}.ws-app .style-string{max-width:68ch}.ws-app .view-card{text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:12px;flex:none;gap:0;width:168px;padding:0;display:grid;overflow:hidden}@media (max-width:700px){.ws-app .view-card{width:128px}.ws-app .vc-when{display:none}}.ws-app .view-card:hover{border-color:var(--accent)}.ws-app .view-card.active{border-color:var(--accent);background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--accent)}.ws-app .vc-cover{aspect-ratio:4/3;border-bottom:1px solid var(--line);background:#10130d;display:block;position:relative}.ws-app .vc-cover img{object-fit:cover;width:100%;height:100%;display:block}.ws-app .vc-cover-empty{height:100%;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line);background:#10130d;place-items:center;font-size:12px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .vc-cover-empty{box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--line) 45%, transparent)}}.ws-app .vc-here{color:#1a1c14;background:var(--accent);border-radius:999px;padding:2px 7px;font-size:11px;font-weight:600;position:absolute;top:6px;left:6px}.ws-app .vc-body{gap:5px;padding:8px 9px 9px;display:grid}.ws-app .vc-title{justify-content:space-between;align-items:baseline;gap:6px;display:flex}.ws-app .vc-when{color:var(--muted);flex:none;font-size:11px}.ws-app .vc-progress{align-items:center;gap:7px;display:flex}.ws-app .vc-bar{background:var(--panel-2);border-radius:999px;flex:auto;height:4px;overflow:hidden}.ws-app .vc-bar>span{background:var(--accent);height:100%;display:block}.ws-app .vc-count{color:var(--muted);font-variant-numeric:tabular-nums;flex:none;font-size:11.5px}.ws-app .vc-count.full{color:var(--ok)}.ws-app .vc-meta{color:var(--muted);font-size:11.5px}.ws-app .view-name{font-size:13.5px;font-weight:650}.ws-app .view-style{color:var(--accent);font-size:11.5px;font-family:var(--mono)}.ws-app .create-runs{gap:9px;display:grid}.ws-app .create-runs header{align-items:baseline;margin-bottom:0}.ws-app .style-picker{flex-wrap:wrap;gap:6px;display:flex}.ws-app button.style-chip{background:var(--panel-2);color:var(--muted);border-radius:999px;align-items:center;gap:4px;padding:5px 10px;font-size:12.5px;display:inline-flex}.ws-app button.style-chip.on{color:var(--text);background:#8a5a22;border-color:#a56b2c}.ws-app .warn-dot{background:var(--warn);color:#1a1c14;border-radius:50%;place-items:center;width:14px;height:14px;font-size:11px;font-weight:700;display:inline-grid}.ws-app button.danger{background:#5a2a22;border-color:#7d3a2c}.ws-app .settings-block{gap:8px;margin-bottom:6px;display:grid}.ws-app .settings-block header{flex-wrap:wrap;align-items:baseline}.ws-app .settings-block .two{gap:10px}.ws-app .cfg-bar{z-index:25;background:var(--panel);flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0;padding:6px 8px;display:flex;position:sticky;top:0}@supports (color:color-mix(in lab, red, red)){.ws-app .cfg-bar{background:color-mix(in srgb, var(--panel) 92%, transparent)}}.ws-app .cfg-bar{-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid var(--line);border-radius:10px}.ws-app .cfg-bar>button{color:var(--text);background:0 0;border:1px solid #0000;border-radius:8px;align-items:center;gap:5px;padding:3px 8px;font-size:12px;display:inline-flex}.ws-app .cfg-bar>button:hover{border-color:var(--accent);background:var(--panel-2)}.ws-app .cfg-k{color:var(--muted);font-size:11.5px}.ws-app .cfg-v{font-family:var(--mono);font-size:12px}.ws-app .cfg-v.warn{color:var(--warn)}.ws-app button.block-toggle{color:var(--text);background:0 0;border:none;align-items:center;gap:6px;padding:2px 0;font-size:15px;display:inline-flex}.ws-app button.block-toggle:hover{color:var(--accent)}.ws-app .block-caret{color:var(--muted);width:11px;font-size:11px}.ws-app .block-body{gap:8px;display:grid}.ws-app .block-body[hidden]{display:none}.ws-app .prompt-block,.ws-app .settings-block{padding-bottom:10px}.ws-app .warn-line{color:var(--text);background:var(--warn);margin:0;font-size:12.5px;line-height:1.55}@supports (color:color-mix(in lab, red, red)){.ws-app .warn-line{background:color-mix(in srgb, var(--warn) 12%, transparent)}}.ws-app .warn-line{border:1px solid var(--warn)}@supports (color:color-mix(in lab, red, red)){.ws-app .warn-line{border:1px solid color-mix(in srgb, var(--warn) 45%, var(--line))}}.ws-app .warn-line{border-radius:8px;padding:8px 10px}.ws-app .grid.overview{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}.ws-app .ov-card{background:var(--panel);border:1px solid var(--line);border-radius:10px;align-content:start;gap:6px;padding:8px;display:grid}.ws-app .ov-card.checked{border-color:var(--accent)}.ws-app .ov-thumb{aspect-ratio:3/4;cursor:zoom-in;width:100%;max-height:min(210px,22vh);font:inherit;color:inherit;background:#10130d;border:1px solid #0000;border-radius:7px;place-items:center;padding:0;display:grid;overflow:hidden}.ws-app .ov-thumb:hover:not(:disabled){border-color:var(--accent)}.ws-app .ov-thumb:disabled{cursor:default;opacity:1}.ws-app .ov-thumb img{object-fit:cover;width:100%;height:100%;display:block}.ws-app .ov-meta{justify-content:space-between;align-items:center;gap:6px;font-size:13px;display:flex}.ws-app .ov-scene{color:var(--text);-webkit-line-clamp:5;-webkit-box-orient:vertical;margin:0;font-size:12px;line-height:1.45;display:-webkit-box;overflow:hidden}.ws-app .ov-sub{margin:0}.ws-app .detail-layout{grid-template-columns:minmax(240px,340px) minmax(0,1fr);align-items:start;gap:18px;display:grid}.ws-app .detail-left{gap:6px;display:grid;position:sticky;top:14px}.ws-app .detail-preview{border:1px solid var(--line);background:#10130d;border-radius:10px;place-items:center;min-height:200px;display:grid;overflow:hidden}.ws-app .detail-preview img{width:100%;display:block}.ws-app .cmp-bar{flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:6px;display:flex}.ws-app .cmp-label{color:var(--muted);font-size:11.5px}.ws-app .cmp-spacer{flex:auto}.ws-app button.cmp-chip{background:var(--panel-2);border:1px solid var(--line);min-height:26px;color:var(--muted);border-radius:999px;padding:3px 9px;font-size:12px}.ws-app .cmp-chip.rerun{border-color:var(--accent)}@supports (color:color-mix(in lab, red, red)){.ws-app .cmp-chip.rerun{border-color:color-mix(in srgb, var(--accent) 55%, var(--line))}}.ws-app .cmp-chip.rerun{color:var(--accent)}.ws-app .cmp-chip.rerun:hover:not(:disabled){border-color:var(--accent)}.ws-app button.cmp-chip:hover{color:var(--text);border-color:var(--accent)}.ws-app button.cmp-chip.on{color:#1a1c14;background:var(--accent);border-color:var(--accent);font-weight:600}.ws-app button.cmp-chip.adopt{color:var(--ok);border-color:#3f5a38}.ws-app button.cmp-chip.adopt:hover{border-color:var(--ok)}.ws-app .cmp-grid{grid-template-columns:1fr 1fr;align-items:start;gap:8px;display:grid}.ws-app .detail-layout.comparing{grid-template-columns:minmax(0,1.35fr) minmax(320px,1fr)}.ws-app .stage-tag{color:#1a1c14;background:var(--accent);border-radius:999px;padding:2px 7px;font-size:11px;font-weight:600;position:absolute;top:6px;left:6px}.ws-app .bubble-stage.readonly .guide-box,.ws-app .bubble-stage.readonly .bubble-tail-dot,.ws-app .bubble-stage.readonly .guide-handle{pointer-events:none}.ws-app .bubble-stage.readonly{cursor:default}.ws-app .detail-right{gap:10px;display:grid}.ws-app .detail-right textarea{min-height:60px}.ws-app .dialogue-block{border-top:1px solid var(--line);padding-top:10px}.ws-app .dialogue-block h3{margin:0 0 8px;font-size:14px}.ws-app details.compiled summary{cursor:pointer;color:var(--muted);min-height:26px;padding:4px 0;font-size:13px}.ws-app .bubble-stage{width:100%;line-height:0;position:relative}.ws-app .bubble-stage img{-webkit-user-select:none;user-select:none;width:100%;display:block}.ws-app .bubble-stage.dragging{cursor:grabbing}.ws-app .bubble-stage.dragging.resize-n,.ws-app .bubble-stage.dragging.resize-s{cursor:ns-resize}.ws-app .bubble-stage.dragging.resize-e,.ws-app .bubble-stage.dragging.resize-w{cursor:ew-resize}.ws-app .bubble-stage.dragging.resize-ne,.ws-app .bubble-stage.dragging.resize-sw{cursor:nesw-resize}.ws-app .bubble-stage.dragging.resize-nw,.ws-app .bubble-stage.dragging.resize-se{cursor:nwse-resize}.ws-app .bubble-stage.dragging .bubble-guides{touch-action:none}.ws-app .bubble-guides{pointer-events:none;position:absolute}.ws-app .bubble-shot{pointer-events:none;will-change:transform;position:absolute}.ws-app .bubble-shot img{width:100%;height:100%;display:block}.ws-app .bubble-shot.following{opacity:.92}.ws-app .bubble-tail-svg{pointer-events:none;position:absolute;inset:0;overflow:visible}.ws-app .guide-box{pointer-events:auto;cursor:grab;background:0 0;border:1px dashed #e0a45ab3;border-radius:8px;align-items:flex-start;gap:4px;padding:4px 6px;line-height:1.3;display:flex;position:absolute;overflow:hidden}.ws-app .guide-box:hover,.ws-app .guide-box:focus-visible{border-color:var(--accent);background:#e0a45a1a}.ws-app .guide-box:active{cursor:grabbing}.ws-app .guide-box:focus-visible{outline:2px solid var(--text);outline-offset:2px;z-index:5}.ws-app .guide-box.narration{border-style:solid;border-color:var(--ok);background:0 0;border-radius:3px}.ws-app .guide-box.narration:hover,.ws-app .guide-box.narration:focus-visible{background:#8fbf7a1a}.ws-app .guide-box.bare{background:#a0a0a01a;border-style:dotted;border-color:#8c8c8c;border-radius:4px}.ws-app .guide-box.readonly{pointer-events:none;border-style:none}.ws-app .guide-warn{color:#ffe9e9;white-space:nowrap;background:#7a2f2f;border:1px solid #b45555;border-radius:4px;padding:0 5px;font-size:11px;line-height:15px;position:absolute;bottom:4px;right:4px}.ws-app .stage-tag.preview-busy{opacity:.85;left:auto;right:8px}.ws-app .guide-mark{color:#1a1c14;background:var(--accent);border-radius:4px;flex:none;padding:0 4px;font-size:11px;font-weight:700;line-height:15px}.ws-app .guide-box.narration .guide-mark{background:var(--ok)}.ws-app .guide-center{width:7px;height:7px;box-shadow:0 0 0 1.5px var(--accent);pointer-events:none;background:#fff;border-radius:50%;margin:-3.5px 0 0 -3.5px;position:absolute;top:50%;left:50%}.ws-app .guide-box.narration .guide-center{box-shadow:0 0 0 1.5px var(--ok)}.ws-app .guide-handle{z-index:4;box-sizing:border-box;border:2px solid var(--accent);pointer-events:auto;touch-action:none;background:#fff;border-radius:2px;width:11px;height:11px;position:absolute;transform:translate(-50%,-50%)}.ws-app .guide-handle.n,.ws-app .guide-handle.s{cursor:ns-resize;width:22px;height:8px}.ws-app .guide-handle.e,.ws-app .guide-handle.w{cursor:ew-resize;width:8px;height:22px}.ws-app .guide-handle.ne,.ws-app .guide-handle.sw{cursor:nesw-resize}.ws-app .guide-handle.nw,.ws-app .guide-handle.se{cursor:nwse-resize}.ws-app .guide-handle.narration{border-color:var(--ok)}.ws-app .bubble-tail-dot{z-index:5}.ws-app .bubble-tail-dot.from{background:var(--panel,#1b1e24);cursor:move;border-color:#4c8dd6;box-shadow:0 0 0 2px #4c8dd6}.ws-app .bubble-tail-dot.unset{border-style:dashed;border-color:var(--accent);box-shadow:none;background:0 0}.ws-app .bubble-tail-dot{background:var(--accent);width:13px;height:13px;box-shadow:0 0 0 2px var(--accent);pointer-events:auto;cursor:crosshair;border:2px solid #1a1c14;border-radius:50%;margin:-6.5px 0 0 -6.5px;position:absolute}.ws-app .bubble-tail-dot:before{content:"";width:26px;height:26px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}.ws-app .bubble-tail-dot:focus-visible{outline:2px solid var(--text);outline-offset:3px;z-index:6;transform:scale(1.6)}.ws-app button.toggle{background:var(--panel-2)}.ws-app button.toggle.on{background:#8a5a22;border-color:#a56b2c}.ws-app .seed-row .row,.ws-app .seed-row{align-items:center}.ws-app .seed-row input{flex:1;min-width:90px}.ws-app .seed-row button{white-space:nowrap}.ws-app .bubble-edit{border-top:1px solid var(--line);gap:5px;padding-top:6px;display:grid}.ws-app .bubble-edit .row>input{flex:1;min-width:90px}.ws-app .coords{grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:6px;display:grid}.ws-app label.coord{gap:2px;font-size:11px}.ws-app label.coord input{width:100%;padding:4px 6px;font-size:12px}.ws-app p.coord-hint{margin:0;font-size:11.5px}.ws-app .grid.pages{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.ws-app .page-fig{gap:6px;margin:0;display:grid}.ws-app .page-fig img{border:1px solid var(--line);border-radius:8px;width:100%;display:block}.ws-app .page-fig a{display:block}.ws-app .page-empty{border:1px dashed var(--line);border-radius:8px;place-items:center;min-height:160px;display:grid}.ws-app img.contact-img{border:1px solid var(--line);border-radius:8px;width:100%;display:block}.ws-app .export-bar{gap:8px;margin-bottom:4px;display:grid}.ws-app .export-bar header{align-items:baseline;margin-bottom:0}.ws-app label.check{color:var(--text);align-items:center;gap:6px;font-size:13px}.ws-app label.check input{margin:0}@media (max-width:700px){.ws-app main:has(.comic-shell){height:auto;min-height:100vh;overflow:visible}.ws-app .comic-shell{grid-template-rows:auto auto auto;min-height:0}.ws-app .ws-left,.ws-app .ws-right{max-height:none;overflow:visible}.ws-app .comic-shell .acts-bottom{position:static}}@media (max-width:1100px){.ws-app .comic-shell{grid-template:"head""right"minmax(120px,1fr)"left"minmax(120px,1fr)/1fr;gap:12px;min-height:0}.ws-app .ws-left,.ws-app .ws-right{min-height:0;max-height:none;overflow-y:auto}.ws-app .detail-layout{grid-template-columns:1fr}.ws-app .detail-left{position:static}.ws-app button.cmp-chip.cmp-side{display:none}}.ws-app button.icon{color:var(--muted);background:0 0;padding:4px 9px;line-height:1}.ws-app button.icon:hover{color:var(--bad)}.ws-app .left-tabs{flex-wrap:wrap;margin:4px 0 10px}.ws-app .left-tabs button{padding:5px 10px;font-size:12px}.ws-app .left-tabbody>.card,.ws-app .left-tabbody>.view-block{margin-top:0}.ws-app .dub-speakers{margin:0;padding:0;list-style:none}.ws-app .dub-blockers{color:var(--bad);margin:0;padding-left:18px}.ws-app details.dub-register:not([open])>form{display:none}.ws-app .dub-register summary{cursor:pointer;color:var(--accent)}.ws-app .dub-register summary:hover{text-decoration:underline}.ws-app .dub-register form{margin-top:10px}.ws-app main:has(.dub-work){max-width:1120px}.ws-app .dub-work{grid-template-columns:minmax(0,1fr) 300px;align-items:start;gap:16px;display:grid}.ws-app .dub-stage{grid-area:1/2;min-width:0;position:sticky;top:12px}.ws-app .dub-script{grid-area:1/1;min-width:0}.ws-app .dub-stage>*{min-width:0}.ws-app .dub-stage select{field-sizing:fixed;width:100%;max-width:100%}.ws-app .dub-stage>button.primary{justify-self:stretch;width:100%;max-width:100%}.ws-app .dub-stage video{object-fit:contain;width:auto;max-width:100%;max-height:46vh;margin-inline:auto;display:block}.ws-app .dub-page h2{margin:0;font-size:15px;font-weight:650}.ws-app .dub-page h2 .muted{font-weight:400}.ws-app .dub-shot{border-top:1px solid var(--line);grid-template-columns:76px minmax(0,1fr);gap:12px;margin-top:12px;padding-top:12px;display:grid}.ws-app .dub-shot img{background:#10130d;border-radius:6px;width:76px;height:auto}.ws-app .dub-line{gap:6px;display:grid}.ws-app .dub-line+.dub-line{padding-top:8px}.ws-app .dub-say{margin:0;font-size:15px;line-height:1.45}.ws-app .dub-zh{margin:0}.ws-app .dub-controls{flex-wrap:wrap;align-items:end;gap:8px;display:flex}.ws-app .dub-controls label{width:9.5rem;min-width:0;max-width:100%}.ws-app .dub-controls select{field-sizing:fixed;width:100%}.ws-app .dub-log{white-space:pre-wrap;font-family:var(--mono);background:var(--panel-2);border-radius:8px;max-height:180px;margin:0;padding:8px 10px;font-size:12px;overflow:auto}.ws-app .dub-line p{margin:0}.ws-app .dub-fail{border-left:3px solid var(--bad);background:#b455551a;border-radius:0 8px 8px 0;justify-items:start;gap:6px;padding:8px 10px;display:grid}.ws-app .dub-fail button:not(.icon){white-space:normal;text-align:left}.ws-app .dub-live{color:var(--accent)}@media (max-width:860px){.ws-app .dub-work{grid-template-columns:1fr}.ws-app .dub-stage,.ws-app .dub-script{grid-column:1;position:static}.ws-app .dub-stage{grid-row:1}.ws-app .dub-script{grid-row:2}.ws-app .work-list li,.ws-app .doc-list li{grid-template-columns:1fr}}.ws-app video{background:#000;border-radius:8px;width:min(100%,320px)}.ws-app .desk .lead{max-width:62ch;line-height:1.55}.ws-app .desk a.hub-card,.ws-app .desk a.proj-card{flex-direction:column;min-width:0;height:100%;transition:border-color .16s ease-out,background-color .16s ease-out,box-shadow .16s ease-out;display:flex;box-shadow:0 16px 28px -20px #070806}.ws-app .desk a.hub-card .muted{overflow-wrap:break-word}.ws-app .desk a.hub-card .hub-stat,.ws-app .desk a.proj-card .proj-meta{margin-top:auto}.ws-app .desk .hub-stat{border-top:1px solid var(--line);margin-top:14px;padding-top:10px}@supports (color:color-mix(in lab, red, red)){.ws-app .desk .hub-stat{border-top:1px solid color-mix(in srgb, var(--line) 42%, transparent)}}.ws-app .desk .hub-stat{font-variant-numeric:tabular-nums}.ws-app .desk a.hub-card:hover,.ws-app .desk a.proj-card:hover{box-shadow:0 18px 32px -16px #070806}.ws-app .desk .work-list{font-variant-numeric:tabular-nums}.ws-app .desk .work-list a:first-child{font-weight:650}.ws-app .desk .dub-stage{padding:16px;box-shadow:0 16px 28px -20px #070806}.ws-app .desk .dub-stage>button.primary{padding:10px 12px;font-weight:650}.ws-app .desk .dub-stage video{border:1px solid var(--line)}@supports (color:color-mix(in lab, red, red)){.ws-app .desk .dub-stage video{border:1px solid color-mix(in srgb, var(--line) 50%, transparent)}}.ws-app .desk .dub-stage video{background:#10130d}.ws-app .desk .dub-page{box-shadow:none}.ws-app .desk .dub-shot{grid-template-columns:92px minmax(0,1fr);gap:14px}.ws-app .desk .dub-shot img{border:1px solid var(--line);width:92px}@supports (color:color-mix(in lab, red, red)){.ws-app .desk .dub-shot img{border:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .desk .dub-say{font-size:16px;line-height:1.5}.ws-app .desk .dub-speakers button{color:var(--muted);background:0 0}.ws-app .desk .dub-speakers button:hover:not(:disabled){color:var(--bad);border-color:var(--bad)}.ws-app .script-stack{gap:14px;display:grid}.ws-app .script-head{row-gap:8px}.ws-app .script-tabs{gap:16px;display:grid}.ws-app .script-tabs .tabs{flex-wrap:wrap;margin:0}.ws-app .script-tabs .tabs button{align-items:center;gap:8px;min-height:44px;display:inline-flex}.ws-app .script-flag{font-size:12px;font-weight:400}.ws-app .script-flag.on{color:var(--ok)}.ws-app .script-flag.wait{color:var(--warn)}.ws-app .script-step{gap:14px;display:grid}.ws-app .script-step[hidden]{display:none}.ws-app .script-step textarea{overflow-wrap:break-word;line-height:1.5}.ws-app .script-cast{gap:8px;margin:0;padding:0;list-style:none;display:grid}.ws-app .script-cast label.check{align-items:flex-start;gap:8px;display:flex}.ws-app .script-ord{font-variant-numeric:tabular-nums;color:var(--accent);flex:0 0 1.25rem;font-weight:650;line-height:1.4}.ws-app .script-cast .persona{color:var(--muted);margin-top:2px;font-size:12px;font-weight:400;line-height:1.45;display:block}.ws-app .script-page{border-top:1px solid var(--line);gap:8px;padding-top:14px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .script-page{border-top:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .script-page-title{color:var(--text);margin:0;font-size:15px;font-weight:650}.ws-app .script-page-head{flex-wrap:wrap;align-items:center;gap:8px 16px;display:flex}.ws-app .script-count{flex-direction:row;align-items:center;gap:8px;width:auto;display:flex}.ws-app .script-count select{width:4.5rem}.ws-app .script-ref{max-width:65ch;margin:0;line-height:1.55}.ws-app .script-scene{border-top:1px solid var(--line);gap:12px;padding-top:14px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .script-scene{border-top:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .script-ref-col{align-content:start;gap:6px;display:grid}.ws-app .script-fields{gap:8px;display:grid}.ws-app .script-fields textarea{min-height:88px}.ws-app .script-sticky{z-index:3;background:var(--panel);border-radius:11px 11px 0 0;margin:-14px -14px 0;padding:0 14px;position:sticky;top:0}.ws-app .script-actions{border-bottom:1px solid var(--line);flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:10px 0 12px;display:flex}@supports (color:color-mix(in lab, red, red)){.ws-app .script-actions{border-bottom:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .script-actions .primary{min-height:40px;padding-inline:16px;font-weight:650}.ws-app .flash{color:var(--ok);margin:0}.ws-app main:has(.live2d-layout){max-width:1120px}.ws-app .live2d-layout{align-items:start;gap:16px;display:grid}.ws-app .live2d-stage,.ws-app .live2d-prompt,.ws-app .live2d-layers{align-content:start;gap:12px;display:grid}.ws-app .live2d-note{max-width:62ch;margin:-8px 0 16px;line-height:1.55}.ws-app .live2d-meta{font-variant-numeric:tabular-nums}.ws-app .live2d-status{font-variant-numeric:tabular-nums;flex-wrap:wrap;align-items:baseline;gap:8px 14px;margin:0 0 14px;display:flex}.ws-app .live2d-status .log{flex-basis:100%;max-height:7.5rem;overflow:auto}.ws-app .stage-frame{justify-content:center;display:flex}.ws-app .layer-stage{background-color:#2a2e24;background-image:linear-gradient(45deg,#3a4034 25%,#0000 25%),linear-gradient(-45deg,#3a4034 25%,#0000 25%),linear-gradient(45deg,#0000 75%,#3a4034 75%),linear-gradient(-45deg,#0000 75%,#3a4034 75%);background-position:0 0,0 8px,8px -8px,-8px 0;background-size:16px 16px;border-radius:8px;width:min(100%,360px);position:relative;overflow:hidden}.ws-app .layer-stage img{object-fit:contain;width:100%;height:100%;position:absolute;inset:0}.ws-app .stage-empty{text-align:center;place-items:center;margin:0;padding:16px;display:grid;position:absolute;inset:0}.ws-app .live2d-export{width:100%;min-height:42px;font-weight:650}.ws-app .live2d-files{flex-wrap:wrap;gap:6px 12px;margin:0;padding:0;list-style:none;display:flex}.ws-app .live2d-files a{font-family:var(--mono);font-size:12px}.ws-app .live2d-prompt textarea{min-height:72px}.ws-app .layer-index{grid-template-columns:1fr 1fr;gap:6px;display:grid}.ws-app .live2d-steps.tabs{flex-wrap:wrap;margin-top:0}.ws-app .live2d-steps.tabs button{text-align:left;flex:9rem}.ws-app .live2d-layout>.live2d-stage:only-child{grid-column:1/-1}.ws-app .part-compare{grid-template-columns:1fr 1fr;gap:10px;display:grid}.ws-app .part-compare figure{gap:6px;margin:0;display:grid}.ws-app .part-compare figcaption{color:var(--muted);font-size:13px}.ws-app .part-compare .layer-stage{width:100%}.ws-app .part-prompt{gap:6px;display:grid}.ws-app .part-prompt summary{cursor:pointer}.ws-app .part-prompt p{margin:0;line-height:1.5}.ws-app .part-thumb{object-fit:contain;background:#2a2e24;border-radius:4px;width:36px;height:46px}.ws-app .layer-pick>span:not(.pill){min-width:0;display:grid}.ws-app .motion-list{gap:6px;margin:0;padding:0;list-style:none;display:grid}.ws-app .motion-list li{justify-content:space-between;align-items:baseline;gap:12px;display:flex}.ws-app .layer-pick{text-align:left;border-color:var(--line);background:0 0;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:8px;width:100%;min-height:40px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .layer-pick{border-color:color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .layer-pick code{color:var(--muted);text-overflow:ellipsis;white-space:nowrap;font-size:12px;overflow:hidden}.ws-app .layer-pick[aria-pressed=true]{background:var(--panel-2);border-color:var(--accent)}.ws-app .layer-edit{border-top:1px solid var(--line);gap:8px;padding-top:12px;display:grid}@supports (color:color-mix(in lab, red, red)){.ws-app .layer-edit{border-top:1px solid color-mix(in srgb, var(--line) 55%, transparent)}}.ws-app .live2d-layout input[type=file]::file-selector-button{font:inherit;color:var(--text);border:1px solid var(--line);cursor:pointer;background:#3a3324;border-radius:8px;margin-right:10px;padding:8px 10px}.ws-app .create-form input[type=file]::file-selector-button{font:inherit;color:var(--text);border:1px solid var(--line);cursor:pointer;background:#3a3324;border-radius:8px;margin-right:10px;padding:8px 10px}.ws-app .live2d-layout input[type=file]::file-selector-button:hover{border-color:var(--accent)}.ws-app .create-form input[type=file]::file-selector-button:hover{border-color:var(--accent)}.ws-app .live2d-thumb{width:auto;max-width:100%;height:168px;margin:0 auto 4px}@media (min-width:860px){.ws-app .live2d-layout{grid-template-columns:minmax(300px,400px) minmax(0,1fr)}.ws-app .script-scene{grid-template-columns:minmax(16rem,.8fr) minmax(0,1.2fr);align-items:start}}@media (max-width:720px){.ws-app .layer-index{grid-template-columns:1fr}}@media (max-width:640px){.ws-app .script-step .two,.ws-app .live2d-prompt .two,.ws-app .create-form .two,.ws-app .part-compare{grid-template-columns:1fr}}@property --tw-rotate-x{syntax:"*";inherits:false}@property --tw-rotate-y{syntax:"*";inherits:false}@property --tw-rotate-z{syntax:"*";inherits:false}@property --tw-skew-x{syntax:"*";inherits:false}@property --tw-skew-y{syntax:"*";inherits:false}@property --tw-border-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-leading{syntax:"*";inherits:false}@property --tw-font-weight{syntax:"*";inherits:false}@property --tw-tracking{syntax:"*";inherits:false}@property --tw-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-shadow-color{syntax:"*";inherits:false}@property --tw-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-inset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-shadow-color{syntax:"*";inherits:false}@property --tw-inset-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-ring-color{syntax:"*";inherits:false}@property --tw-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-inset-ring-color{syntax:"*";inherits:false}@property --tw-inset-ring-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-ring-inset{syntax:"*";inherits:false}@property --tw-ring-offset-width{syntax:"<length>";inherits:false;initial-value:0}@property --tw-ring-offset-color{syntax:"*";inherits:false;initial-value:#fff}@property --tw-ring-offset-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}@property --tw-outline-style{syntax:"*";inherits:false;initial-value:solid}@property --tw-blur{syntax:"*";inherits:false}@property --tw-brightness{syntax:"*";inherits:false}@property --tw-contrast{syntax:"*";inherits:false}@property --tw-grayscale{syntax:"*";inherits:false}@property --tw-hue-rotate{syntax:"*";inherits:false}@property --tw-invert{syntax:"*";inherits:false}@property --tw-opacity{syntax:"*";inherits:false}@property --tw-saturate{syntax:"*";inherits:false}@property --tw-sepia{syntax:"*";inherits:false}@property --tw-drop-shadow{syntax:"*";inherits:false}@property --tw-drop-shadow-color{syntax:"*";inherits:false}@property --tw-drop-shadow-alpha{syntax:"<percentage>";inherits:false;initial-value:100%}@property --tw-drop-shadow-size{syntax:"*";inherits:false}';

// packages/plugin/src/client/panel.tsx
var import_react26 = require("react");
var import_jsx_runtime30 = require("react/jsx-runtime");
var API = "/dsh-local/ws";
var BUILD_STAMP = "b9 \xB7 Live2D \u9875\u7B7E";
function PanelIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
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
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("rect", { x: "1.6", y: "2.4", width: "12.8", height: "11.2", rx: "1.8" }),
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("path", { d: "M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" })
      ]
    }
  );
}
function Row({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "flex items-baseline gap-3 border-b border-ws-border py-1.5 text-[12.5px] last:border-b-0", children });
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
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "border-b border-ws-border py-1.5 last:border-b-0", children: [
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex items-baseline gap-3 text-[12.5px]", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "w-[140px] flex-none truncate text-ws-text", children: service.label }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "w-[54px] flex-none font-ws-mono text-[11.5px] text-ws-dim", children: service.port }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Pill, { state: service.listening ? "on" : "off", children: state }),
      service.owned ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "text-[11px] text-ws-dim", children: "\u672C\u63D2\u4EF6\u542F\u52A8" }) : null
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "mt-1 mb-0 text-[11.5px] text-ws-warn", children: hint }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "mt-1.5 flex gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { disabled: service.listening || pending, onClick: () => onAct(service.id, "start"), children: pending ? "\u8FDB\u884C\u4E2D" : "\u542F\u52A8" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { disabled: !service.listening || pending, onClick: () => onAct(service.id, "stop"), children: "\u505C\u6B62" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { disabled: !service.url || pending, onClick: () => onAct(service.id, "open"), children: "\u6253\u5F00" })
    ] })
  ] });
}
function mediaSrc(jobId, name) {
  return api("/media?job=" + jobId + "&kind=output&name=" + encodeURIComponent(name));
}
function isImageName(name) {
  return /\.(png|jpe?g|webp)$/i.test(name);
}
function OutputThumb({ jobId, name }) {
  const [failed, setFailed] = (0, import_react26.useState)(false);
  if (failed) return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "text-[11px] text-ws-dim", children: name });
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
    "img",
    {
      src: mediaSrc(jobId, name),
      alt: name,
      width: 40,
      height: 40,
      className: "h-10 w-10 rounded-sm object-cover",
      onError: () => setFailed(true)
    }
  );
}
function OutputLink({ jobId, name }) {
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("a", { className: "text-[11.5px] text-ws-brand", href: mediaSrc(jobId, name), download: name, children: name });
}
function JobArtifacts({ job }) {
  const files = Array.isArray(job.output?.files) ? job.output.files.filter((name) => typeof name === "string" && name) : [];
  const single = typeof job.output?.file === "string" ? job.output.file : "";
  const showSingle = Boolean(single) && !files.includes(single) && (isImageName(single) || /\.(wav|glb)$/i.test(single));
  if (!files.length && !showSingle) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-wrap items-center gap-2 pb-1.5", children: [
    files.map((name) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(OutputThumb, { jobId: job.id, name }, name)),
    showSingle && single ? isImageName(single) ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(OutputThumb, { jobId: job.id, name: single }) : /\.(wav|glb)$/i.test(single) ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(OutputLink, { jobId: job.id, name: single }) : null : null
  ] });
}
function SubmitJobCard({ onCreated }) {
  const [kind, setKind] = (0, import_react26.useState)("image");
  const [positive, setPositive] = (0, import_react26.useState)("");
  const [negative, setNegative] = (0, import_react26.useState)("");
  const [seed, setSeed] = (0, import_react26.useState)("");
  const [width, setWidth] = (0, import_react26.useState)("896");
  const [height, setHeight] = (0, import_react26.useState)("1152");
  const [voices, setVoices] = (0, import_react26.useState)([]);
  const [character, setCharacter] = (0, import_react26.useState)("");
  const [text, setText] = (0, import_react26.useState)("");
  const [lang, setLang] = (0, import_react26.useState)("ZH");
  const [error, setError] = (0, import_react26.useState)("");
  const [jobId, setJobId] = (0, import_react26.useState)("");
  const [pending, setPending] = (0, import_react26.useState)(false);
  (0, import_react26.useEffect)(() => {
    let cancelled = false;
    void fetch(`${API}/voices`, { cache: "no-store" }).then(async (response) => {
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
  const submit = (0, import_react26.useCallback)(async () => {
    setPending(true);
    setError("");
    const body = kind === "image" ? { type: "image", positive, negative, seed, width: Number(width), height: Number(height) } : { type: "tts", character, text, lang };
    try {
      const response = await fetch(`${API}/jobs`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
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
  }, [character, height, kind, lang, negative, onCreated, positive, seed, text, width]);
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Card, { title: "\u63D0\u4EA4\u4F5C\u4E1A", children: [
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "mb-3 flex gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { tone: kind === "image" ? "primary" : "default", onClick: () => setKind("image"), children: "\u6587\u751F\u56FE" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { tone: kind === "tts" ? "primary" : "default", onClick: () => setKind("tts"), children: "\u5FF5\u7A3F" })
    ] }),
    kind === "image" ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-col gap-2.5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u6B63\u5411\u63D0\u793A\u8BCD", htmlFor: "ws-job-positive", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Textarea, { id: "ws-job-positive", rows: 3, value: positive, onChange: (event) => setPositive(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u53CD\u5411\u63D0\u793A\u8BCD", htmlFor: "ws-job-negative", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Input, { id: "ws-job-negative", value: negative, onChange: (event) => setNegative(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u79CD\u5B50", htmlFor: "ws-job-seed", hint: "\u7559\u7A7A\u5219\u968F\u673A", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Input, { id: "ws-job-seed", value: seed, onChange: (event) => setSeed(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid grid-cols-2 gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u5BBD", htmlFor: "ws-job-width", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Input, { id: "ws-job-width", type: "number", value: width, onChange: (event) => setWidth(event.target.value) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u9AD8", htmlFor: "ws-job-height", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Input, { id: "ws-job-height", type: "number", value: height, onChange: (event) => setHeight(event.target.value) }) })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "flex flex-col gap-2.5", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u89D2\u8272", htmlFor: "ws-job-character", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Select, { id: "ws-job-character", value: character, onChange: (event) => setCharacter(event.target.value), children: [
        voices.length ? null : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: "", children: "\u6CA1\u6709\u89D2\u8272" }),
        voices.map((name) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: name, children: name }, name))
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u6587\u7A3F", htmlFor: "ws-job-text", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Textarea, { id: "ws-job-text", rows: 3, value: text, onChange: (event) => setText(event.target.value) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Field, { label: "\u8BED\u8A00", htmlFor: "ws-job-lang", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Select, { id: "ws-job-lang", value: lang, onChange: (event) => setLang(event.target.value), children: [
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: "ZH", children: "ZH" }),
        /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("option", { value: "JA", children: "JA" })
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "mt-3", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { tone: "primary", disabled: !canSubmit, busy: pending, onClick: () => void submit(), children: pending ? "\u63D0\u4EA4\u4E2D" : "\u63D0\u4EA4" }) }),
    jobId ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "mt-2 mb-0 font-ws-mono text-[11.5px] text-ws-dim", children: [
      "\u4F5C\u4E1A ",
      jobId
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "mt-2 mb-0 text-[12.5px] text-ws-bad", children: error }) : null
  ] });
}
function JobLine({ job, onLog }) {
  const tone = job.status === "failed" ? "off" : job.status === "running" ? "on" : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(import_jsx_runtime30.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Row, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "min-w-0 flex-1 truncate font-ws-mono text-[11.5px] text-ws-dim", title: job.id, children: job.id }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "w-[60px] flex-none text-[11.5px] text-ws-dim", children: job.type }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Pill, { state: tone, children: job.status }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("button", { type: "button", className: "flex-none text-[11.5px] text-ws-brand", onClick: () => onLog(job.id), children: "\u65E5\u5FD7" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(JobArtifacts, { job })
  ] });
}
function Panel({ t: t2 }) {
  const [services, setServices] = (0, import_react26.useState)(null);
  const [jobs, setJobs] = (0, import_react26.useState)(null);
  const [error, setError] = (0, import_react26.useState)("");
  const [blocker, setBlocker] = (0, import_react26.useState)(null);
  const [pendingId, setPendingId] = (0, import_react26.useState)("");
  const [log, setLog] = (0, import_react26.useState)(null);
  const [busy, setBusy] = (0, import_react26.useState)(true);
  const load2 = (0, import_react26.useCallback)(async () => {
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
  (0, import_react26.useEffect)(() => {
    void load2();
  }, [load2]);
  const act = (0, import_react26.useCallback)(async (id, action) => {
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
      else await load2();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setPendingId("");
    }
  }, [load2, services]);
  const openLog = (0, import_react26.useCallback)(async (id) => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
    "div",
    {
      "data-ws-build": "b9",
      className: "ws-scope box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("header", { className: "mb-4 flex items-start justify-between gap-4", children: [
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("h1", { className: "m-0 flex items-center gap-2 text-[20px] font-semibold", children: [
              t2("panel.title"),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Pill, { state: running > 0 ? "on" : "off", children: running > 0 ? `${running} \u4E2A\u5728\u8DD1` : "\u5168\u90E8\u505C\u6B62" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "mt-1.5 mb-0 font-ws-mono text-[11.5px] text-ws-dim", children: BUILD_STAMP }),
            /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "mt-1 mb-0 text-[11.5px] text-ws-dim", children: [
              "\u5F15\u64CE\u6839\u76EE\u5F55\uFF1A",
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "font-ws-mono", children: services?.root ?? "\u2014" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button, { onClick: () => void load2(), busy, className: "flex-none", children: busy ? t2("panel.probing") : t2("panel.refresh") })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad", children: [
          t2("panel.error"),
          ": ",
          error,
          blocker ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Button, { className: "mt-2", onClick: () => void act(blocker.serviceId, "stop"), children: [
            "\u505C\u6389 ",
            blocker.label
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]", children: [
          /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Card, { title: "\u670D\u52A1", status: running > 0, children: services?.services.length ? services.services.map((service) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
            ServiceLine,
            {
              service,
              pending: pendingId === service.id,
              onAct: (id, action) => void act(id, action)
            },
            service.id
          )) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u6CA1\u6709\u670D\u52A1\u8BB0\u5F55\u3002" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(SubmitJobCard, { onCreated: load2 }),
          /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Card, { title: "\u4F5C\u4E1A", children: [
            jobs?.jobs.length ? jobs.jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(JobLine, { job, onLog: (id) => void openLog(id) }, job.id)) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "m-0 text-[12.5px] text-ws-dim", children: busy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u8FD8\u6CA1\u6709\u4F5C\u4E1A\u3002" }),
            log ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("pre", { className: "mt-2 mb-0 max-h-48 overflow-auto whitespace-pre-wrap font-ws-mono text-[11px] text-ws-dim", children: [
              log.id,
              "\n",
              log.text
            ] }) : null
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "mt-4 mb-0 text-[11.5px] text-ws-dim", children: [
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

// packages/plugin/src/client/workstation-root.tsx
var import_react27 = require("react");
var import_jsx_runtime31 = require("react/jsx-runtime");
function WorkstationRoot({ t: t2 }) {
  const [href, setHref] = (0, import_react27.useState)("/");
  const navigate = (0, import_react27.useCallback)((next) => {
    setHref((next.split("?")[0] || "/").replace(/\/+$/, "") || "/");
  }, []);
  const project = href.startsWith("/comic/") ? decodeURIComponent(href.slice("/comic/".length)) : "";
  const script = href.startsWith("/script/") ? decodeURIComponent(href.slice("/script/".length)) : "";
  const dub = href.startsWith("/dub/") ? decodeURIComponent(href.slice("/dub/".length)) : "";
  const live2d = href.startsWith("/live2d/") ? decodeURIComponent(href.slice("/live2d/".length)) : "";
  const [modelVersion, setModelVersion] = (0, import_react27.useState)("");
  return /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ShellProvider, { navigate, children: /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "ws-scope flex h-full min-h-0 flex-col bg-ws-bg font-ws-sans text-ws-text", children: [
    /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("nav", { className: "flex flex-none gap-2 border-b border-ws-border px-4 py-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/"), children: "\u6982\u89C8" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/comic"), children: "\u6F2B\u753B" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/script"), children: "\u811A\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/dub"), children: "\u6709\u58F0" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/live2d"), children: "Live2D" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/models"), children: "\u6A21\u578B" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("button", { type: "button", className: "ws-btn", onClick: () => navigate("/services"), children: "\u670D\u52A1" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "flex min-h-0 flex-1 flex-col overflow-hidden", children: project ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app flex min-h-0 flex-1 flex-col overflow-hidden px-4", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ComicWorkspace, { project }) }) : script ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app flex min-h-0 flex-1 flex-col overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ScriptView, { name: script }) }) : dub ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app flex min-h-0 flex-1 flex-col overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(DubView, { name: dub }) }) : live2d ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app flex min-h-0 flex-1 flex-col overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Live2dView, { name: live2d }) }) : href === "/comic" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app h-full overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ComicIndex, {}) }) : href === "/script" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app h-full overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ScriptIndex, {}) }) : href === "/dub" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app h-full overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(DubIndex, {}) }) : href === "/live2d" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "ws-app h-full overflow-auto", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Live2dIndex, {}) }) : href === "/models" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "ws-app flex h-full flex-col gap-4 overflow-auto px-4 py-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("header", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("h1", { className: "m-0 text-[18px]", children: "\u6A21\u578B" }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("p", { className: "mt-1 mb-0 text-[12.5px] text-ws-dim", children: "\u5E95\u6A21\u4E0E LoRA \u53EA\u8BFB\u5C55\u793A\u3002\u6539\u6E05\u5355\u8BF7\u7F16\u8F91 scripts/comic \u4E0B\u7684 JSON\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ComicModels, { onCurrent: setModelVersion }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(ComicLoras, { current: modelVersion })
    ] }) : href === "/services" ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Panel, { t: t2 }) : /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(HubIndex, {}) })
  ] }) });
}

// packages/plugin/src/client/index.tsx
var import_jsx_runtime32 = require("react/jsx-runtime");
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
      () => slots.register({ name: "main", key: PANEL_ID }, () => /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(WorkstationRoot, { t }))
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
