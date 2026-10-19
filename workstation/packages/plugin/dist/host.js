var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/cosmokit/lib/index.cjs
var require_lib = __commonJS({
  "node_modules/cosmokit/lib/index.cjs"(exports, module) {
    "use strict";
    var __defProp2 = Object.defineProperty;
    var __getOwnPropDesc2 = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames2 = Object.getOwnPropertyNames;
    var __hasOwnProp2 = Object.prototype.hasOwnProperty;
    var __export2 = (target, all) => {
      for (var name2 in all)
        __defProp2(target, name2, { get: all[name2], enumerable: true });
    };
    var __copyProps2 = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames2(from))
          if (!__hasOwnProp2.call(to, key) && key !== except)
            __defProp2(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc2(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toCommonJS = (mod) => __copyProps2(__defProp2({}, "__esModule", { value: true }), mod);
    var index_exports = {};
    __export2(index_exports, {
      Binary: () => Binary,
      Time: () => Time,
      arrayBufferToBase64: () => arrayBufferToBase64,
      arrayBufferToHex: () => arrayBufferToHex,
      base64ToArrayBuffer: () => base64ToArrayBuffer,
      camelCase: () => camelCase,
      camelize: () => camelize,
      capitalize: () => capitalize,
      clone: () => clone,
      contain: () => contain,
      deduplicate: () => deduplicate,
      deepEqual: () => deepEqual,
      defineProperty: () => defineProperty,
      difference: () => difference,
      filterKeys: () => filterKeys,
      formatProperty: () => formatProperty,
      hexToArrayBuffer: () => hexToArrayBuffer,
      hyphenate: () => hyphenate,
      intersection: () => intersection,
      is: () => is,
      isNonNullable: () => isNonNullable,
      isNullable: () => isNullable,
      isPlainObject: () => isPlainObject,
      makeArray: () => makeArray,
      mapValues: () => mapValues,
      noop: () => noop,
      omit: () => omit,
      paramCase: () => paramCase,
      pick: () => pick2,
      remove: () => remove,
      sanitize: () => sanitize,
      snakeCase: () => snakeCase,
      trimSlash: () => trimSlash,
      uncapitalize: () => uncapitalize,
      union: () => union,
      valueMap: () => mapValues
    });
    module.exports = __toCommonJS(index_exports);
    function noop() {
    }
    function isNullable(value) {
      return value === null || value === void 0;
    }
    function isNonNullable(value) {
      return !isNullable(value);
    }
    function isPlainObject(data) {
      return data && typeof data === "object" && !Array.isArray(data);
    }
    function filterKeys(object, filter) {
      return Object.fromEntries(Object.entries(object).filter(([key, value]) => filter(key, value)));
    }
    function mapValues(object, transform) {
      return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, transform(value, key)]));
    }
    function pick2(source, keys, forced) {
      if (!keys) return { ...source };
      const result = {};
      for (const key of keys) {
        if (forced || source[key] !== void 0) result[key] = source[key];
      }
      return result;
    }
    function omit(source, keys) {
      if (!keys) return { ...source };
      const result = { ...source };
      for (const key of keys) {
        Reflect.deleteProperty(result, key);
      }
      return result;
    }
    function defineProperty(object, key, value) {
      return Object.defineProperty(object, key, { writable: true, value, enumerable: false });
    }
    function contain(array1, array2) {
      return array2.every((item) => array1.includes(item));
    }
    function intersection(array1, array2) {
      return array1.filter((item) => array2.includes(item));
    }
    function difference(array1, array2) {
      return array1.filter((item) => !array2.includes(item));
    }
    function union(array1, array2) {
      return Array.from(/* @__PURE__ */ new Set([...array1, ...array2]));
    }
    function deduplicate(array) {
      return [...new Set(array)];
    }
    function remove(list, item) {
      const index = list?.indexOf(item);
      if (index >= 0) {
        list.splice(index, 1);
        return true;
      } else {
        return false;
      }
    }
    function makeArray(source) {
      return Array.isArray(source) ? source : isNullable(source) ? [] : [source];
    }
    function is(type, value) {
      if (arguments.length === 1) return (value2) => is(type, value2);
      return type in globalThis && value instanceof globalThis[type] || Object.prototype.toString.call(value).slice(8, -1) === type;
    }
    function isArrayBufferLike(value) {
      return is("ArrayBuffer", value) || is("SharedArrayBuffer", value);
    }
    function isArrayBufferSource(value) {
      return isArrayBufferLike(value) || ArrayBuffer.isView(value);
    }
    var Binary;
    ((Binary2) => {
      Binary2.is = isArrayBufferLike;
      Binary2.isSource = isArrayBufferSource;
      function fromSource(source) {
        if (ArrayBuffer.isView(source)) {
          return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
        } else {
          return source;
        }
      }
      Binary2.fromSource = fromSource;
      function toBase64(source) {
        source = fromSource(source);
        if (typeof Buffer !== "undefined") {
          return Buffer.from(source).toString("base64");
        }
        let binary = "";
        const bytes = new Uint8Array(source);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
      }
      Binary2.toBase64 = toBase64;
      function fromBase64(source) {
        if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "base64"));
        return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
      }
      Binary2.fromBase64 = fromBase64;
      function toHex(source) {
        source = fromSource(source);
        if (typeof Buffer !== "undefined") return Buffer.from(source).toString("hex");
        return Array.from(new Uint8Array(source), (byte) => byte.toString(16).padStart(2, "0")).join("");
      }
      Binary2.toHex = toHex;
      function fromHex(source) {
        if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "hex"));
        const hex = source.length % 2 === 0 ? source : source.slice(0, source.length - 1);
        const buffer = [];
        for (let i = 0; i < hex.length; i += 2) {
          buffer.push(parseInt(`${hex[i]}${hex[i + 1]}`, 16));
        }
        return Uint8Array.from(buffer).buffer;
      }
      Binary2.fromHex = fromHex;
    })(Binary || (Binary = {}));
    var base64ToArrayBuffer = Binary.fromBase64;
    var arrayBufferToBase64 = Binary.toBase64;
    var hexToArrayBuffer = Binary.fromHex;
    var arrayBufferToHex = Binary.toHex;
    function clone(source, refs = /* @__PURE__ */ new Map()) {
      if (!source || typeof source !== "object") return source;
      if (is("Date", source)) return new Date(source.valueOf());
      if (is("RegExp", source)) return new RegExp(source.source, source.flags);
      if (isArrayBufferLike(source)) return source.slice(0);
      if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
      const cached5 = refs.get(source);
      if (cached5) return cached5;
      if (Array.isArray(source)) {
        const result2 = [];
        refs.set(source, result2);
        source.forEach((value, index) => {
          result2[index] = Reflect.apply(clone, null, [value, refs]);
        });
        return result2;
      }
      const result = Object.create(Object.getPrototypeOf(source));
      refs.set(source, result);
      for (const key of Reflect.ownKeys(source)) {
        const descriptor = { ...Reflect.getOwnPropertyDescriptor(source, key) };
        if ("value" in descriptor) {
          descriptor.value = Reflect.apply(clone, null, [descriptor.value, refs]);
        }
        Reflect.defineProperty(result, key, descriptor);
      }
      return result;
    }
    function deepEqual(a, b, strict) {
      if (a === b) return true;
      if (!strict && isNullable(a) && isNullable(b)) return true;
      if (typeof a !== typeof b) return false;
      if (typeof a !== "object") return false;
      if (!a || !b) return false;
      function check(test, then) {
        return test(a) ? test(b) ? then(a, b) : false : test(b) ? false : void 0;
      }
      return check(Array.isArray, (a2, b2) => a2.length === b2.length && a2.every((item, index) => deepEqual(item, b2[index]))) ?? check(is("Date"), (a2, b2) => a2.valueOf() === b2.valueOf()) ?? check(is("RegExp"), (a2, b2) => a2.source === b2.source && a2.flags === b2.flags) ?? check(isArrayBufferLike, (a2, b2) => {
        if (a2.byteLength !== b2.byteLength) return false;
        const viewA = new Uint8Array(a2);
        const viewB = new Uint8Array(b2);
        for (let i = 0; i < viewA.length; i++) {
          if (viewA[i] !== viewB[i]) return false;
        }
        return true;
      }) ?? Object.keys({ ...a, ...b }).every((key) => deepEqual(a[key], b[key], strict));
    }
    function capitalize(source) {
      return source.charAt(0).toUpperCase() + source.slice(1);
    }
    function uncapitalize(source) {
      return source.charAt(0).toLowerCase() + source.slice(1);
    }
    function camelCase(source) {
      return source.replace(/[_-][a-z]/g, (str) => str.slice(1).toUpperCase());
    }
    function tokenize(source, delimiters, delimiter) {
      const output = [];
      let state = 0;
      for (let i = 0; i < source.length; i++) {
        const code = source.charCodeAt(i);
        if (code >= 65 && code <= 90) {
          if (state === 1) {
            const next = source.charCodeAt(i + 1);
            if (next >= 97 && next <= 122) {
              output.push(delimiter);
            }
            output.push(code + 32);
          } else {
            if (state !== 0) {
              output.push(delimiter);
            }
            output.push(code + 32);
          }
          state = 1;
        } else if (code >= 97 && code <= 122) {
          output.push(code);
          state = 2;
        } else if (delimiters.includes(code)) {
          if (state !== 0) {
            output.push(delimiter);
          }
          state = 0;
        } else {
          output.push(code);
        }
      }
      return String.fromCharCode(...output);
    }
    function paramCase(source) {
      return tokenize(source, [45, 95], 45);
    }
    function snakeCase(source) {
      return tokenize(source, [45, 95], 95);
    }
    var camelize = camelCase;
    var hyphenate = paramCase;
    function formatProperty(key) {
      if (typeof key !== "string") return `[${key.toString()}]`;
      return /^[a-z_$][\w$]*$/i.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
    }
    function trimSlash(source) {
      return source.replace(/\/$/, "");
    }
    function sanitize(source) {
      if (!source.startsWith("/")) source = "/" + source;
      return trimSlash(source);
    }
    var Time;
    ((Time2) => {
      Time2.millisecond = 1;
      Time2.second = 1e3;
      Time2.minute = Time2.second * 60;
      Time2.hour = Time2.minute * 60;
      Time2.day = Time2.hour * 24;
      Time2.week = Time2.day * 7;
      let timezoneOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset();
      function setTimezoneOffset(offset) {
        timezoneOffset = offset;
      }
      Time2.setTimezoneOffset = setTimezoneOffset;
      function getTimezoneOffset() {
        return timezoneOffset;
      }
      Time2.getTimezoneOffset = getTimezoneOffset;
      function getDateNumber(date = /* @__PURE__ */ new Date(), offset) {
        if (typeof date === "number") date = new Date(date);
        if (offset === void 0) offset = timezoneOffset;
        return Math.floor((date.valueOf() / Time2.minute - offset) / 1440);
      }
      Time2.getDateNumber = getDateNumber;
      function fromDateNumber(value, offset) {
        const date = new Date(value * Time2.day);
        if (offset === void 0) offset = timezoneOffset;
        return new Date(+date + offset * Time2.minute);
      }
      Time2.fromDateNumber = fromDateNumber;
      const numeric = /\d+(?:\.\d+)?/.source;
      const timeRegExp = new RegExp(`^${[
        "w(?:eek(?:s)?)?",
        "d(?:ay(?:s)?)?",
        "h(?:our(?:s)?)?",
        "m(?:in(?:ute)?(?:s)?)?",
        "s(?:ec(?:ond)?(?:s)?)?"
      ].map((unit) => `(${numeric}${unit})?`).join("")}$`);
      function parseTime(source) {
        const capture = timeRegExp.exec(source);
        if (!capture) return 0;
        return (parseFloat(capture[1]) * Time2.week || 0) + (parseFloat(capture[2]) * Time2.day || 0) + (parseFloat(capture[3]) * Time2.hour || 0) + (parseFloat(capture[4]) * Time2.minute || 0) + (parseFloat(capture[5]) * Time2.second || 0);
      }
      Time2.parseTime = parseTime;
      function parseDate(date) {
        const parsed = parseTime(date);
        if (parsed) {
          date = Date.now() + parsed;
        } else if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(date)) {
          date = `${(/* @__PURE__ */ new Date()).toLocaleDateString()}-${date}`;
        } else if (/^\d{1,2}-\d{1,2}-\d{1,2}(:\d{1,2}){1,2}$/.test(date)) {
          date = `${(/* @__PURE__ */ new Date()).getFullYear()}-${date}`;
        }
        return date ? new Date(date) : /* @__PURE__ */ new Date();
      }
      Time2.parseDate = parseDate;
      function format(ms) {
        const abs = Math.abs(ms);
        if (abs >= Time2.day - Time2.hour / 2) {
          return Math.round(ms / Time2.day) + "d";
        } else if (abs >= Time2.hour - Time2.minute / 2) {
          return Math.round(ms / Time2.hour) + "h";
        } else if (abs >= Time2.minute - Time2.second / 2) {
          return Math.round(ms / Time2.minute) + "m";
        } else if (abs >= Time2.second) {
          return Math.round(ms / Time2.second) + "s";
        }
        return ms + "ms";
      }
      Time2.format = format;
      function toDigits(source, length = 2) {
        return source.toString().padStart(length, "0");
      }
      Time2.toDigits = toDigits;
      function template(template2, time = /* @__PURE__ */ new Date()) {
        return template2.replace("yyyy", time.getFullYear().toString()).replace("yy", time.getFullYear().toString().slice(2)).replace("MM", toDigits(time.getMonth() + 1)).replace("dd", toDigits(time.getDate())).replace("hh", toDigits(time.getHours())).replace("mm", toDigits(time.getMinutes())).replace("ss", toDigits(time.getSeconds())).replace("SSS", toDigits(time.getMilliseconds(), 3));
      }
      Time2.template = template;
    })(Time || (Time = {}));
  }
});

// node_modules/schemastery/lib/index.cjs
var require_lib2 = __commonJS({
  "node_modules/schemastery/lib/index.cjs"(exports, module) {
    "use strict";
    var __defProp2 = Object.defineProperty;
    var __name = (target, value) => __defProp2(target, "name", { value, configurable: true });
    var import_cosmokit = require_lib();
    var kSchema = /* @__PURE__ */ Symbol.for("schemastery");
    var kValidationError = /* @__PURE__ */ Symbol.for("ValidationError");
    globalThis.__schemastery_index__ ??= 0;
    globalThis.__schemastery_refs__ = void 0;
    var ValidationError = class extends TypeError {
      constructor(message, options) {
        let prefix = "$";
        for (const segment of options.path || []) {
          if (typeof segment === "string") {
            prefix += "." + segment;
          } else if (typeof segment === "number") {
            prefix += "[" + segment + "]";
          } else if (typeof segment === "symbol") {
            prefix += `[Symbol(${segment.toString()})]`;
          }
        }
        if (prefix.startsWith(".")) prefix = prefix.slice(1);
        super((prefix === "$" ? "" : `${prefix} `) + message);
        this.options = options;
      }
      static {
        __name(this, "ValidationError");
      }
      name = "ValidationError";
      static is(error) {
        return !!error?.[kValidationError];
      }
    };
    Object.defineProperty(ValidationError.prototype, kValidationError, {
      value: true
    });
    var Schema = /* @__PURE__ */ __name(function(options) {
      const schema = /* @__PURE__ */ __name(function(data, options2 = {}) {
        return Schema.resolve(data, schema, options2)[0];
      }, "schema");
      if (options.refs) {
        const refs = (0, import_cosmokit.valueMap)(options.refs, (options2) => new Schema(options2));
        const getRef = /* @__PURE__ */ __name((uid) => refs[uid], "getRef");
        for (const key in refs) {
          const options2 = refs[key];
          options2.sKey = getRef(options2.sKey);
          options2.inner = getRef(options2.inner);
          options2.list = options2.list && options2.list.map(getRef);
          options2.dict = options2.dict && (0, import_cosmokit.valueMap)(options2.dict, getRef);
        }
        return refs[options.uid];
      }
      Object.assign(schema, options);
      if (typeof schema.callback === "string") {
        try {
          schema.callback = new Function("return " + schema.callback)();
        } catch {
        }
      }
      Object.defineProperty(schema, "uid", { value: globalThis.__schemastery_index__++ });
      Object.setPrototypeOf(schema, Schema.prototype);
      schema.meta ||= {};
      schema.toString = schema.toString.bind(schema);
      return schema;
    }, "Schema");
    Schema.prototype = Object.create(Function.prototype);
    Schema.prototype[kSchema] = true;
    Object.defineProperty(Schema.prototype, "~standard", {
      get() {
        return {
          version: 1,
          vendor: "schemastery",
          validate: /* @__PURE__ */ __name((value) => {
            try {
              return { value: Schema.resolve(value, this, {})[0] };
            } catch (error) {
              if (ValidationError.is(error)) {
                return { issues: [{ message: error.message, path: error.options.path }] };
              }
              throw error;
            }
          }, "validate")
        };
      }
    });
    Schema.ValidationError = ValidationError;
    Schema.prototype.toJSON = /* @__PURE__ */ __name(function toJSON() {
      if (globalThis.__schemastery_refs__) {
        globalThis.__schemastery_refs__[this.uid] ??= JSON.parse(JSON.stringify({ ...this }));
        return this.uid;
      }
      globalThis.__schemastery_refs__ = { [this.uid]: { ...this } };
      globalThis.__schemastery_refs__[this.uid] = JSON.parse(JSON.stringify({ ...this }));
      const result = { uid: this.uid, refs: globalThis.__schemastery_refs__ };
      globalThis.__schemastery_refs__ = void 0;
      return result;
    }, "toJSON");
    Schema.prototype.set = /* @__PURE__ */ __name(function set(key, value) {
      this.dict[key] = value;
      return this;
    }, "set");
    Schema.prototype.push = /* @__PURE__ */ __name(function push(value) {
      this.list.push(value);
      return this;
    }, "push");
    function mergeDesc(original, messages) {
      const result = typeof original === "string" ? { "": original } : { ...original };
      for (const locale in messages) {
        const value = messages[locale];
        if (value?.$description || value?.$desc) {
          result[locale] = value.$description || value.$desc;
        } else if (typeof value === "string") {
          result[locale] = value;
        }
      }
      return result;
    }
    __name(mergeDesc, "mergeDesc");
    function getInner(value) {
      return value?.$value ?? value?.$inner;
    }
    __name(getInner, "getInner");
    function extractKeys(data) {
      return (0, import_cosmokit.filterKeys)(data ?? {}, (key) => !key.startsWith("$"));
    }
    __name(extractKeys, "extractKeys");
    Schema.prototype.i18n = /* @__PURE__ */ __name(function i18n(messages) {
      const schema = Schema(this);
      const desc = mergeDesc(schema.meta.description, messages);
      if (Object.keys(desc).length) schema.meta.description = desc;
      if (schema.dict) {
        schema.dict = (0, import_cosmokit.valueMap)(schema.dict, (inner, key) => {
          return inner.i18n((0, import_cosmokit.valueMap)(messages, (data) => getInner(data)?.[key] ?? data?.[key]));
        });
      }
      if (schema.list) {
        schema.list = schema.list.map((inner, index) => {
          return inner.i18n((0, import_cosmokit.valueMap)(messages, (data = {}) => {
            if (Array.isArray(getInner(data))) return getInner(data)[index];
            if (Array.isArray(data)) return data[index];
            return extractKeys(data);
          }));
        });
      }
      if (schema.inner) {
        schema.inner = schema.inner.i18n((0, import_cosmokit.valueMap)(messages, (data) => {
          if (getInner(data)) return getInner(data);
          return extractKeys(data);
        }));
      }
      if (schema.sKey) {
        schema.sKey = schema.sKey.i18n((0, import_cosmokit.valueMap)(messages, (data) => data?.$key));
      }
      return schema;
    }, "i18n");
    Schema.prototype.extra = /* @__PURE__ */ __name(function extra(key, value) {
      const schema = Schema(this);
      schema.meta = { ...schema.meta, [key]: value };
      return schema;
    }, "extra");
    for (const key of ["required", "disabled", "collapse", "hidden", "loose"]) {
      Object.assign(Schema.prototype, {
        [key](value = true) {
          const schema = Schema(this);
          schema.meta = { ...schema.meta, [key]: value };
          return schema;
        }
      });
    }
    Schema.prototype.deprecated = /* @__PURE__ */ __name(function deprecated() {
      const schema = Schema(this);
      schema.meta.badges ||= [];
      schema.meta.badges.push({ text: "deprecated", type: "danger" });
      return schema;
    }, "deprecated");
    Schema.prototype.experimental = /* @__PURE__ */ __name(function experimental() {
      const schema = Schema(this);
      schema.meta.badges ||= [];
      schema.meta.badges.push({ text: "experimental", type: "warning" });
      return schema;
    }, "experimental");
    Schema.prototype.pattern = /* @__PURE__ */ __name(function pattern(regexp) {
      const schema = Schema(this);
      const pattern2 = (0, import_cosmokit.pick)(regexp, ["source", "flags"]);
      schema.meta = { ...schema.meta, pattern: pattern2 };
      return schema;
    }, "pattern");
    Schema.prototype.simplify = /* @__PURE__ */ __name(function simplify(value) {
      if ((0, import_cosmokit.deepEqual)(value, this.meta.default, this.type === "dict")) return null;
      if ((0, import_cosmokit.isNullable)(value)) return value;
      if (this.type === "object" || this.type === "dict") {
        const result = {};
        for (const key in value) {
          const schema = this.type === "object" ? this.dict[key] : this.inner;
          const item = schema?.simplify(value[key]);
          if (this.type === "dict" || !(0, import_cosmokit.isNullable)(item)) result[key] = item;
        }
        if ((0, import_cosmokit.deepEqual)(result, this.meta.default, this.type === "dict")) return null;
        return result;
      } else if (this.type === "array" || this.type === "tuple") {
        const result = [];
        value.forEach((value2, index) => {
          const schema = this.type === "array" ? this.inner : this.list[index];
          const item = schema ? schema.simplify(value2) : value2;
          result.push(item);
        });
        return result;
      } else if (this.type === "intersect") {
        const result = {};
        for (const item of this.list) {
          Object.assign(result, item.simplify(value));
        }
        return result;
      } else if (this.type === "union") {
        for (const schema of this.list) {
          try {
            Schema.resolve(value, schema, {});
            return schema.simplify(value);
          } catch {
          }
        }
      }
      return value;
    }, "simplify");
    Schema.prototype.toString = /* @__PURE__ */ __name(function toString(inline) {
      return formatters[this.type]?.(this, inline) ?? `Schema<${this.type}>`;
    }, "toString");
    Schema.prototype.role = /* @__PURE__ */ __name(function role(role, extra2) {
      const schema = Schema(this);
      schema.meta = { ...schema.meta, role, extra: extra2 };
      return schema;
    }, "role");
    for (const key of ["default", "link", "comment", "description", "max", "min", "step"]) {
      Object.assign(Schema.prototype, {
        [key](value) {
          const schema = Schema(this);
          schema.meta = { ...schema.meta, [key]: value };
          return schema;
        }
      });
    }
    var resolvers = {};
    Schema.extend = /* @__PURE__ */ __name(function extend(type, resolve2) {
      resolvers[type] = resolve2;
    }, "extend");
    Schema.resolve = /* @__PURE__ */ __name(function resolve(data, schema, options = {}, strict = false) {
      if (!schema) return [data];
      if (options.ignore?.(data, schema)) return [data];
      if ((0, import_cosmokit.isNullable)(data) && schema.type !== "lazy") {
        if (schema.meta.required) throw new ValidationError(`missing required value`, options);
        let current4 = schema;
        let fallback = schema.meta.default;
        while (current4?.type === "intersect" && (0, import_cosmokit.isNullable)(fallback)) {
          current4 = current4.list[0];
          fallback = current4?.meta.default;
        }
        if ((0, import_cosmokit.isNullable)(fallback)) return [data];
        data = (0, import_cosmokit.clone)(fallback);
      }
      const callback = resolvers[schema.type];
      if (!callback) throw new ValidationError(`unsupported type "${schema.type}"`, options);
      try {
        return callback(data, schema, options, strict);
      } catch (error) {
        if (!schema.meta.loose) throw error;
        return [schema.meta.default];
      }
    }, "resolve");
    Schema.from = /* @__PURE__ */ __name(function from(source) {
      if ((0, import_cosmokit.isNullable)(source)) {
        return Schema.any();
      } else if (["string", "number", "boolean"].includes(typeof source)) {
        return Schema.const(source).required();
      } else if (source[kSchema]) {
        return source;
      } else if (typeof source === "function") {
        switch (source) {
          case String:
            return Schema.string().required();
          case Number:
            return Schema.number().required();
          case Boolean:
            return Schema.boolean().required();
          case Function:
            return Schema.function().required();
          default:
            return Schema.is(source).required();
        }
      } else {
        throw new TypeError(`cannot infer schema from ${source}`);
      }
    }, "from");
    Schema.lazy = /* @__PURE__ */ __name(function lazy(builder) {
      const toJSON2 = /* @__PURE__ */ __name(() => {
        if (!schema.inner[kSchema]) {
          schema.inner = schema.builder();
          schema.inner.meta = { ...schema.meta, ...schema.inner.meta };
        }
        return schema.inner.toJSON();
      }, "toJSON");
      const schema = new Schema({ type: "lazy", builder, inner: { toJSON: toJSON2 } });
      return schema;
    }, "lazy");
    Schema.natural = /* @__PURE__ */ __name(function natural() {
      return Schema.number().step(1).min(0);
    }, "natural");
    Schema.percent = /* @__PURE__ */ __name(function percent() {
      return Schema.number().step(0.01).min(0).max(1).role("slider");
    }, "percent");
    Schema.date = /* @__PURE__ */ __name(function date() {
      return Schema.union([
        Schema.is(Date),
        Schema.transform(Schema.string().role("datetime"), (value, options) => {
          const date2 = new Date(value);
          if (isNaN(+date2)) throw new ValidationError(`invalid date "${value}"`, options);
          return date2;
        }, true)
      ]);
    }, "date");
    Schema.regExp = /* @__PURE__ */ __name(function regExp(flag = "") {
      return Schema.union([
        Schema.is(RegExp),
        Schema.transform(Schema.string().role("regexp", { flag }), (value, options) => {
          try {
            return new RegExp(value, flag);
          } catch (e) {
            throw new ValidationError(e.message, options);
          }
        }, true)
      ]);
    }, "regExp");
    Schema.arrayBuffer = /* @__PURE__ */ __name(function arrayBuffer(encoding) {
      return Schema.union([
        Schema.is(ArrayBuffer),
        Schema.is(SharedArrayBuffer),
        Schema.transform(Schema.any(), (value, options) => {
          if (import_cosmokit.Binary.isSource(value)) return import_cosmokit.Binary.fromSource(value);
          throw new ValidationError(`expected ArrayBufferSource but got ${value}`, options);
        }, true),
        ...encoding ? [Schema.transform(Schema.string(), (value, options) => {
          try {
            return encoding === "base64" ? import_cosmokit.Binary.fromBase64(value) : import_cosmokit.Binary.fromHex(value);
          } catch (e) {
            throw new ValidationError(e.message, options);
          }
        }, true)] : []
      ]);
    }, "arrayBuffer");
    Schema.extend("lazy", (data, schema, options, strict) => {
      if (!schema.inner[kSchema]) {
        schema.inner = schema.builder();
        schema.inner.meta = { ...schema.meta, ...schema.inner.meta };
      }
      return Schema.resolve(data, schema.inner, options, strict);
    });
    Schema.extend("any", (data) => {
      return [data];
    });
    Schema.extend("never", (data, _, options) => {
      throw new ValidationError(`expected nullable but got ${data}`, options);
    });
    Schema.extend("const", (data, { value }, options) => {
      if ((0, import_cosmokit.deepEqual)(data, value)) return [value];
      throw new ValidationError(`expected ${value} but got ${data}`, options);
    });
    function checkWithinRange(data, meta, description, options, skipMin = false) {
      const { max = Infinity, min = -Infinity } = meta;
      if (data > max) throw new ValidationError(`expected ${description} <= ${max} but got ${data}`, options);
      if (data < min && !skipMin) throw new ValidationError(`expected ${description} >= ${min} but got ${data}`, options);
    }
    __name(checkWithinRange, "checkWithinRange");
    Schema.extend("string", (data, { meta }, options) => {
      if (typeof data !== "string") throw new ValidationError(`expected string but got ${data}`, options);
      if (meta.pattern) {
        const regexp = new RegExp(meta.pattern.source, meta.pattern.flags);
        if (!regexp.test(data)) throw new ValidationError(`expect string to match regexp ${regexp}`, options);
      }
      checkWithinRange(data.length, meta, "string length", options);
      return [data];
    });
    function decimalShift(data, digits) {
      const str = data.toString();
      if (str.includes("e")) return data * Math.pow(10, digits);
      const index = str.indexOf(".");
      if (index === -1) return data * Math.pow(10, digits);
      const frac = str.slice(index + 1);
      const integer = str.slice(0, index);
      if (frac.length <= digits) return +(integer + frac.padEnd(digits, "0"));
      return +(integer + frac.slice(0, digits) + "." + frac.slice(digits));
    }
    __name(decimalShift, "decimalShift");
    function isMultipleOf(data, min, step) {
      step = Math.abs(step);
      if (!/^\d+\.\d+$/.test(step.toString())) {
        return (data - min) % step === 0;
      }
      const index = step.toString().indexOf(".");
      const digits = step.toString().slice(index + 1).length;
      return Math.abs(decimalShift(data, digits) - decimalShift(min, digits)) % decimalShift(step, digits) === 0;
    }
    __name(isMultipleOf, "isMultipleOf");
    Schema.extend("number", (data, { meta }, options) => {
      if (typeof data !== "number") throw new ValidationError(`expected number but got ${data}`, options);
      checkWithinRange(data, meta, "number", options);
      const { step } = meta;
      if (step && !isMultipleOf(data, meta.min ?? 0, step)) {
        throw new ValidationError(`expected number multiple of ${step} but got ${data}`, options);
      }
      return [data];
    });
    Schema.extend("boolean", (data, _, options) => {
      if (typeof data === "boolean") return [data];
      throw new ValidationError(`expected boolean but got ${data}`, options);
    });
    Schema.extend("bitset", (data, { bits, meta }, options) => {
      let value = 0, keys = [];
      if (typeof data === "number") {
        value = data;
        for (const key in bits) {
          if (data & bits[key]) {
            keys.push(key);
          }
        }
      } else if (Array.isArray(data)) {
        keys = data;
        for (const key of keys) {
          if (typeof key !== "string") throw new ValidationError(`expected string but got ${key}`, options);
          if (key in bits) value |= bits[key];
        }
      } else {
        throw new ValidationError(`expected number or array but got ${data}`, options);
      }
      if (value === meta.default) return [value];
      return [value, keys];
    });
    Schema.extend("function", (data, _, options) => {
      if (typeof data === "function") return [data];
      throw new ValidationError(`expected function but got ${data}`, options);
    });
    Schema.extend("is", (data, { constructor }, options) => {
      if (typeof constructor === "function") {
        if (data instanceof constructor) return [data];
        throw new ValidationError(`expected ${constructor.name} but got ${data}`, options);
      } else {
        if ((0, import_cosmokit.isNullable)(data)) {
          throw new ValidationError(`expected ${constructor} but got ${data}`, options);
        }
        let prototype = Object.getPrototypeOf(data);
        while (prototype) {
          if (prototype.constructor?.name === constructor) return [data];
          prototype = Object.getPrototypeOf(prototype);
        }
        throw new ValidationError(`expected ${constructor} but got ${data}`, options);
      }
    });
    function property(data, key, schema, options) {
      try {
        const [value, adapted] = Schema.resolve(data[key], schema, {
          ...options,
          path: [...options.path || [], key]
        });
        if (adapted !== void 0) data[key] = adapted;
        return value;
      } catch (e) {
        if (!options?.autofix) throw e;
        delete data[key];
        return schema.meta.default;
      }
    }
    __name(property, "property");
    Schema.extend("array", (data, { inner, meta }, options) => {
      if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
      checkWithinRange(data.length, meta, "array length", options, !(0, import_cosmokit.isNullable)(inner.meta.default));
      return [data.map((_, index) => property(data, index, inner, options))];
    });
    Schema.extend("dict", (data, { inner, sKey }, options, strict) => {
      if (!(0, import_cosmokit.isPlainObject)(data)) throw new ValidationError(`expected object but got ${data}`, options);
      const result = {};
      for (const key in data) {
        let rKey;
        try {
          rKey = Schema.resolve(key, sKey, options)[0];
        } catch (error) {
          if (strict) continue;
          throw error;
        }
        result[rKey] = property(data, key, inner, options);
        data[rKey] = data[key];
        if (key !== rKey) delete data[key];
      }
      return [result];
    });
    Schema.extend("tuple", (data, { list }, options, strict) => {
      if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
      const result = list.map((inner, index) => property(data, index, inner, options));
      if (strict) return [result];
      result.push(...data.slice(list.length));
      return [result];
    });
    function merge(result, data) {
      for (const key in data) {
        if (key in result) continue;
        result[key] = data[key];
      }
    }
    __name(merge, "merge");
    Schema.extend("object", (data, { dict }, options, strict) => {
      if (!(0, import_cosmokit.isPlainObject)(data)) throw new ValidationError(`expected object but got ${data}`, options);
      const result = {};
      for (const key in dict) {
        const value = property(data, key, dict[key], options);
        if (!(0, import_cosmokit.isNullable)(value) || key in data) {
          result[key] = value;
        }
      }
      if (!strict) merge(result, data);
      return [result];
    });
    Schema.extend("union", (data, { list, toString: toString2 }, options, strict) => {
      const messages = [];
      for (const inner of list) {
        try {
          return Schema.resolve(data, inner, options, strict);
        } catch (error) {
          messages.push(error);
        }
      }
      throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
    });
    Schema.extend("intersect", (data, { list, toString: toString2 }, options, strict) => {
      if (!list.length) return [data];
      let result;
      for (const inner of list) {
        const value = Schema.resolve(data, inner, options, true)[0];
        if ((0, import_cosmokit.isNullable)(value)) continue;
        if ((0, import_cosmokit.isNullable)(result)) {
          result = value;
        } else if (typeof result !== typeof value) {
          throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
        } else if (typeof value === "object") {
          merge(result ??= {}, value);
        } else if (result !== value) {
          throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
        }
      }
      if (!strict && (0, import_cosmokit.isPlainObject)(data)) merge(result, data);
      return [result];
    });
    Schema.extend("transform", (data, { inner, callback, preserve }, options) => {
      const [result, adapted = data] = Schema.resolve(data, inner, options, true);
      if (preserve) {
        return [callback(result)];
      } else {
        return [callback(result), callback(adapted)];
      }
    });
    var formatters = {};
    function defineMethod(name2, keys, format) {
      formatters[name2] = format;
      Object.assign(Schema, {
        [name2](...args) {
          const schema = new Schema({ type: name2 });
          keys.forEach((key, index) => {
            switch (key) {
              case "sKey":
                schema.sKey = args[index] ?? Schema.string();
                break;
              case "inner":
                schema.inner = Schema.from(args[index]);
                break;
              case "list":
                schema.list = args[index].map(Schema.from);
                break;
              case "dict":
                schema.dict = (0, import_cosmokit.valueMap)(args[index], Schema.from);
                break;
              case "bits": {
                schema.bits = {};
                for (const key2 in args[index]) {
                  if (typeof args[index][key2] !== "number") continue;
                  schema.bits[key2] = args[index][key2];
                }
                break;
              }
              case "callback": {
                const callback = schema.callback = args[index];
                callback["toJSON"] ||= () => callback.toString();
                break;
              }
              case "constructor": {
                const constructor = schema.constructor = args[index];
                if (typeof constructor === "function") {
                  ;
                  constructor["toJSON"] ||= () => constructor["name"];
                }
                break;
              }
              default:
                schema[key] = args[index];
            }
          });
          if (name2 === "object" || name2 === "dict") {
            schema.meta.default = {};
          } else if (name2 === "array" || name2 === "tuple") {
            schema.meta.default = [];
          } else if (name2 === "bitset") {
            schema.meta.default = 0;
          }
          return schema;
        }
      });
    }
    __name(defineMethod, "defineMethod");
    defineMethod("is", ["constructor"], ({ constructor }) => {
      if (typeof constructor === "function") {
        return constructor.name;
      } else {
        return constructor;
      }
    });
    defineMethod("any", [], () => "any");
    defineMethod("never", [], () => "never");
    defineMethod("const", ["value"], ({ value }) => typeof value === "string" ? JSON.stringify(value) : value);
    defineMethod("string", [], () => "string");
    defineMethod("number", [], () => "number");
    defineMethod("boolean", [], () => "boolean");
    defineMethod("bitset", ["bits"], () => "bitset");
    defineMethod("function", [], () => "function");
    defineMethod("array", ["inner"], ({ inner }) => `${inner.toString(true)}[]`);
    defineMethod("dict", ["inner", "sKey"], ({ inner, sKey }) => `{ [key: ${sKey.toString()}]: ${inner.toString()} }`);
    defineMethod("tuple", ["list"], ({ list }) => `[${list.map((inner) => inner.toString()).join(", ")}]`);
    defineMethod("object", ["dict"], ({ dict }) => {
      if (Object.keys(dict).length === 0) return "{}";
      return `{ ${Object.entries(dict).map(([key, inner]) => {
        return `${key}${inner.meta.required ? "" : "?"}: ${inner.toString()}`;
      }).join(", ")} }`;
    });
    defineMethod("union", ["list"], ({ list }, inline) => {
      const result = list.map(({ toString: format }) => format()).join(" | ");
      return inline ? `(${result})` : result;
    });
    defineMethod("intersect", ["list"], ({ list }) => {
      return `${list.map((inner) => inner.toString(true)).join(" & ")}`;
    });
    defineMethod("transform", ["inner", "callback", "preserve"], ({ inner }, isInner) => inner.toString(isInner));
    module.exports = Schema;
  }
});

// packages/core/src/config.ts
import path from "node:path";
function configureCore(next) {
  override = { ...override, ...next };
}
function defaultRoot() {
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === "workstation" ? path.resolve(cwd, "..") : cwd;
}
function localAiRoot() {
  return path.resolve(override.root ?? defaultRoot());
}
function workstationRoot() {
  return path.resolve(override.workstation ?? path.join(localAiRoot(), "workstation"));
}
function configuredFfmpegDir() {
  return override.ffmpegDir ?? DEFAULT_FFMPEG_DIR;
}
function configuredExe(value, fallback) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}
function configuredRvcPython() {
  return configuredExe(override.rvcPython, DEFAULT_RVC_PYTHON);
}
function configuredGptsovitsPython() {
  return configuredExe(override.gptsovitsPython, DEFAULT_GPTSOVITS_PYTHON);
}
var override, DEFAULT_FFMPEG_DIR, DEFAULT_RVC_PYTHON, DEFAULT_GPTSOVITS_PYTHON;
var init_config = __esm({
  "packages/core/src/config.ts"() {
    "use strict";
    override = {};
    DEFAULT_FFMPEG_DIR = "C:\\Users\\95166\\AppData\\Local\\ffmpeg\\ffmpeg-9.0.2-essentials_build\\bin";
    DEFAULT_RVC_PYTHON = "D:\\anaconda3\\envs\\rvc\\python.exe";
    DEFAULT_GPTSOVITS_PYTHON = "D:\\anaconda3\\envs\\GPTSoVits\\python.exe";
  }
});

// packages/core/src/paths.ts
import path2 from "node:path";
import { fileURLToPath } from "node:url";
function compute() {
  const root = localAiRoot();
  const ws = workstationRoot();
  return {
    jobsDir: path2.join(ws, "data", "jobs"),
    logsDir: path2.join(ws, "data", "logs"),
    workJobs: path2.join(root, "work", "jobs"),
    voices: path2.join(root, "models", "voices"),
    rvcWeights: path2.join(root, "models", "rvc", "weights"),
    rvcIndexes: path2.join(root, "models", "rvc", "indexes"),
    uvrWeights: path2.join(root, "models", "uvr"),
    comfy: path2.join(root, "tools", "ComfyUI"),
    indexTts: path2.join(root, "tools", "IndexTTS"),
    indexPython: path2.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    rvc: path2.join(root, "tools", "RVC"),
    rvcPython: configuredRvcPython(),
    gptsovits: path2.join(root, "tools", "GPT-SoVITS"),
    gptsovitsPython: configuredGptsovitsPython(),
    pythonDir: fileURLToPath(new URL("../python", import.meta.url)),
    ffmpegDir: configuredFfmpegDir()
  };
}
function current() {
  const key = `${localAiRoot()}|${workstationRoot()}|${configuredFfmpegDir()}|${configuredRvcPython()}|${configuredGptsovitsPython()}`;
  if (cached === null || key !== cachedKey) {
    cached = compute();
    cachedKey = key;
  }
  return cached;
}
function jobWorkDir(id) {
  return path2.join(PATHS.workJobs, id);
}
var cachedKey, cached, PATHS;
var init_paths = __esm({
  "packages/core/src/paths.ts"() {
    "use strict";
    init_config();
    cachedKey = "";
    cached = null;
    PATHS = new Proxy({}, {
      get(_target, key) {
        return current()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
  }
});

// packages/core/src/store.ts
var store_exports = {};
__export(store_exports, {
  appendLog: () => appendLog,
  listJobs: () => listJobs,
  logPath: () => logPath,
  newJobId: () => newJobId,
  readJob: () => readJob,
  readLogTail: () => readLogTail,
  updateJob: () => updateJob,
  writeJob: () => writeJob
});
import fs from "fs";
import path3 from "path";
function ensure() {
  fs.mkdirSync(jobsDir, { recursive: true });
  fs.mkdirSync(PATHS.logsDir, { recursive: true });
  fs.mkdirSync(PATHS.workJobs, { recursive: true });
}
function fileOf(id) {
  if (!/^[\w-]+$/.test(id)) throw new Error("\u975E\u6CD5\u4F5C\u4E1A\u7F16\u53F7");
  return path3.join(jobsDir, `${id}.json`);
}
function listJobs() {
  ensure();
  return fs.readdirSync(jobsDir).filter((name2) => name2.endsWith(".json")).map((name2) => JSON.parse(fs.readFileSync(path3.join(jobsDir, name2), "utf8"))).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
}
function readJob(id) {
  ensure();
  const file = fileOf(id);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function writeJob(job) {
  ensure();
  const file = fileOf(job.id);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(job, null, 2), "utf8");
  fs.renameSync(tmp, file);
}
function updateJob(id, change) {
  const run2 = chain.then(() => {
    const current4 = readJob(id);
    if (!current4) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
    const next = change(current4);
    next.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    writeJob(next);
    return next;
  });
  chain = run2.then(
    () => void 0,
    () => void 0
  );
  return run2;
}
function logPath(id) {
  return path3.join(PATHS.workJobs, id, "log.txt");
}
function appendLog(id, text) {
  const file = logPath(id);
  fs.mkdirSync(path3.dirname(file), { recursive: true });
  fs.appendFileSync(file, text.endsWith("\n") ? text : `${text}
`, "utf8");
}
function readLogTail(id, maxLines = 120) {
  const file = logPath(id);
  if (!fs.existsSync(file)) return "";
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}
function newJobId() {
  const stamp3 = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").replace(/\..+$/, "").replace("T", "-");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp3}-${rand}`;
}
var jobsDir, chain;
var init_store = __esm({
  "packages/core/src/store.ts"() {
    init_paths();
    jobsDir = PATHS.jobsDir;
    chain = Promise.resolve();
  }
});

// packages/core/src/proc.ts
import { spawn, execFile, execFileSync } from "child_process";
import fs5 from "fs";
import net from "net";
import path7 from "path";
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port }, () => {
      socket.end();
      resolve(true);
    });
    socket.setTimeout(800);
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => resolve(false));
  });
}
function listeningPid(port) {
  return new Promise((resolve) => {
    execFile("netstat", ["-ano", "-p", "tcp"], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      for (const line of String(stdout).split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) continue;
        if (parts[3] !== "LISTENING") continue;
        if (!parts[1].endsWith(`:${port}`)) continue;
        const pid = Number(parts[4]);
        if (Number.isFinite(pid) && pid > 0) return resolve(pid);
      }
      resolve(null);
    });
  });
}
function processImage(pid) {
  if (!pid) return null;
  try {
    const out = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true
    });
    const line = String(out).split(/\r?\n/).map((item) => item.trim()).find((item) => item.startsWith('"'));
    const match = line ? /^"([^"]+)"/.exec(line) : null;
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
function killPid(pid) {
  if (!pid) return Promise.resolve();
  return new Promise((resolve) => {
    execFile("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true }, () => resolve());
  });
}
function baseEnv() {
  const env = { ...process.env };
  for (const key of ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"]) {
    delete env[key];
  }
  env.NO_PROXY = "*";
  env.no_proxy = "*";
  env.HF_ENDPOINT = "https://hf-mirror.com";
  env.PYTHONUTF8 = "1";
  env.PYTHONIOENCODING = "utf-8";
  env.PYTHONUNBUFFERED = "1";
  env.GRADIO_ANALYTICS_ENABLED = "False";
  return env;
}
function runLogged(jobId, command, args, opts, signal) {
  return new Promise((resolve, reject2) => {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? baseEnv(),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const onAbort = () => {
      if (child.pid) void killPid(child.pid);
    };
    if (signal.aborted) {
      onAbort();
      reject2(new Cancelled());
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    const write = (chunk) => appendLog(jobId, chunk.toString("utf8"));
    child.stdout?.on("data", write);
    child.stderr?.on("data", write);
    child.on("error", (err) => {
      signal.removeEventListener("abort", onAbort);
      reject2(err);
    });
    child.on("close", (code) => {
      signal.removeEventListener("abort", onAbort);
      if (signal.aborted) {
        reject2(new Cancelled());
        return;
      }
      if (code === 0) resolve();
      else reject2(new Error(`${command} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}`));
    });
  });
}
function spawnService(command, args, opts) {
  fs5.mkdirSync(path7.dirname(opts.logFile), { recursive: true });
  const fd = fs5.openSync(opts.logFile, "a");
  return spawn(command, args, {
    cwd: opts.cwd,
    env: opts.env ?? baseEnv(),
    windowsHide: true,
    stdio: ["ignore", fd, fd]
  });
}
function resolveUserPython() {
  const candidates = [];
  for (const name2 of ["python", "py"]) {
    try {
      const out = execFileSync("where", [name2], { encoding: "utf8", windowsHide: true });
      for (const line of out.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
        if (/WindowsApps/i.test(line)) continue;
        if (/\\py\.exe$/i.test(line)) continue;
        if (!candidates.includes(line)) candidates.push(line);
      }
    } catch {
    }
  }
  for (const exe of candidates) {
    try {
      execFileSync(exe, ["-c", "import torch"], { windowsHide: true, stdio: "ignore", timeout: 6e4 });
      return exe;
    } catch {
    }
  }
  throw new Error("\u627E\u4E0D\u5230\u5E26 torch \u7684 Python\u3002ComfyUI \u9700\u8981\u5B83\uFF0C\u7A7A\u7684 py \u542F\u52A8\u5668\u4E0D\u80FD\u7528\u3002");
}
async function waitForPort(port, label, ms = 12e4) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await portOpen(port)) return;
    await sleep(1e3);
  }
  throw new Error(`${label} \u542F\u52A8\u8D85\u65F6\uFF08127.0.0.1:${port}\uFF09`);
}
var Cancelled;
var init_proc = __esm({
  "packages/core/src/proc.ts"() {
    "use strict";
    init_store();
    Cancelled = class extends Error {
      constructor() {
        super("\u5DF2\u53D6\u6D88");
        this.name = "Cancelled";
      }
    };
  }
});

// packages/core/src/services.ts
import fs6 from "fs";
import path8 from "path";
function ownedFile() {
  return path8.join(PATHS.logsDir, "owned.json");
}
function readOwned() {
  try {
    const data = JSON.parse(fs6.readFileSync(ownedFile(), "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}
function writeOwned(map) {
  fs6.mkdirSync(path8.dirname(ownedFile()), { recursive: true });
  const text = `${JSON.stringify(map, null, 2)}
`;
  fs6.writeFileSync(ownedFile(), text);
}
function rememberOwned(id, pid, image) {
  if (!pid || !image) return;
  const map = readOwned();
  map[id] = { pid, image };
  writeOwned(map);
}
function forgetOwned(id) {
  const map = readOwned();
  if (!(id in map)) return;
  delete map[id];
  writeOwned(map);
}
async function reapOwned() {
  const map = readOwned();
  for (const rec of Object.values(map)) {
    if (!rec || typeof rec.pid !== "number" || !rec.image) continue;
    const image = processImage(rec.pid);
    if (image && image.toLowerCase() === rec.image.toLowerCase()) await killPid(rec.pid);
  }
  writeOwned({});
}
async function stopOwnedAll() {
  const owned = [...procs.entries()].filter(([, rec]) => rec.owned);
  for (const [id] of owned) await stopService(id);
}
function defOf(id) {
  const found = SERVICES.find((item) => item.id === id);
  if (!found) throw new Error(`\u672A\u77E5\u670D\u52A1 ${id}`);
  return found;
}
async function syncServices() {
  for (const svc of SERVICES) {
    const open = await portOpen(svc.port);
    if (!open) {
      procs.delete(svc.id);
      continue;
    }
    if (!procs.has(svc.id)) {
      const pid = await listeningPid(svc.port) ?? 0;
      procs.set(svc.id, { pid, owned: false, pinned: false });
    }
  }
}
async function serviceViews() {
  await syncServices();
  return SERVICES.map((svc) => {
    const rec = procs.get(svc.id);
    return {
      id: svc.id,
      label: svc.label,
      port: svc.port,
      url: svc.url,
      gpu: svc.gpu,
      listening: Boolean(rec),
      owned: Boolean(rec?.owned),
      pinned: Boolean(rec?.pinned)
    };
  });
}
function ffmpegDir() {
  return fs6.existsSync(path8.join(PATHS.ffmpegDir, "ffmpeg.exe")) ? PATHS.ffmpegDir : "";
}
function prependPath(env, parts) {
  env.PATH = [...parts.filter(Boolean), env.PATH ?? ""].join(";");
  return env;
}
async function startProcess(id, opts) {
  const svc = defOf(id);
  if (await portOpen(svc.port)) {
    const rec = procs.get(id) ?? {
      pid: await listeningPid(svc.port) ?? 0,
      owned: false,
      pinned: false
    };
    if (opts?.pin) rec.pinned = true;
    if (opts?.lang) rec.lang = opts.lang;
    procs.set(id, rec);
    return;
  }
  const env = baseEnv();
  const logFile = path8.join(PATHS.logsDir, `${id}.log`);
  let child;
  if (id === "comfyui") {
    const python = resolveUserPython();
    child = spawnService(python, ["main.py", "--listen", "127.0.0.1", "--port", "8188", "--disable-auto-launch"], {
      cwd: PATHS.comfy,
      env,
      logFile
    });
  } else if (id === "indextts") {
    if (!fs6.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883: ${PATHS.indexPython}`);
    const modelDir = path8.join(localAiRoot(), "models", "indextts", "IndexTTS-2");
    child = spawnService(
      PATHS.indexPython,
      ["webui.py", "--version", "2", "--model_dir", modelDir, "--host", "127.0.0.1", "--port", "7860", "--fp16"],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "indextts-worker") {
    if (!fs6.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883: ${PATHS.indexPython}`);
    const lang = opts?.lang ?? "ZH";
    child = spawnService(
      PATHS.indexPython,
      [path8.join(PATHS.pythonDir, "tts_worker.py"), "--port", "7861", "--lang", lang],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "rvc") {
    ensureRvcFfmpeg();
    const conda = "D:\\anaconda3\\envs\\rvc";
    prependPath(env, [PATHS.rvc, ffmpegDir(), conda, path8.join(conda, "Scripts"), path8.join(conda, "Library", "bin")]);
    env.is_half = "True";
    child = spawnService(PATHS.rvcPython, ["webui.py", "--pycmd", PATHS.rvcPython, "--port", "7865", "--noautoopen"], {
      cwd: PATHS.rvc,
      env,
      logFile
    });
  } else if (id === "uvr") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [
      PATHS.gptsovits,
      ffmpegDir(),
      conda,
      path8.join(conda, "Library", "bin"),
      path8.join(conda, "Scripts")
    ]);
    child = spawnService(PATHS.gptsovitsPython, ["-s", "tools\\uvr5\\webui.py", "cuda:0", "True", "9873", "False"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else if (id === "gptsovits") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [PATHS.gptsovits, conda, path8.join(conda, "Library", "bin"), path8.join(conda, "Scripts")]);
    env.is_half = "True";
    child = spawnService(PATHS.gptsovitsPython, ["webui.py", "zh_CN"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else {
    throw new Error(`\u4E0D\u80FD\u542F\u52A8 ${id}`);
  }
  const pid = child.pid ?? 0;
  procs.set(id, { pid, owned: true, pinned: Boolean(opts?.pin), lang: opts?.lang });
  rememberOwned(id, pid, path8.basename(child.spawnfile || ""));
  try {
    await waitForPort(svc.port, svc.label, id === "comfyui" ? 18e4 : 12e4);
  } catch (err) {
    if (pid) await killPid(pid);
    procs.delete(id);
    forgetOwned(id);
    throw err;
  }
}
function ensureRvcFfmpeg() {
  const bin = ffmpegDir();
  if (!bin) return;
  for (const exe of ["ffmpeg.exe", "ffprobe.exe"]) {
    const dst = path8.join(PATHS.rvc, exe);
    if (!fs6.existsSync(dst)) fs6.copyFileSync(path8.join(bin, exe), dst);
  }
}
async function stopService(id) {
  await syncServices();
  const rec = procs.get(id);
  const pid = rec?.pid || await listeningPid(defOf(id).port) || 0;
  if (pid) await killPid(pid);
  procs.delete(id);
  forgetOwned(id);
  const start = Date.now();
  while (Date.now() - start < 15e3) {
    if (!await portOpen(defOf(id).port)) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}
async function openService(id) {
  if (id === "indextts-worker") throw new Error("\u5FF5\u7A3F\u8FDB\u7A0B\u6CA1\u6709\u9875\u9762");
  const blocker = await gpuBlockerDetail(id);
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: true });
  const url2 = defOf(id).url;
  if (!url2) throw new Error("\u8BE5\u670D\u52A1\u6CA1\u6709\u9875\u9762");
  return url2;
}
async function startService(id) {
  const blocker = await gpuBlockerDetail(id);
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: false });
}
async function stopOwnedExcept(keep) {
  await syncServices();
  for (const svc of SERVICES) {
    if (svc.id === keep) continue;
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}
async function gpuBlockerDetail(need) {
  await syncServices();
  for (const svc of SERVICES) {
    if (need !== "subprocess" && svc.id === need) continue;
    const rec = procs.get(svc.id);
    if (!rec) continue;
    if (rec.pinned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "pinned",
        message: `${svc.label} \u6B63\u7531\u300C\u6253\u5F00\u539F\u9875\u9762\u300D\u5360\u7528 GPU\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
    if (!rec.owned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "external",
        message: `${svc.label} \u5DF2\u5728\u8FD0\u884C\uFF0C\u4F46\u4E0D\u662F\u5DE5\u4F5C\u7AD9\u542F\u52A8\u7684\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
  }
  return null;
}
async function gpuBlocker(need) {
  return (await gpuBlockerDetail(need))?.message ?? null;
}
function blockerOfError(err) {
  if (!(err instanceof GpuBusyError)) return null;
  return { id: err.blocker.serviceId, label: err.blocker.label };
}
function failureOf(err) {
  if (err instanceof GpuBusyError) {
    return {
      status: 409,
      body: { ok: false, error: err.blocker.message, code: "gpu_busy", blocker: err.blocker }
    };
  }
  return {
    status: 400,
    body: { ok: false, error: err instanceof Error ? err.message : String(err) }
  };
}
async function ensureExclusive() {
  const blocker = await gpuBlockerDetail("subprocess");
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept();
}
async function ensureService(id, opts) {
  await syncServices();
  const blocker = await gpuBlockerDetail(id);
  if (blocker) throw new GpuBusyError(blocker);
  const rec = procs.get(id);
  if (id === "indextts-worker" && rec?.owned && opts?.lang && rec.lang && rec.lang !== opts.lang) {
    await stopService(id);
  }
  await stopOwnedExcept(id);
  await startProcess(id, { lang: opts?.lang, pin: procs.get(id)?.pinned });
}
async function releaseIdle() {
  const { listJobs: listJobs3 } = await Promise.resolve().then(() => (init_store(), store_exports));
  const active = listJobs3().some((job) => job.status === "queued" || job.status === "running");
  if (active) return;
  await syncServices();
  for (const svc of SERVICES) {
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}
function ffmpegExe() {
  const known = path8.join(PATHS.ffmpegDir, "ffmpeg.exe");
  return fs6.existsSync(known) ? known : "ffmpeg";
}
function childEnvFor(kind) {
  const env = baseEnv();
  const conda = kind === "rvc" ? "D:\\anaconda3\\envs\\rvc" : "D:\\anaconda3\\envs\\GPTSoVits";
  const head = kind === "rvc" ? PATHS.rvc : PATHS.gptsovits;
  prependPath(env, [head, ffmpegDir(), conda, path8.join(conda, "Scripts"), path8.join(conda, "Library", "bin")]);
  if (kind === "rvc") {
    env.PYTHONPATH = PATHS.rvc;
    env.is_half = "True";
    env.PIP_CACHE_DIR = path8.join(localAiRoot(), "cache", "pip");
  }
  return env;
}
var SERVICES, procs, GpuBusyError;
var init_services = __esm({
  "packages/core/src/services.ts"() {
    init_paths();
    init_proc();
    SERVICES = [
      { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true },
      { id: "indextts", label: "IndexTTS \u9875\u9762", port: 7860, url: "http://127.0.0.1:7860", gpu: true },
      { id: "indextts-worker", label: "IndexTTS \u5FF5\u7A3F", port: 7861, url: null, gpu: true },
      { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true },
      { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true },
      { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true }
    ];
    procs = /* @__PURE__ */ new Map();
    GpuBusyError = class extends Error {
      blocker;
      constructor(blocker) {
        super(blocker.message);
        this.name = "GpuBusyError";
        this.blocker = blocker;
      }
    };
  }
});

// packages/core/src/comic/paths.ts
import fs10 from "node:fs";
import path12 from "node:path";
function current2() {
  const root = localAiRoot();
  if (cached2 === null || cachedKey2 !== root) {
    cachedKey2 = root;
    cached2 = {
      scripts: path12.join(root, "scripts", "comic"),
      promptLib: path12.join(root, "scripts", "comic", "promptlib.json"),
      renderer: path12.join(root, "scripts", "comic", "comic.py"),
      projects: path12.join(root, "projects", "comic")
    };
  }
  return cached2;
}
function firstExistingFont() {
  const found = FONT_CANDIDATES.filter((p) => fs10.existsSync(p));
  return found.length ? found : FONT_CANDIDATES;
}
function pythonCandidates() {
  const root = localAiRoot();
  const candidates = [
    // 项目自带的 venv：仓库内的解释器不会随机器 PATH 变化而失效。
    // IndexTTS 环境里实测带 Pillow，拼页/联络表够用。
    path12.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    "C:\\Users\\95166\\scoop\\apps\\python\\current\\python.exe",
    "D:\\anaconda3\\python.exe",
    "python",
    "py"
  ];
  return candidates.filter((p) => !p.includes(":") || fs10.existsSync(p));
}
function comicProjectDir(name2) {
  if (!/^[A-Za-z0-9_\u4e00-\u9fa5-]+$/.test(name2)) throw new Error(`\u975E\u6CD5\u9879\u76EE\u540D: ${name2}`);
  return path12.join(COMIC_PATHS.projects, name2);
}
function resolveSpecPath(projectOrSpec) {
  if (projectOrSpec.endsWith(".json")) return path12.resolve(projectOrSpec);
  return path12.join(comicProjectDir(projectOrSpec), "comic.json");
}
function specDir(specPath) {
  return path12.dirname(path12.resolve(specPath));
}
function panelsDir(specPath) {
  return path12.join(specDir(specPath), "panels");
}
function pagesDir(specPath) {
  return path12.join(specDir(specPath), "pages");
}
function fixesPath(specPath) {
  return path12.join(specDir(specPath), "fixes.json");
}
function panelFile(specPath, panelId) {
  return path12.join(panelsDir(specPath), `${panelId}.png`);
}
function takesDir(specPath) {
  return path12.join(panelsDir(specPath), ".takes");
}
function takeDir(specPath, panelId) {
  return path12.join(takesDir(specPath), panelId);
}
function takeFile(specPath, panelId, stamp3, seed) {
  return path12.join(takeDir(specPath, panelId), `${stamp3}-${panelId}-seed${seed}.png`);
}
function promptDumpFile(specPath, panelId) {
  return path12.join(panelsDir(specPath), `${panelId}.prompt.txt`);
}
var cachedKey2, cached2, COMIC_PATHS, FONT_CANDIDATES;
var init_paths2 = __esm({
  "packages/core/src/comic/paths.ts"() {
    "use strict";
    init_config();
    cachedKey2 = "";
    cached2 = null;
    COMIC_PATHS = new Proxy({}, {
      get(_target, key) {
        return current2()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current2());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
    FONT_CANDIDATES = [
      "C:\\Windows\\Fonts\\msyhbd.ttc",
      "C:\\Windows\\Fonts\\msyh.ttc",
      "C:\\Windows\\Fonts\\simhei.ttf",
      "C:\\Windows\\Fonts\\simsun.ttc"
    ];
  }
});

// packages/core/src/comic/loras.ts
import fs11 from "node:fs";
import path13 from "node:path";
function lorasFile() {
  return path13.join(COMIC_PATHS.scripts, "loras.json");
}
function lorasWeightDir() {
  return path13.join(localAiRoot(), "models", "comfyui", "loras");
}
function readCatalog() {
  const file = lorasFile();
  if (!fs11.existsSync(file)) return {};
  const raw = JSON.parse(fs11.readFileSync(file, "utf8"));
  return raw.items ?? {};
}
function compatibleWith(baseModels, modelId) {
  const list = baseModels ?? [];
  return list.includes("*") || list.includes(modelId);
}
function specFiles() {
  const root = COMIC_PATHS.projects;
  if (!fs11.existsSync(root)) return [];
  const out = [];
  for (const entry of fs11.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const spec = path13.join(root, entry.name, "comic.json");
    if (fs11.existsSync(spec)) out.push({ project: entry.name, file: spec });
    const runs = path13.join(root, entry.name, "runs");
    if (!fs11.existsSync(runs)) continue;
    for (const run2 of fs11.readdirSync(runs, { withFileTypes: true })) {
      if (!run2.isDirectory()) continue;
      const nested = path13.join(runs, run2.name, "comic.json");
      if (fs11.existsSync(nested)) out.push({ project: `${entry.name}/${run2.name}`, file: nested });
    }
  }
  return out;
}
function readSpecRefs() {
  const refs = [];
  for (const { project, file } of specFiles()) {
    try {
      const raw = JSON.parse(fs11.readFileSync(file, "utf8"));
      const names = (raw.loras ?? []).map((item) => item?.name).filter((name2) => typeof name2 === "string" && !!name2);
      refs.push({
        project,
        modelVersion: typeof raw.modelVersion === "string" ? raw.modelVersion : void 0,
        names
      });
    } catch {
    }
  }
  return refs;
}
function loraProjectRefs() {
  const entries = listLoras();
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  return readSpecRefs().map((ref) => ({
    project: ref.project,
    modelVersion: ref.modelVersion,
    loras: ref.names.map((name2) => byName.get(name2)).filter((entry) => !!entry)
  }));
}
function listLoras() {
  const catalog = readCatalog();
  const refs = readSpecRefs();
  const used = /* @__PURE__ */ new Map();
  for (const ref of refs) {
    for (const name2 of ref.names) {
      const list = used.get(name2) ?? [];
      list.push(ref.project);
      used.set(name2, list);
    }
  }
  const names = /* @__PURE__ */ new Set([...Object.keys(catalog), ...used.keys()]);
  const dir = lorasWeightDir();
  if (fs11.existsSync(dir)) {
    for (const name2 of fs11.readdirSync(dir)) {
      if (name2.startsWith(".")) continue;
      const full = path13.join(dir, name2);
      if (fs11.statSync(full).isFile()) names.add(name2);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b)).map((name2) => {
    const meta = catalog[name2];
    const baseModels = meta ? Array.isArray(meta.baseModels) ? meta.baseModels.map(String) : [] : ["*"];
    const entry = {
      name: name2,
      label: meta?.label,
      kind: meta?.kind,
      trigger: meta?.trigger,
      baseModels,
      strengthHint: meta?.strengthHint,
      note: meta?.note ?? (meta ? void 0 : "\u6E05\u5355\u672A\u767B\u8BB0\uFF0C\u6309\u901A\u7528 LoRA \u5904\u7406"),
      present: fs11.existsSync(path13.join(dir, name2)),
      catalogued: !!meta,
      usedBy: used.get(name2) ?? [],
      compatibleWith(modelId) {
        return compatibleWith(baseModels, modelId);
      }
    };
    return entry;
  });
}
var init_loras = __esm({
  "packages/core/src/comic/loras.ts"() {
    "use strict";
    init_config();
    init_paths2();
  }
});

// packages/core/src/comic/models.ts
import fs12 from "node:fs";
import path14 from "node:path";
function modelsDir() {
  return path14.join(localAiRoot(), MODELS_DIR);
}
function assertId(id) {
  if (!id || /[\\/]/.test(id) || id.includes("..")) {
    throw new Error(`\u627E\u4E0D\u5230\u6A21\u578B\u6E05\u5355: ${id}`);
  }
}
function hasModelManifest(id) {
  assertId(id);
  return fs12.existsSync(path14.join(modelsDir(), `${id}.json`));
}
function readModelManifest(id) {
  assertId(id);
  const file = path14.join(modelsDir(), `${id}.json`);
  if (!fs12.existsSync(file)) throw new Error(`\u627E\u4E0D\u5230\u6A21\u578B\u6E05\u5355: ${id}`);
  let raw;
  try {
    raw = JSON.parse(fs12.readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`\u6A21\u578B\u6E05\u5355\u4E0D\u662F\u5408\u6CD5 JSON (${id}): ${err instanceof Error ? err.message : err}`);
  }
  if (raw.id !== id) throw new Error(`\u6A21\u578B\u6E05\u5355 id \u4E0E\u6587\u4EF6\u540D\u4E0D\u4E00\u81F4: ${file} \u91CC\u662F ${String(raw.id)}`);
  for (const key of ["label", "base", "checkpoint", "clip_name", "clip_type", "vae"]) {
    if (typeof raw[key] !== "string" || !raw[key]) throw new Error(`\u6A21\u578B\u6E05\u5355 ${id} \u7F3A ${key}`);
  }
  return raw;
}
function listModelManifests() {
  const dir = modelsDir();
  if (!fs12.existsSync(dir)) return [];
  return fs12.readdirSync(dir).filter((name2) => name2.endsWith(".json")).map((name2) => readModelManifest(name2.slice(0, -".json".length))).sort((a, b) => a.id.localeCompare(b.id));
}
function currentDefaultModelVersion() {
  const file = COMIC_PATHS.promptLib;
  if (!fs12.existsSync(file)) return "";
  try {
    const raw = JSON.parse(fs12.readFileSync(file, "utf8"));
    return typeof raw.model?.version === "string" ? raw.model.version : "";
  } catch {
    return "";
  }
}
function versionOf(model) {
  return model && typeof model.version === "string" ? model.version : "";
}
function resolveModel(lib) {
  const model = lib.model;
  const version = versionOf(model);
  if (version) {
    const manifest = readModelManifest(version);
    const lora = "lora" in model ? model.lora : void 0;
    return {
      from: "manifest",
      id: manifest.id,
      label: manifest.label,
      base: manifest.base,
      version: manifest.id,
      checkpoint: manifest.checkpoint,
      clip_name: manifest.clip_name,
      clip_type: manifest.clip_type,
      clip_device: manifest.clip_device,
      vae: manifest.vae,
      lora,
      sampling: manifest.sampling,
      canvas: manifest.canvas
    };
  }
  if (model && typeof model.checkpoint === "string") {
    const inline = model;
    return {
      from: "inline",
      id: "",
      label: inline.checkpoint,
      base: "",
      warning: `\u63D0\u793A\u8BCD\u5E93 model \u4ECD\u662F\u65E7\u7684 inline \u5199\u6CD5\uFF08${inline.checkpoint}\uFF09\uFF0C\u672A\u6307\u5411\u6A21\u578B\u6E05\u5355\u7248\u672C`,
      checkpoint: inline.checkpoint,
      clip_name: inline.clip_name,
      clip_type: inline.clip_type,
      clip_device: inline.clip_device,
      vae: inline.vae,
      lora: inline.lora
    };
  }
  throw new Error("\u63D0\u793A\u8BCD\u5E93 model \u6BB5\u65E0\u6CD5\u89E3\u6790");
}
function applyModelManifest(lib, id) {
  const manifest = readModelManifest(id);
  lib.model = {
    version: manifest.id,
    checkpoint: manifest.checkpoint,
    clip_name: manifest.clip_name,
    clip_type: manifest.clip_type,
    clip_device: manifest.clip_device ?? lib.model.clip_device,
    vae: manifest.vae,
    lora: lib.model.lora
  };
  if (manifest.sampling) {
    lib.sampling = {
      steps: manifest.sampling.steps ?? lib.sampling.steps,
      cfg: manifest.sampling.cfg ?? lib.sampling.cfg,
      sampler_name: manifest.sampling.sampler_name ?? lib.sampling.sampler_name,
      scheduler: manifest.sampling.scheduler ?? lib.sampling.scheduler,
      denoise: manifest.sampling.denoise ?? lib.sampling.denoise
    };
  }
  if (manifest.canvas) {
    lib.canvas = {
      ...lib.canvas,
      width: manifest.canvas.width ?? lib.canvas.width,
      height: manifest.canvas.height ?? lib.canvas.height,
      note: manifest.canvas.note ?? lib.canvas.note
    };
  }
}
function modelFiles(manifest) {
  const root = path14.join(localAiRoot(), "models", "comfyui");
  return {
    checkpoint: fs12.existsSync(path14.join(root, "checkpoints", manifest.checkpoint)),
    clip: fs12.existsSync(path14.join(root, "text_encoders", manifest.clip_name)),
    vae: fs12.existsSync(path14.join(root, "vae", manifest.vae))
  };
}
function inRange(value, min, max) {
  return typeof value === "number" && !Number.isNaN(value) && value >= min && value <= max;
}
function checkModels() {
  const issues = [];
  let manifests = [];
  try {
    manifests = listModelManifests();
  } catch (err) {
    issues.push({ level: "error", id: "", message: err instanceof Error ? err.message : String(err) });
    return issues;
  }
  for (const manifest of manifests) {
    const files = modelFiles(manifest);
    if (!files.checkpoint) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230 checkpoint: models/comfyui/checkpoints/${manifest.checkpoint}`
      });
    }
    if (!files.clip) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230\u6587\u672C\u7F16\u7801\u5668: models/comfyui/text_encoders/${manifest.clip_name}`
      });
    }
    if (!files.vae) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230 VAE: models/comfyui/vae/${manifest.vae}`
      });
    }
    const sampling = manifest.sampling;
    if (sampling) {
      if (sampling.steps != null && !inRange(sampling.steps, 1, 100)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.steps=${sampling.steps} \u8D8A\u754C\uFF0C\u5E94\u5728 1 ~ 100` });
      }
      if (sampling.cfg != null && !inRange(sampling.cfg, 0, 20)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.cfg=${sampling.cfg} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 20` });
      }
      if (sampling.denoise != null && !inRange(sampling.denoise, 0, 1)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.denoise=${sampling.denoise} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 1` });
      }
    }
  }
  const known = new Set(manifests.map((item) => item.id));
  const fallback = currentDefaultModelVersion();
  for (const ref of loraProjectRefs()) {
    const version = ref.modelVersion || fallback;
    if (!version || !known.has(version)) continue;
    for (const lora of ref.loras) {
      if (lora.compatibleWith(version)) continue;
      issues.push({
        level: "warn",
        id: version,
        message: `LoRA ${lora.name} \u88AB ${ref.project} \u5F15\u7528\uFF0C\u4F46 baseModels \u4E0D\u542B ${version}`
      });
    }
  }
  return issues;
}
var MODELS_DIR;
var init_models = __esm({
  "packages/core/src/comic/models.ts"() {
    "use strict";
    init_config();
    init_loras();
    init_paths2();
    MODELS_DIR = path14.join("scripts", "comic", "models");
  }
});

// packages/core/src/comic/spec.ts
var spec_exports = {};
__export(spec_exports, {
  FIXES_ABOUT_KEY: () => FIXES_ABOUT_KEY,
  SpecError: () => SpecError,
  loadFixes: () => loadFixes,
  loadFixesAbout: () => loadFixesAbout,
  loadLayout: () => loadLayout,
  loadPromptLib: () => loadPromptLib,
  loadSpec: () => loadSpec,
  saveFixes: () => saveFixes,
  stamp: () => stamp,
  writePromptLib: () => writePromptLib
});
import fs13 from "node:fs";
import path15 from "node:path";
function readJson(file, what) {
  if (!fs13.existsSync(file)) throw new SpecError(`\u627E\u4E0D\u5230${what}: ${file}`);
  try {
    return JSON.parse(fs13.readFileSync(file, "utf8"));
  } catch (err) {
    throw new SpecError(`${what} \u4E0D\u662F\u5408\u6CD5 JSON (${file}): ${err instanceof Error ? err.message : err}`);
  }
}
function overlaySampling(base2, over) {
  if (!over) return base2;
  return {
    steps: over.steps ?? base2.steps,
    cfg: over.cfg ?? base2.cfg,
    sampler_name: over.sampler_name ?? base2.sampler_name,
    scheduler: over.scheduler ?? base2.scheduler,
    denoise: over.denoise ?? base2.denoise
  };
}
function overlayCanvas(base2, over) {
  if (!over) return base2;
  return {
    ...base2,
    width: over.width ?? base2.width,
    height: over.height ?? base2.height,
    note: over.note ?? base2.note
  };
}
function loadPromptLib(file) {
  const lib = readJson(file ?? COMIC_PATHS.promptLib, "\u63D0\u793A\u8BCD\u5E93");
  for (const key of ["model", "sampling", "canvas", "character", "style", "negative"]) {
    if (!lib[key]) throw new SpecError(`\u63D0\u793A\u8BCD\u5E93\u7F3A ${key} \u6BB5`);
  }
  const resolved = resolveModel(lib);
  if (resolved.warning) console.warn(resolved.warning);
  lib.model = {
    version: resolved.version,
    checkpoint: resolved.checkpoint,
    clip_name: resolved.clip_name,
    clip_type: resolved.clip_type,
    clip_device: resolved.clip_device,
    vae: resolved.vae,
    lora: resolved.lora
  };
  lib.sampling = overlaySampling(lib.sampling, resolved.sampling);
  lib.canvas = overlayCanvas(lib.canvas, resolved.canvas);
  const available = listLoras().filter((entry) => entry.catalogued).map((entry) => ({
    name: entry.name,
    label: entry.label,
    kind: entry.kind,
    trigger: entry.trigger,
    note: entry.note
  }));
  lib.lora = { _note: lib.lora?._note, available };
  return lib;
}
function writePromptLib(lib, file) {
  const target = file ?? COMIC_PATHS.promptLib;
  fs13.writeFileSync(target, `${JSON.stringify(lib, null, 2)}
`, "utf8");
}
function loadSpec(projectOrSpec) {
  const specPath = resolveSpecPath(projectOrSpec);
  const spec = readJson(specPath, "\u6F2B\u753B\u5B9A\u4E49");
  if (!Array.isArray(spec.panels) || !spec.panels.length) {
    throw new SpecError("\u6F2B\u753B\u5B9A\u4E49\u91CC panels \u4E3A\u7A7A");
  }
  if (!Array.isArray(spec.pages) || !spec.pages.length) {
    throw new SpecError("\u6F2B\u753B\u5B9A\u4E49\u91CC pages \u4E3A\u7A7A");
  }
  return { spec, specPath };
}
function loadFixes(specPath) {
  const file = fixesPath(specPath);
  if (!fs13.existsSync(file)) return {};
  const raw = readJson(file, "\u91CD\u8DD1\u8986\u76D6\u8868");
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("_")) continue;
    if (v && typeof v === "object") out[k] = v;
  }
  return out;
}
function loadFixesAbout(specPath) {
  const file = fixesPath(specPath);
  if (!fs13.existsSync(file)) return "";
  try {
    const raw = JSON.parse(fs13.readFileSync(file, "utf8"));
    const v = raw[FIXES_ABOUT_KEY];
    return typeof v === "string" ? v : "";
  } catch {
    return "";
  }
}
function saveFixes(specPath, fixes, about) {
  const file = fixesPath(specPath);
  fs13.mkdirSync(path15.dirname(file), { recursive: true });
  const text = about ?? loadFixesAbout(specPath);
  const body = {};
  if (text) body[FIXES_ABOUT_KEY] = text;
  for (const [k, v] of Object.entries(fixes)) {
    if (k === FIXES_ABOUT_KEY) continue;
    body[k] = v;
  }
  fs13.writeFileSync(file, `${JSON.stringify(body, null, 1)}
`, "utf8");
}
function loadLayout(specPath, override2) {
  const file = override2 ?? `${specPath.replace(/comic\.json$/, "")}layout.json`;
  const lay = readJson(file, "\u843D\u7248\u53C2\u6570");
  if (!Array.isArray(lay.panel_size) || lay.panel_size.length !== 2) {
    throw new SpecError("\u843D\u7248\u53C2\u6570\u7F3A panel_size: [\u5BBD, \u9AD8]");
  }
  return lay;
}
function stamp() {
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
var SpecError, FIXES_ABOUT_KEY;
var init_spec = __esm({
  "packages/core/src/comic/spec.ts"() {
    "use strict";
    init_loras();
    init_models();
    init_paths2();
    SpecError = class extends Error {
    };
    FIXES_ABOUT_KEY = "_about";
  }
});

// packages/core/src/comic/comfy.ts
import fs15 from "node:fs";
import path16 from "node:path";
function url(opts, suffix) {
  return `${opts?.baseUrl ?? DEFAULT_URL}${suffix}`;
}
async function comfyAlive(opts) {
  try {
    const res = await fetch(url(opts, "/system_stats"), { signal: opts?.signal });
    return res.ok;
  } catch {
    return false;
  }
}
function apiGraph(lib, positive, negative, seed, opts) {
  const { model, sampling, canvas } = lib;
  const loras = opts?.loras ?? model.lora ?? [];
  const img2img = opts?.mode === "img2img";
  const graph = {
    "53": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: model.checkpoint } },
    "45": {
      class_type: "CLIPLoader",
      inputs: {
        clip_name: model.clip_name,
        type: model.clip_type,
        device: model.clip_device ?? "default"
      }
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "11": { class_type: "CLIPTextEncode", inputs: { text: positive, clip: ["45", 0] } },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "8": { class_type: "VAEDecode", inputs: {} },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: "comic/_tmp" } }
  };
  let modelRef = ["53", 0];
  let clipRef = ["45", 0];
  loras.forEach((lora, i) => {
    const id = String(60 + i);
    if (lora.strength_clip === 0) {
      graph[id] = {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: modelRef,
          lora_name: lora.name,
          strength_model: lora.strength_model
        }
      };
      modelRef = [id, 0];
    } else {
      graph[id] = {
        class_type: "LoraLoader",
        inputs: {
          model: modelRef,
          clip: clipRef,
          lora_name: lora.name,
          strength_model: lora.strength_model,
          strength_clip: lora.strength_clip
        }
      };
      modelRef = [id, 0];
      clipRef = [id, 1];
    }
  });
  graph["11"].inputs.clip = clipRef;
  graph["12"].inputs.clip = clipRef;
  if (img2img) {
    if (!opts?.inputImage) throw new ComfyError("img2img \u9700\u8981\u53C2\u8003\u56FE\uFF0C\u4F46\u6CA1\u7ED9 inputImage");
    graph["70"] = { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } };
    graph["71"] = { class_type: "VAEEncode", inputs: { pixels: ["70", 0], vae: ["15", 0] } };
  } else {
    graph["28"] = {
      class_type: "EmptyLatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 }
    };
  }
  graph["19"] = {
    class_type: "KSampler",
    inputs: {
      model: modelRef,
      positive: ["11", 0],
      negative: ["12", 0],
      latent_image: img2img ? ["71", 0] : ["28", 0],
      seed,
      steps: sampling.steps,
      cfg: sampling.cfg,
      sampler_name: sampling.sampler_name,
      scheduler: sampling.scheduler,
      // t2i 必须 1：EmptyLatentImage 是纯噪声，降 denoise 只会出噪声图
      denoise: img2img ? opts?.denoise ?? 0.55 : sampling.denoise
    }
  };
  graph["8"].inputs.samples = ["19", 0];
  graph["8"].inputs.vae = ["15", 0];
  return graph;
}
async function comfyLoraNames(opts) {
  const res = await fetch(url(opts, "/object_info/LoraLoader"), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`\u8BFB\u4E0D\u5230 LoraLoader \u8282\u70B9\uFF08HTTP ${res.status}\uFF09`);
  const data = await res.json();
  return data.LoraLoader?.input?.required?.lora_name?.[0] ?? [];
}
async function comfyUploadImage2(filePath, opts) {
  const bytes = fs15.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path16.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(url(opts, "/upload/image"), { method: "POST", body, signal: opts?.signal });
  const data = await res.json();
  if (!res.ok || !data.name) throw new ComfyError("\u4E0A\u4F20\u53C2\u8003\u56FE\u5230 ComfyUI \u5931\u8D25");
  return data.name;
}
function collectOutputs2(outputs = {}) {
  const files = [];
  for (const node of Object.values(outputs)) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item);
        }
      }
    }
  }
  return files;
}
async function comfySubmit(lib, positive, negative, seed, opts, graph) {
  const res = await fetch(url(opts, "/prompt"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: apiGraph(lib, positive, negative, seed, graph),
      client_id: "local-ai-comic"
    }),
    signal: opts?.signal
  });
  const body = await res.json();
  if (!res.ok || !body.prompt_id) {
    throw new ComfyError(
      `ComfyUI \u62D2\u7EDD\u5DE5\u4F5C\u6D41: ${JSON.stringify(body.error ?? body.node_errors ?? body).slice(0, 900)}`
    );
  }
  return body.prompt_id;
}
async function comfyWait2(promptId, opts) {
  const started = Date.now();
  const timeoutMs = opts?.timeoutMs ?? 60 * 60 * 1e3;
  const pollMs = opts?.pollMs ?? 2e3;
  while (Date.now() - started < timeoutMs) {
    if (opts?.signal?.aborted) throw new ComfyError("\u5DF2\u53D6\u6D88");
    try {
      const res = await fetch(url(opts, `/history/${promptId}`), { signal: opts?.signal });
      const data = await res.json();
      const item = data[promptId];
      if (item) {
        const str = item.status?.status_str;
        if (str === "error") {
          throw new ComfyError(
            `ComfyUI \u6267\u884C\u5931\u8D25: ${JSON.stringify(item.status?.messages).slice(0, 1500)}`
          );
        }
        const files = collectOutputs2(item.outputs);
        if (files.length) return { files, seconds: (Date.now() - started) / 1e3 };
      }
    } catch (err) {
      if (err instanceof ComfyError) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new ComfyError(`\u7B49\u5F85 ComfyUI \u7ED3\u679C\u8D85\u65F6: ${promptId}`);
}
async function comfyDownload2(file, dest, opts) {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output"
  });
  const res = await fetch(url(opts, `/view?${params}`), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`\u4E0B\u8F7D ComfyUI \u6587\u4EF6\u5931\u8D25: ${file.filename}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs15.mkdirSync(path16.dirname(dest), { recursive: true });
  fs15.writeFileSync(dest, buffer);
}
var ComfyError, DEFAULT_URL;
var init_comfy = __esm({
  "packages/core/src/comic/comfy.ts"() {
    "use strict";
    ComfyError = class extends Error {
    };
    DEFAULT_URL = "http://127.0.0.1:8188";
  }
});

// packages/core/src/comic/compile.ts
function pick(table, tag, what) {
  const value = table[tag];
  if (typeof value !== "string" || !value) {
    throw new SpecError2(
      `${what}="${tag}" \u4E0D\u5728\u63D0\u793A\u8BCD\u5E93\u91CC\uFF08\u53EF\u9009\uFF1A${Object.keys(table).join(", ")}\uFF09`
    );
  }
  return value;
}
function resolveSeed(spec, panel, fix, fallback) {
  const raw = fix?.seed ?? panel.seed ?? spec.seed;
  if (raw === void 0 || raw === null || raw === "" || raw === "random") {
    return fallback ? fallback() : "random";
  }
  return raw;
}
function resolvePersona(lib, spec, panel) {
  const panelPersona = panel.persona?.trim();
  if (panelPersona) return { persona: panelPersona, personaSource: "panel" };
  const specPersona = spec.persona?.trim();
  if (specPersona) return { persona: specPersona, personaSource: "spec" };
  const libPersona = lib._persona?.positive?.trim();
  if (libPersona) return { persona: libPersona, personaSource: "lib" };
  return {
    persona: pick(lib.character, spec.character_tag, "character_tag"),
    personaSource: "character"
  };
}
function resolveLoras(lib, spec, panel, modelVersion) {
  const configured = spec.loras ?? lib.model?.lora ?? [];
  const scale = panel.lora_scale ?? 1;
  const catalog = listLoras();
  const byName = new Map(catalog.map((o) => [o.name, o]));
  const version = modelVersion ?? spec.modelVersion ?? lib.model.version ?? "";
  const loras = [];
  const triggers = [];
  const dropped = [];
  for (const l of configured) {
    const opt = byName.get(l.name);
    if (version && opt && !opt.compatibleWith(version)) {
      const bases = opt.baseModels.length ? opt.baseModels.join(", ") : "\u7A7A";
      dropped.push({ name: l.name, reason: `\u4E0E\u6A21\u578B\u7248\u672C ${version} \u4E0D\u517C\u5BB9\uFF08baseModels: ${bases}\uFF09` });
      continue;
    }
    const trigger = opt?.trigger ?? lib.lora?.available?.find((item) => item.name === l.name)?.trigger;
    loras.push({
      name: l.name,
      // 四舍五入到 3 位：滑块给的是 0.05 步进，浮点乘完会留 0.30000000000000004
      strength_model: Math.round(l.strength_model * scale * 1e3) / 1e3,
      strength_clip: Math.round(l.strength_clip * scale * 1e3) / 1e3,
      label: opt?.label,
      trigger
    });
    const t = trigger?.trim();
    if (t) triggers.push(t);
  }
  return { loras, triggers, dropped };
}
function resolveGeneration(lib, spec, panel) {
  const mode = panel.mode ?? spec.generation?.mode ?? lib.generation?.mode ?? "t2i";
  const denoise = panel.denoise ?? spec.generation?.denoise ?? lib.generation?.denoise ?? 0.55;
  const page = spec.pages?.find((p) => (p.panels ?? []).includes(panel.id));
  const reference = panel.reference_panel?.trim() || page?.reference?.trim() || void 0;
  return {
    mode,
    denoise: Math.min(1, Math.max(0, denoise)),
    referencePanel: reference
  };
}
function compilePrompt(lib, spec, panel, fix, fallbackSeed) {
  const style = pick(lib.style, spec.style_tag, "style_tag");
  const sceneTag = panel.scene_tag?.trim();
  const place = sceneTag ? pick(lib.scene ?? {}, sceneTag, "scene_tag") : "";
  const action = (panel.scene ?? "").trim();
  const scene = [place, action].filter(Boolean).join(", ");
  const sceneFinal = (fix?.scene ?? scene)?.trim();
  if (!sceneFinal) throw new SpecError2(`${panel.id} \u7F3A scene`);
  const { persona: personaRaw, personaSource } = resolvePersona(lib, spec, panel);
  const version = spec.modelVersion ?? lib.model.version;
  const { loras, triggers, dropped } = resolveLoras(lib, spec, panel, version);
  const missing = triggers.filter(
    (t) => !personaRaw.toLowerCase().includes(t.toLowerCase())
  );
  const persona = missing.length ? `${missing.join(", ")}, ${personaRaw}` : personaRaw;
  const panelNegative = panel.negative?.trim();
  const specNegative = spec.negative?.trim();
  const negative = panelNegative || specNegative || lib._persona?.negative?.trim() || pick(lib.negative, spec.negative_tag, "negative_tag");
  return {
    persona,
    personaSource,
    loras,
    dropped,
    scene: sceneFinal,
    style,
    positive: `${persona}, ${sceneFinal}, ${style}`,
    negative,
    seed: resolveSeed(spec, panel, fix, fallbackSeed)
  };
}
function segmentsOf(positive, lib, spec, persona) {
  const style = pick(lib.style, spec.style_tag, "style_tag");
  const prefix = `${persona}, `;
  const suffix = `, ${style}`;
  if (!positive.startsWith(prefix) || !positive.endsWith(suffix)) return null;
  const scene = positive.slice(prefix.length, positive.length - suffix.length);
  if (!scene || scene.includes(`${suffix}, `)) return null;
  return { persona, scene, style };
}
function compileAll(lib, spec, fixes = {}, fallbackSeed) {
  return spec.panels.map((panel) => ({
    panel,
    fix: fixes[panel.id],
    compiled: compilePrompt(lib, spec, panel, fixes[panel.id], fallbackSeed)
  }));
}
function findDuplicates(compiled) {
  const groups = /* @__PURE__ */ new Map();
  for (const { panel, compiled: c } of compiled) {
    const key = `${c.positive}\0${c.seed}`;
    const found = groups.get(key);
    if (found) found.panels.push(panel.id);
    else groups.set(key, { seed: String(c.seed), positive: c.positive, panels: [panel.id] });
  }
  return [...groups.values()].filter((g) => g.panels.length > 1).map((g) => ({ ...g, positive: g.positive.slice(0, 120) }));
}
var SEGMENT_ORDER, SpecError2;
var init_compile = __esm({
  "packages/core/src/comic/compile.ts"() {
    "use strict";
    init_loras();
    SEGMENT_ORDER = ["persona", "scene", "style"];
    SpecError2 = class extends Error {
    };
  }
});

// packages/core/src/comic/types.ts
var init_types = __esm({
  "packages/core/src/comic/types.ts"() {
    "use strict";
  }
});

// packages/core/src/comic/validate.ts
import fs16 from "node:fs";
function splitIssue(raw) {
  const m = /^\[([^\]]+)\]\s*(.*)$/.exec(raw);
  if (!m) return { panelId: null, text: raw };
  return { panelId: m[1], text: m[2] };
}
function at(panelId, message) {
  return panelId ? `[${panelId}] ${message}` : message;
}
function validate(options) {
  const { spec, specPath } = loadSpec(options.specPath);
  const lib = loadPromptLib(options.libPath);
  const fixes = loadFixes(specPath);
  const errors = [];
  const warnings = [];
  if (spec.modelVersion && !hasModelManifest(spec.modelVersion)) {
    errors.push(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0D\u5B58\u5728`);
  } else if (spec.modelVersion && lib.model.version && spec.modelVersion !== lib.model.version) {
    warnings.push(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0E\u5F53\u524D\u9ED8\u8BA4 ${lib.model.version} \u4E0D\u540C`);
  }
  for (const [key, table, label] of [
    ["character_tag", lib.character, "\u89D2\u8272"],
    ["style_tag", lib.style, "\u753B\u98CE"],
    ["negative_tag", lib.negative, "\u8D1F\u5411"]
  ]) {
    const tag = spec[key];
    if (!tag) errors.push(`\u6F2B\u753B\u5B9A\u4E49\u7F3A\u5B57\u6BB5 ${key}`);
    else if (!table[tag]) {
      errors.push(`${key}="${tag}" \u4E0D\u5728\u63D0\u793A\u8BCD\u5E93\u7684\u300C${label}\u300D\u91CC\uFF08\u53EF\u9009\uFF1A${Object.keys(table).join(", ")}\uFF09`);
    }
  }
  const ids = spec.panels.map((p) => p.id);
  for (const panel of spec.panels) {
    if (!panel.id) errors.push("\u6709\u4E00\u683C\u7F3A id");
    if (!panel.scene) errors.push(at(panel.id, "\u7F3A scene"));
    if (panel.lora_scale != null) {
      const sc = panel.lora_scale;
      if (typeof sc !== "number" || Number.isNaN(sc) || sc < 0 || sc > 2) {
        errors.push(
          at(panel.id, `lora_scale=${sc} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 2 \u4E4B\u95F4\uFF081 = \u6309\u5E93\u7EA7\u5F3A\u5EA6\u539F\u6837\u7528\uFF09`)
        );
      }
    }
    const placeTag = panel.scene_tag?.trim();
    if (placeTag && !(lib.scene ?? {})[placeTag]) {
      const opts = Object.keys(lib.scene ?? {}).filter((k) => !k.startsWith("_"));
      errors.push(
        at(panel.id, `scene_tag="${placeTag}" \u4E0D\u5728\u8BCD\u5E93\u573A\u666F\u8868\u91CC\uFF08\u53EF\u9009\uFF1A${opts.join(", ")}\uFF09`)
      );
    }
    if (panel.unfilled) errors.push(at(panel.id, "\u8FD8\u6CA1\u586B\u753B\u9762\u63CF\u8FF0\uFF08\u5360\u4F4D\u6587\u5B57\u4E0D\u80FD\u51FA\u56FE\uFF09"));
    (panel.dialogue ?? []).forEach((d, i) => {
      if (!(d.text ?? "").trim()) {
        errors.push(at(panel.id, `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u662F\u7A7A\u7684\uFF08\u8981\u4E48\u586B\u5B57\uFF0C\u8981\u4E48\u5220\u6389\u5B83\uFF09`));
      }
    });
  }
  const seen = /* @__PURE__ */ new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push(at(id, "panel id \u91CD\u590D"));
    seen.add(id);
  }
  const known = new Set(ids);
  for (const page of spec.pages) {
    if (!Array.isArray(page.panels) || !page.panels.length) {
      errors.push(`\u7B2C${page.page}\u9875\u6CA1\u6709\u6307\u5B9A panels`);
      continue;
    }
    for (const pid of page.panels) {
      if (!known.has(pid)) errors.push(`\u7B2C${page.page}\u9875\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u683C ${pid}`);
    }
  }
  let compiled = [];
  try {
    compiled = compileAll(lib, spec, fixes);
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }
  const distinct = {
    persona: new Set(compiled.map((c) => c.compiled.persona)).size,
    style: new Set(compiled.map((c) => c.compiled.style)).size,
    scene: new Set(compiled.map((c) => c.compiled.scene)).size,
    seed: new Set(compiled.map((c) => String(c.compiled.seed))).size
  };
  const dropped = /* @__PURE__ */ new Map();
  for (const item of compiled) {
    for (const entry of item.compiled.dropped ?? []) dropped.set(entry.name, entry.reason);
  }
  for (const [name2, reason] of dropped) warnings.push(`LoRA ${name2} \u5DF2\u5254\u9664\uFF1A${reason}`);
  if (compiled.length) {
    if (distinct.persona !== 1) {
      errors.push(
        `\u4EBA\u8BBE\u6BB5\u4E0D\u4E00\u81F4\uFF08${distinct.persona} \u79CD\uFF09\u3002\u4E00\u81F4\u6027\u9760\u9010\u5B57\u76F8\u540C\uFF0C\u4E0D\u662F\u9760\u8BED\u4E49\u76F8\u8FD1 \u2014\u2014 \u68C0\u67E5\u662F\u4E0D\u662F\u67D0\u683C\u586B\u4E86\u300C\u672C\u683C\u4EBA\u8BBE\u300D`
      );
    }
    if (distinct.style !== 1) errors.push(`\u98CE\u683C\u6BB5\u4E0D\u4E00\u81F4\uFF08${distinct.style} \u79CD\uFF09`);
    const negs = new Set(compiled.map((c) => c.compiled.negative)).size;
    if (negs !== 1) warnings.push(`\u8D1F\u5411\u6BB5\u6709 ${negs} \u79CD\u3002\u901A\u5E38\u5E94\u7EDF\u4E00\uFF0C\u5C11\u6570\u683C\u53EF\u5355\u72EC\u8986\u76D6`);
    if (distinct.scene !== compiled.length) {
      warnings.push(
        `\u5267\u60C5\u6BB5\u53EA\u6709 ${distinct.scene} \u79CD\uFF08\u5171 ${compiled.length} \u683C\uFF09\uFF0C\u6709\u683C\u5B50\u5199\u4E86\u540C\u6837\u7684\u753B\u9762\u63CF\u8FF0`
      );
    }
  }
  const duplicates = findDuplicates(compiled);
  for (const d of duplicates) {
    errors.push(
      // 一组重复可能牵涉多格，用第一格当跳转目标，正文里列全
      at(
        d.panels[0],
        `\u8FD9\u4E9B\u683C\u7684\u6B63\u5411\u63D0\u793A\u8BCD\u4E0E\u79CD\u5B50\u5B8C\u5168\u76F8\u540C\uFF0C\u91CD\u8DD1\u4F1A\u51FA\u4E00\u6837\u7684\u56FE\uFF1A${d.panels.join(", ")}\uFF08seed=${d.seed}\uFF09\u3002\u7ED9\u5B83\u4EEC\u5404\u81EA\u4E0D\u540C\u7684\u5267\u60C5\u6BB5\u6216\u79CD\u5B50\u3002`
      )
    );
  }
  for (const item of compiled) {
    if (!segmentsOf(item.compiled.positive, lib, spec, item.compiled.persona)) {
      errors.push(at(item.panel.id, `\u62FC\u88C5\u4E32\u65E0\u6CD5\u53CD\u89E3\uFF0C\u8BF4\u660E\u6BB5\u91CC\u542B\u6B67\u4E49\u7684 ", "`));
    }
  }
  for (const item of compiled) {
    const low = item.compiled.scene.toLowerCase();
    const hit = BANNED_SCENE_TERMS.filter((term) => low.includes(term));
    if (hit.length) {
      errors.push(
        at(
          item.panel.id,
          `\u5267\u60C5\u6BB5\u542B\u5206\u683C\u8BCD [${hit.join(", ")}] \u2014\u2014 \u6A21\u578B\u4F1A\u81EA\u5DF1\u53BB\u753B\u683C\uFF0C\u7834\u574F\u4E00\u683C\u4E00\u56FE\u7684\u524D\u63D0`
        )
      );
    }
  }
  for (const panel of spec.panels) {
    for (const bubble of panel.dialogue ?? []) {
      const [gx, gy] = bubble.at ?? [0, 0];
      const [gw, gh] = bubble.size ?? [1, 1];
      if (gx < 0 || gy < 0 || gx + gw > 1.001 || gy + gh > 1.001) {
        warnings.push(
          at(
            panel.id,
            `\u5BF9\u8BDD\u6846\u8D8A\u51FA\u683C\u5B50: at=[${gx}, ${gy}] size=[${gw}, ${gh}]\uFF08\u843D\u7248\u540E\u4F1A\u88AB\u88C1\u6389\uFF09`
          )
        );
      }
      if (bubble.tail) {
        const [tx, ty] = bubble.tail;
        if (tx < 0 || tx > 1 || ty < 0 || ty > 1) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u5C16 [${tx}, ${ty}] \u4E0D\u5728\u683C\u5B50\u5185`));
        }
      }
      if (bubble.tail_from) {
        const [fx, fy] = bubble.tail_from;
        if (fx < 0 || fx > 1 || fy < 0 || fy > 1) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u8D77\u70B9 [${fx}, ${fy}] \u4E0D\u5728\u683C\u5B50\u5185`));
        }
      }
      if (bubble.tail_width != null) {
        const tw = bubble.tail_width;
        if (!(tw >= 4e-3 && tw <= 0.5)) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u7C97\u7EC6 ${tw} \u8D8A\u754C\uFF0C\u5E94\u5728 0.004 ~ 0.5 \u4E4B\u95F4\uFF08\u5360\u683C\u5B50\u5BBD\u5EA6\u7684\u6BD4\u4F8B\uFF09`));
        }
      }
    }
  }
  for (const item of compiled) {
    if (!fs16.existsSync(panelFile(specPath, item.panel.id))) {
      warnings.push(at(item.panel.id, "\u8FD8\u6CA1\u6709\u51FA\u56FE"));
    }
  }
  return {
    spec: specPath,
    panelCount: spec.panels.length,
    pageCount: spec.pages.length,
    distinctSegments: distinct,
    duplicateGroups: duplicates,
    errors,
    warnings,
    ok: errors.length === 0
  };
}
function formatReport(report) {
  const lines = [];
  lines.push(`=== validate ${report.spec} ===`);
  lines.push(`\u683C\u6570 ${report.panelCount} | \u9875\u6570 ${report.pageCount}`);
  lines.push(
    `\u4EBA\u8BBE\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.persona} | \u98CE\u683C\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.style} | \u5267\u60C5\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.scene} | \u79CD\u5B50\u53D6\u503C\u6570 ${report.distinctSegments.seed}`
  );
  lines.push("-".repeat(70));
  const render = (raw) => {
    const { panelId, text } = splitIssue(raw);
    return panelId ? `${panelId}: ${text}` : text;
  };
  for (const w of report.warnings) lines.push(`  [\u8B66\u544A] ${render(w)}`);
  for (const e of report.errors) lines.push(`  [\u9519\u8BEF] ${render(e)}`);
  if (report.ok && !report.warnings.length) lines.push("  \u5168\u90E8\u901A\u8FC7\uFF1A\u4E00\u81F4\u6027\u5951\u7EA6\u6210\u7ACB\u3002");
  else if (report.ok) lines.push(`  \u65E0\u9519\u8BEF\uFF0C${report.warnings.length} \u6761\u8B66\u544A\u3002`);
  return lines.join("\n");
}
var BANNED_SCENE_TERMS;
var init_validate = __esm({
  "packages/core/src/comic/validate.ts"() {
    "use strict";
    init_compile();
    init_models();
    init_paths2();
    init_spec();
    BANNED_SCENE_TERMS = [
      "panel 1",
      "panel 2",
      "2x2",
      "four panels",
      "comic page",
      "grid",
      "split screen"
    ];
  }
});

// packages/core/src/comic/png.ts
import fs17 from "node:fs";
import zlib from "node:zlib";
function channelsFor(colorType) {
  switch (colorType) {
    case 0:
      return 1;
    // 灰度
    case 2:
      return 3;
    // RGB
    case 4:
      return 2;
    // 灰度 + alpha
    case 6:
      return 4;
    // RGBA
    default:
      throw new PngError(`\u4E0D\u652F\u6301\u7684 PNG color type ${colorType}\uFF08\u8C03\u8272\u677F/16-bit \u672A\u5B9E\u73B0\uFF09`);
  }
}
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}
function decodePng(file) {
  const raw = fs17.readFileSync(file);
  if (raw.length < 8 || !raw.subarray(0, 8).equals(SIGNATURE)) {
    throw new PngError(`\u4E0D\u662F PNG \u6587\u4EF6: ${file}`);
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  let bitDepth = 0;
  let interlace = 0;
  const idat = [];
  while (offset + 8 <= raw.length) {
    const length = raw.readUInt32BE(offset);
    const type = raw.toString("ascii", offset + 4, offset + 8);
    const body = raw.subarray(offset + 8, offset + 8 + length);
    if (body.length < length) throw new PngError(`PNG \u5757 ${type} \u88AB\u622A\u65AD`);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      channels = channelsFor(body[9]);
      interlace = body[12];
    } else if (type === "IDAT") {
      idat.push(Buffer.from(body));
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  if (!width || !height) throw new PngError(`PNG \u7F3A IHDR: ${file}`);
  if (bitDepth !== 8) throw new PngError(`\u53EA\u652F\u6301 8-bit PNG\uFF0C\u5B9E\u9645 ${bitDepth}-bit`);
  if (interlace !== 0) throw new PngError("\u4E0D\u652F\u6301\u9694\u884C(Adam7) PNG");
  if (!idat.length) throw new PngError(`PNG \u6CA1\u6709 IDAT: ${file}`);
  const inflated = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (inflated.length < (stride + 1) * height) {
    throw new PngError("PNG \u50CF\u7D20\u6570\u636E\u4E0D\u5B8C\u6574");
  }
  const pixels = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[pos++];
    const line = pixels.subarray(y * stride, (y + 1) * stride);
    inflated.copy(line, 0, pos, pos + stride);
    pos += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let value = line[i];
      switch (filter) {
        case 0:
          break;
        case 1:
          value = value + a & 255;
          break;
        case 2:
          value = value + b & 255;
          break;
        case 3:
          value = value + (a + b >> 1) & 255;
          break;
        case 4:
          value = value + paeth(a, b, c) & 255;
          break;
        default:
          throw new PngError(`\u672A\u77E5 PNG filter type ${filter}\uFF08\u7B2C ${y} \u884C\uFF09`);
      }
      line[i] = value;
    }
    prev = line;
  }
  if (channels === 3) {
    return { width, height, data: new Uint8Array(pixels) };
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < width * height; i++, j += channels) {
    if (channels === 1) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else if (channels === 2) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else {
      rgb[i * 3] = pixels[j];
      rgb[i * 3 + 1] = pixels[j + 1];
      rgb[i * 3 + 2] = pixels[j + 2];
    }
  }
  return { width, height, data: rgb };
}
var PngError, SIGNATURE;
var init_png = __esm({
  "packages/core/src/comic/png.ts"() {
    "use strict";
    PngError = class extends Error {
    };
    SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  }
});

// packages/core/src/comic/drift.ts
import fs18 from "node:fs";
function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = (gn - bn) / d % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}
function circularStats(degrees) {
  if (!degrees.length) return { mean: NaN, sd: NaN, R: 0 };
  let x = 0;
  let y = 0;
  for (const d of degrees) {
    const a = d * Math.PI / 180;
    x += Math.cos(a);
    y += Math.sin(a);
  }
  x /= degrees.length;
  y /= degrees.length;
  const R = Math.hypot(x, y);
  let mean = Math.atan2(y, x) * 180 / Math.PI;
  if (mean < 0) mean += 360;
  const sd = R > 0 ? Math.sqrt(-2 * Math.log(R)) * 180 / Math.PI : NaN;
  return { mean, sd, R };
}
function sampleRgb(img) {
  const out = [];
  for (let y = 0; y < SAMPLE_H; y++) {
    const sy = Math.min(img.height - 1, Math.round(y * img.height / SAMPLE_H));
    for (let x = 0; x < SAMPLE_W; x++) {
      const sx = Math.min(img.width - 1, Math.round(x * img.width / SAMPLE_W));
      const i = (sy * img.width + sx) * 3;
      out.push(img.data[i], img.data[i + 1], img.data[i + 2]);
    }
  }
  return out;
}
function hairHue(file) {
  const img = decodePng(file);
  const px = sampleRgb(img);
  const total = px.length / 3;
  const hues = [];
  for (let i = 0; i < px.length; i += 3) {
    const [h, s, v] = rgbToHsv(px[i], px[i + 1], px[i + 2]);
    if (s > 0.42 && v > 0.2 && v < 0.8 && (h < 30 || h > 340)) hues.push(h);
  }
  if (!hues.length) return { pct: 0, hue: null, concentration: 0 };
  const stats = circularStats(hues);
  return {
    pct: 100 * hues.length / total,
    hue: stats.mean,
    concentration: stats.R
  };
}
function drift(specPathOrProject, options = {}) {
  const minPct = options.minPct ?? 5;
  const { spec, specPath } = loadSpec(specPathOrProject);
  const lib = loadPromptLib();
  const fixes = loadFixes(specPath);
  const panels = [];
  for (const panel of spec.panels) {
    const file = panelFile(specPath, panel.id);
    if (!fs18.existsSync(file)) continue;
    const { pct, hue, concentration } = hairHue(file);
    panels.push({
      panel: panel.id,
      seed: String(compilePrompt(lib, spec, panel, fixes[panel.id]).seed),
      hairPct: Math.round(pct * 100) / 100,
      hue: pct ? Math.round(hue * 10) / 10 : null,
      concentration: Math.round(concentration * 1e4) / 1e4
    });
  }
  const eligible = panels.filter((p) => p.hairPct >= minPct && p.hue !== null);
  const stats = eligible.length >= 2 ? circularStats(eligible.map((p) => p.hue)) : { mean: NaN, sd: NaN, R: NaN };
  const seeds = new Set(panels.map((p) => p.seed));
  const hasStats = Number.isFinite(stats.sd);
  return {
    spec: specPath,
    panels,
    compared: eligible.map((p) => p.panel),
    hairHueCircularMean: Number.isFinite(stats.mean) ? Math.round(stats.mean * 10) / 10 : null,
    hairHueCircularSd: hasStats ? Math.round(stats.sd * 10) / 10 : null,
    concentration: Number.isFinite(stats.R) ? Math.round(stats.R * 1e4) / 1e4 : null,
    distinctSeeds: seeds.size,
    verdict: !hasStats ? "\u6837\u672C\u4E0D\u8DB3" : stats.sd <= DRIFT_THRESHOLD_DEG ? "\u4E00\u81F4" : "\u6709\u6F02\u79FB",
    thresholdDeg: DRIFT_THRESHOLD_DEG
  };
}
function formatDrift(report) {
  const lines = [];
  lines.push(`=== drift ${report.spec} ===`);
  lines.push(`\u53E3\u5F84\uFF1A\u7EA2\u68D5\u53D1\u50CF\u7D20\u7684\u8272\u76F8\u5706\u7EDF\u8BA1\u3002\u53EA\u5BF9\u53D1\u50CF\u7D20\u5360\u6BD4 >= 5% \u7684\u683C\u4E4B\u95F4\u4E0B\u7ED3\u8BBA\u3002`);
  lines.push("");
  lines.push("  \u683C    \u79CD\u5B50         \u53D1\u50CF\u7D20%    \u8272\u76F8\u5706\u5747\u503C   \u96C6\u4E2D\u5EA6R");
  for (const p of report.panels) {
    const hue = p.hue === null ? "   --  " : `${p.hue.toFixed(1).padStart(6)}\xB0`;
    lines.push(
      `  ${p.panel.padEnd(5)} ${p.seed.padEnd(12)} ${p.hairPct.toFixed(2).padStart(7)}   ${hue}   ${p.concentration.toFixed(4)}`
    );
  }
  lines.push("");
  lines.push(`\u53C2\u4E0E\u6BD4\u8F83\u7684\u683C: ${report.compared.join(", ") || "\uFF08\u65E0\uFF09"}`);
  if (report.hairHueCircularSd !== null) {
    lines.push(
      `\u53D1\u8272\u5706\u5747\u503C ${report.hairHueCircularMean}\xB0  \u5706\u6807\u51C6\u5DEE ${report.hairHueCircularSd}\xB0  \u96C6\u4E2D\u5EA6 R=${report.concentration}`
    );
    lines.push(`\u5224\u636E\uFF1A\u5706\u6807\u51C6\u5DEE <= ${report.thresholdDeg}\xB0 \u89C6\u4E3A\u4E00\u81F4\uFF08\u5DEE ${report.thresholdDeg}\xB0 \u4EBA\u773C\u5DF2\u80FD\u770B\u51FA\u504F\u8272\uFF09`);
  }
  lines.push(`\u7ED3\u8BBA\uFF1A${report.verdict}`);
  lines.push("");
  lines.push(`\u79CD\u5B50\u5206\u7EC4\u6570: ${report.distinctSeeds}`);
  if (report.distinctSeeds > 1) {
    const counts = /* @__PURE__ */ new Map();
    for (const p of report.panels) counts.set(p.seed, (counts.get(p.seed) ?? 0) + 1);
    const odd = report.panels.filter((p) => counts.get(p.seed) === 1).map((p) => p.panel);
    if (odd.length) lines.push(`\u72EC\u7ACB\u79CD\u5B50\u7684\u683C: ${odd.join(", ")} \u2014\u2014 \u8FD9\u51E0\u683C\u6700\u53EF\u80FD\u51FA\u73B0\u6BD4\u4F8B/\u53D1\u578B\u6F02\u79FB`);
  }
  lines.push("");
  lines.push("\u63D0\u9192\uFF1A\u8272\u76F8\u7D27\u53EA\u8BF4\u660E**\u914D\u8272**\u4E00\u81F4\u3002\u53D1\u578B\u7ED3\u6784\u3001\u8138\u578B\u3001\u6BD4\u4F8B\u4E0D\u5728\u672C\u6307\u6807\u8986\u76D6\u8303\u56F4\u5185\uFF0C");
  lines.push("      \u90A3\u90E8\u5206\u53EA\u80FD\u9760\u4EBA\u773C\u8FC7\u8054\u7EDC\u8868\u3002drift \u662F\u7B5B\u5B50\uFF0C\u4E0D\u662F\u5224\u5B98\u3002");
  return lines.join("\n");
}
var DRIFT_THRESHOLD_DEG, SAMPLE_W, SAMPLE_H;
var init_drift = __esm({
  "packages/core/src/comic/drift.ts"() {
    "use strict";
    init_paths2();
    init_png();
    init_spec();
    init_compile();
    DRIFT_THRESHOLD_DEG = 12;
    SAMPLE_W = 224;
    SAMPLE_H = 288;
  }
});

// packages/core/src/comic/archive.ts
import fs19 from "node:fs";
import path17 from "node:path";
function sameBytes(a, b) {
  try {
    const sa = fs19.statSync(a);
    const sb = fs19.statSync(b);
    if (sa.size !== sb.size) return false;
    return fs19.readFileSync(a).equals(fs19.readFileSync(b));
  } catch {
    return false;
  }
}
function readSeedFromDump(specPath, panelId) {
  try {
    const file = promptDumpFile(specPath, panelId);
    if (!fs19.existsSync(file)) return null;
    const m = /^seed=(.+)$/m.exec(fs19.readFileSync(file, "utf8"));
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}
function pruneTakes(specPath, panelId) {
  const dir = takeDir(specPath, panelId);
  if (!fs19.existsSync(dir)) return;
  const files = fs19.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
  for (const f of files.slice(0, Math.max(0, files.length - MAX_TAKES))) {
    try {
      fs19.unlinkSync(path17.join(dir, f));
    } catch {
    }
  }
}
function archiveCurrent(specPath, panelId, currentFile) {
  const seed = readSeedFromDump(specPath, panelId) ?? "unknown";
  const stamp3 = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:.]/g, "").replace("Z", "");
  const dst = takeFile(specPath, panelId, stamp3, seed);
  fs19.mkdirSync(path17.dirname(dst), { recursive: true });
  fs19.copyFileSync(currentFile, dst);
  pruneTakes(specPath, panelId);
}
var MAX_TAKES;
var init_archive = __esm({
  "packages/core/src/comic/archive.ts"() {
    "use strict";
    init_paths2();
    MAX_TAKES = 5;
  }
});

// packages/core/src/comic/runner.ts
import fs20 from "node:fs";
import path18 from "node:path";
function randomSeed2() {
  return Math.floor(Math.random() * 2 ** 48);
}
function persistSeeds(specPath, spec, seeds) {
  const next = structuredClone(spec);
  for (const panel of next.panels) {
    const s = seeds.get(panel.id);
    if (s !== void 0) panel.seed = s;
  }
  delete next.seed;
  fs20.writeFileSync(specPath, `${JSON.stringify(next, null, 1)}
`, "utf8");
}
function recordSeedFixes(specPath, seeds, reason) {
  const fixes = loadFixes(specPath);
  for (const [panelId, seed] of seeds) {
    fixes[panelId] = { ...fixes[panelId] ?? {}, seed };
  }
  saveFixes(
    specPath,
    fixes,
    `\u7531\u754C\u9762\u7684\u300C\u6362\u65B0\u79CD\u5B50 / \u5355\u683C\u91CD\u8DD1\u300D\u81EA\u52A8\u8BB0\u5F55\uFF08${reason}\uFF09\u3002gen \u65F6\u8BFB\u8FD9\u91CC\u8986\u76D6 comic.json \u7684 seed / scene\uFF1B\u539F\u811A\u672C\u4FDD\u6301\u4E0D\u52A8\uFF0C\u65B9\u4FBF\u56DE\u9000\u3002`
  );
}
function dumpPrompt(specPath, panelId, positive, negative, seed) {
  const body = `seed=${seed}

[POSITIVE]
${positive}

[NEGATIVE]
${negative}
`;
  fs20.writeFileSync(promptDumpFile(specPath, panelId), body, "utf8");
}
function explainPanelError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const cause = err instanceof Error && err.cause instanceof Error ? err.cause.message : "";
  const blob = `${raw} ${cause}`;
  if (/fetch failed|ECONNREFUSED|socket hang up|other side closed|terminated/i.test(blob)) {
    return "\u8FDE\u4E0D\u4E0A ComfyUI\uFF08127.0.0.1:8188\uFF09\u2014\u2014 \u5B83\u53EF\u80FD\u4E2D\u9014\u9000\u51FA\u4E86\u3002\u53BB\u300C\u670D\u52A1\u76D1\u542C\u300D\u770B\u4E00\u773C\u518D\u91CD\u8DD1\u8FD9\u4E00\u683C\u3002";
  }
  if (/超时|timeout/i.test(raw)) {
    return `${raw}\uFF08ComfyUI \u8FD8\u5728\u8DD1\u4F46\u592A\u4E45\u6CA1\u56DE\u3002\u53EF\u4EE5\u5148\u770B\u5B83\u7684\u63A7\u5236\u53F0\uFF0C\u6216\u91CD\u8DD1\u8FD9\u4E00\u683C\uFF09`;
  }
  return raw;
}
async function runComic(options) {
  const started = Date.now();
  const { spec, specPath } = loadSpec(options.project);
  const lib = options.lib ?? loadPromptLib();
  if (spec.modelVersion) {
    if (!hasModelManifest(spec.modelVersion)) {
      throw new Error(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0D\u5B58\u5728`);
    }
    if (spec.modelVersion !== lib.model.version) applyModelManifest(lib, spec.modelVersion);
  }
  const fixes = loadFixes(specPath);
  const dir = panelsDir(specPath);
  fs20.mkdirSync(dir, { recursive: true });
  const only = options.only?.length ? new Set(options.only) : null;
  const total = spec.panels.filter((p) => !only || only.has(p.id)).length;
  const results = [];
  const droppedLoras = /* @__PURE__ */ new Map();
  let index = 0;
  if (!options.dryRun && !await comfyAlive()) {
    await ensureService("comfyui");
  }
  let effective = spec;
  if (options.reshuffleSeed && !options.dryRun) {
    const seeds = /* @__PURE__ */ new Map();
    for (const panel of spec.panels) {
      if (only && !only.has(panel.id)) continue;
      seeds.set(panel.id, randomSeed2());
    }
    persistSeeds(specPath, spec, seeds);
    recordSeedFixes(specPath, seeds, only ? `\u53EA\u91CD\u8DD1 ${[...only].join(", ")}` : "\u5168\u90E8\u91CD\u8DD1");
    effective = { ...spec, seed: void 0, panels: spec.panels.map((p) => ({ ...p, seed: seeds.get(p.id) ?? p.seed })) };
  }
  let loraNames = null;
  for (const panel of effective.panels) {
    if (only && !only.has(panel.id)) continue;
    index += 1;
    const dest = panelFile(specPath, panel.id);
    const compiled = compilePrompt(lib, effective, panel, fixes[panel.id], randomSeed2);
    for (const item of compiled.dropped ?? []) droppedLoras.set(item.name, item.reason);
    const seed = compiled.seed;
    const emit = (event) => options.onProgress?.({ kind: "panel", panelId: panel.id, index, total, ...event });
    if (options.dryRun) {
      emit({ phase: "start", seed, message: `[dry-run] ${panel.id}` });
      results.push({
        panel: panel.id,
        seed,
        positive: compiled.positive,
        negative: compiled.negative
      });
      continue;
    }
    if (fs20.existsSync(dest) && !options.force) {
      emit({ phase: "skipped", dest, seed });
      results.push({ panel: panel.id, seed, file: dest, skipped: true });
      continue;
    }
    if (options.signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
    const dropNote = compiled.dropped?.length ? `\uFF1B\u5254\u9664 LoRA ${compiled.dropped.map((item) => `${item.name}\uFF08${item.reason}\uFF09`).join("\u3001")}` : "";
    emit({ phase: "start", seed, message: `${stamp()} [${panel.id}] ${panel.title ?? ""}${dropNote}` });
    try {
      const gen = resolveGeneration(lib, effective, panel);
      if (compiled.loras?.length && !loraNames) {
        try {
          loraNames = await comfyLoraNames({ baseUrl: options.baseUrl, signal: options.signal });
        } catch {
          loraNames = [];
        }
      }
      if (compiled.loras?.length && loraNames) {
        const loadable = loraNames;
        const missing = compiled.loras.map((l) => l.name).filter((n) => !loadable.includes(n));
        if (missing.length) {
          throw new Error(
            `\u8FD9\u4E9B LoRA \u4E0D\u5728 ComfyUI \u7684\u53EF\u52A0\u8F7D\u6E05\u5355\u91CC\uFF1A${missing.join("\u3001")}\u3002\u6587\u4EF6\u8981\u653E\u5728 models/comfyui/loras/\uFF08\u7531 extra_model_paths.yaml \u51B3\u5B9A\uFF09\uFF0C\u4E14\u6587\u4EF6\u540D\u8981\u9010\u5B57\u4E00\u81F4\u3002\u5F53\u524D\u53EF\u52A0\u8F7D\uFF1A${loadable.length ? loadable.join("\u3001") : "\uFF08\u4E00\u6761\u90FD\u6CA1\u6709\uFF09"}`
          );
        }
      }
      const graphOpts = {
        mode: gen.mode,
        denoise: gen.denoise,
        // 解析好的 LoRA（含逐格强度缩放与触发词）—— 不传就会退回库级配置，
        // 于是逐格缩放静默失效
        loras: compiled.loras
      };
      if (gen.mode === "img2img") {
        const refVal = gen.referencePanel;
        let refPath;
        if (refVal?.startsWith("ref:")) {
          const id = refVal.slice(4);
          const reg = (effective.references ?? []).find((x) => x.id === id);
          if (!reg) {
            throw new Error(
              `\u627E\u4E0D\u5230\u8BBE\u5B9A\u56FE "${id}"\u3002\u5DF2\u767B\u8BB0\u7684\uFF1A${(effective.references ?? []).map((x) => x.id).join("\u3001") || "\uFF08\u65E0\uFF09"}`
            );
          }
          refPath = path18.join(specDir(specPath), reg.file);
        } else {
          refPath = refVal ? panelFile(specPath, refVal) : dest;
        }
        if (!fs20.existsSync(refPath)) {
          throw new Error(
            refVal ? `\u53C2\u8003 ${refVal} \u8FD8\u6CA1\u6709\u56FE\uFF0C\u5148\u628A\u5B83\u51FA\u4E86\u6216\u6362\u4E00\u5F20\u8BBE\u5B9A\u56FE` : `${panel.id} \u8FD8\u6CA1\u6709\u56FE\uFF0Cimg2img \u9700\u8981\u4E00\u5F20\u53C2\u8003\u56FE\uFF08\u53EF\u6307\u5B9A reference_panel \u6216\u5148\u4E0A\u4F20\u8BBE\u5B9A\u56FE\uFF09`
          );
        }
        graphOpts.inputImage = await comfyUploadImage2(refPath, {
          baseUrl: options.baseUrl,
          signal: options.signal
        });
      }
      const promptId = await comfySubmit(
        lib,
        compiled.positive,
        compiled.negative,
        Number(seed),
        { baseUrl: options.baseUrl, signal: options.signal },
        graphOpts
      );
      emit({ phase: "submitted", seed, message: promptId });
      const { files, seconds } = await comfyWait2(promptId, {
        baseUrl: options.baseUrl,
        signal: options.signal,
        pollMs: options.pollMs,
        timeoutMs: options.timeoutMs
      });
      const tmp = `${dest}.new`;
      await comfyDownload2(files[0], tmp, { baseUrl: options.baseUrl, signal: options.signal });
      let archived = false;
      if (fs20.existsSync(dest)) {
        if (sameBytes(dest, tmp)) {
          fs20.rmSync(tmp, { force: true });
        } else {
          try {
            archiveCurrent(specPath, panel.id, dest);
            archived = true;
          } catch {
          }
          fs20.renameSync(tmp, dest);
        }
      } else {
        fs20.renameSync(tmp, dest);
      }
      dumpPrompt(specPath, panel.id, compiled.positive, compiled.negative, seed);
      emit({ phase: "done", seed, dest, archived, seconds: Math.round(seconds * 10) / 10 });
      results.push({ panel: panel.id, seed, file: dest, archived, seconds: Math.round(seconds * 10) / 10 });
    } catch (err) {
      if (options.signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
      emit({ phase: "failed", seed, error: explainPanelError(err) });
      results.push({ panel: panel.id, seed, error: explainPanelError(err) });
    }
  }
  const summary = {
    spec: specPath,
    project: options.project,
    results,
    generated: results.filter((r) => !r.skipped && !r.error && !options.dryRun).length,
    failed: results.filter((r) => r.error).length,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    ...droppedLoras.size ? { droppedLoras: [...droppedLoras].map(([name2, reason]) => ({ name: name2, reason })) } : {}
  };
  if (!options.dryRun) {
    fs20.writeFileSync(
      path18.join(dir, "run_log.json"),
      JSON.stringify(summary, null, 1),
      "utf8"
    );
  }
  return summary;
}
function readRunLog(specPath) {
  const file = path18.join(panelsDir(specPath), "run_log.json");
  if (!fs20.existsSync(file)) return null;
  try {
    return JSON.parse(fs20.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}
function missingPanels(specPath, panelIds) {
  return panelIds.filter((id) => !fs20.existsSync(panelFile(specPath, id)));
}
var init_runner = __esm({
  "packages/core/src/comic/runner.ts"() {
    "use strict";
    init_compile();
    init_models();
    init_comfy();
    init_paths2();
    init_services();
    init_archive();
    init_spec();
    init_archive();
  }
});

// packages/core/src/comic/views.ts
import fs21 from "node:fs";
import path19 from "node:path";
function runsRoot(project) {
  return path19.join(comicProjectDir(project), "runs");
}
function assertRunId(run2) {
  if (!SAFE_RUN_ID.test(run2)) throw new SpecError(`\u975E\u6CD5\u7684\u7EC4\u540D: ${run2}`);
  return run2;
}
function resolveView(project, run2) {
  const base2 = comicProjectDir(project);
  if (!fs21.existsSync(path19.join(base2, "comic.json"))) {
    throw new SpecError(`\u627E\u4E0D\u5230\u6F2B\u753B\u9879\u76EE: ${project}`);
  }
  if (!run2) {
    return {
      project,
      run: null,
      label: project,
      dir: base2,
      specPath: path19.join(base2, "comic.json"),
      layoutPath: path19.join(base2, "layout.json")
    };
  }
  const id = assertRunId(run2);
  const dir = path19.join(runsRoot(project), id);
  const specPath = path19.join(dir, "comic.json");
  if (!fs21.existsSync(specPath)) {
    throw new SpecError(`\u627E\u4E0D\u5230\u7EC4: ${project} / ${id}`);
  }
  return {
    project,
    run: id,
    label: id,
    dir,
    specPath,
    layoutPath: path19.join(dir, "layout.json")
  };
}
function countSpecDir(dir, spec, id) {
  const panelsDir2 = path19.join(dir, "panels");
  const pagesDir2 = path19.join(dir, "pages");
  const exportsDir = path19.join(dir, "exports");
  const specFile = path19.join(dir, "comic.json");
  const generatedIds = fs21.existsSync(panelsDir2) ? (spec.panels ?? []).filter((p) => fs21.existsSync(path19.join(panelsDir2, `${p.id}.png`))).map((p) => p.id) : [];
  const composed = fs21.existsSync(pagesDir2) ? fs21.readdirSync(pagesDir2).filter((n) => /^page_\d+\.png$/.test(n)).length : 0;
  const exported = fs21.existsSync(exportsDir) ? fs21.readdirSync(exportsDir).filter((n) => n.endsWith(".zip")).length : 0;
  const stat = fs21.existsSync(specFile) ? fs21.statSync(specFile) : null;
  return {
    id,
    title: spec.title ?? id,
    styleTag: spec.style_tag,
    characterTag: spec.character_tag,
    panelCount: spec.panels?.length ?? 0,
    pageCount: spec.pages?.length ?? 0,
    generated: generatedIds.length,
    generatedIds,
    composed,
    exports: exported,
    createdAt: stat ? stat.birthtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString(),
    updatedAt: stat ? stat.mtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString()
  };
}
function listRuns(project) {
  const root = runsRoot(project);
  if (!fs21.existsSync(root)) return [];
  const out = [];
  for (const entry of fs21.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path19.join(root, entry.name);
    const specFile = path19.join(dir, "comic.json");
    if (!fs21.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs21.readFileSync(specFile, "utf8"));
      out.push(countSpecDir(dir, spec, entry.name));
    } catch {
    }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function safeSlug(text) {
  return text.replace(/[^A-Za-z0-9_\u4e00-\u9fa5-]/g, "-");
}
function stamp2() {
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
function createRuns(input) {
  const styles = input.styles.filter(Boolean);
  if (!styles.length) throw new SpecError("\u81F3\u5C11\u8981\u9009\u4E00\u79CD\u98CE\u683C");
  if (styles.length > 12) throw new SpecError("\u4E00\u6B21\u6700\u591A\u5EFA 12 \u7EC4");
  const base2 = resolveView(input.project, null);
  const baseSpec = loadSpec(base2.specPath).spec;
  const baseLayout = loadLayout(base2.specPath);
  const createdIds = [];
  const now = stamp2();
  for (const style of styles) {
    let id = `${safeSlug(style)}-${now}`;
    let n = 2;
    while (fs21.existsSync(path19.join(runsRoot(input.project), id))) {
      id = `${safeSlug(style)}-${now}-${n}`;
      n += 1;
    }
    const dir = path19.join(runsRoot(input.project), id);
    fs21.mkdirSync(path19.join(dir, "panels"), { recursive: true });
    fs21.mkdirSync(path19.join(dir, "pages"), { recursive: true });
    fs21.mkdirSync(path19.join(dir, "exports"), { recursive: true });
    const spec = structuredClone(baseSpec);
    spec.style_tag = style;
    if (input.titlePrefix) spec.title = `${input.titlePrefix} \xB7 ${style}`;
    else spec.title = `${baseSpec.title ?? input.project} \xB7 ${style}`;
    for (const panel of spec.panels) {
      if (input.copyScenes === false) {
        panel.scene = `\uFF08${panel.id}\uFF1A\u628A\u8FD9\u91CC\u6362\u6210\u8FD9\u4E00\u7EC4\u7684\u753B\u9762\u63CF\u8FF0\uFF09`;
        panel.unfilled = true;
      }
      if (!input.copyScenes && panel.dialogue) delete panel.dialogue;
      if (input.reshuffleSeed) {
        panel.seed = Math.floor(Math.random() * 2 ** 48);
      }
    }
    if (input.reshuffleSeed) delete spec.seed;
    fs21.writeFileSync(path19.join(dir, "comic.json"), `${JSON.stringify(spec, null, 1)}
`, "utf8");
    const layout = structuredClone(baseLayout);
    fs21.writeFileSync(path19.join(dir, "layout.json"), `${JSON.stringify(layout, null, 1)}
`, "utf8");
    createdIds.push(id);
  }
  const all = listRuns(input.project);
  return all.filter((r) => createdIds.includes(r.id));
}
function deleteRun(project, run2) {
  const id = assertRunId(run2);
  const dir = path19.join(runsRoot(project), id);
  if (!fs21.existsSync(dir)) throw new SpecError(`\u627E\u4E0D\u5230\u7EC4: ${id}`);
  fs21.rmSync(dir, { recursive: true, force: true });
}
var SAFE_RUN_ID;
var init_views = __esm({
  "packages/core/src/comic/views.ts"() {
    "use strict";
    init_paths2();
    init_spec();
    SAFE_RUN_ID = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,80}$/;
  }
});

// packages/core/src/comic/python.ts
import { spawnSync } from "node:child_process";
function hasPillow(exe) {
  const probe = spawnSync(exe, ["-c", "import PIL, PIL.Image"], {
    encoding: "utf8",
    timeout: 3e4,
    windowsHide: true
  });
  return probe.status === 0;
}
function resolvePython(force = false) {
  if (cached3 && !force) return cached3;
  const tried = [];
  for (const exe of pythonCandidates()) {
    tried.push(exe);
    if (hasPillow(exe)) {
      cached3 = exe;
      return exe;
    }
  }
  throw new PythonError(
    `\u627E\u4E0D\u5230\u5E26 Pillow \u7684 Python\u3002\u8BD5\u8FC7\uFF1A${tried.join(", ")}\u3002
\u62FC\u9875/\u8054\u7EDC\u8868\u9700\u8981 Pillow\uFF1B\u53EF\u7528 scripts/comic/comic.py \u6240\u5728\u7684\u89E3\u91CA\u5668\uFF0C\u6216\u5148 pip install Pillow\u3002`
  );
}
function pythonStatus() {
  return pythonCandidates().map((exe) => ({ exe, ok: hasPillow(exe) }));
}
var PythonError, cached3;
var init_python = __esm({
  "packages/core/src/comic/python.ts"() {
    "use strict";
    init_paths2();
    PythonError = class extends Error {
    };
    cached3 = null;
  }
});

// packages/core/src/comic/render.ts
import { spawnSync as spawnSync2, execFile as execFile2 } from "node:child_process";
import fs22 from "node:fs";
import os from "node:os";
import path20 from "node:path";
import { promisify } from "node:util";
function runRenderer(args, cwd) {
  const python = resolvePython();
  const script = COMIC_PATHS.renderer;
  if (!fs22.existsSync(script)) throw new RenderError(`\u627E\u4E0D\u5230\u6E32\u67D3\u5668: ${script}`);
  const res = spawnSync2(python, [script, ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
    env: {
      ...process.env,
      // Windows 上子进程默认用 ANSI 代码页输出，中文会变乱码。
      // 显式钉住 UTF-8，Node 侧才拿得到正确的中文日志。
      PYTHONIOENCODING: "utf-8",
      PYTHONUTF8: "1"
    }
  });
  if (res.error) throw new RenderError(`\u8C03\u7528\u6E32\u67D3\u5668\u5931\u8D25: ${res.error.message}`);
  return { status: res.status, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
}
function collectPages(specPath) {
  const dir = pagesDir(specPath);
  if (!fs22.existsSync(dir)) return [];
  return fs22.readdirSync(dir).filter((name2) => /^page_\d+\.png$/.test(name2)).sort().map((name2) => path20.join(dir, name2));
}
function viewOf(project, run2) {
  if (project.endsWith(".json")) {
    const specPath = path20.resolve(project);
    return { specPath, dir: specDir(specPath) };
  }
  const view = resolveView(project, run2);
  return { specPath: view.specPath, dir: view.dir };
}
function composePages(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "page",
    specPath,
    "--layout",
    options.layout ?? path20.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont())
  ];
  if (options.out) args.push("--out", options.out);
  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u62FC\u9875\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, lines, pages: collectPages(specPath), stderr };
}
function contactSheet(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const { status, stdout, stderr } = runRenderer(
    ["contact", specPath, "--fonts", JSON.stringify(firstExistingFont())],
    dir
  );
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u51FA\u8054\u7EDC\u8868\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, file: path20.join(dir, "contact_sheet.png"), lines };
}
function fitDialogue(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "fit-dialogue",
    specPath,
    "--layout",
    path20.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont())
  ];
  if (options.apply) args.push("--apply");
  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u6491\u5F00\u5BF9\u767D\u6846\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { lines };
}
function pagesStale(project, run2) {
  const { specPath, dir } = viewOf(project, run2);
  const mtimes = (target, keep) => {
    if (!fs22.existsSync(target)) return [];
    return fs22.readdirSync(target, { withFileTypes: true }).filter((e) => e.isFile() && keep(e.name)).map((e) => fs22.statSync(path20.join(target, e.name)).mtimeMs);
  };
  const pageTimes = mtimes(path20.join(dir, "pages"), (n) => /^page_\d+\.png$/.test(n));
  const panelTimes = mtimes(path20.join(dir, "panels"), (n) => n.endsWith(".png"));
  const specStat = fs22.existsSync(specPath) ? fs22.statSync(specPath) : null;
  const pagesAt = pageTimes.length ? Math.min(...pageTimes) : null;
  const panelsAt = panelTimes.length ? Math.max(...panelTimes) : null;
  const specAt = specStat ? specStat.mtimeMs : null;
  if (pagesAt === null) return { stale: false, reason: null, pagesAt, panelsAt, specAt };
  if (panelsAt !== null && panelsAt > pagesAt + 1e3) {
    return { stale: true, reason: "\u6709\u5206\u683C\u56FE\u6BD4\u91CD\u62FC\u4E4B\u540E\u66F4\u65B0\u8FC7", pagesAt, panelsAt, specAt };
  }
  if (specAt !== null && specAt > pagesAt + 1e3) {
    return { stale: true, reason: "comic.json \u6BD4\u91CD\u62FC\u4E4B\u540E\u6539\u8FC7\uFF08\u5BF9\u767D\u6846/\u6807\u9898/\u5206\u9875\uFF09", pagesAt, panelsAt, specAt };
  }
  return { stale: false, reason: null, pagesAt, panelsAt, specAt };
}
async function previewPanel(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const tmp = path20.join(os.tmpdir(), `comic-preview-${process.pid}-${Date.now()}.json`);
  fs22.writeFileSync(tmp, JSON.stringify(options.dialogue ?? []), "utf8");
  try {
    const { stdout } = await execFileAsync(
      resolvePython(),
      [
        COMIC_PATHS.renderer,
        "preview",
        specPath,
        "--layout",
        path20.join(dir, "layout.json"),
        "--panel",
        options.panelId,
        "--dialogue",
        tmp,
        "--fonts",
        JSON.stringify(firstExistingFont())
      ],
      {
        cwd: dir,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" }
      }
    );
    const line = stdout.split(/\r?\n/).filter(Boolean).pop() ?? "";
    const parsed = JSON.parse(line);
    return {
      width: parsed.size[0],
      height: parsed.size[1],
      shots: (parsed.shots ?? []).map((s) => ({
        index: s.index,
        at: s.at,
        size: s.size,
        need_h: s.need_h,
        box_h: s.box_h,
        clipped: s.clipped,
        tail: s.tail ?? null,
        url: `data:image/png;base64,${s.png}`
      }))
    };
  } finally {
    fs22.rmSync(tmp, { force: true });
  }
}
function exportZip(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const name2 = path20.basename(dir);
  let recomposed = false;
  let lines = [];
  const stale = pagesStale(options.project, options.run);
  if (stale.stale) {
    const composed = composePages({ project: specPath });
    recomposed = true;
    lines = composed.lines;
  }
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  const downloadName = `${name2}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.zip`;
  const dest = path20.join(dir, "exports", downloadName);
  const args = ["export", specPath, "--out", dest];
  if (options.includePanels) args.push("--include-panels");
  if (options.includeSpec) args.push("--include-spec");
  const { status, stdout, stderr } = runRenderer(args, dir);
  const outLines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u5BFC\u51FA\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || outLines.join(" / ")}`);
  }
  if (!fs22.existsSync(dest)) throw new RenderError("\u5BFC\u51FA\u7ED3\u675F\u4F46\u6CA1\u627E\u5230 zip");
  return {
    file: dest,
    downloadName,
    pages: fs22.readdirSync(path20.join(dir, "pages")).filter((f) => /^page_\d+\.png$/.test(f)).length,
    bytes: fs22.statSync(dest).size,
    lines: [...lines, ...outLines],
    recomposed
  };
}
var execFileAsync, RenderError;
var init_render = __esm({
  "packages/core/src/comic/render.ts"() {
    "use strict";
    init_paths2();
    init_views();
    init_python();
    execFileAsync = promisify(execFile2);
    RenderError = class extends Error {
    };
  }
});

// packages/core/src/comic/takes.ts
import fs23 from "node:fs";
import path21 from "node:path";
function parseStamp(stamp3) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})$/.exec(stamp3);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, ms] = m;
  const dt = /* @__PURE__ */ new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}.${ms}Z`);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}
function seedFromName(file) {
  const m = /-seed(.+)\.png$/i.exec(file);
  return m ? m[1] : null;
}
function listTakes(specPath, panelId) {
  const dir = takeDir(specPath, panelId);
  if (!fs23.existsSync(dir)) return [];
  return fs23.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".png")).sort().reverse().map((f) => {
    const full = path21.join(dir, f);
    let bytes = 0;
    try {
      bytes = fs23.statSync(full).size;
    } catch {
    }
    const stamp3 = f.split("-")[0];
    return { id: f, seed: seedFromName(f), at: parseStamp(stamp3), bytes };
  });
}
function assertTakeId(takeId) {
  if (!/^[0-9A-Za-z]+-[\w.-]+-seed[\w.-]+\.png$/.test(takeId)) {
    throw new Error(`\u4E0D\u662F\u5408\u6CD5\u7684\u5386\u53F2\u7248\u672C\u540D: ${takeId}`);
  }
  return takeId;
}
function promoteTake(specPath, panelId, takeId) {
  const src = path21.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (!fs23.existsSync(src)) throw new Error(`\u627E\u4E0D\u5230\u8FD9\u4E00\u7248: ${takeId}`);
  const dst = panelFile(specPath, panelId);
  try {
    archiveCurrent(specPath, panelId, dst);
  } catch {
  }
  fs23.copyFileSync(src, dst);
  return dst;
}
function removeTake(specPath, panelId, takeId) {
  const file = path21.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (fs23.existsSync(file)) fs23.unlinkSync(file);
}
var init_takes = __esm({
  "packages/core/src/comic/takes.ts"() {
    "use strict";
    init_archive();
    init_paths2();
  }
});

// packages/core/src/comic/project.ts
import fs24 from "node:fs";
import path22 from "node:path";
function assertSafeName(name2, what = "\u540D\u79F0") {
  if (!SAFE_NAME.test(name2)) {
    throw new SpecError(`${what} \u53EA\u80FD\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u3001\u8FDE\u5B57\u7B26\u3001\u4E2D\u6587\uFF0C\u4E14\u4E0D\u8D85\u8FC7 64 \u5B57\uFF1A${name2}`);
  }
  return name2;
}
function assertProjectDir(name2) {
  const dir = comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D"));
  if (!fs24.existsSync(path22.join(dir, "comic.json"))) {
    throw new SpecError(`\u627E\u4E0D\u5230\u6F2B\u753B\u9879\u76EE: ${name2}`);
  }
  return dir;
}
function listProjects() {
  const root = COMIC_PATHS.projects;
  if (!fs24.existsSync(root)) return [];
  const out = [];
  for (const entry of fs24.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const specFile = path22.join(root, entry.name, "comic.json");
    if (!fs24.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs24.readFileSync(specFile, "utf8"));
      const pdir = path22.join(root, entry.name, "panels");
      const pagedir = path22.join(root, entry.name, "pages");
      const generated = fs24.existsSync(pdir) ? spec.panels.filter((p) => fs24.existsSync(path22.join(pdir, `${p.id}.png`))).length : 0;
      const composed = fs24.existsSync(pagedir) ? fs24.readdirSync(pagedir).filter((n) => /^page_\d+\.png$/.test(n)).length : 0;
      out.push({
        name: entry.name,
        title: spec.title ?? entry.name,
        characterTag: spec.character_tag,
        styleTag: spec.style_tag,
        panelCount: spec.panels?.length ?? 0,
        pageCount: spec.pages?.length ?? 0,
        generated,
        composed,
        updatedAt: fs24.statSync(specFile).mtime.toISOString()
      });
    } catch {
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
function createProject(input) {
  const name2 = assertSafeName(input.name, "\u9879\u76EE\u540D");
  const dir = comicProjectDir(name2);
  if (fs24.existsSync(path22.join(dir, "comic.json"))) {
    throw new SpecError(`\u9879\u76EE\u5DF2\u5B58\u5728: ${name2}`);
  }
  const panelCount2 = Math.max(1, Math.min(64, Math.floor(input.panelCount)));
  const seed = input.seed ?? 20260214;
  const panels = [];
  for (let i = 0; i < panelCount2; i++) {
    const id = `p${String(i + 1).padStart(2, "0")}`;
    const given = input.scenes?.[i]?.trim();
    panels.push({
      id,
      title: `\u7B2C${i + 1}\u683C`,
      scene: given || `\uFF08\u7B2C${i + 1}\u683C\uFF1A\u628A\u8FD9\u91CC\u6362\u6210\u82F1\u6587\u753B\u9762\u63CF\u8FF0\uFF0C\u4E00\u683C\u91CC\u53EA\u653E\u4E00\u4E2A\u955C\u5934\uFF09`,
      unfilled: !given
    });
  }
  const pages = [];
  for (let i = 0; i < panels.length; i += 2) {
    pages.push({
      page: pages.length + 1,
      caption: `\u7B2C${pages.length + 1}\u9875`,
      panels: panels.slice(i, i + 2).map((p) => p.id)
    });
  }
  const modelVersion = currentDefaultModelVersion();
  if (!modelVersion) throw new SpecError("\u63D0\u793A\u8BCD\u5E93\u6CA1\u6709\u9ED8\u8BA4\u6A21\u578B\u7248\u672C\uFF0C\u4E0D\u80FD\u65B0\u5EFA\u9879\u76EE");
  const spec = {
    title: input.title?.trim() || name2,
    character_tag: input.characterTag,
    style_tag: input.styleTag,
    negative_tag: input.negativeTag,
    modelVersion,
    seed,
    panels,
    pages
  };
  fs24.mkdirSync(panelsDir(path22.join(dir, "comic.json")), { recursive: true });
  fs24.mkdirSync(pagesDir(path22.join(dir, "comic.json")), { recursive: true });
  writeSpecFile(path22.join(dir, "comic.json"), spec);
  writeLayoutFile(path22.join(dir, "layout.json"), DEFAULT_LAYOUT);
  const found = listProjects().find((p) => p.name === name2);
  if (!found) throw new SpecError("\u9879\u76EE\u5DF2\u5199\u5165\u4F46\u8BFB\u4E0D\u56DE\u6765");
  return found;
}
function writeJson(file, value) {
  fs24.mkdirSync(path22.dirname(file), { recursive: true });
  fs24.writeFileSync(file, `${JSON.stringify(value, null, 1)}
`, "utf8");
}
function writeSpecFile(file, spec) {
  writeJson(file, spec);
}
function writeLayoutFile(file, layout) {
  writeJson(file, layout);
}
function saveSpec(dir, spec) {
  writeSpecFile(path22.join(dir, "comic.json"), spec);
}
function writeFixes(dir, fixes) {
  writeJson(path22.join(dir, "fixes.json"), fixes);
}
function deleteProject(name2) {
  const dir = assertProjectDir(name2);
  fs24.rmSync(dir, { recursive: true, force: true });
}
var SAFE_NAME, DEFAULT_LAYOUT;
var init_project = __esm({
  "packages/core/src/comic/project.ts"() {
    "use strict";
    init_paths2();
    init_models();
    init_spec();
    SAFE_NAME = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,64}$/;
    DEFAULT_LAYOUT = {
      panel_size: [600, 780],
      gap: 16,
      margin: 28,
      background: [252, 250, 246],
      line_gap: 8,
      caption_size: 30,
      caption_band: 52,
      font_sizes: { speech: 31, thought: 29, narration: 28 }
    };
  }
});

// packages/core/src/comic/index.ts
var comic_exports = {};
__export(comic_exports, {
  BusyError: () => BusyError,
  COMIC_PATHS: () => COMIC_PATHS,
  ComfyError: () => ComfyError,
  DEFAULT_LAYOUT: () => DEFAULT_LAYOUT,
  DRIFT_THRESHOLD_DEG: () => DRIFT_THRESHOLD_DEG,
  FONT_CANDIDATES: () => FONT_CANDIDATES,
  PngError: () => PngError,
  PythonError: () => PythonError,
  RenderError: () => RenderError,
  SEGMENT_ORDER: () => SEGMENT_ORDER,
  SpecError: () => SpecError,
  assertProjectDir: () => assertProjectDir,
  assertRunId: () => assertRunId,
  assertSafeName: () => assertSafeName,
  assertTakeId: () => assertTakeId,
  cancelJob: () => cancelJob2,
  circularStats: () => circularStats,
  comfyAlive: () => comfyAlive,
  comicProjectDir: () => comicProjectDir,
  compileAll: () => compileAll,
  compilePrompt: () => compilePrompt,
  composePages: () => composePages,
  contactSheet: () => contactSheet,
  countSpecDir: () => countSpecDir,
  createProject: () => createProject,
  createRuns: () => createRuns,
  decodePng: () => decodePng,
  deleteProject: () => deleteProject,
  deleteRun: () => deleteRun,
  drift: () => drift,
  exportZip: () => exportZip,
  findDuplicates: () => findDuplicates,
  fitDialogue: () => fitDialogue,
  formatDrift: () => formatDrift,
  formatReport: () => formatReport,
  getJob: () => getJob,
  hairHue: () => hairHue,
  listJobs: () => listJobs2,
  listProjects: () => listProjects,
  listRuns: () => listRuns,
  listTakes: () => listTakes,
  loadFixes: () => loadFixes,
  loadFixesAbout: () => loadFixesAbout,
  loadLayout: () => loadLayout,
  loadPromptLib: () => loadPromptLib,
  loadSpec: () => loadSpec,
  localAiRoot: () => localAiRoot,
  missingPanels: () => missingPanels,
  pagesDir: () => pagesDir,
  pagesStale: () => pagesStale,
  panelFile: () => panelFile,
  panelsDir: () => panelsDir,
  parseStamp: () => parseStamp,
  previewPanel: () => previewPanel,
  promoteTake: () => promoteTake,
  pythonStatus: () => pythonStatus,
  readRunLog: () => readRunLog,
  removeTake: () => removeTake,
  resolveGeneration: () => resolveGeneration,
  resolveLoras: () => resolveLoras,
  resolvePersona: () => resolvePersona,
  resolvePython: () => resolvePython,
  resolveSeed: () => resolveSeed,
  resolveSpecPath: () => resolveSpecPath,
  resolveView: () => resolveView,
  rgbToHsv: () => rgbToHsv,
  runComic: () => runComic,
  runningJob: () => runningJob,
  saveFixes: () => saveFixes,
  saveSpec: () => saveSpec,
  seedFromName: () => seedFromName,
  segmentsOf: () => segmentsOf,
  specDir: () => specDir,
  splitIssue: () => splitIssue,
  startJob: () => startJob2,
  validate: () => validate,
  writeFixes: () => writeFixes,
  writeLayoutFile: () => writeLayoutFile,
  writeSpecFile: () => writeSpecFile
});
var init_comic = __esm({
  "packages/core/src/comic/index.ts"() {
    "use strict";
    init_types();
    init_compile();
    init_compile();
    init_validate();
    init_drift();
    init_runner();
    init_render();
    init_comfy();
    init_takes();
    init_png();
    init_python();
    init_paths2();
    init_spec();
    init_views();
    init_project();
    init_jobs();
  }
});

// packages/core/src/comic/jobs.ts
function registry() {
  const g = globalThis;
  if (!g.__comicJobs) {
    g.__comicJobs = { jobs: /* @__PURE__ */ new Map(), controllers: /* @__PURE__ */ new Map() };
  }
  return g.__comicJobs;
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function touch(job, event) {
  job.events.push(event);
  if (job.events.length > MAX_EVENTS) job.events.splice(0, job.events.length - MAX_EVENTS);
  job.updatedAt = event.at;
}
function sweep() {
  const reg = registry();
  const cutoff = Date.now() - KEEP_FINISHED_MS;
  for (const [id, job] of reg.jobs) {
    if (job.status === "running") continue;
    const ended = job.finishedAt ? Date.parse(job.finishedAt) : Date.parse(job.createdAt);
    if (Number.isFinite(ended) && ended < cutoff) {
      reg.jobs.delete(id);
      reg.controllers.delete(id);
    }
  }
}
function listJobs2() {
  sweep();
  return [...registry().jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function getJob(id) {
  sweep();
  return registry().jobs.get(id) ?? null;
}
function runningJob() {
  return listJobs2().find((job) => job.status === "running") ?? null;
}
function cancelJob2(id) {
  const reg = registry();
  const job = reg.jobs.get(id);
  if (!job || job.status !== "running") return false;
  reg.controllers.get(id)?.abort();
  job.status = "cancelled";
  job.finishedAt = nowIso();
  touch(job, { at: nowIso(), phase: "log", message: "\u5DF2\u8BF7\u6C42\u53D6\u6D88" });
  return true;
}
function newId() {
  return `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
function startJob2(input) {
  const reg = registry();
  if (ONE_AT_A_TIME) {
    const busy = runningJob();
    if (busy) {
      throw new BusyError(`\u5DF2\u6709\u6F2B\u753B\u4F5C\u4E1A\u5728\u8DD1\uFF08${busy.action} \xB7 ${busy.project}\uFF09\u3002\u7B49\u5B83\u7ED3\u675F\u6216\u5148\u53D6\u6D88\u3002`);
    }
  }
  const job = {
    id: newId(),
    project: input.project,
    specPath: input.specPath,
    action: input.action,
    only: input.only ?? [],
    force: Boolean(input.force),
    reshuffleSeed: Boolean(input.reshuffleSeed),
    status: "running",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    events: [],
    progress: { done: 0, total: 0 }
  };
  reg.jobs.set(job.id, job);
  const controller = new AbortController();
  reg.controllers.set(job.id, controller);
  void runDetached(job, controller.signal).catch(() => void 0);
  return { ok: true, job };
}
async function runDetached(job, signal) {
  const reg = registry();
  try {
    if (job.action === "generate") {
      const result = await runComic({
        project: job.specPath,
        only: job.only.length ? job.only : void 0,
        force: job.force,
        reshuffleSeed: job.reshuffleSeed,
        signal,
        onProgress: (event) => {
          job.progress = { done: event.index, total: event.total };
          touch(job, {
            at: nowIso(),
            phase: event.phase,
            panelId: event.panelId,
            index: event.index,
            total: event.total,
            message: event.message,
            seconds: event.seconds,
            error: event.error
          });
        }
      });
      job.result = {
        generated: result.generated,
        failed: result.failed,
        seconds: result.seconds,
        // 失败的格单独列出来，界面要能一眼看到哪几格没出成
        failedPanels: result.results.filter((r) => r.error).map((r) => ({ panel: r.panel, error: r.error }))
      };
      job.status = result.failed ? "failed" : "succeeded";
      if (result.failed) job.error = `${result.failed} \u683C\u751F\u6210\u5931\u8D25`;
    } else {
      const { composePages: composePages2, contactSheet: contactSheet2 } = await Promise.resolve().then(() => (init_comic(), comic_exports));
      if (job.action === "compose") {
        const result = composePages2({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { pages: result.pages.length, lines: result.lines };
        job.status = "succeeded";
      } else if (job.action === "contact") {
        const result = contactSheet2({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { file: result.file };
        job.status = "succeeded";
      } else {
        job.result = {};
        job.status = "succeeded";
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (signal.aborted || /已取消/.test(message)) {
      job.status = "cancelled";
      touch(job, { at: nowIso(), phase: "log", message: "\u5DF2\u53D6\u6D88" });
    } else {
      job.status = "failed";
      job.error = message;
      touch(job, { at: nowIso(), phase: "log", message: `\u5931\u8D25: ${message}` });
    }
  } finally {
    job.finishedAt = nowIso();
    job.updatedAt = job.finishedAt;
    reg.controllers.delete(job.id);
  }
}
var MAX_EVENTS, KEEP_FINISHED_MS, ONE_AT_A_TIME, BusyError;
var init_jobs = __esm({
  "packages/core/src/comic/jobs.ts"() {
    "use strict";
    init_comic();
    MAX_EVENTS = 400;
    KEEP_FINISHED_MS = 30 * 60 * 1e3;
    ONE_AT_A_TIME = true;
    BusyError = class extends Error {
    };
  }
});

// packages/core/src/live2d/logic.ts
function joinPrompt(parts) {
  return parts.map((part) => (part ?? "").trim().replace(/^,+|,+$/g, "")).filter(Boolean).join(", ");
}
function layerDenoise(project, preset, layerId) {
  const override2 = project.denoise[layerId];
  if (typeof override2 === "number" && Number.isFinite(override2)) return clampDenoise(override2);
  const layer = preset.layers.find((item) => item.id === layerId);
  return clampDenoise(layer?.denoise ?? 0.75);
}
function clampDenoise(value) {
  if (!Number.isFinite(value)) return 0.75;
  return Math.min(1, Math.max(0.05, value));
}
function referencePrompt(project, preset) {
  return joinPrompt([project.prompt, preset.style, preset.referenceExtra]);
}
function layerPrompt(project, preset, layerId) {
  const layer = preset.layers.find((item) => item.id === layerId);
  if (!layer) throw new Error(`\u9884\u8BBE\u91CC\u6CA1\u6709\u56FE\u5C42 ${layerId}`);
  return joinPrompt([
    layer.character === false ? void 0 : project.prompt,
    preset.style,
    layer.positive,
    preset.partFrame
  ]);
}
function negativePrompt(project, preset, layerId) {
  const layer = layerId ? preset.layers.find((item) => item.id === layerId) : void 0;
  return joinPrompt([preset.negative, layer?.negative, project.negative]);
}
function exportBlocker(input) {
  if (!input.confirmed) return "\u5148\u52FE\u9009\u300C\u53E0\u56FE\u5DF2\u786E\u8BA4\u300D\uFF0C\u518D\u5BFC\u51FA";
  if (input.missingLabels.length) return `\u8FD8\u7F3A\u56FE\u5C42\uFF1A${input.missingLabels.join("\u3001")}`;
  return null;
}
var init_logic = __esm({
  "packages/core/src/live2d/logic.ts"() {
    "use strict";
  }
});

// packages/core/src/live2d/paths.ts
var paths_exports = {};
__export(paths_exports, {
  LIVE2D_PATHS: () => LIVE2D_PATHS,
  assertProjectName: () => assertProjectName,
  localAiRoot: () => localAiRoot,
  projectDir: () => projectDir,
  projectsDir: () => projectsDir
});
import path32 from "node:path";
function current3() {
  const root = localAiRoot();
  if (cached4 === null || cachedKey3 !== root) {
    cachedKey3 = root;
    cached4 = {
      scripts: path32.join(root, "scripts", "live2d"),
      presets: path32.join(root, "scripts", "live2d", "presets"),
      promptLib: path32.join(root, "scripts", "live2d", "promptlib.json"),
      tool: path32.join(root, "tools", "psd2live")
    };
  }
  return cached4;
}
function projectsDir() {
  return process.env.LIVE2D_PROJECTS_DIR || path32.join(localAiRoot(), "projects", "live2d");
}
function assertProjectName(name2) {
  const trimmed = name2.trim();
  if (!trimmed || trimmed.length > 64 || !NAME_RE2.test(trimmed)) {
    throw new Error("\u9879\u76EE\u540D\u53EA\u80FD\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E2D\u6587\u3001\u4E0B\u5212\u7EBF\u548C\u77ED\u6A2A\uFF0C\u4E14\u4E0D\u8D85\u8FC7 64 \u5B57");
  }
  return trimmed;
}
function projectDir(name2) {
  return path32.join(projectsDir(), assertProjectName(name2));
}
var cachedKey3, cached4, LIVE2D_PATHS, NAME_RE2;
var init_paths3 = __esm({
  "packages/core/src/live2d/paths.ts"() {
    "use strict";
    init_config();
    cachedKey3 = "";
    cached4 = null;
    LIVE2D_PATHS = new Proxy({}, {
      get(_target, key) {
        return current3()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current3());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
    NAME_RE2 = /^[A-Za-z0-9_\u4e00-\u9fa5-]+$/;
  }
});

// packages/core/src/live2d/preset.ts
var preset_exports = {};
__export(preset_exports, {
  getPreset: () => getPreset,
  loadPresets: () => loadPresets,
  requireAvailablePreset: () => requireAvailablePreset
});
import fs32 from "node:fs";
import path33 from "node:path";
function loadPresets() {
  if (cache) return cache;
  const files = fs32.readdirSync(LIVE2D_PATHS.presets).filter((name2) => name2.endsWith(".json")).sort();
  cache = files.map((name2) => {
    const raw = JSON.parse(fs32.readFileSync(path33.join(LIVE2D_PATHS.presets, name2), "utf8"));
    if (!raw.id || !Array.isArray(raw.layers)) throw new Error(`\u9884\u8BBE\u4E0D\u5B8C\u6574: ${name2}`);
    return raw;
  });
  return cache;
}
function getPreset(id) {
  const found = loadPresets().find((preset) => preset.id === id);
  if (!found) throw new Error(`\u6CA1\u6709\u9884\u8BBE ${id}`);
  return found;
}
function requireAvailablePreset(id) {
  const preset = getPreset(id);
  if (!preset.available) throw new Error(`${preset.label}\u662F\u4E0B\u4E00\u671F\u7684\u9884\u8BBE\uFF0C\u8FD9\u4E00\u671F\u8FD8\u4E0D\u80FD\u7528`);
  return preset;
}
var cache;
var init_preset = __esm({
  "packages/core/src/live2d/preset.ts"() {
    "use strict";
    init_paths3();
    cache = null;
  }
});

// packages/core/src/live2d/project.ts
var project_exports = {};
__export(project_exports, {
  createProject: () => createProject2,
  imageSize: () => imageSize,
  layerPath: () => layerPath,
  listProjects: () => listProjects2,
  projectView: () => projectView2,
  readProject: () => readProject,
  referencePath: () => referencePath,
  resolveMedia: () => resolveMedia,
  setExport: () => setExport,
  updateProject: () => updateProject,
  writeProject: () => writeProject
});
import fs33 from "node:fs";
import path34 from "node:path";
function projectFile(name2) {
  return path34.join(projectDir(name2), "project.json");
}
function layerPath(name2, layerId) {
  if (!/^[a-z0-9_]+$/.test(layerId)) throw new Error(`\u975E\u6CD5\u56FE\u5C42: ${layerId}`);
  return path34.join(projectDir(name2), "layers", `${layerId}.png`);
}
function referencePath(name2) {
  return path34.join(projectDir(name2), "reference.png");
}
function readProject(name2) {
  const file = projectFile(assertProjectName(name2));
  if (!fs33.existsSync(file)) throw new Error(`\u6CA1\u6709\u8FD9\u4E2A Live2D \u9879\u76EE: ${name2}`);
  const raw = JSON.parse(fs33.readFileSync(file, "utf8"));
  raw.denoise ??= {};
  raw.negative ??= "";
  raw.confirmed = Boolean(raw.confirmed);
  raw.export ??= null;
  return raw;
}
function writeProject(project) {
  const dir = projectDir(project.name);
  fs33.mkdirSync(dir, { recursive: true });
  fs33.mkdirSync(path34.join(dir, "layers"), { recursive: true });
  project.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  fs33.writeFileSync(projectFile(project.name), JSON.stringify(project, null, 2), "utf8");
}
function createProject2(input) {
  const name2 = assertProjectName(input.name);
  const preset = requireAvailablePreset(input.preset ?? "chibi");
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("\u5148\u5199\u89D2\u8272\u63D0\u793A\u8BCD");
  if (prompt.length > 2e3) throw new Error("\u89D2\u8272\u63D0\u793A\u8BCD\u8D85\u8FC7 2000 \u5B57");
  if (fs33.existsSync(projectFile(name2))) throw new Error(`\u9879\u76EE\u5DF2\u5B58\u5728: ${name2}`);
  const project = {
    name: name2,
    title: input.title?.trim() || name2,
    preset: preset.id,
    prompt,
    negative: "",
    seed: normalizeSeed(input.seed),
    confirmed: false,
    denoise: {},
    updatedAt: "",
    export: null
  };
  writeProject(project);
  return project;
}
function updateProject(name2, patch) {
  const project = readProject(name2);
  if (patch.title != null) project.title = patch.title.trim() || project.name;
  if (patch.prompt != null) {
    const prompt = patch.prompt.trim();
    if (!prompt) throw new Error("\u89D2\u8272\u63D0\u793A\u8BCD\u4E0D\u80FD\u7A7A");
    if (prompt.length > 2e3) throw new Error("\u89D2\u8272\u63D0\u793A\u8BCD\u8D85\u8FC7 2000 \u5B57");
    project.prompt = prompt;
  }
  if (patch.negative != null) project.negative = patch.negative.trim();
  if (patch.seed != null) project.seed = normalizeSeed(patch.seed);
  if (patch.confirmed != null) project.confirmed = Boolean(patch.confirmed);
  if (patch.denoise) {
    const preset = getPreset(project.preset);
    for (const [id, value] of Object.entries(patch.denoise)) {
      if (!preset.layers.some((layer) => layer.id === id)) throw new Error(`\u9884\u8BBE\u91CC\u6CA1\u6709\u56FE\u5C42 ${id}`);
      project.denoise[id] = clampDenoise(Number(value));
    }
  }
  writeProject(project);
  return project;
}
function setExport(name2, info) {
  const project = readProject(name2);
  project.export = info;
  writeProject(project);
  return project;
}
function normalizeSeed(seed) {
  if (seed == null || !Number.isFinite(seed)) return 20261014;
  const whole = Math.floor(seed);
  if (whole < 0 || whole > 2 ** 31 - 1) throw new Error("\u79CD\u5B50\u8981\u5728 0 \u5230 2147483647 \u4E4B\u95F4");
  return whole;
}
function listProjects2() {
  const root = projectsDir();
  if (!fs33.existsSync(root)) return [];
  const names = fs33.readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const items = [];
  for (const entry of names) {
    try {
      const view = projectView2(entry.name);
      items.push({
        name: view.project.name,
        title: view.project.title,
        preset: view.preset.label,
        ready: view.layers.filter((layer) => layer.ready).length,
        total: view.layers.length,
        exported: Boolean(view.project.export),
        updatedAt: view.project.updatedAt,
        canvas: view.canvas,
        thumbs: view.layers.flatMap((layer) => layer.url ? [layer.url] : [])
      });
    } catch {
    }
  }
  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return items;
}
function projectView2(name2, jobId = null) {
  const project = readProject(name2);
  const preset = getPreset(project.preset);
  const referenceReady = fs33.existsSync(referencePath(name2));
  const layers = preset.layers.map((layer) => {
    const ready = fs33.existsSync(layerPath(name2, layer.id));
    const rawName = `layers/_raw/${layer.id}.png`;
    const rawReady = fs33.existsSync(path34.join(projectDir(name2), rawName));
    return {
      id: layer.id,
      name: layer.name,
      label: layer.label,
      denoise: layerDenoise(project, preset, layer.id),
      ready,
      url: ready ? `${mediaUrl(name2, `layers/${layer.id}.png`)}&v=${revision(layerPath(name2, layer.id))}` : null,
      rawUrl: rawReady ? `${mediaUrl(name2, rawName)}&v=${revision(path34.join(projectDir(name2), rawName))}` : null,
      prompt: layerPrompt(project, preset, layer.id),
      negative: negativePrompt(project, preset, layer.id)
    };
  });
  const missing = layers.filter((layer) => !layer.ready).map((layer) => layer.label);
  const sized = referenceReady ? referencePath(name2) : layers.map((layer) => layerPath(name2, layer.id)).find((file) => fs33.existsSync(file)) ?? null;
  return {
    project,
    preset: { id: preset.id, label: preset.label, note: preset.note },
    canvas: imageSize(sized),
    referenceUrl: referenceReady ? `${mediaUrl(name2, "reference.png")}&v=${revision(referencePath(name2))}` : null,
    layers,
    exportBlocker: exportBlocker({ confirmed: project.confirmed, missingLabels: missing }),
    jobId
  };
}
function revision(file) {
  try {
    return String(Math.round(fs33.statSync(file).mtimeMs));
  } catch {
    return "0";
  }
}
function mediaUrl(name2, file) {
  return `/api/live2d/${encodeURIComponent(name2)}/media?file=${encodeURIComponent(file)}`;
}
function imageSize(file) {
  if (!file || !fs33.existsSync(file)) return { width: 896, height: 1152 };
  const buf = fs33.readFileSync(file);
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return { width: 896, height: 1152 };
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
function resolveMedia(name2, file) {
  const decoded = file.replace(/\\/g, "/");
  if (decoded.includes("..")) throw new Error("\u975E\u6CD5\u8DEF\u5F84");
  const allowed = decoded === "reference.png" || /^layers\/[a-z0-9_]+\.png$/.test(decoded) || /^layers\/_raw\/[a-z0-9_]+\.png$/.test(decoded) || /^output\/(?:[^/]+\/)?[^/]+\.(png|json|mp4|webm|gif|moc3|cmo3|can3)$/.test(decoded);
  if (!allowed) throw new Error("\u8FD9\u4E2A\u6587\u4EF6\u4E0D\u5BF9\u5916\u63D0\u4F9B");
  const full = path34.resolve(projectDir(name2), decoded);
  const root = path34.resolve(projectDir(name2));
  if (!full.startsWith(root + path34.sep) && full !== root) throw new Error("\u975E\u6CD5\u8DEF\u5F84");
  if (!fs33.existsSync(full)) throw new Error("\u6587\u4EF6\u4E0D\u5728");
  return full;
}
var init_project2 = __esm({
  "packages/core/src/live2d/project.ts"() {
    "use strict";
    init_logic();
    init_paths3();
    init_preset();
  }
});

// packages/plugin/src/host/index.ts
var import_schemastery = __toESM(require_lib2(), 1);

// packages/core/src/index.ts
init_config();
init_paths();

// packages/core/src/review.ts
init_paths();
init_store();
import fs3 from "fs";
import path5 from "path";

// packages/core/src/voices.ts
init_paths();
import fs2 from "fs";
import path4 from "path";
var NAME_RE = /^[\p{L}\p{N}_-]+$/u;
function assertCharacterName(name2) {
  if (!NAME_RE.test(name2) || name2.startsWith("_") || name2.includes("..")) {
    throw new Error("\u89D2\u8272\u540D\u53EA\u80FD\u5305\u542B\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u548C\u77ED\u6A2A\u7EBF");
  }
}
function voiceDir(name2) {
  assertCharacterName(name2);
  return path4.join(PATHS.voices, name2);
}
function parseBuild(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (match) map[match[1]] = match[2].trim();
  }
  const num2 = (key) => {
    if (map[key] == null || map[key] === "") return null;
    const value = Number(map[key]);
    return Number.isFinite(value) ? value : null;
  };
  return {
    f0Lo: num2("f0_lo"),
    f0Hi: num2("f0_hi"),
    lang: map.lang === "JA" ? "JA" : "ZH"
  };
}
function formatBuild(config) {
  return `f0_lo=${config.f0Lo ?? ""}
f0_hi=${config.f0Hi ?? ""}
lang=${config.lang}
`;
}
function readBuild(name2) {
  const file = path4.join(voiceDir(name2), "build.txt");
  if (!fs2.existsSync(file)) return { f0Lo: null, f0Hi: null, lang: "ZH" };
  return parseBuild(fs2.readFileSync(file, "utf8"));
}
function writeBuild(name2, config) {
  const dir = voiceDir(name2);
  fs2.mkdirSync(dir, { recursive: true });
  fs2.writeFileSync(path4.join(dir, "build.txt"), formatBuild(config), "utf8");
}
function readPersona(name2) {
  const file = path4.join(voiceDir(name2), "persona.txt");
  if (!fs2.existsSync(file)) return "";
  return fs2.readFileSync(file, "utf8");
}
function listVoices() {
  if (!fs2.existsSync(PATHS.voices)) return [];
  return fs2.readdirSync(PATHS.voices, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith(".")).map((entry) => {
    const dir = path4.join(PATHS.voices, entry.name);
    const build = readBuild(entry.name);
    const ref = path4.join(dir, "ref.wav");
    const raw = path4.join(dir, "train_raw");
    const rawCount = fs2.existsSync(raw) ? fs2.readdirSync(raw).filter((name2) => name2.toLowerCase().endsWith(".wav")).length : 0;
    const weight = path4.join(PATHS.rvcWeights, `${entry.name}.pth`);
    return {
      name: entry.name,
      lang: build.lang,
      f0Lo: build.f0Lo,
      f0Hi: build.f0Hi,
      hasRef: fs2.existsSync(ref),
      rawCount,
      hasModel: fs2.existsSync(weight),
      persona: readPersona(entry.name)
    };
  });
}
function ensureCharacterDefaults() {
  const saki = path4.join(PATHS.voices, "saki");
  if (!fs2.existsSync(saki)) return;
  const build = path4.join(saki, "build.txt");
  if (!fs2.existsSync(build)) {
    writeBuild("saki", { f0Lo: 165, f0Hi: 420, lang: "ZH" });
  }
  const persona = path4.join(saki, "persona.txt");
  if (!fs2.existsSync(persona)) fs2.writeFileSync(persona, "", "utf8");
}
function ensureCharacterDir(name2, build) {
  const dir = voiceDir(name2);
  fs2.mkdirSync(path4.join(dir, "train_raw"), { recursive: true });
  const persona = path4.join(dir, "persona.txt");
  if (!fs2.existsSync(persona)) fs2.writeFileSync(persona, "", "utf8");
  const existing = fs2.existsSync(path4.join(dir, "build.txt")) ? readBuild(name2) : { f0Lo: null, f0Hi: null, lang: "ZH" };
  writeBuild(name2, {
    f0Lo: build.f0Lo,
    f0Hi: build.f0Hi,
    lang: existing.lang
  });
  return dir;
}

// packages/core/src/review.ts
function safeName(name2) {
  if (!name2 || name2 !== path5.basename(name2) || name2.includes("..")) throw new Error("\u975E\u6CD5\u7247\u6BB5\u540D");
  return name2;
}
function copyClip(batchDir, bucket, name2, destDir) {
  const src = path5.join(batchDir, "slices", bucket, safeName(name2));
  if (!fs3.existsSync(src)) throw new Error(`\u627E\u4E0D\u5230\u7247\u6BB5 ${name2}`);
  let destName = name2;
  if (fs3.existsSync(path5.join(destDir, destName))) {
    destName = `${path5.basename(batchDir)}_${name2}`;
  }
  fs3.copyFileSync(src, path5.join(destDir, destName));
  return { src, dest: path5.join(destDir, destName) };
}
function pickAuto(files) {
  const ranked = files.map((file) => ({ file, size: fs3.statSync(file).size })).sort((a, b) => b.size - a.size);
  return ranked.length > 5 ? ranked[5].file : null;
}
async function continueCharacter(id, body) {
  const job = readJob(id);
  if (!job || job.type !== "character") throw new Error("\u4E0D\u662F\u89D2\u8272\u6784\u5EFA\u4F5C\u4E1A");
  if (job.status !== "awaiting_review") throw new Error("\u5F53\u524D\u4E0D\u5728\u8BD5\u542C\u6B65\u9AA4");
  const manifest = job.output?.manifest;
  if (!manifest) throw new Error("\u6CA1\u6709\u5207\u7247\u6E05\u5355");
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const trainRaw = path5.join(voiceDir(character), "train_raw");
  fs3.mkdirSync(trainRaw, { recursive: true });
  const passed = new Map(manifest.passed.map((clip) => [clip.name, clip]));
  const rejected = new Map(manifest.rejectedPitch.map((clip) => [clip.name, clip]));
  const selected = [];
  for (const name2 of body.keep ?? []) {
    const clip = passed.get(safeName(name2));
    if (!clip) throw new Error(`\u4E3B\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "passed" });
  }
  for (const name2 of body.restore ?? []) {
    const clip = rejected.get(safeName(name2));
    if (!clip) throw new Error(`\u97F3\u9AD8\u4E0D\u7B26\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "rejected_pitch" });
  }
  const copied = [];
  for (const item of selected) {
    copied.push(copyClip(batchDir, item.bucket, item.clip.name, trainRaw).dest);
  }
  const refPath = path5.join(voiceDir(character), "ref.wav");
  const hadRef = fs3.existsSync(refPath) && fs3.statSync(refPath).size > 0;
  if (body.ref) {
    const match = selected.find((item) => item.clip.name === body.ref);
    if (!match) throw new Error("\u53C2\u8003\u97F3\u5FC5\u987B\u662F\u8FD9\u6B21\u7559\u4E0B\u7684\u7247\u6BB5");
    const src = path5.join(batchDir, "slices", match.bucket, safeName(body.ref));
    fs3.copyFileSync(src, refPath);
  } else if (!hadRef) {
    const auto = pickAuto(copied);
    if (!auto) throw new Error("\u7559\u4E0B\u7684\u65B0\u7247\u6BB5\u5C11\u4E8E 6 \u6761\uFF0C\u8BF7\u6307\u5B9A\u4E00\u6761\u53C2\u8003\u97F3");
    fs3.copyFileSync(auto, refPath);
  }
  const existingWavs = fs3.readdirSync(trainRaw).filter((name2) => name2.toLowerCase().endsWith(".wav"));
  if (!existingWavs.length) throw new Error("\u6CA1\u6709\u53EF\u8BAD\u7EC3\u7684\u5E72\u58F0");
  const seconds = (manifest.existingSec || 0) + selected.reduce((sum, item) => sum + item.clip.seconds, 0);
  await updateJob(id, (current4) => ({
    ...current4,
    status: "queued",
    phase: "train",
    waitReason: void 0,
    output: {
      ...current4.output ?? {},
      added: selected.map((item) => item.clip.name),
      trainSeconds: seconds,
      short: seconds < 300
    }
  }));
  return { seconds, short: seconds < 300, count: existingWavs.length };
}
function mediaFile(jobId, kind, name2) {
  const job = readJob(jobId);
  if (!job) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
  const safe = safeName(name2);
  if (kind === "output") {
    return path5.join(PATHS.workJobs, jobId, "output", safe);
  }
  if (kind === "passed" || kind === "rejected_pitch") {
    return path5.join(String(job.input.batchDir), "slices", kind, safe);
  }
  throw new Error("\u672A\u77E5\u6587\u4EF6\u7C7B\u578B");
}

// packages/core/src/runners.ts
import fs7 from "fs";
import path9 from "path";

// packages/core/src/comfy.ts
import fs4 from "fs";
import path6 from "path";
var COMFY = "http://127.0.0.1:8188";
async function comfyPrompt(prompt, signal) {
  const res = await fetch(`${COMFY}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, client_id: "local-ai-workstation" }),
    signal
  });
  const body = await res.json();
  if (!res.ok || !body.prompt_id) {
    throw new Error(`ComfyUI \u62D2\u7EDD\u4E86\u5DE5\u4F5C\u6D41: ${JSON.stringify(body.error ?? body.node_errors ?? body)}`);
  }
  return body.prompt_id;
}
async function comfyInterrupt() {
  await fetch(`${COMFY}/interrupt`, { method: "POST" }).catch(() => void 0);
}
async function comfyWait(promptId, signal) {
  const started = Date.now();
  while (Date.now() - started < 60 * 60 * 1e3) {
    if (signal.aborted) {
      await comfyInterrupt();
      throw new DOMException("Aborted", "AbortError");
    }
    const res = await fetch(`${COMFY}/history/${promptId}`, { signal });
    const data = await res.json();
    const item = data[promptId];
    if (item?.status?.status_str === "error") {
      throw new Error(`ComfyUI \u6267\u884C\u5931\u8D25: ${JSON.stringify(item.status.messages ?? item.status)}`);
    }
    if (item?.status?.status_str === "success" || item?.outputs && Object.keys(item.outputs).length > 0 && item.status?.status_str !== "error") {
      if (item.status?.status_str === "success" || hasFiles(item.outputs)) return item.outputs ?? {};
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("ComfyUI \u7B49\u5F85\u7ED3\u679C\u8D85\u65F6");
}
function hasFiles(outputs) {
  return collectOutputs(outputs ?? {}).length > 0;
}
async function comfyDownload(file, dest) {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output"
  });
  const res = await fetch(`${COMFY}/view?${params}`);
  if (!res.ok) throw new Error(`\u4E0B\u8F7D ComfyUI \u6587\u4EF6\u5931\u8D25: ${file.filename}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs4.mkdirSync(path6.dirname(dest), { recursive: true });
  fs4.writeFileSync(dest, buf);
}
async function comfyUploadImage(filePath, signal) {
  const bytes = fs4.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path6.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(`${COMFY}/upload/image`, { method: "POST", body, signal });
  const data = await res.json();
  if (!res.ok || !data.name) throw new Error("\u4E0A\u4F20\u56FE\u7247\u5230 ComfyUI \u5931\u8D25");
  return data.name;
}
function imagePrompt(input) {
  return {
    "53": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: "anima-base-v1.0.safetensors" }
    },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: "qwen_3_06b_base.safetensors", type: "pixeldit", device: "default" }
    },
    "15": {
      class_type: "VAELoader",
      inputs: { vae_name: "qwen_image_vae.safetensors" }
    },
    "28": {
      class_type: "EmptyLatentImage",
      inputs: { width: input.width, height: input.height, batch_size: 1 }
    },
    "11": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.positive, clip: ["45", 0] }
    },
    "12": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.negative, clip: ["45", 0] }
    },
    "19": {
      class_type: "KSampler",
      inputs: {
        model: ["53", 0],
        positive: ["11", 0],
        negative: ["12", 0],
        latent_image: ["28", 0],
        seed: input.seed,
        steps: 30,
        cfg: 5,
        sampler_name: "er_sde",
        scheduler: "simple",
        denoise: 1
      }
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["19", 0], vae: ["15", 0] }
    },
    "9": {
      class_type: "SaveImage",
      inputs: { images: ["8", 0], filename_prefix: "workstation/image" }
    }
  };
}
function modelPrompt(input) {
  return {
    "1": {
      class_type: "LoadImage",
      inputs: { image: input.imageName, upload: "image" }
    },
    "3": {
      class_type: "TripoSGLocalRun",
      inputs: {
        image: ["1", 0],
        seed: input.seed,
        steps: 50,
        guidance_scale: 7,
        faces: input.faces
      }
    },
    "5": {
      class_type: "SaveGLB",
      inputs: { mesh: ["3", 0], filename_prefix: "3d/workstation" }
    }
  };
}
function collectOutputs(outputs) {
  const files = [];
  for (const node of Object.values(outputs ?? {})) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item);
        }
      }
    }
  }
  return files;
}

// packages/core/src/runners.ts
init_paths();
init_proc();
init_services();
init_store();
function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}
async function throwIfAborted(signal) {
  if (signal.aborted) throw new Cancelled();
}
async function runImage(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const width = num(job.input.width, 896);
  const height = num(job.input.height, 1152);
  appendLog(job.id, `\u6587\u751F\u56FE seed=${seed} ${width}x${height}`);
  const promptId = await comfyPrompt(
    imagePrompt({
      positive: String(job.input.positive ?? ""),
      negative: String(job.input.negative ?? ""),
      seed,
      width,
      height
    }),
    signal
  );
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs);
  if (!files.length) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE\u56FE\u7247");
  const saved = [];
  const dir = path9.join(jobWorkDir(job.id), "output");
  for (const [index, file] of files.entries()) {
    const ext = path9.extname(file.filename) || ".png";
    const name2 = `image-${index}${ext}`;
    await comfyDownload(file, path9.join(dir, name2));
    saved.push(name2);
  }
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "succeeded",
    output: { files: saved, seed, width, height }
  }));
}
async function runModel(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const source = String(job.input.imagePath ?? "");
  if (!fs7.existsSync(source)) throw new Error("\u627E\u4E0D\u5230\u8F93\u5165\u56FE\u7247");
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const faces = num(job.input.faces, 16e3);
  appendLog(job.id, `\u5EFA\u6A21 seed=${seed} faces=${faces}`);
  const uploaded = await comfyUploadImage(source, signal);
  const promptId = await comfyPrompt(modelPrompt({ imageName: uploaded, seed, faces }), signal);
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs).filter((file) => file.filename.toLowerCase().endsWith(".glb"));
  const picked = files[0] ?? collectOutputs(outputs)[0];
  if (!picked) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE GLB");
  const dest = path9.join(jobWorkDir(job.id), "output", "model.glb");
  await comfyDownload(picked, dest);
  if (!fs7.existsSync(dest)) throw new Error("GLB \u4E0B\u8F7D\u5931\u8D25");
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "succeeded",
    output: { files: ["model.glb"], seed, faces }
  }));
}
async function runTts(job, signal) {
  const character = String(job.input.character ?? "");
  const lang = job.input.lang === "JA" ? "JA" : "ZH";
  const text = String(job.input.text ?? "").trim();
  const ref = path9.join(voiceDir(character), "ref.wav");
  if (!text) throw new Error("\u6587\u7A3F\u662F\u7A7A\u7684");
  if (!fs7.existsSync(ref)) throw new Error(`\u627E\u4E0D\u5230\u53C2\u8003\u97F3 ${ref}`);
  await ensureService("indextts-worker", { lang });
  await throwIfAborted(signal);
  const outDir = path9.join(jobWorkDir(job.id), "output");
  fs7.mkdirSync(outDir, { recursive: true });
  const out = path9.join(outDir, "speech.wav");
  appendLog(job.id, `\u5FF5\u7A3F ${character} ${lang}`);
  const res = await fetch("http://127.0.0.1:7861/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref, text, out, lang }),
    signal
  });
  const body = await res.text();
  appendLog(job.id, body);
  if (!res.ok) throw new Error(body || "IndexTTS \u5408\u6210\u5931\u8D25");
  if (!fs7.existsSync(out)) throw new Error("\u6CA1\u6709\u751F\u6210 wav");
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "succeeded",
    output: { files: ["speech.wav"], character, lang }
  }));
}
async function runCharacterPrepare(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const sources = job.input.sources;
  const rawDir = path9.join(batchDir, "raw");
  const vocalDir = path9.join(batchDir, "vocals");
  const insDir = path9.join(batchDir, "instrumental");
  for (const dir of [rawDir, vocalDir, insDir, path9.join(batchDir, "slices", "passed"), path9.join(batchDir, "slices", "rejected_pitch")]) {
    fs7.mkdirSync(dir, { recursive: true });
  }
  appendLog(job.id, `\u62BD\u97F3\u8F68 ${sources.length} \u4E2A\u6587\u4EF6`);
  for (const [index, source] of sources.entries()) {
    await throwIfAborted(signal);
    const base2 = `${String(index + 1).padStart(2, "0")}_${path9.parse(source).name}.wav`;
    const dest = path9.join(rawDir, base2);
    await runLogged(
      job.id,
      ffmpegExe(),
      ["-y", "-i", source, "-vn", "-ac", "1", "-ar", "44100", dest],
      { env: childEnvFor("uvr") },
      signal
    );
  }
  const model = String(job.input.uvr ?? "HP5_only_main_vocal");
  appendLog(job.id, `UVR ${model}`);
  await runLogged(
    job.id,
    PATHS.gptsovitsPython,
    [
      path9.join(PATHS.pythonDir, "uvr_separate.py"),
      "--input-dir",
      rawDir,
      "--vocal-dir",
      vocalDir,
      "--ins-dir",
      insDir,
      "--model",
      model,
      "--root",
      localAiRoot()
    ],
    { cwd: path9.join(PATHS.gptsovits, "tools", "uvr5"), env: childEnvFor("uvr") },
    signal
  );
  const manifestPath = path9.join(batchDir, "manifest.json");
  const build = readBuild(character);
  const f0Lo = job.input.f0Lo == null || job.input.f0Lo === "" ? "" : String(job.input.f0Lo);
  const f0Hi = job.input.f0Hi == null || job.input.f0Hi === "" ? "" : String(job.input.f0Hi);
  appendLog(job.id, `\u5207\u7247 f0=${f0Lo || "\u4E0D\u8FC7\u6EE4"}-${f0Hi || "\u4E0D\u8FC7\u6EE4"}`);
  await runLogged(
    job.id,
    PATHS.rvcPython,
    [
      path9.join(PATHS.pythonDir, "slice_vocals.py"),
      "--vocal-dir",
      vocalDir,
      "--out-dir",
      path9.join(batchDir, "slices"),
      "--manifest",
      manifestPath,
      "--train-raw",
      path9.join(voiceDir(character), "train_raw"),
      "--f0-lo",
      f0Lo,
      "--f0-hi",
      f0Hi,
      "--prefix",
      character
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const manifest = JSON.parse(fs7.readFileSync(manifestPath, "utf8"));
  appendLog(
    job.id,
    `\u5207\u7247\u5B8C\u6210 \u901A\u8FC7 ${manifest.passed.length}\uFF0C\u97F3\u9AD8\u4E0D\u7B26 ${manifest.rejectedPitch.length}\uFF0C\u5DF2\u6709\u5E72\u58F0 ${manifest.existingSec.toFixed(1)} \u79D2`
  );
  void build;
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "awaiting_review",
    phase: "review",
    output: { manifest }
  }));
}
async function runCharacterTrain(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const dataset = path9.join(voiceDir(character), "train_raw");
  appendLog(job.id, `\u5F00\u59CB\u8BAD\u7EC3 ${character}`);
  await runLogged(
    job.id,
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path9.join(PATHS.pythonDir, "train_character.ps1"),
      "-Name",
      character,
      "-Dataset",
      dataset,
      "-LocalRoot",
      localAiRoot()
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const weight = path9.join(PATHS.rvcWeights, `${character}.pth`);
  const index = path9.join(PATHS.rvcIndexes, `${character}.index`);
  if (!fs7.existsSync(weight)) throw new Error("\u8BAD\u7EC3\u7ED3\u675F\u4F46\u6CA1\u6709\u627E\u5230 pth");
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "succeeded",
    phase: "train",
    output: {
      ...current4.output ?? {},
      weight,
      index: fs7.existsSync(index) ? index : null
    }
  }));
}

// packages/core/src/queue.ts
init_services();
init_proc();
init_store();
var controllers = /* @__PURE__ */ new Map();
var timer = null;
var ticking = false;
var activeId = null;
function bootState() {
  const g = globalThis;
  return g;
}
function recoverInterruptedJobs() {
  for (const job of listJobs()) {
    if (job.status !== "running") continue;
    appendLog(job.id, "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD");
    void updateJob(job.id, (current4) => ({
      ...current4,
      status: "failed",
      error: "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD"
    }));
  }
}
function boot() {
  const state = bootState();
  if (state.__wsBooted) return;
  state.__wsBooted = true;
  ensureCharacterDefaults();
  recoverInterruptedJobs();
  timer = setInterval(() => {
    void tick();
  }, 1500);
  void tick();
}
async function tick() {
  if (ticking || activeId) return;
  ticking = true;
  try {
    if (activeId || listJobs().some((job) => job.status === "running")) return;
    const next = listJobs().filter((job) => job.status === "queued").sort((a, b) => a.createdAt < b.createdAt ? -1 : 1)[0];
    if (!next) {
      await releaseIdle();
      return;
    }
    activeId = next.id;
    void startJob(next);
  } finally {
    ticking = false;
  }
}
async function startJob(job) {
  const blocker = await gpuBlocker(needOf(job));
  if (blocker) {
    await updateJob(job.id, (current4) => ({
      ...current4,
      status: "queued",
      waitReason: blocker
    }));
    activeId = null;
    return;
  }
  const controller = new AbortController();
  controllers.set(job.id, controller);
  await updateJob(job.id, (current4) => ({
    ...current4,
    status: "running",
    waitReason: void 0,
    error: void 0
  }));
  try {
    if (job.type === "image") await runImage(job, controller.signal);
    else if (job.type === "model") await runModel(job, controller.signal);
    else if (job.type === "tts") await runTts(job, controller.signal);
    else if (job.phase === "train") await runCharacterTrain(job, controller.signal);
    else await runCharacterPrepare(job, controller.signal);
  } catch (err) {
    const cancelled = err instanceof Cancelled || controller.signal.aborted;
    const message = err instanceof Error ? err.message : String(err);
    appendLog(job.id, cancelled ? "\u5DF2\u53D6\u6D88" : message);
    await updateJob(job.id, (current4) => ({
      ...current4,
      status: cancelled ? "cancelled" : "failed",
      error: cancelled ? void 0 : message
    }));
  } finally {
    controllers.delete(job.id);
    activeId = null;
    void tick();
  }
}
function needOf(job) {
  if (job.type === "image" || job.type === "model") return "comfyui";
  if (job.type === "tts") return "indextts-worker";
  return "subprocess";
}
async function cancelJob(id) {
  boot();
  const job = readJob(id);
  if (!job) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
  if (job.status === "queued" || job.status === "awaiting_review") {
    await updateJob(id, (current4) => ({ ...current4, status: "cancelled", waitReason: void 0 }));
    return;
  }
  if (job.status !== "running") throw new Error("\u8FD9\u4E2A\u4F5C\u4E1A\u4E0D\u80FD\u53D6\u6D88");
  controllers.get(id)?.abort();
}
function queueReady() {
  boot();
}

// packages/plugin/src/host/index.ts
init_services();

// packages/core/src/create-job.ts
import fs8 from "fs";
import path10 from "path";
init_paths();
init_store();
function clean(text) {
  return text.replace(/\0/g, "").trim();
}
async function createJob(request) {
  const type = request.headers.get("content-type") ?? "";
  const job = type.includes("multipart/form-data") ? await createFromForm(await request.formData()) : createFromJson(await request.json());
  boot();
  return job;
}
function createFromJson(body) {
  const kind = String(body.type ?? "");
  if (kind === "image") return createImage(body);
  if (kind === "tts") return createTts(body);
  if (kind === "model") return createModelFromPath(body);
  if (kind === "character") {
    const listed = Array.isArray(body.sources) ? body.sources : Array.isArray(body.paths) ? body.paths : [];
    return createCharacter(body, listed.map((item) => String(item)));
  }
  throw new Error("\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B");
}
function createModelFromPath(body) {
  const image = String(body.image ?? body.imagePath ?? "");
  if (!image || !path10.isAbsolute(image) || !fs8.existsSync(image) || !fs8.statSync(image).isFile()) {
    throw new Error("\u627E\u4E0D\u5230\u56FE\u7247");
  }
  const faces = Number(body.faces ?? 16e3);
  if (!Number.isFinite(faces) || faces < 500 || faces > 2e4) throw new Error("\u9762\u6570\u9700\u5728 500 \u5230 20000 \u4E4B\u95F4");
  const id = newJobId();
  const inputDir = path10.join(jobWorkDir(id), "input");
  fs8.mkdirSync(inputDir, { recursive: true });
  const name2 = path10.basename(image).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path10.join(inputDir, name2);
  fs8.copyFileSync(image, dest);
  const job = base(
    "model",
    "\u5EFA\u6A21",
    {
      imagePath: dest,
      seed: body.seed == null ? "" : String(body.seed),
      faces
    },
    id
  );
  writeJob(job);
  return job;
}
async function createFromForm(form) {
  const kind = String(form.get("type") ?? "");
  if (kind === "model") return createModel(form);
  if (kind === "character") {
    const files = form.getAll("files").filter((item) => item instanceof File && item.size > 0);
    const saved = [];
    const id = newJobId();
    const inputDir = path10.join(jobWorkDir(id), "input");
    fs8.mkdirSync(inputDir, { recursive: true });
    for (const file of files) {
      const name2 = path10.basename(file.name).replace(/[\\/:*?"<>|]/g, "_");
      const dest = path10.join(inputDir, name2);
      fs8.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
      saved.push(dest);
    }
    const paths = String(form.get("paths") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return createCharacter(
      {
        character: form.get("character"),
        uvr: form.get("uvr"),
        f0Lo: form.get("f0Lo"),
        f0Hi: form.get("f0Hi")
      },
      [...saved, ...paths],
      id
    );
  }
  throw new Error("\u672A\u77E5\u4E0A\u4F20\u4F5C\u4E1A");
}
function createImage(body) {
  const positive = clean(String(body.positive ?? ""));
  if (!positive) throw new Error("\u8BF7\u586B\u5199\u6B63\u5411\u63D0\u793A\u8BCD");
  const width = Number(body.width ?? 896);
  const height = Number(body.height ?? 1152);
  if (width < 256 || width > 2048 || height < 256 || height > 2048) throw new Error("\u5BBD\u9AD8\u9700\u5728 256 \u5230 2048 \u4E4B\u95F4");
  const job = base("image", positive.slice(0, 32) || "\u6587\u751F\u56FE", {
    positive,
    negative: clean(String(body.negative ?? "")),
    seed: body.seed === "" || body.seed == null ? "" : Number(body.seed),
    width,
    height
  });
  writeJob(job);
  return job;
}
async function createModel(form) {
  const file = form.get("image");
  if (!(file instanceof File) || file.size <= 0) throw new Error("\u8BF7\u4E0A\u4F20\u56FE\u7247");
  const id = newJobId();
  const inputDir = path10.join(jobWorkDir(id), "input");
  fs8.mkdirSync(inputDir, { recursive: true });
  const name2 = path10.basename(file.name).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path10.join(inputDir, name2);
  fs8.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
  const faces = Number(form.get("faces") ?? 16e3);
  if (faces < 500 || faces > 2e4) throw new Error("\u9762\u6570\u9700\u5728 500 \u5230 20000 \u4E4B\u95F4");
  const job = base(
    "model",
    "\u5EFA\u6A21",
    {
      imagePath: dest,
      seed: String(form.get("seed") ?? ""),
      faces
    },
    id
  );
  writeJob(job);
  return job;
}
function createTts(body) {
  const character = String(body.character ?? "");
  assertCharacterName(character);
  const text = clean(String(body.text ?? ""));
  if (!text) throw new Error("\u8BF7\u586B\u5199\u6587\u7A3F");
  const ref = path10.join(voiceDir(character), "ref.wav");
  if (!fs8.existsSync(ref)) throw new Error("\u8FD9\u4E2A\u89D2\u8272\u8FD8\u6CA1\u6709 ref.wav");
  const lang = body.lang === "JA" ? "JA" : "ZH";
  const job = base("tts", `\u5FF5\u7A3F ${character}`, { character, text, lang });
  writeJob(job);
  return job;
}
function createCharacter(body, sources, presetId) {
  const character = String(body.character ?? "").trim();
  assertCharacterName(character);
  const existing = sources.filter((item) => {
    if (!fs8.existsSync(item) || !fs8.statSync(item).isFile()) throw new Error(`\u627E\u4E0D\u5230\u6587\u4EF6: ${item}`);
    return true;
  });
  if (!existing.length) throw new Error("\u8BF7\u63D0\u4F9B\u81F3\u5C11\u4E00\u6BB5\u89C6\u9891\u6216\u97F3\u9891");
  const uvr = body.uvr === "HP2_all_vocals" ? "HP2_all_vocals" : "HP5_only_main_vocal";
  const f0Lo = body.f0Lo === "" || body.f0Lo == null ? null : Number(body.f0Lo);
  const f0Hi = body.f0Hi === "" || body.f0Hi == null ? null : Number(body.f0Hi);
  if (f0Lo == null !== (f0Hi == null) || f0Lo != null && !Number.isFinite(f0Lo) || f0Hi != null && !Number.isFinite(f0Hi)) {
    throw new Error("\u97F3\u9AD8\u4E0A\u4E0B\u9650\u9700\u8981\u540C\u65F6\u586B\u5199\uFF0C\u6216\u540C\u65F6\u7559\u7A7A");
  }
  const id = presetId ?? newJobId();
  const batchDir = path10.join(voiceDir(character), "_work", id);
  ensureCharacterDir(character, { f0Lo, f0Hi, lang: "ZH" });
  fs8.mkdirSync(batchDir, { recursive: true });
  const job = base("character", `\u6784\u5EFA ${character}`, { character, uvr, f0Lo, f0Hi, batchDir, sources: existing }, id);
  job.phase = "prepare";
  writeJob(job);
  return job;
}
function base(type, title, input, id = newJobId()) {
  fs8.mkdirSync(jobWorkDir(id), { recursive: true });
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return { id, type, title, status: "queued", createdAt: now, updatedAt: now, input };
}

// packages/core/src/media-http.ts
import fs9 from "node:fs";
import path11 from "node:path";
var CONTENT_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".glb": "model/gltf-binary"
};
function json(body, status) {
  return Response.json(body, { status });
}
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
function jobMediaGet(request) {
  const url2 = new URL(request.url);
  const job = url2.searchParams.get("job") ?? "";
  const kind = url2.searchParams.get("kind") ?? "";
  const name2 = url2.searchParams.get("name") ?? "";
  if (!job || !kind || !name2) return json({ error: "\u7F3A\u5C11 job\u3001kind \u6216 name" }, 400);
  let file;
  try {
    file = mediaFile(job, kind, name2);
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
  if (!fs9.existsSync(file) || !fs9.statSync(file).isFile()) return json({ error: "\u6587\u4EF6\u4E0D\u5B58\u5728" }, 404);
  const data = fs9.readFileSync(file);
  const type = CONTENT_TYPES[path11.extname(file).toLowerCase()] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store"
    }
  });
}

// packages/plugin/src/host/index.ts
init_store();

// packages/core/src/voices-http.ts
function voicesGet() {
  return Response.json({ voices: listVoices() });
}

// packages/plugin/src/host/actions.ts
init_services();
init_store();
function isServiceId(id) {
  return SERVICES.some((item) => item.id === id);
}
async function runServiceAction(id, action) {
  if (!isServiceId(id)) {
    return { status: 404, body: { ok: false, error: `\u672A\u77E5\u670D\u52A1 ${id}` } };
  }
  try {
    if (action === "stop") {
      await stopService(id);
      return { status: 200, body: { ok: true, services: await serviceViews() } };
    }
    if (action === "open") {
      const url2 = await openService(id);
      return { status: 200, body: { ok: true, url: url2, services: await serviceViews() } };
    }
    await startService(id);
    return { status: 200, body: { ok: true, services: await serviceViews() } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
var JSON_JOB_TYPES = /* @__PURE__ */ new Set(["image", "tts", "character", "model"]);
async function submitJob(body) {
  const kind = String(body.type ?? "");
  if (!JSON_JOB_TYPES.has(kind)) {
    return { status: 400, body: { ok: false, error: "\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B" } };
  }
  try {
    const job = await createJob(
      new Request("http://127.0.0.1/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      })
    );
    return { status: 200, body: { ok: true, job } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function cancelJobAction(id) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    await cancelJob(id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function continueJobAction(id, body) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    queueReady();
    const result = await continueCharacter(id, body);
    return { status: 200, body: { ok: true, ...result } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
function jobStatus(id) {
  const job = readJob(id);
  if (!job) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  return { status: 200, body: { ok: true, job, log: readLogTail(id, 40) } };
}

// packages/plugin/src/host/body.ts
async function nodeRequest(req) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  let text = "";
  if (typeof req.body === "string") text = req.body;
  else if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    text = JSON.stringify(req.body);
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString("utf8");
  }
  return new Request(new URL(req.url ?? "/", "http://127.0.0.1").href, {
    method: String(req.method ?? "GET"),
    headers,
    body: text || void 0
  });
}
async function rawRequest(req) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  let body;
  if (Buffer.isBuffer(req.body)) body = req.body;
  else if (typeof req.body === "string") body = Buffer.from(req.body);
  else if (req.body && typeof req.body === "object") {
    body = Buffer.from(JSON.stringify(req.body));
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (chunks.length) body = Buffer.concat(chunks);
  }
  return new Request(new URL(req.url ?? "/", "http://127.0.0.1").href, {
    method: String(req.method ?? "GET"),
    headers,
    body: body && body.length ? body : void 0
  });
}

// packages/core/src/comic/loras-http.ts
init_loras();
function lorasGet() {
  const items = listLoras().map((item) => ({
    name: item.name,
    label: item.label,
    kind: item.kind,
    trigger: item.trigger,
    baseModels: item.baseModels,
    strengthHint: item.strengthHint,
    note: item.note,
    present: item.present,
    catalogued: item.catalogued,
    usedBy: item.usedBy
  }));
  return Response.json({ items });
}

// packages/core/src/comic/models-http.ts
init_models();
init_paths2();
init_spec();
import fs14 from "node:fs";
function modelsPayload() {
  return {
    current: currentDefaultModelVersion(),
    items: listModelManifests().map((item) => ({ ...item, files: modelFiles(item) })),
    issues: checkModels()
  };
}
function modelsGet() {
  return Response.json(modelsPayload());
}
async function modelsPost(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" }, { status: 400 });
  }
  const record = body && typeof body === "object" ? body : {};
  if (record.action !== "use" || typeof record.id !== "string" || !record.id) {
    return Response.json({ ok: false, error: "\u9700\u8981 { action: 'use', id }" }, { status: 400 });
  }
  try {
    readModelManifest(record.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, error: message }, { status: 404 });
  }
  const raw = JSON.parse(fs14.readFileSync(COMIC_PATHS.promptLib, "utf8"));
  const note = typeof raw.model?._note === "string" ? raw.model._note : void 0;
  raw.model = note ? { version: record.id, _note: note } : { version: record.id };
  writePromptLib(raw);
  return Response.json(modelsPayload());
}

// packages/core/src/comic/http.ts
init_comfy();
init_services();
import fs27 from "node:fs";
import path25 from "node:path";

// packages/core/src/comic/detail.ts
init_compile();
init_comfy();
init_jobs();
init_paths2();
init_render();
init_spec();
init_takes();
init_validate();
init_views();
import fs25 from "node:fs";
import path23 from "node:path";
var THUMB_W = 420;
async function buildComicDetail(project, run2, assetBase = "/api/comic") {
  assetBase = assetBase.replace(/\/+$/, "");
  const view = resolveView(project, run2);
  const dir = view.dir;
  const specPath = view.specPath;
  const { spec } = loadSpec(specPath);
  const layout = loadLayout(specPath);
  const fixes = loadFixes(specPath);
  const lib = loadPromptLib();
  const report = validate({ specPath });
  const runQuery = view.run ? `&run=${encodeURIComponent(view.run)}` : "";
  const asset = (rel, mtimeMs, variants = "") => `${assetBase}/${encodeURIComponent(project)}/assets?name=${encodeURIComponent(rel)}&v=${Math.round(mtimeMs)}${runQuery}${variants}`;
  const statOf = (file) => fs25.existsSync(file) ? fs25.statSync(file) : null;
  const panels = spec.panels.map((panel) => {
    const file = panelFile(specPath, panel.id);
    const stat = statOf(file);
    const gen = resolveGeneration(lib, spec, panel);
    return {
      id: panel.id,
      title: panel.title ?? "",
      scene: panel.scene,
      unfilled: Boolean(panel.unfilled),
      /*
       * 只回「这一格自己的种子」，不回继承来的全篇种子。
       * 回了继承值，界面就会把它当成「本格已有独立种子」显示出来，
       * 按保存时又会写死进 spec —— 继承关系就丢了。
       * 真正生效的种子在 compiled 里给。
       */
      seed: panel.seed ?? null,
      dialogue: panel.dialogue ?? [],
      persona: panel.persona ?? "",
      negative: panel.negative ?? "",
      /*
       * 生成方式：只回「这一格自己的覆盖」，继承来的值放在 resolved* 里。
       * 与上面的 seed 同一个理由 —— 回了继承值，界面会当成本格已有设置，
       * 保存时写死进 spec，「留空 = 继承」的语义就丢了。
       */
      mode: panel.mode ?? null,
      reference_panel: panel.reference_panel ?? "",
      denoise: panel.denoise ?? null,
      resolvedMode: gen.mode,
      resolvedDenoise: gen.denoise,
      generated: Boolean(stat),
      bytes: stat?.size ?? 0,
      mtime: stat ? stat.mtime.toISOString() : null,
      /* 数值型 mtime：界面要拿它跟成品页比「谁更新」，
         用来判断重跑分格后成品页是不是已经过期。字符串不便于比较大小。 */
      mtimeMs: stat ? stat.mtimeMs : null,
      image: stat ? asset(`panels/${panel.id}.png`, stat.mtimeMs) : null,
      thumb: stat ? asset(`panels/${panel.id}.png`, stat.mtimeMs, `&w=${THUMB_W}`) : null,
      fixed: fixes[panel.id] ?? null,
      /*
       * 历史版本（重跑前的旧图）。走同一个 assets 接口取图，
       * 相对路径就在项目目录内，assets 已有 resolve+startsWith 复核。
       */
      takes: listTakes(specPath, panel.id).map((t) => ({
        id: t.id,
        seed: t.seed,
        at: t.at,
        bytes: t.bytes,
        full: asset(`panels/.takes/${panel.id}/${t.id}`, 0),
        thumb: asset(`panels/.takes/${panel.id}/${t.id}`, 0, `&w=${THUMB_W}`)
      }))
    };
  });
  let compiled = [];
  try {
    compiled = compileAll(lib, spec, fixes).map(({ panel, compiled: c }) => ({
      id: panel.id,
      persona: c.persona,
      personaSource: c.personaSource,
      loras: c.loras ?? [],
      scene: c.scene,
      style: c.style,
      positive: c.positive,
      negative: c.negative,
      seed: c.seed
    }));
  } catch {
    compiled = [];
  }
  const pages = spec.pages.map((page) => {
    const rel = `pages/page_${String(page.page).padStart(2, "0")}.png`;
    const stat = statOf(path23.join(dir, rel));
    return {
      page: page.page,
      caption: page.caption ?? "",
      panels: page.panels,
      image: stat ? asset(rel, stat.mtimeMs) : null,
      thumb: stat ? asset(rel, stat.mtimeMs, `&w=${THUMB_W}`) : null,
      mtime: stat ? stat.mtime.toISOString() : null,
      mtimeMs: stat ? stat.mtimeMs : null
    };
  });
  const contactRel = "contact_sheet.png";
  const contactStat = statOf(path23.join(dir, contactRel));
  const alive = await comfyAlive();
  const stale = pagesStale(specPath);
  const baseDir = resolveView(project, null).dir;
  const coverFor = (runId, panelIds2) => {
    try {
      const runDir = path23.join(baseDir, "runs", runId);
      for (const pid of panelIds2) {
        const file = path23.join(runDir, "panels", `${pid}.png`);
        if (!fs25.existsSync(file)) continue;
        const st = fs25.statSync(file);
        const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}&run=${encodeURIComponent(runId)}`;
        return {
          image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
          thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`
        };
      }
    } catch {
    }
    return null;
  };
  const panelIds = spec.panels.map((p) => p.id);
  const allRuns = listRuns(project);
  const matrix = [];
  const collect = (runId, root) => {
    for (const pid of panelIds) {
      const file = path23.join(root, "panels", `${pid}.png`);
      if (!fs25.existsSync(file)) continue;
      const st = fs25.statSync(file);
      const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}` + (runId ? `&run=${encodeURIComponent(runId)}` : "");
      matrix.push({
        panelId: pid,
        runId,
        image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
        thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`,
        mtimeMs: st.mtimeMs
      });
    }
  };
  collect("", baseDir);
  for (const r of allRuns) collect(r.id, path23.join(baseDir, "runs", r.id));
  const baseCover = (() => {
    for (const pid of panelIds) {
      const file = path23.join(baseDir, "panels", `${pid}.png`);
      if (!fs25.existsSync(file)) continue;
      const st = fs25.statSync(file);
      const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}`;
      return {
        image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
        thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`
      };
    }
    return null;
  })();
  const runs = allRuns.map((r) => ({
    ...r,
    cover: coverFor(r.id, panelIds)
  }));
  const baseSpec = JSON.parse(fs25.readFileSync(path23.join(baseDir, "comic.json"), "utf8"));
  const base2 = {
    ...countSpecDir(baseDir, baseSpec, ""),
    cover: baseCover
  };
  return {
    project,
    /** 当前视图：run=null 表示基准项目 */
    view: { project, run: view.run, label: view.label, dir },
    /** 这个项目的所有变体（含基准之外的组），供界面做切换 */
    runs,
    /** 基准项目的真实计数与封面（不随 ?run= 变化） */
    base: base2,
    /** 跨组矩阵：每格在每组里的图（只含有图的）。界面用来做「行=格、列=组」的视图。 */
    matrix,
    /** 基准确认用的封面（基准不在 runs 里，单独给） */
    baseCover,
    dir,
    spec,
    layout,
    fixes,
    validation: report,
    compiled,
    options: {
      characters: Object.keys(lib.character),
      styles: Object.keys(lib.style),
      /*
       * 风格串原文表。界面需要它才能在**保存之前**把「当前风格串」显示对 ——
       * 只给键名的话，界面只能去读服务端编译结果，而那是按已保存的
       * style_tag 算的，于是改下拉框时那个串不动，看起来像坏了。
       */
      styleStrings: lib.style,
      negatives: Object.keys(lib.negative),
      canvas: lib.canvas,
      sampling: lib.sampling,
      /** 人设提示词的默认原文：界面在 spec 未覆盖时把它显示在输入框里 */
      persona: {
        positive: lib._persona?.positive ?? "",
        negative: lib._persona?.negative ?? "",
        source: lib._persona?._source ?? ""
      },
      /**
       * LoRA：available = 库里声明「有哪些可选」；active = 当前实际生效的那组。
       * 界面照 available 列勾选项，并用 active 回显强度。
       */
      lora: {
        available: lib.lora?.available ?? [],
        // 本项目生效的那组（界面勾选后存进 comic.json）
        active: spec.loras ?? lib.model.lora ?? []
      }
    },
    panels,
    pages,
    /**
     * 成品页是否过期，以及是不是「因为改了 comic.json（对白框/标题/分页）」。
     * 界面用它决定提示语，别再自己比 mtime —— 两处判据必然分叉。
     */
    pagesStale: stale.stale,
    pagesStaleReason: stale.reason,
    pagesStaleKind: stale.stale ? stale.panelsAt !== null && stale.pagesAt !== null && stale.panelsAt > stale.pagesAt + 1e3 ? "panels" : "spec" : null,
    contactSheet: contactStat ? asset(contactRel, contactStat.mtimeMs) : null,
    contactSheetThumb: contactStat ? asset(contactRel, contactStat.mtimeMs, `&w=760`) : null,
    env: { comfyOnline: alive },
    runningJob: runningJob()
  };
}

// packages/core/src/comic/http.ts
init_drift();
init_jobs();
init_paths2();
init_project();
init_render();
init_spec();
init_takes();
init_validate();
init_views();

// packages/core/src/comic/thumb.ts
init_python();
import fs26 from "node:fs";
import path24 from "node:path";
import { spawnSync as spawnSync3 } from "node:child_process";
var THUMB_DIR = ".thumbs";
function ensureThumbnail(source, width) {
  const stat = fs26.statSync(source);
  const dir = path24.join(path24.dirname(source), "..", THUMB_DIR);
  fs26.mkdirSync(dir, { recursive: true });
  const base2 = path24.basename(source, path24.extname(source));
  const key = `${base2}-w${width}-${Math.round(stat.mtimeMs)}`;
  const dest = path24.join(dir, `${key}.png`);
  if (fs26.existsSync(dest)) {
    return { file: dest, width, height: 0 };
  }
  const python = resolvePython();
  const code = [
    "import sys",
    "from PIL import Image",
    "src, dst, w = sys.argv[1], sys.argv[2], int(sys.argv[3])",
    "im = Image.open(src).convert('RGB')",
    "h = max(1, round(im.height * w / im.width))",
    "im.resize((w, h), Image.LANCZOS).save(dst, optimize=True)",
    "print(im.width, im.height)"
  ].join("\n");
  const res = spawnSync3(python, ["-c", code, source, dest, String(width)], {
    encoding: "utf8",
    timeout: 6e4,
    windowsHide: true,
    env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" }
  });
  if (res.status !== 0 || !fs26.existsSync(dest)) {
    throw new Error(`\u751F\u6210\u7F29\u7565\u56FE\u5931\u8D25: ${res.stderr?.trim() || res.error?.message || "\u672A\u77E5\u9519\u8BEF"}`);
  }
  return { file: dest, width, height: 0 };
}

// packages/core/src/comic/http.ts
var ASSET_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};
function fail(error, status = 400) {
  const message = error instanceof Error ? error.message : String(error);
  return Response.json({ error: message }, { status });
}
async function comicCollectionGet() {
  try {
    const lib = loadPromptLib();
    return Response.json({
      projects: listProjects(),
      options: {
        characters: Object.keys(lib.character),
        styles: Object.keys(lib.style),
        styleStrings: lib.style,
        negatives: Object.keys(lib.negative),
        canvas: lib.canvas
      }
    });
  } catch (error) {
    return fail(error, 500);
  }
}
async function comicCollectionPost(request) {
  try {
    const body = await request.json();
    if (String(body.action ?? "") !== "create") return Response.json({ error: "\u672A\u77E5\u64CD\u4F5C" }, { status: 400 });
    const project = createProject({
      name: String(body.name ?? ""),
      title: body.title == null ? void 0 : String(body.title),
      characterTag: String(body.characterTag ?? ""),
      styleTag: String(body.styleTag ?? ""),
      negativeTag: String(body.negativeTag ?? "panel"),
      panelCount: Number(body.panelCount ?? 8),
      seed: body.seed == null || body.seed === "" ? void 0 : Number(body.seed)
    });
    return Response.json({ project, projects: listProjects() });
  } catch (error) {
    return fail(error);
  }
}
async function comicProjectDelete(name2) {
  try {
    deleteProject(decodeURIComponent(name2));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
async function comicProjectHead(name2) {
  try {
    const dir = assertProjectDir(decodeURIComponent(name2));
    return new Response(null, { status: fs27.existsSync(path25.join(dir, "comic.json")) ? 200 : 404 });
  } catch {
    return new Response(null, { status: 404 });
  }
}
async function comicProjectPut(request, name2) {
  try {
    const url2 = new URL(request.url);
    const view = resolveView(decodeURIComponent(name2), url2.searchParams.get("run"));
    const clearFix = url2.searchParams.get("clearFix");
    if (clearFix) {
      const { loadFixes: loadFixes2, saveFixes: saveFixes2 } = await Promise.resolve().then(() => (init_spec(), spec_exports));
      const fixes = loadFixes2(view.specPath);
      if (fixes[clearFix]) {
        delete fixes[clearFix];
        saveFixes2(view.specPath, fixes);
      }
      return Response.json({ ok: true, cleared: clearFix, file: view.specPath });
    }
    const body = await request.json();
    if (body.action === "promoteTake" || body.action === "removeTake") {
      const panelId = String(body.panelId ?? "");
      const takeId = String(body.takeId ?? "");
      if (!panelId) return Response.json({ error: "\u7F3A\u5C11 panelId" }, { status: 400 });
      const known = new Set(loadSpec(view.specPath).spec.panels.map((panel) => panel.id));
      if (!known.has(panelId)) return Response.json({ error: `\u6CA1\u6709\u8FD9\u4E00\u683C: ${panelId}` }, { status: 400 });
      if (body.action === "promoteTake") {
        const file = promoteTake(view.specPath, panelId, takeId);
        return Response.json({ ok: true, adopted: takeId, panelId, file });
      }
      removeTake(view.specPath, panelId, takeId);
      return Response.json({ ok: true, removed: takeId, panelId });
    }
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "\u7F3A\u5C11 spec.panels" }, { status: 400 });
    }
    saveSpec(view.dir, body.spec);
    return Response.json({ ok: true, file: view.specPath, savedAt: (/* @__PURE__ */ new Date()).toISOString() });
  } catch (error) {
    return fail(error);
  }
}
async function comicDetailGet(request, name2, assetBase = "/api/comic") {
  try {
    const project = decodeURIComponent(name2);
    const run2 = new URL(request.url).searchParams.get("run");
    return Response.json(await buildComicDetail(project, run2, assetBase));
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicPreviewPost(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    const run2 = new URL(request.url).searchParams.get("run");
    const view = resolveView(project, run2);
    const body = await request.json();
    const panelId = String(body.panelId ?? "");
    const { spec } = loadSpec(view.specPath);
    if (!panelId || !spec.panels.some((panel) => panel.id === panelId)) {
      return Response.json({ error: `\u6CA1\u6709\u8FD9\u4E00\u683C: ${panelId}` }, { status: 400 });
    }
    const result = await previewPanel({
      project,
      run: view.run,
      panelId,
      dialogue: sanitizeDialogue(body.dialogue)
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
async function comicExportGet(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    const params = new URL(request.url).searchParams;
    const view = resolveView(project, params.get("run"));
    const result = exportZip({
      project,
      run: view.run,
      includePanels: params.get("panels") === "1",
      includeSpec: params.get("spec") === "1"
    });
    const data = fs27.readFileSync(result.file);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Length": String(data.length),
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="${result.downloadName}"`,
        "X-Export-Pages": String(result.pages),
        "X-Export-Bytes": String(result.bytes),
        "X-Export-Recomposed": result.recomposed ? "1" : "0"
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("\u8FD8\u6CA1\u6709\u6210\u54C1\u9875") ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}
async function comicExportHead(request, name2) {
  try {
    const run2 = new URL(request.url).searchParams.get("run");
    const view = resolveView(decodeURIComponent(name2), run2);
    const exportsDir = path25.join(view.dir, "exports");
    const files = fs27.existsSync(exportsDir) ? fs27.readdirSync(exportsDir).filter((file) => file.endsWith(".zip")) : [];
    return new Response(null, { status: 200, headers: { "X-Export-Count": String(files.length) } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
async function comicAssetsGet(request, name2) {
  try {
    const params = new URL(request.url).searchParams;
    const view = resolveView(decodeURIComponent(name2), params.get("run"));
    const rel = params.get("name") ?? "";
    const ext = path25.extname(rel).toLowerCase();
    if (!ASSET_TYPES[ext]) return new Response("\u4E0D\u652F\u6301\u7684\u56FE\u7247\u7C7B\u578B", { status: 400 });
    const abs = path25.resolve(view.dir, rel);
    const root = path25.resolve(view.dir);
    if (abs !== root && !abs.startsWith(root + path25.sep)) return new Response("\u8DEF\u5F84\u8D8A\u754C", { status: 400 });
    if (!fs27.existsSync(abs) || !fs27.statSync(abs).isFile()) return new Response("\u627E\u4E0D\u5230\u56FE\u7247", { status: 404 });
    let served = abs;
    const want = Number(params.get("w") ?? 0);
    if (Number.isFinite(want) && want >= 64 && want <= 1024) {
      try {
        served = ensureThumbnail(abs, Math.round(want)).file;
      } catch {
        served = abs;
      }
    }
    const data = fs27.readFileSync(served);
    const stat = fs27.statSync(served);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(data.length),
        "Cache-Control": "no-cache",
        ETag: `"${stat.mtimeMs.toString(36)}-${data.length.toString(36)}"`
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(message, { status: 400 });
  }
}
async function comicRunsGet(name2) {
  try {
    const project = decodeURIComponent(name2);
    assertProjectDir(project);
    return Response.json({ runs: listRuns(project) });
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicRunsPost(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    assertProjectDir(project);
    const body = await request.json();
    const styles = Array.isArray(body.styles) ? body.styles.map((item) => String(item)).filter(Boolean) : [];
    const runs = createRuns({
      project,
      styles,
      copyScenes: body.copyScenes === void 0 ? true : Boolean(body.copyScenes),
      reshuffleSeed: Boolean(body.reshuffleSeed),
      titlePrefix: body.titlePrefix == null ? void 0 : String(body.titlePrefix)
    });
    return Response.json({ runs, all: listRuns(project) });
  } catch (error) {
    return fail(error);
  }
}
async function comicRunGet(name2, run2) {
  try {
    const view = resolveView(decodeURIComponent(name2), decodeURIComponent(run2));
    const layout = JSON.parse(fs27.readFileSync(path25.join(view.dir, "layout.json"), "utf8"));
    return Response.json({ run: view.run, dir: view.dir, layout });
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicRunPut(request, name2, run2) {
  try {
    const view = resolveView(decodeURIComponent(name2), decodeURIComponent(run2));
    const body = await request.json();
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "\u7F3A\u5C11 spec.panels" }, { status: 400 });
    }
    saveSpec(view.dir, body.spec);
    return Response.json({ ok: true, file: view.specPath, savedAt: (/* @__PURE__ */ new Date()).toISOString() });
  } catch (error) {
    return fail(error);
  }
}
async function comicRunDelete(name2, run2) {
  try {
    deleteRun(decodeURIComponent(name2), decodeURIComponent(run2));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
async function comicJobsGet(request) {
  const project = new URL(request.url).searchParams.get("project");
  const jobs = listJobs2().filter((job) => !project || job.project === project);
  return Response.json({ jobs });
}
var ASYNC_ACTIONS = ["generate", "compose", "contact"];
async function comicJobsPost(request) {
  try {
    const body = await request.json();
    const project = String(body.project ?? "");
    const action = String(body.action ?? "");
    const view = resolveView(project, body.run == null || body.run === "" ? null : String(body.run));
    if (action === "validate") return Response.json({ sync: true, validation: validate({ specPath: view.specPath }) });
    if (action === "drift") {
      const minPct = body.minPct == null ? 5 : Number(body.minPct);
      return Response.json({ sync: true, drift: drift(view.specPath, { minPct }) });
    }
    if (!ASYNC_ACTIONS.includes(action)) return Response.json({ error: `\u672A\u77E5\u52A8\u4F5C: ${action}` }, { status: 400 });
    if (action === "generate") {
      const report = validate({ specPath: view.specPath });
      if (!report.ok) {
        return Response.json(
          { error: `\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u5148\u4FEE\u597D\u518D\u51FA\u56FE\uFF1A
${report.errors.join("\n")}`, validation: report },
          { status: 400 }
        );
      }
      if (!await comfyAlive()) await ensureService("comfyui");
    }
    const { spec } = loadSpec(view.specPath);
    const only = Array.isArray(body.only) ? body.only.map((item) => String(item)).filter((id) => spec.panels.some((panel) => panel.id === id)) : [];
    const { job } = startJob2({
      project: view.run ? `${project} / ${view.run}` : project,
      specPath: view.specPath,
      action,
      only,
      force: Boolean(body.force),
      reshuffleSeed: Boolean(body.reshuffleSeed)
    });
    return Response.json({ job });
  } catch (error) {
    if (error instanceof GpuBusyError) {
      const failure = failureOf(error);
      return Response.json(failure.body, { status: failure.status });
    }
    const status = error instanceof BusyError ? 409 : 400;
    return fail(error, status);
  }
}
function comicJobGet(id) {
  const job = getJob(id);
  if (!job) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  return Response.json({ job });
}
function comicJobDelete(id) {
  const ok = cancelJob2(id);
  const job = getJob(id);
  if (!job) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  return Response.json({ ok, job });
}
function comicJobStream(request, id) {
  const initial = getJob(id);
  if (!initial) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      let finished = false;
      let timer2 = null;
      let lastSignature = "";
      const stopTimer = () => {
        if (timer2) clearInterval(timer2);
        timer2 = null;
      };
      const enqueue = (chunk) => {
        if (finished) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          finished = true;
          stopTimer();
          return false;
        }
      };
      const send4 = (event, data) => enqueue(`event: ${event}
data: ${JSON.stringify(data)}

`);
      const close = () => {
        try {
          controller.close();
        } catch {
        }
      };
      const finish2 = (job) => {
        if (finished) return;
        stopTimer();
        send4("end", { job });
        setTimeout(() => {
          finished = true;
          close();
        }, 0);
      };
      const tick2 = () => {
        const job = getJob(id);
        if (!job) {
          finish2({ ...initial, status: "failed", error: "\u4F5C\u4E1A\u8BB0\u5F55\u5DF2\u88AB\u56DE\u6536" });
          return;
        }
        const signature = `${job.status}|${job.events.length}|${job.progress.done}/${job.progress.total}`;
        if (signature !== lastSignature) {
          lastSignature = signature;
          if (!send4("job", job)) return;
        }
        if (job.status !== "running") finish2(job);
      };
      timer2 = setInterval(tick2, 1e3);
      tick2();
      request.signal.addEventListener("abort", () => {
        if (finished) return;
        finished = true;
        stopTimer();
        close();
      });
    }
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    }
  });
}
var ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
var EXT_OK = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg", ".webp"]);
var MAX_BYTES = 32 * 1024 * 1024;
function deriveId(filename) {
  const stem = path25.basename(filename, path25.extname(filename));
  const cleaned = stem.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
  return cleaned || `ref_${Date.now().toString(36)}`;
}
async function comicReferencePost(request, name2) {
  try {
    const view = resolveView(decodeURIComponent(name2), null);
    const { spec } = loadSpec(view.specPath);
    const ctype = request.headers.get("content-type") ?? "";
    let bytes;
    let ext;
    let rawName = "";
    let idWanted = "";
    let label = "";
    if (ctype.includes("multipart/form-data")) {
      let form;
      try {
        form = await request.formData();
      } catch {
        return Response.json({ error: "\u8868\u5355\u89E3\u6790\u5931\u8D25" }, { status: 400 });
      }
      const file = form.get("image");
      if (!(file instanceof File)) return Response.json({ error: "\u7F3A\u5C11 image \u6587\u4EF6" }, { status: 400 });
      if (file.size === 0) return Response.json({ error: "\u6587\u4EF6\u662F\u7A7A\u7684" }, { status: 400 });
      if (file.size > MAX_BYTES) {
        return Response.json(
          { error: `\u6587\u4EF6 ${(file.size / 1024 / 1024).toFixed(1)} MB \u8D85\u8FC7 ${MAX_BYTES / 1024 / 1024} MB \u4E0A\u9650` },
          { status: 400 }
        );
      }
      rawName = file.name || "upload";
      ext = path25.extname(rawName).toLowerCase();
      if (!ext) {
        const mime = file.type;
        ext = mime === "image/jpeg" ? ".jpg" : mime === "image/webp" ? ".webp" : ".png";
      }
      idWanted = String(form.get("id") ?? "").trim();
      label = String(form.get("label") ?? "").trim();
      bytes = Buffer.from(await file.arrayBuffer());
    } else {
      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "\u8BF7\u6C42\u4F53\u65E2\u4E0D\u662F multipart \u4E5F\u4E0D\u662F\u5408\u6CD5 JSON" }, { status: 400 });
      }
      const src = String(body.path ?? "").trim();
      if (!src) return Response.json({ error: "\u7F3A\u5C11 path\uFF08\u672C\u673A\u56FE\u7247\u8DEF\u5F84\uFF09" }, { status: 400 });
      if (!fs27.existsSync(src) || !fs27.statSync(src).isFile()) {
        return Response.json({ error: `\u627E\u4E0D\u5230\u8FD9\u4E2A\u6587\u4EF6\uFF1A${src}` }, { status: 400 });
      }
      ext = path25.extname(src).toLowerCase();
      rawName = path25.basename(src);
      idWanted = String(body.id ?? "").trim();
      label = String(body.label ?? "").trim();
      bytes = fs27.readFileSync(src);
    }
    if (!EXT_OK.has(ext)) {
      return Response.json({ error: `\u4E0D\u652F\u6301\u7684\u683C\u5F0F ${ext || "\uFF08\u672A\u77E5\uFF09"}\uFF0C\u53EA\u63A5\u53D7 ${[...EXT_OK].join(" / ")}` }, { status: 400 });
    }
    const head8 = bytes.subarray(0, 8);
    const isPng = head8.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.length > 33 && bytes.subarray(12, 16).toString("ascii") === "IHDR";
    const isJpg = bytes[0] === 255 && bytes[1] === 216 && bytes.length > 128 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217;
    const isWebp = bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP" && bytes.length > 30;
    if (!isPng && !isJpg && !isWebp) {
      return Response.json(
        { error: "\u8FD9\u4E2A\u6587\u4EF6\u7684\u5185\u5BB9\u4E0D\u50CF\u662F\u5B8C\u6574\u7684 PNG / JPEG / WebP\uFF08\u53EF\u80FD\u662F\u622A\u65AD\u7684\u3001\u6216\u6269\u5C55\u540D\u4E0D\u5BF9\uFF09" },
        { status: 400 }
      );
    }
    const id = idWanted || deriveId(rawName);
    if (!ID_RE.test(id)) {
      return Response.json({ error: `\u5F15\u7528\u540D "${id}" \u4E0D\u5408\u6CD5\uFF0C\u53EA\u80FD\u7528\u5B57\u6BCD\u6570\u5B57\u4E0B\u5212\u7EBF\u77ED\u6A2A\uFF08\u226432 \u5B57\uFF09` }, { status: 400 });
    }
    if ((spec.references ?? []).some((item) => item.id === id)) {
      return Response.json({ error: `\u5F15\u7528\u540D "${id}" \u5DF2\u5B58\u5728\uFF0C\u6362\u4E00\u4E2A\u6216\u5148\u5220\u6389` }, { status: 409 });
    }
    const dir = path25.join(specDir(view.specPath), "references");
    fs27.mkdirSync(dir, { recursive: true });
    const rel = `references/${id}${ext}`;
    const dest = path25.join(specDir(view.specPath), rel);
    fs27.writeFileSync(dest, bytes);
    let staged = false;
    let stageError = "";
    try {
      await comfyUploadImage2(dest);
      staged = true;
    } catch (error) {
      stageError = error instanceof Error ? error.message : String(error);
    }
    try {
      saveSpec(view.dir, {
        ...spec,
        references: [...spec.references ?? [], { id, file: rel, label: label || id }]
      });
    } catch (error) {
      fs27.rmSync(dest, { force: true });
      throw error;
    }
    return Response.json({
      reference: { id, file: rel, label: label || id },
      staged,
      stageError,
      bytes: bytes.length,
      references: loadSpec(view.specPath).spec.references ?? []
    });
  } catch (error) {
    return fail(error);
  }
}
async function comicReferenceDelete(request, name2) {
  try {
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const view = resolveView(decodeURIComponent(name2), null);
    const { spec } = loadSpec(view.specPath);
    const hit = (spec.references ?? []).find((item) => item.id === id);
    if (!hit) return Response.json({ error: `\u6CA1\u6709\u767B\u8BB0\u8FC7 "${id}"` }, { status: 404 });
    const file = path25.join(specDir(view.specPath), hit.file);
    if (fs27.existsSync(file)) fs27.rmSync(file, { force: true });
    const next = { ...spec, references: (spec.references ?? []).filter((item) => item.id !== id) };
    saveSpec(view.dir, next);
    return Response.json({ removed: id, references: next.references });
  } catch (error) {
    return fail(error);
  }
}
var DIALOGUE_KEYS = ["kind", "at", "size", "tail", "tail_from", "tail_width", "no_tail", "no_fill", "text", "zh", "lead"];
var KINDS = /* @__PURE__ */ new Set(["speech", "thought", "narration"]);
function pair(value) {
  if (!Array.isArray(value) || value.length !== 2) return void 0;
  const out = value.map(Number);
  if (!out.every((item) => Number.isFinite(item))) return void 0;
  return [Math.min(1, Math.max(0, out[0])), Math.min(1, Math.max(0, out[1]))];
}
function sanitizeDialogue(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 12).map((raw) => {
    const src = raw ?? {};
    const out = {};
    for (const key of DIALOGUE_KEYS) {
      if (!(key in src)) continue;
      const value = src[key];
      if (key === "text" || key === "zh") out[key] = String(value ?? "").slice(0, 500);
      else if (key === "at" || key === "size" || key === "tail" || key === "tail_from") {
        const point = pair(value);
        if (point) out[key] = point;
      } else if (key === "no_tail" || key === "no_fill") out[key] = Boolean(value);
      else if (key === "tail_width") {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) out[key] = Math.min(0.5, Math.max(4e-3, n));
      } else if (key === "kind") out[key] = KINDS.has(String(value)) ? String(value) : "speech";
      else if (key === "lead") {
        const n = Number(value);
        if (Number.isFinite(n)) out[key] = n;
      }
    }
    if (typeof out.text !== "string") out.text = "";
    return out;
  });
}

// packages/plugin/src/host/comic-route.ts
var ASSET_BASE = "/dsh-local/ws/comic";
async function nodeToRequest(req) {
  const method = String(req.method ?? "GET");
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
  if (method === "GET" || method === "HEAD") return new Request(href, { method, headers });
  let body;
  if (typeof req.body === "string") body = Buffer.from(req.body);
  else if (Buffer.isBuffer(req.body)) body = req.body;
  else if (req.body && typeof req.body === "object") {
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
    body = Buffer.from(JSON.stringify(req.body));
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    body = Buffer.concat(chunks);
  } else {
    body = Buffer.alloc(0);
  }
  return new Request(href, { method, headers, body });
}
async function writeWebResponse(req, res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  if (!response.body) {
    res.end();
    return;
  }
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("text/event-stream")) {
    if (typeof res.flushHeaders === "function") res.flushHeaders();
    const reader = response.body.getReader();
    const abort = () => {
      void reader.cancel();
    };
    req.on?.("close", abort);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
        if (typeof res.flush === "function") res.flush();
      }
    } finally {
      req.off?.("close", abort);
      res.end();
    }
    return;
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  res.setHeader("content-length", bytes.length);
  res.end(bytes);
}
async function handleComic(req, res, path41) {
  if (path41 !== "/comic" && !path41.startsWith("/comic/")) return false;
  const request = await nodeToRequest(req);
  const method = String(req.method ?? "GET");
  let response;
  if (path41 === "/comic" && method === "GET") response = await comicCollectionGet();
  else if (path41 === "/comic" && method === "POST") response = await comicCollectionPost(request);
  else if (path41 === "/comic/jobs" && method === "GET") response = await comicJobsGet(request);
  else if (path41 === "/comic/jobs" && method === "POST") response = await comicJobsPost(request);
  else {
    const stream = /^\/comic\/jobs\/([\w-]+)\/stream$/.exec(path41);
    const job = /^\/comic\/jobs\/([\w-]+)$/.exec(path41);
    const runs = /^\/comic\/([^/]+)\/runs$/.exec(path41);
    const run2 = /^\/comic\/([^/]+)\/runs\/([^/]+)$/.exec(path41);
    const detail = /^\/comic\/([^/]+)\/detail$/.exec(path41);
    const preview = /^\/comic\/([^/]+)\/preview$/.exec(path41);
    const exp = /^\/comic\/([^/]+)\/export$/.exec(path41);
    const reference = /^\/comic\/([^/]+)\/reference$/.exec(path41);
    const assets = /^\/comic\/([^/]+)\/assets$/.exec(path41);
    const project = /^\/comic\/([^/]+)$/.exec(path41);
    if (stream && method === "GET") response = comicJobStream(request, stream[1]);
    else if (job && method === "GET") response = comicJobGet(job[1]);
    else if (job && method === "DELETE") response = comicJobDelete(job[1]);
    else if (runs && method === "GET") response = await comicRunsGet(runs[1]);
    else if (runs && method === "POST") response = await comicRunsPost(request, runs[1]);
    else if (run2 && method === "GET") response = await comicRunGet(run2[1], run2[2]);
    else if (run2 && method === "PUT") response = await comicRunPut(request, run2[1], run2[2]);
    else if (run2 && method === "DELETE") response = await comicRunDelete(run2[1], run2[2]);
    else if (detail && method === "GET") response = await comicDetailGet(request, detail[1], ASSET_BASE);
    else if (preview && method === "POST") response = await comicPreviewPost(request, preview[1]);
    else if (exp && method === "GET") response = await comicExportGet(request, exp[1]);
    else if (exp && method === "HEAD") response = await comicExportHead(request, exp[1]);
    else if (reference && method === "POST") response = await comicReferencePost(request, reference[1]);
    else if (reference && method === "DELETE") response = await comicReferenceDelete(request, reference[1]);
    else if (assets && method === "GET") response = await comicAssetsGet(request, assets[1]);
    else if (project && method === "PUT") response = await comicProjectPut(request, project[1]);
    else if (project && method === "DELETE") response = await comicProjectDelete(project[1]);
    else if (project && method === "HEAD") response = await comicProjectHead(project[1]);
    else response = Response.json({ ok: false, error: "not found", path: path41 }, { status: 404 });
  }
  await writeWebResponse(req, res, response);
  return true;
}

// packages/core/src/dub/http.ts
init_comic();
import fs31 from "node:fs";
import path31 from "node:path";

// packages/core/src/dub/script.ts
import path26 from "node:path";
var GAP_SECONDS = 0.35;
var SILENT_SECONDS = 2;
var KIND = {
  speech: "\u5BF9\u767D",
  thought: "\u5185\u5FC3",
  narration: "\u65C1\u767D"
};
function kindLabel(kind) {
  return KIND[kind] ?? "\u5BF9\u767D";
}
function bindingKey(panel, index) {
  return `${panel}:${index}`;
}
function wavFileName(panel, index) {
  return `${panel}_${index}.wav`;
}
var VERSION_BY_DIR = {
  GPT_weights: "v1",
  SoVITS_weights: "v1",
  GPT_weights_v2: "v2",
  SoVITS_weights_v2: "v2",
  GPT_weights_v2Pro: "v2Pro",
  SoVITS_weights_v2Pro: "v2Pro",
  GPT_weights_v2ProPlus: "v2ProPlus",
  SoVITS_weights_v2ProPlus: "v2ProPlus",
  GPT_weights_v3: "v3",
  SoVITS_weights_v3: "v3",
  GPT_weights_v4: "v4",
  SoVITS_weights_v4: "v4"
};
function weightVersion(filePath) {
  return VERSION_BY_DIR[path26.basename(path26.dirname(filePath))] ?? null;
}
function sameWeightVersion(gpt, sovits) {
  const a = weightVersion(gpt);
  const b = weightVersion(sovits);
  return Boolean(a && a === b);
}
function asBubble(raw) {
  const kind = raw.kind ?? "speech";
  const zh = raw.zh?.trim();
  return {
    kind,
    text: raw.text ?? "",
    at: raw.at,
    size: raw.size,
    tail: raw.tail,
    zh: zh || void 0
  };
}
function buildCues(spec) {
  const byId = new Map(spec.panels.map((panel) => [panel.id, panel]));
  const pages = [...spec.pages].sort((a, b) => a.page - b.page);
  const cues = [];
  for (const page of pages) {
    const caption = page.caption?.trim() ?? "";
    for (const panelId of page.panels) {
      const panel = byId.get(panelId);
      const sources = [...panel?.dialogue ?? [], ...page.dialogue?.[panelId] ?? []];
      const bubbles = sources.map(asBubble);
      const imageRel = path26.posix.join("panels", `${panelId}.png`);
      if (!bubbles.length) {
        cues.push({
          page: page.page,
          panel: panelId,
          silent: true,
          index: -1,
          kind: "narration",
          text: "",
          caption,
          imageRel,
          bubbles: []
        });
        continue;
      }
      bubbles.forEach((bubble, index) => {
        const raw = sources[index];
        const lead = raw && typeof raw.lead === "number" && raw.lead > 0 ? raw.lead : void 0;
        cues.push({
          page: page.page,
          panel: panelId,
          silent: false,
          index,
          kind: bubble.kind,
          text: bubble.text,
          zh: bubble.zh,
          lead,
          caption,
          imageRel,
          bubbles
        });
      });
    }
  }
  return cues;
}
function unplacedPanels(spec) {
  const used = new Set(spec.pages.flatMap((page) => page.panels));
  return spec.panels.map((panel) => panel.id).filter((id) => !used.has(id));
}
function rowStatus(cue, binding, speakerState, imageExists) {
  if (!imageExists) {
    return { status: "missing-image", reason: `\u7F3A\u5355\u683C\u56FE ${cue.imageRel}`, speaker: binding?.speaker ?? "", speakerName: "" };
  }
  if (cue.silent) {
    return { status: "silent", reason: "\u8FD9\u4E00\u683C\u6CA1\u6709\u5BF9\u767D\uFF0C\u6210\u7247\u505C 2 \u79D2", speaker: "", speakerName: "" };
  }
  if (!binding) {
    return { status: "unbound", reason: "\u6CA1\u9009\u8BF4\u8BDD\u4EBA", speaker: "", speakerName: "" };
  }
  if (binding.text !== cue.text) {
    return {
      status: "stale",
      reason: "\u53F0\u8BCD\u5DF2\u6539\uFF0C\u9700\u8981\u91CD\u65B0\u786E\u8BA4\u8BF4\u8BDD\u4EBA",
      speaker: "",
      speakerName: ""
    };
  }
  if (!speakerState?.speaker) {
    return {
      status: "missing-speaker",
      reason: `\u8BF4\u8BDD\u4EBA ${binding.speaker} \u5DF2\u4E0D\u5728\u89D2\u8272\u5E93`,
      speaker: binding.speaker,
      speakerName: ""
    };
  }
  if (!speakerState.filesReady) {
    return {
      status: "missing-weights",
      reason: speakerState.fileReason || `\u8BF4\u8BDD\u4EBA ${speakerState.speaker.name} \u7684\u6743\u91CD\u6587\u4EF6\u4E0D\u89C1\u4E86`,
      speaker: binding.speaker,
      speakerName: speakerState.speaker.name
    };
  }
  return {
    status: "ready",
    reason: "",
    speaker: binding.speaker,
    speakerName: speakerState.speaker.name
  };
}
function describeRow(row) {
  const where = `\u7B2C ${row.page} \u9875 \xB7 ${row.panel}`;
  if (row.silent) return `${where}\uFF1A${row.reason}`;
  const head = `${where} \u7B2C ${row.index + 1} \u53E5\uFF08${kindLabel(row.kind)}\uFF09`;
  return row.reason ? `${head}\uFF1A${row.reason}` : head;
}
function exportBlockers(rows, refMissing) {
  const blockers = [...refMissing];
  for (const row of rows) {
    if (row.status === "ready" || row.status === "silent") continue;
    blockers.push(describeRow(row));
  }
  return blockers;
}

// packages/core/src/dub/disk.ts
init_project();
init_spec();
init_paths();
import fs28 from "node:fs";
import path27 from "node:path";

// packages/core/src/dub/ref.ts
function parseInferRef(yaml) {
  const present = { ref_audio_path: false, prompt_text: false, prompt_lang: false };
  let section = "";
  const values = {};
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      section = line.replace(/:.*/, "").trim();
      continue;
    }
    if (section !== "custom") continue;
    const matched = line.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (!matched) continue;
    let value = matched[2].trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    values[matched[1]] = value;
    if (matched[1] in present) present[matched[1]] = true;
  }
  return {
    present,
    refAudioPath: values.ref_audio_path ?? "",
    promptText: values.prompt_text ?? "",
    promptLang: values.prompt_lang ?? ""
  };
}
function refProblems(parsed, fileExists) {
  const problems = [];
  const where = "GPT_SoVITS/configs/tts_infer.yaml \u7684 custom \u6BB5";
  if (!parsed.present.ref_audio_path || !parsed.refAudioPath.trim()) {
    problems.push(`${where}\u7F3A\u5C11 ref_audio_path`);
  } else if (!fileExists(parsed.refAudioPath)) {
    problems.push(`\u53C2\u8003\u97F3\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${parsed.refAudioPath}`);
  }
  if (!parsed.present.prompt_text || !parsed.promptText.trim()) {
    problems.push(`${where}\u7F3A\u5C11 prompt_text`);
  }
  if (!parsed.present.prompt_lang || !parsed.promptLang.trim()) {
    problems.push(`${where}\u7F3A\u5C11 prompt_lang`);
  }
  return problems;
}

// packages/core/src/dub/disk.ts
var WEIGHT_DIRS = [
  { dir: "GPT_weights", kind: "gpt" },
  { dir: "GPT_weights_v2", kind: "gpt" },
  { dir: "GPT_weights_v2Pro", kind: "gpt" },
  { dir: "GPT_weights_v2ProPlus", kind: "gpt" },
  { dir: "GPT_weights_v3", kind: "gpt" },
  { dir: "GPT_weights_v4", kind: "gpt" },
  { dir: "SoVITS_weights", kind: "sovits" },
  { dir: "SoVITS_weights_v2", kind: "sovits" },
  { dir: "SoVITS_weights_v2Pro", kind: "sovits" },
  { dir: "SoVITS_weights_v2ProPlus", kind: "sovits" },
  { dir: "SoVITS_weights_v3", kind: "sovits" },
  { dir: "SoVITS_weights_v4", kind: "sovits" }
];
var SPEAKER_ID = /^[A-Za-z0-9_]{1,32}$/;
function modelsSpeakersFile() {
  return path27.join(path27.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "speakers.json");
}
function speakersPath() {
  return modelsSpeakersFile();
}
function inferConfigPath() {
  return path27.join(PATHS.gptsovits, "GPT_SoVITS", "configs", "tts_infer.yaml");
}
function dubDir(project) {
  return path27.join(assertProjectDir(project), "dub");
}
function dubFilePath(project) {
  return path27.join(dubDir(project), "dub.json");
}
function linesDir(project) {
  return path27.join(dubDir(project), "lines");
}
function videoPath(project, mode) {
  return path27.join(dubDir(project), mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4");
}
function readJson2(file, fallback) {
  if (!fs28.existsSync(file)) return fallback;
  return JSON.parse(fs28.readFileSync(file, "utf8"));
}
function writeJson2(file, value) {
  fs28.mkdirSync(path27.dirname(file), { recursive: true });
  fs28.writeFileSync(file, `${JSON.stringify(value, null, 2)}
`, "utf8");
}
function loadSpeakers() {
  const raw = readJson2(speakersPath(), {});
  const out = {};
  for (const [id, speaker] of Object.entries(raw)) {
    if (!speaker || typeof speaker !== "object") continue;
    if (!SPEAKER_ID.test(id)) continue;
    const next = {
      name: String(speaker.name ?? id),
      gpt: String(speaker.gpt ?? ""),
      sovits: String(speaker.sovits ?? "")
    };
    if (speaker.refAudioPath) next.refAudioPath = String(speaker.refAudioPath);
    if (speaker.promptText) next.promptText = String(speaker.promptText);
    if (speaker.promptLang) next.promptLang = String(speaker.promptLang);
    out[id] = next;
  }
  return out;
}
function dubHomeSummary() {
  const weights = scanWeights();
  const ref = loadInferRef();
  return {
    speakerCount: Object.keys(loadSpeakers()).length,
    weightCount: weights.gpt.length + weights.sovits.length,
    refMissing: ref.missing
  };
}
function assertWeightFile(file, kind) {
  const abs = path27.resolve(file);
  const root = path27.resolve(PATHS.gptsovits);
  if (abs !== root && !abs.startsWith(root + path27.sep)) {
    throw new Error("\u6743\u91CD\u5FC5\u987B\u5728 GPT-SoVITS \u7684\u6743\u91CD\u76EE\u5F55\u91CC");
  }
  const version = weightVersion(abs);
  const parent = path27.basename(path27.dirname(abs));
  const expect = kind === "gpt" ? parent.startsWith("GPT_weights") : parent.startsWith("SoVITS_weights");
  if (!version || !expect) throw new Error(`${kind === "gpt" ? "GPT" : "SoVITS"} \u6743\u91CD\u76EE\u5F55\u65E0\u6CD5\u8BC6\u522B\uFF1A${parent}`);
  const ext = path27.extname(abs).toLowerCase();
  if (kind === "gpt" && ext !== ".ckpt") throw new Error("GPT \u6743\u91CD\u9700\u8981\u662F .ckpt");
  if (kind === "sovits" && ext !== ".pth") throw new Error("SoVITS \u6743\u91CD\u9700\u8981\u662F .pth");
  if (!fs28.existsSync(abs)) throw new Error(`\u627E\u4E0D\u5230\u6743\u91CD\u6587\u4EF6\uFF1A${abs}`);
  return abs;
}
function saveSpeaker(input) {
  const id = input.id.trim();
  const name2 = input.name.trim();
  if (!SPEAKER_ID.test(id)) throw new Error("\u8BF4\u8BDD\u4EBA id \u53EA\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\uFF0C\u4E0D\u8D85\u8FC7 32 \u5B57");
  if (!name2) throw new Error("\u663E\u793A\u540D\u4E0D\u80FD\u4E3A\u7A7A");
  const gpt = assertWeightFile(input.gpt, "gpt");
  const sovits = assertWeightFile(input.sovits, "sovits");
  if (!sameWeightVersion(gpt, sovits)) {
    throw new Error(
      `GPT\uFF08${weightVersion(gpt) ?? "\u672A\u77E5"}\uFF09\u548C SoVITS\uFF08${weightVersion(sovits) ?? "\u672A\u77E5"}\uFF09\u4E3B\u7248\u672C\u4E0D\u4E00\u81F4`
    );
  }
  const all = loadSpeakers();
  const prev = all[id];
  const next = { name: name2, gpt, sovits };
  if (prev?.refAudioPath && prev.promptText && prev.promptLang) {
    next.refAudioPath = prev.refAudioPath;
    next.promptText = prev.promptText;
    next.promptLang = prev.promptLang;
  }
  all[id] = next;
  writeJson2(speakersPath(), all);
  return all;
}
function deleteSpeaker(id) {
  const all = loadSpeakers();
  if (!all[id]) throw new Error(`\u6CA1\u6709\u8BF4\u8BDD\u4EBA ${id}`);
  delete all[id];
  writeJson2(speakersPath(), all);
  return all;
}
function scanWeights() {
  const gpt = [];
  const sovits = [];
  for (const entry of WEIGHT_DIRS) {
    const dir = path27.join(PATHS.gptsovits, entry.dir);
    if (!fs28.existsSync(dir)) continue;
    for (const name2 of fs28.readdirSync(dir)) {
      const ext = path27.extname(name2).toLowerCase();
      if (entry.kind === "gpt" && ext !== ".ckpt") continue;
      if (entry.kind === "sovits" && ext !== ".pth") continue;
      const file = path27.join(dir, name2);
      if (!fs28.statSync(file).isFile()) continue;
      const version = weightVersion(file);
      if (!version) continue;
      const choice = { file, version, label: `${version} \xB7 ${name2}` };
      if (entry.kind === "gpt") gpt.push(choice);
      else sovits.push(choice);
    }
  }
  gpt.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  sovits.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  return { gpt, sovits };
}
function loadInferRef() {
  const file = inferConfigPath();
  if (!fs28.existsSync(file)) {
    return { ref: null, missing: [`\u627E\u4E0D\u5230\u63A8\u7406\u914D\u7F6E\uFF1A${file}`] };
  }
  const fromYaml = fs28.existsSync(file) ? parseInferRef(fs28.readFileSync(file, "utf8")) : null;
  const sidecarFile = path27.join(path27.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "infer-ref.json");
  let parsed = fromYaml;
  if (!parsed || refProblems({ ...parsed, refAudioPath: parsed.refAudioPath }, () => true).length) {
    if (fs28.existsSync(sidecarFile)) {
      const side = JSON.parse(fs28.readFileSync(sidecarFile, "utf8"));
      parsed = {
        present: { ref_audio_path: true, prompt_text: true, prompt_lang: true },
        refAudioPath: String(side.ref_audio_path ?? ""),
        promptText: String(side.prompt_text ?? ""),
        promptLang: String(side.prompt_lang ?? "")
      };
    }
  }
  if (!parsed) return { ref: null, missing: [`\u627E\u4E0D\u5230\u63A8\u7406\u914D\u7F6E\uFF1A${file}`] };
  let refAudioPath = parsed.refAudioPath.trim();
  if (refAudioPath && !path27.isAbsolute(refAudioPath)) {
    refAudioPath = path27.resolve(PATHS.gptsovits, refAudioPath);
  }
  const normalized = { ...parsed, refAudioPath };
  const missing = refProblems(normalized, (item) => fs28.existsSync(item));
  if (missing.length) return { ref: null, missing };
  return {
    ref: { refAudioPath, promptText: parsed.promptText.trim(), promptLang: parsed.promptLang.trim() },
    missing: []
  };
}
function loadDub(project) {
  const raw = readJson2(dubFilePath(project), { lines: [] });
  const lines = Array.isArray(raw.lines) ? raw.lines : [];
  const textLang = raw.textLang === "ja" ? "ja" : void 0;
  return {
    textLang,
    lines: lines.filter(
      (line) => line && typeof line.panel === "string" && Number.isInteger(line.index) && typeof line.text === "string" && typeof line.speaker === "string"
    )
  };
}
function speakerStateOf(speakers, id) {
  const speaker = speakers[id];
  if (!speaker) return void 0;
  const missing = [];
  if (!speaker.gpt || !fs28.existsSync(speaker.gpt)) missing.push("GPT \u6743\u91CD");
  if (!speaker.sovits || !fs28.existsSync(speaker.sovits)) missing.push("SoVITS \u6743\u91CD");
  if (speaker.refAudioPath && !fs28.existsSync(speaker.refAudioPath)) missing.push("\u53C2\u8003\u97F3");
  return {
    speaker,
    filesReady: missing.length === 0,
    fileReason: missing.length ? `${speaker.name} \u7684${missing.join("\u3001")}\u4E0D\u89C1\u4E86` : ""
  };
}
function projectView(project) {
  const { spec, specPath } = loadSpec(project);
  const dir = path27.dirname(specPath);
  const cues = buildCues(spec);
  const dub = loadDub(project);
  const speakers = loadSpeakers();
  const byKey = new Map(dub.lines.map((line) => [bindingKey(line.panel, line.index), line]));
  const rows = cues.map((cue) => {
    const image = path27.join(dir, cue.imageRel);
    const binding = cue.silent ? void 0 : byKey.get(bindingKey(cue.panel, cue.index));
    const state = binding ? speakerStateOf(speakers, binding.speaker) : void 0;
    const status = rowStatus(cue, binding, state, fs28.existsSync(image));
    return { ...cue, ...status, tone: binding?.tone?.trim() || "" };
  });
  const ref = loadInferRef();
  const warnings = unplacedPanels(spec).map((id) => `${id} \u6CA1\u6709\u653E\u8FDB\u4EFB\u4F55\u4E00\u9875\uFF0C\u4E0D\u4F1A\u8FDB\u89C6\u9891`);
  const bubble = videoPath(project, "bubble");
  const subtitle = videoPath(project, "subtitle");
  return {
    name: project,
    title: spec.title?.trim() || project,
    rows,
    blockers: exportBlockers(rows, ref.missing),
    warnings,
    speakers: Object.entries(speakers).map(([id, speaker]) => {
      const state = speakerStateOf(speakers, id);
      return {
        id,
        name: speaker.name,
        version: weightVersion(speaker.gpt) ?? "",
        ready: Boolean(state?.filesReady),
        reason: state?.fileReason ?? "",
        tones: toneFolders(speaker)
      };
    }),
    weights: scanWeights(),
    videos: {
      bubble: fs28.existsSync(bubble) ? fs28.statSync(bubble).mtimeMs : null,
      subtitle: fs28.existsSync(subtitle) ? fs28.statSync(subtitle).mtimeMs : null
    },
    refMissing: ref.missing
  };
}
function toneFolders(speaker) {
  const file = speaker?.refAudioPath;
  if (!file) return [];
  const parent = path27.dirname(path27.dirname(file));
  if (!fs28.existsSync(parent)) return [];
  return fs28.readdirSync(parent, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, "zh"));
}
function resolvedRef(speaker, tone) {
  const lang = speaker.promptLang || "ja";
  const wanted = tone?.trim();
  if (!wanted) {
    if (!speaker.refAudioPath || !speaker.promptText) return null;
    return { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: lang };
  }
  const parent = speaker.refAudioPath ? path27.dirname(path27.dirname(speaker.refAudioPath)) : "";
  const dir = parent ? path27.join(parent, wanted) : "";
  if (!dir || !fs28.existsSync(dir)) return null;
  const wavs = fs28.readdirSync(dir).filter((name2) => name2.toLowerCase().endsWith(".wav")).map((name2) => {
    const file = path27.join(dir, name2);
    return { file, text: name2.replace(/\.wav$/i, ""), size: fs28.statSync(file).size };
  }).filter((item) => item.size > 4e4).sort((a, b) => Math.abs(a.size - 22e4) - Math.abs(b.size - 22e4) || a.text.localeCompare(b.text, "ja"));
  const hit = wavs[0];
  if (!hit) return null;
  return { refAudioPath: hit.file, promptText: hit.text, promptLang: lang };
}
function setBinding(project, panel, index, speaker, tone) {
  const view = projectView(project);
  const row = view.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`\u627E\u4E0D\u5230 ${panel} \u7684\u7B2C ${index + 1} \u53E5`);
  const speakers = loadSpeakers();
  if (!speakers[speaker]) throw new Error(`\u89D2\u8272\u5E93\u91CC\u6CA1\u6709 ${speaker}`);
  const dub = loadDub(project);
  const prev = dub.lines.find((line) => bindingKey(line.panel, line.index) === bindingKey(panel, index));
  const next = { panel, index, text: row.text, speaker };
  const chosen = (tone !== void 0 ? tone : prev?.speaker === speaker ? prev.tone ?? "" : "").trim();
  if (chosen) {
    if (!toneFolders(speakers[speaker]).includes(chosen)) throw new Error(`${speakers[speaker].name} \u6CA1\u6709\u8BED\u6C14\u300C${chosen}\u300D`);
    next.tone = chosen;
  }
  const key = bindingKey(panel, index);
  const lines = dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key);
  lines.push(next);
  lines.sort((a, b) => a.panel.localeCompare(b.panel) || a.index - b.index);
  saveDub(project, { ...dub, lines });
  return projectView(project);
}
function clearBinding(project, panel, index) {
  const dub = loadDub(project);
  const key = bindingKey(panel, index);
  saveDub(project, { ...dub, lines: dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key) });
  return projectView(project);
}
function saveDub(project, dub) {
  const body = { lines: dub.lines };
  if (dub.textLang === "ja") body.textLang = "ja";
  writeJson2(dubFilePath(project), body);
}
function cachePath(project) {
  return path27.join(linesDir(project), "index.json");
}
function loadCache(project) {
  return readJson2(cachePath(project), {});
}
function cachedWav(project, row, textLang = "zh") {
  if (row.status !== "ready") return null;
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) return null;
  const cache2 = loadCache(project);
  const hit = cache2[bindingKey(row.panel, row.index)];
  const file = path27.join(linesDir(project), wavFileName(row.panel, row.index));
  if (!hit || !fs28.existsSync(file)) return null;
  const gptMtime = fs28.statSync(speaker.gpt).mtimeMs;
  const sovitsMtime = fs28.statSync(speaker.sovits).mtimeMs;
  if (hit.text !== row.text || (hit.textLang ?? "zh") !== textLang || hit.speaker !== row.speaker || hit.gpt !== speaker.gpt || hit.sovits !== speaker.sovits || hit.gptMtimeMs !== gptMtime || hit.sovitsMtimeMs !== sovitsMtime || (hit.refAudioPath ?? "") !== (resolvedRef(speaker, row.tone)?.refAudioPath ?? "")) {
    return null;
  }
  return file;
}
function rememberWav(project, row, textLang = "zh") {
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) throw new Error("\u8BF4\u8BDD\u4EBA\u4E0D\u89C1\u4E86");
  const cache2 = loadCache(project);
  cache2[bindingKey(row.panel, row.index)] = {
    text: row.text,
    textLang,
    speaker: row.speaker,
    gpt: speaker.gpt,
    sovits: speaker.sovits,
    gptMtimeMs: fs28.statSync(speaker.gpt).mtimeMs,
    sovitsMtimeMs: fs28.statSync(speaker.sovits).mtimeMs,
    refAudioPath: resolvedRef(speaker, row.tone)?.refAudioPath ?? ""
  };
  writeJson2(cachePath(project), cache2);
}
function findReadyRow(view, panel, index) {
  const row = view.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`\u627E\u4E0D\u5230 ${panel} \u7684\u7B2C ${index + 1} \u53E5`);
  if (row.status !== "ready") throw new Error(describeRow(row));
  return row;
}
function layoutOf(project) {
  const { specPath } = loadSpec(project);
  return { specPath, layout: loadLayout(specPath), dir: path27.dirname(specPath) };
}

// packages/core/src/dub/jobs.ts
import path30 from "node:path";

// packages/core/src/dub/engine.ts
init_paths();
init_proc();
init_services();
import fs29 from "node:fs";
import path28 from "node:path";
var DUB_API_PORT = 9880;
function apiSlot() {
  const g = globalThis;
  if (!g.__dubApi) g.__dubApi = { current: null };
  return g.__dubApi;
}
function apiEnv() {
  const env = baseEnv();
  const conda = "D:\\anaconda3\\envs\\GPTSoVits";
  const head = PATHS.gptsovits;
  env.PATH = [head, path28.dirname(ffmpegExe()), conda, path28.join(conda, "Library", "bin"), path28.join(conda, "Scripts"), env.PATH].filter(Boolean).join(path28.delimiter);
  env.is_half = "True";
  return env;
}
async function ensureDubApi() {
  await ensureExclusive();
  const slot = apiSlot();
  if (await portOpen(DUB_API_PORT)) {
    const pid2 = await listeningPid(DUB_API_PORT);
    if (slot.current && pid2 === slot.current.pid) return;
    throw new Error("9880 \u5DF2\u6709\u522B\u7684\u8FDB\u7A0B\u5728\u542C\u3002\u8BF7\u5148\u505C\u6389\u5B83\uFF0C\u6709\u58F0\u6F2B\u753B\u8981\u7528\u8FD9\u4E2A\u7AEF\u53E3\u8DD1 api_v2\u3002");
  }
  if (!fs29.existsSync(PATHS.gptsovitsPython)) {
    throw new Error(`\u627E\u4E0D\u5230 GPTSoVits \u73AF\u5883: ${PATHS.gptsovitsPython}`);
  }
  const logFile = path28.join(PATHS.logsDir, "dub-api.log");
  const child = spawnService(
    PATHS.gptsovitsPython,
    ["api_v2.py", "-a", "127.0.0.1", "-p", String(DUB_API_PORT), "-c", "GPT_SoVITS/configs/tts_infer.yaml"],
    { cwd: PATHS.gptsovits, env: apiEnv(), logFile }
  );
  const pid = child.pid ?? 0;
  slot.current = { pid };
  try {
    await waitForPort(DUB_API_PORT, "GPT-SoVITS API", 18e4);
  } catch (err) {
    if (pid) await killPid(pid);
    slot.current = null;
    throw err;
  }
}
async function releaseDubApi() {
  const slot = apiSlot();
  const pid = slot.current?.pid || await listeningPid(DUB_API_PORT) || 0;
  if (slot.current && pid) await killPid(pid);
  slot.current = null;
  const start = Date.now();
  while (Date.now() - start < 15e3) {
    if (!await portOpen(DUB_API_PORT)) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}
var loaded = null;
async function switchWeights(speaker) {
  if (loaded && loaded.gpt === speaker.gpt && loaded.sovits === speaker.sovits) return;
  const gpt = await fetch(`http://127.0.0.1:${DUB_API_PORT}/set_gpt_weights?weights_path=${encodeURIComponent(speaker.gpt)}`);
  if (!gpt.ok) throw new Error(`\u5207\u6362 GPT \u6743\u91CD\u5931\u8D25\uFF1A${await gpt.text()}`);
  const sovits = await fetch(
    `http://127.0.0.1:${DUB_API_PORT}/set_sovits_weights?weights_path=${encodeURIComponent(speaker.sovits)}`
  );
  if (!sovits.ok) throw new Error(`\u5207\u6362 SoVITS \u6743\u91CD\u5931\u8D25\uFF1A${await sovits.text()}`);
  loaded = { gpt: speaker.gpt, sovits: speaker.sovits };
}
async function synthesizeLine(speakerId, text, dest, textLang = "zh", refOverride) {
  const speaker = loadSpeakers()[speakerId];
  if (!speaker) throw new Error(`\u89D2\u8272\u5E93\u91CC\u6CA1\u6709 ${speakerId}`);
  const own = speaker.refAudioPath && speaker.promptText && speaker.promptLang ? { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: speaker.promptLang } : null;
  const fallback = own || refOverride ? null : loadInferRef();
  const ref = refOverride ?? own ?? fallback?.ref ?? null;
  if (!ref) throw new Error((fallback?.missing ?? ["\u6CA1\u6709\u53C2\u8003\u97F3"]).join("\n"));
  if (!fs29.existsSync(ref.refAudioPath)) throw new Error(`\u53C2\u8003\u97F3\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${ref.refAudioPath}`);
  await ensureDubApi();
  await switchWeights(speaker);
  const response = await fetch(`http://127.0.0.1:${DUB_API_PORT}/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      text_lang: textLang,
      ref_audio_path: ref.refAudioPath,
      prompt_text: ref.promptText,
      prompt_lang: ref.promptLang,
      media_type: "wav",
      streaming_mode: false,
      text_split_method: "cut0",
      batch_size: 1,
      speed_factor: 1,
      seed: -1
    })
  });
  const buf = Buffer.from(await response.arrayBuffer());
  if (!response.ok || response.headers.get("content-type")?.includes("json")) {
    throw new Error(`\u5408\u6210\u5931\u8D25\uFF1A${buf.toString("utf8").slice(0, 500)}`);
  }
  fs29.mkdirSync(path28.dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  fs29.writeFileSync(tmp, buf);
  fs29.renameSync(tmp, dest);
}
function resetLoadedWeights() {
  loaded = null;
}

// packages/core/src/dub/render.ts
init_paths2();
init_paths2();
init_python();
init_services();
import { spawn as spawn2 } from "node:child_process";
import fs30 from "node:fs";
import path29 from "node:path";
function run(command, args, cwd) {
  return new Promise((resolve, reject2) => {
    const child = spawn2(command, args, { cwd, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject2(new Error(`${path29.basename(command)} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}
${err.slice(-2e3)}`));
    });
  });
}
function ffprobe() {
  const probe = path29.join(path29.dirname(ffmpegExe()), "ffprobe.exe");
  return fs30.existsSync(probe) ? probe : "ffprobe";
}
async function durationOf(file) {
  const out = await new Promise((resolve, reject2) => {
    const child = spawn2(
      ffprobe(),
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    let err = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve(text.trim());
      else reject2(new Error(`ffprobe \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}\uFF1A${err}`));
    });
  });
  const seconds = Number(out);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`\u8BFB\u4E0D\u5230\u97F3\u9891\u65F6\u957F\uFF1A${file}`);
  return seconds;
}
function replaceFile(tmp, dest) {
  const bak = `${dest}.bak`;
  if (fs30.existsSync(bak)) fs30.unlinkSync(bak);
  if (fs30.existsSync(dest)) fs30.renameSync(dest, bak);
  try {
    fs30.renameSync(tmp, dest);
    if (fs30.existsSync(bak)) fs30.unlinkSync(bak);
  } catch (err) {
    if (!fs30.existsSync(dest) && fs30.existsSync(bak)) fs30.renameSync(bak, dest);
    throw err;
  }
}
function quoteConcat(file) {
  return `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}
async function renderVideo(project, view, mode) {
  const { layout, dir } = layoutOf(project);
  const work = path29.join(dir, "dub", "work", mode);
  const frameDir = path29.join(work, "frames");
  fs30.rmSync(work, { recursive: true, force: true });
  fs30.mkdirSync(frameDir, { recursive: true });
  const frames = [];
  const segments = [];
  const seen = /* @__PURE__ */ new Map();
  const japaneseBubbles = mode === "bubble" && loadDub(project).textLang === "ja";
  const pushFrame = (row, active, subtitle) => {
    const key = JSON.stringify({
      image: row.imageRel,
      caption: row.caption,
      active: mode === "bubble" ? active : -1,
      subtitle,
      texts: row.bubbles.map((bubble) => bubble.text)
    });
    const existing = seen.get(key);
    if (existing) return existing;
    const file = `f${String(frames.length).padStart(4, "0")}.png`;
    frames.push({
      file,
      image: path29.join(dir, row.imageRel),
      caption: row.caption,
      subtitle,
      active: mode === "bubble" ? active : -1,
      bubbles: mode === "bubble" ? row.bubbles : []
    });
    seen.set(key, file);
    return file;
  };
  let cursor = 0;
  while (cursor < view.rows.length) {
    const row = view.rows[cursor];
    const slice = [];
    for (let i = cursor; i < view.rows.length; i++) {
      const item = view.rows[i];
      if (item.page !== row.page || item.panel !== row.panel) break;
      if (slice.length && item.silent !== slice[0].silent) break;
      slice.push(item);
    }
    if (slice[0].silent) {
      const file = pushFrame(slice[0], -1, "");
      segments.push({ frame: file, duration: SILENT_SECONDS, audio: null });
    } else {
      for (let i = 0; i < slice.length; i++) {
        const line = slice[i];
        const subtitle = japaneseBubbles ? (line.zh ?? "").trim() : mode === "subtitle" ? `${line.speakerName}\uFF1A${line.text}` : "";
        const file = pushFrame(line, line.index, subtitle);
        const wav = path29.join(linesDir(project), wavFileName(line.panel, line.index));
        if (line.lead && line.lead > 0) segments.push({ frame: file, duration: line.lead, audio: null });
        segments.push({ frame: file, duration: await durationOf(wav), audio: wav });
        if (i < slice.length - 1) segments.push({ frame: file, duration: GAP_SECONDS, audio: null });
      }
    }
    cursor += slice.length;
  }
  const plan = {
    outDir: frameDir,
    fonts: firstExistingFont(),
    background: layout.background ?? [252, 250, 246],
    panelSize: layout.panel_size,
    lineGap: layout.line_gap ?? 8,
    fontSizes: layout.font_sizes ?? {},
    captionSize: layout.caption_size ?? 30,
    mode,
    frames
  };
  const planFile = path29.join(work, "plan.json");
  fs30.writeFileSync(planFile, JSON.stringify(plan), "utf8");
  await run(resolvePython(), [COMIC_PATHS.renderer, "frames", planFile]);
  const sample = segments.find((segment) => segment.audio);
  const rate = sample ? await sampleRate(sample.audio) : 32e3;
  const silence = async (seconds, name2) => {
    const file = path29.join(work, name2);
    await run(ffmpegExe(), [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=${rate}:cl=mono`,
      "-t",
      String(seconds),
      "-c:a",
      "pcm_s16le",
      file
    ]);
    return file;
  };
  const audioList = [];
  const videoList = [];
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const clip = path29.join(work, `v${i}.mp4`);
    await run(ffmpegExe(), [
      "-y",
      "-loop",
      "1",
      "-t",
      segment.duration.toFixed(3),
      "-i",
      path29.join(frameDir, segment.frame),
      "-r",
      "30",
      "-vf",
      "format=yuv420p",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      clip
    ]);
    videoList.push(quoteConcat(clip));
    if (segment.audio) {
      const wav = path29.join(work, `a${i}.wav`);
      await run(ffmpegExe(), ["-y", "-i", segment.audio, "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", wav]);
      audioList.push(quoteConcat(wav));
    } else {
      const wav = await silence(segment.duration, `sil${i}.wav`);
      audioList.push(quoteConcat(wav));
    }
  }
  const videoListFile = path29.join(work, "video.txt");
  const audioListFile = path29.join(work, "audio.txt");
  fs30.writeFileSync(videoListFile, `${videoList.join("\n")}
`, "utf8");
  fs30.writeFileSync(audioListFile, `${audioList.join("\n")}
`, "utf8");
  const silentVideo = path29.join(work, "picture.mp4");
  const mixedAudio = path29.join(work, "voice.wav");
  await run(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", videoListFile, "-c", "copy", silentVideo]);
  await run(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", audioListFile, "-c:a", "pcm_s16le", mixedAudio]);
  const tmp = path29.join(work, "out.mp4");
  await run(ffmpegExe(), [
    "-y",
    "-i",
    silentVideo,
    "-i",
    mixedAudio,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    tmp
  ]);
  const dest = videoPath(project, mode);
  fs30.mkdirSync(path29.dirname(dest), { recursive: true });
  replaceFile(tmp, dest);
  return dest;
}
function sampleRate(file) {
  return new Promise((resolve, reject2) => {
    const child = spawn2(
      ffprobe(),
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "default=noprint_wrappers=1:nokey=1", file],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      const rate = Number(text.trim());
      if (code === 0 && Number.isFinite(rate) && rate > 0) resolve(rate);
      else reject2(new Error(`\u8BFB\u4E0D\u5230\u91C7\u6837\u7387\uFF1A${file}`));
    });
  });
}

// packages/core/src/dub/jobs.ts
init_services();
function registry2() {
  const g = globalThis;
  if (!g.__dubJobs) g.__dubJobs = { jobs: /* @__PURE__ */ new Map(), running: false };
  return g.__dubJobs;
}
function log(job, message) {
  job.logs.push(message);
  if (job.logs.length > 200) job.logs.splice(0, job.logs.length - 200);
  job.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
}
async function ensureLine(project, row, job) {
  const textLang = loadDub(project).textLang === "ja" ? "ja" : "zh";
  const cached5 = cachedWav(project, row, textLang);
  if (cached5) {
    log(job, `\u6CBF\u7528 ${row.panel} \u7B2C ${row.index + 1} \u53E5`);
    return cached5;
  }
  const dest = path30.join(linesDir(project), wavFileName(row.panel, row.index));
  const speaker = loadSpeakers()[row.speaker];
  const ref = speaker ? resolvedRef(speaker, row.tone) : null;
  if (row.tone && !ref) throw new Error(`${row.speakerName} \u7684\u8BED\u6C14\u300C${row.tone}\u300D\u6CA1\u6709\u53EF\u7528\u53C2\u8003\u97F3`);
  log(job, `\u5408\u6210 ${row.speakerName}${row.tone ? ` \xB7 ${row.tone}` : ""} \xB7 ${row.panel} \u7B2C ${row.index + 1} \u53E5`);
  await synthesizeLine(row.speaker, row.text, dest, textLang, ref);
  rememberWav(project, row, textLang);
  return dest;
}
async function finish(job, status, error) {
  job.status = status;
  job.error = error;
  job.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
  job.updatedAt = job.finishedAt;
  registry2().running = false;
  try {
    await releaseDubApi();
  } catch (err) {
    log(job, err instanceof Error ? err.message : String(err));
  }
  resetLoadedWeights();
}
function blockerOf(err) {
  return blockerOfError(err);
}
function launch(job, task) {
  const reg = registry2();
  if (reg.running) throw new Error("\u5DF2\u6709\u8BD5\u542C\u6216\u5BFC\u51FA\u5728\u8DD1\u3002\u7B49\u5B83\u7ED3\u675F\u518D\u5F00\u59CB\u4E0B\u4E00\u4EF6\u3002");
  reg.running = true;
  reg.jobs.set(job.id, job);
  void task().then(async () => {
    if (job.status === "running") await finish(job, "succeeded");
  }).catch(async (err) => {
    const message = err instanceof Error ? err.message : String(err);
    const blocker = blockerOf(err);
    if (blocker) {
      job.blocker = blocker;
      log(job, `\u663E\u5361\u88AB ${blocker.label} \u5360\u7740\uFF0C\u8BD5\u542C\u6CA1\u6CD5\u5F00\u58F0`);
    }
    await finish(job, "failed", message);
  });
  return job;
}
function getDubJob(id) {
  return registry2().jobs.get(id) ?? null;
}
function startPreview(project, panel, index) {
  const job = {
    id: `preview-${Date.now().toString(36)}`,
    project,
    kind: "preview",
    status: "running",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    logs: []
  };
  return launch(job, async () => {
    const view = projectView(project);
    if (view.refMissing.length) throw new Error(view.refMissing.join("\n"));
    const row = findReadyRow(view, panel, index);
    const file = await ensureLine(project, row, job);
    job.audio = path30.posix.join("lines", path30.basename(file));
    log(job, "\u53EF\u4EE5\u8BD5\u542C");
  });
}
function startExport(project, mode) {
  const job = {
    id: `export-${Date.now().toString(36)}`,
    project,
    kind: "export",
    mode,
    status: "running",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    logs: []
  };
  return launch(job, async () => {
    const view = projectView(project);
    if (view.blockers.length) throw new Error(view.blockers.join("\n"));
    const spoken = view.rows.filter((row) => row.status === "ready");
    const bySpeaker = /* @__PURE__ */ new Map();
    for (const row of spoken) {
      const list = bySpeaker.get(row.speaker) ?? [];
      list.push(row);
      bySpeaker.set(row.speaker, list);
    }
    for (const rows of bySpeaker.values()) {
      for (const row of rows) await ensureLine(project, row, job);
    }
    log(job, mode === "bubble" ? "\u62FC\u6C14\u6CE1\u6210\u7247" : "\u62FC\u5B57\u5E55\u6210\u7247");
    const dest = await renderVideo(project, view, mode);
    job.video = path30.basename(dest);
    log(job, `\u5DF2\u5199\u51FA ${path30.basename(dest)}`);
  });
}

// packages/core/src/dub/http.ts
var ALLOWED_MEDIA = /* @__PURE__ */ new Set(["video_bubble.mp4", "video_subtitle.mp4"]);
function json2(body, status = 200) {
  return Response.json(body, { status });
}
function messageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
async function bodyOf(request) {
  return await request.json();
}
function dubCollectionGet() {
  try {
    const projects = listProjects().map((project) => ({
      name: project.name,
      title: project.title,
      panelCount: project.panelCount,
      pageCount: project.pageCount,
      generated: project.generated
    }));
    return json2({
      summary: dubHomeSummary(),
      speakers: loadSpeakers(),
      weights: scanWeights(),
      projects
    });
  } catch (error) {
    return json2({ error: messageOf2(error) }, 500);
  }
}
async function dubCollectionPost(request) {
  try {
    const body = await bodyOf(request);
    const speakers = saveSpeaker({
      id: String(body.id ?? ""),
      name: String(body.name ?? ""),
      gpt: String(body.gpt ?? ""),
      sovits: String(body.sovits ?? "")
    });
    return json2({ speakers, weights: scanWeights(), summary: dubHomeSummary() });
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
async function dubCollectionDelete(request) {
  try {
    const body = await bodyOf(request);
    const speakers = deleteSpeaker(String(body.id ?? ""));
    return json2({ speakers, summary: dubHomeSummary() });
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
function dubProjectGet(name2) {
  try {
    return json2(projectView(name2));
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
async function dubProjectPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index)) return json2({ error: "\u7F3A\u683C\u5B50\u6216\u5E8F\u53F7" }, 400);
    const tone = "tone" in body ? String(body.tone ?? "") : void 0;
    const view = body.speaker ? setBinding(name2, panel, index, String(body.speaker), tone) : clearBinding(name2, panel, index);
    return json2(view);
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
async function dubPreviewPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index) || index < 0) return json2({ error: "\u7F3A\u683C\u5B50\u6216\u5E8F\u53F7" }, 400);
    return json2({ job: startPreview(name2, panel, index) });
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
async function dubExportPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const mode = String(body.mode ?? "");
    if (mode !== "bubble" && mode !== "subtitle") return json2({ error: "\u753B\u9762\u6837\u5F0F\u53EA\u80FD\u662F\u6C14\u6CE1\u6216\u5B57\u5E55" }, 400);
    return json2({ job: startExport(name2, mode) });
  } catch (error) {
    return json2({ error: messageOf2(error) }, 400);
  }
}
function dubMediaGet(request, name2) {
  try {
    const root = path31.resolve(dubDir(name2));
    const rel = new URL(request.url).searchParams.get("file") ?? "";
    const safe = ALLOWED_MEDIA.has(rel) || /^lines\/[A-Za-z0-9_\u4e00-\u9fa5-]+_\d+\.wav$/.test(rel);
    if (!safe) return new Response("\u4E0D\u80FD\u8BFB\u53D6\u8FD9\u4E2A\u6587\u4EF6", { status: 400 });
    const abs = path31.resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + path31.sep)) return new Response("\u8DEF\u5F84\u8D8A\u754C", { status: 400 });
    if (!fs31.existsSync(abs) || !fs31.statSync(abs).isFile()) return new Response("\u627E\u4E0D\u5230\u6587\u4EF6", { status: 404 });
    const data = fs31.readFileSync(abs);
    const ext = path31.extname(abs).toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": ext === ".mp4" ? "video/mp4" : "audio/wav",
        "Content-Length": String(data.length),
        "Cache-Control": "no-cache"
      }
    });
  } catch (error) {
    return new Response(messageOf2(error), { status: 400 });
  }
}
function dubJobGet(id) {
  const job = getDubJob(id);
  if (!job) return json2({ error: "\u627E\u4E0D\u5230\u8FD9\u4E2A\u4F5C\u4E1A" }, 404);
  return json2({ job });
}

// packages/plugin/src/host/dub-route.ts
async function send(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}
function notAllowed(res, method) {
  return send(res, Response.json({ error: "method not allowed", method }, { status: 405 }));
}
async function handleDub(req, res, path41) {
  if (path41 !== "/dub" && !path41.startsWith("/dub/")) return false;
  const method = String(req.method ?? "GET");
  if (path41 === "/dub") {
    if (method === "GET") return send(res, dubCollectionGet());
    if (method === "POST") return send(res, await dubCollectionPost(await nodeRequest(req)));
    if (method === "DELETE") return send(res, await dubCollectionDelete(await nodeRequest(req)));
    return notAllowed(res, method);
  }
  const job = /^\/dub\/jobs\/([\w-]+)$/.exec(path41);
  if (job) {
    return method === "GET" ? send(res, dubJobGet(job[1])) : notAllowed(res, method);
  }
  const media = /^\/dub\/([^/]+)\/media$/.exec(path41);
  if (media) {
    if (method !== "GET") return notAllowed(res, method);
    await writeWebResponse(req, res, dubMediaGet(await nodeRequest(req), decodeURIComponent(media[1])));
    return true;
  }
  const preview = /^\/dub\/([^/]+)\/preview$/.exec(path41);
  if (preview) {
    return method === "POST" ? send(res, await dubPreviewPost(await nodeRequest(req), decodeURIComponent(preview[1]))) : notAllowed(res, method);
  }
  const exp = /^\/dub\/([^/]+)\/export$/.exec(path41);
  if (exp) {
    return method === "POST" ? send(res, await dubExportPost(await nodeRequest(req), decodeURIComponent(exp[1]))) : notAllowed(res, method);
  }
  const project = /^\/dub\/([^/]+)$/.exec(path41);
  if (project) {
    const name2 = decodeURIComponent(project[1]);
    if (method === "GET") return send(res, dubProjectGet(name2));
    if (method === "POST") return send(res, await dubProjectPost(await nodeRequest(req), name2));
  }
  return send(res, Response.json({ error: "not found", path: path41 }, { status: 404 }));
}

// packages/core/src/live2d/http.ts
import fs38 from "node:fs";
import os2 from "node:os";
import path39 from "node:path";

// packages/core/src/live2d/jobs.ts
import fs37 from "node:fs";
import path38 from "node:path";

// packages/core/src/live2d/generate.ts
init_comfy();
init_logic();
init_paths3();
init_preset();
init_project2();
import fs35 from "node:fs";
import path36 from "node:path";

// packages/core/src/live2d/python.ts
init_python();
init_paths3();
import { spawn as spawn3, spawnSync as spawnSync4 } from "node:child_process";
import fs34 from "node:fs";
import path35 from "node:path";
function runPython(args, signal) {
  const exe = resolvePython();
  const script = path35.join(LIVE2D_PATHS.scripts, "live2d.py");
  return new Promise((resolve, reject2) => {
    const child = spawn3(exe, [script, ...args], {
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" }
    });
    let stdout = "";
    let stderr = "";
    const onAbort = () => {
      child.kill();
      reject2(new Error("\u5DF2\u53D6\u6D88"));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (err) => {
      signal?.removeEventListener("abort", onAbort);
      reject2(err);
    });
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) return;
      if (code === 0) resolve(stdout.trim());
      else reject2(new Error((stderr || stdout || `Python \u9000\u51FA ${code}`).trim().slice(0, 2e3)));
    });
  });
}
async function matteFile(src, dest, signal) {
  fs34.mkdirSync(path35.dirname(dest), { recursive: true });
  await runPython(["matte", "--input", src, "--output", dest], signal);
}
async function packPsd(name2, signal) {
  const { getPreset: getPreset2 } = await Promise.resolve().then(() => (init_preset(), preset_exports));
  const { layerPath: layerPath2, readProject: readProject2 } = await Promise.resolve().then(() => (init_project2(), project_exports));
  const { projectDir: projectDir2 } = await Promise.resolve().then(() => (init_paths3(), paths_exports));
  const project = readProject2(name2);
  const preset = getPreset2(project.preset);
  const dest = path35.join(projectDir2(name2), "character.psd");
  const manifest = {
    layers: preset.layers.map((layer) => ({
      name: layer.name,
      file: layerPath2(name2, layer.id)
    }))
  };
  const manifestPath = path35.join(projectDir2(name2), "_pack.json");
  fs34.writeFileSync(manifestPath, JSON.stringify(manifest), "utf8");
  await runPython(["pack", "--manifest", manifestPath, "--output", dest], signal);
  return dest;
}

// packages/core/src/live2d/generate.ts
function loadLibrary() {
  return JSON.parse(fs35.readFileSync(LIVE2D_PATHS.promptLib, "utf8"));
}
async function generateReference(name2, signal) {
  const project = readProject(name2);
  const preset = getPreset(project.preset);
  const lib = loadLibrary();
  const promptId = await comfySubmit(
    lib,
    referencePrompt(project, preset),
    negativePrompt(project, preset),
    project.seed,
    { signal }
  );
  const result = await comfyWait2(promptId, { signal });
  const file = result.files[0];
  if (!file) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE\u53C2\u8003\u56FE");
  await comfyDownload2(file, referencePath(name2), { signal });
}
async function splitFromReference(name2, signal) {
  const project = readProject(name2);
  const preset = getPreset(project.preset);
  const ref = referencePath(name2);
  if (!fs35.existsSync(ref)) throw new Error("\u8FD8\u6CA1\u6709\u53C2\u8003\u7ACB\u7ED8\uFF0C\u4E0D\u80FD\u5206\u4EF6");
  const out = path36.join(projectDir(name2), "layers");
  fs35.mkdirSync(out, { recursive: true });
  await runPython(
    ["split", "--input", ref, "--output", out, "--ids", preset.layers.map((layer) => layer.id).join(",")],
    signal
  );
}
async function runGenerate(options) {
  const project = readProject(options.name);
  const preset = getPreset(project.preset);
  if (!preset.available) throw new Error(`${preset.label}\u662F\u4E0B\u4E00\u671F\u7684\u9884\u8BBE\uFF0C\u8FD9\u4E00\u671F\u8FD8\u4E0D\u80FD\u751F\u6210`);
  const only = new Set(options.only ?? []);
  const wantReference = only.size === 0 || only.has("reference");
  const layerIds = preset.layers.map((layer) => layer.id).filter((id) => only.size === 0 ? true : only.has(id));
  for (const id of only) {
    if (id !== "reference" && !preset.layers.some((layer) => layer.id === id)) {
      throw new Error(`\u9884\u8BBE\u91CC\u6CA1\u6709\u56FE\u5C42 ${id}`);
    }
  }
  const steps = [];
  if (wantReference && (options.force || !fs35.existsSync(referencePath(options.name)))) {
    steps.push({ kind: "reference", label: "\u53C2\u8003\u7ACB\u7ED8" });
  }
  if (layerIds.some((id) => options.force || !fs35.existsSync(layerPath(options.name, id)))) {
    steps.push({ kind: "split", label: "\u53C2\u8003\u56FE\u5206\u4EF6" });
  }
  if (!steps.length) {
    options.onProgress?.({ message: "\u53C2\u8003\u56FE\u548C\u90E8\u4EF6\u90FD\u5728\uFF0C\u6CA1\u6709\u8981\u91CD\u8DD1\u7684", done: 0, total: 0 });
    return;
  }
  if (steps.some((step) => step.kind === "reference") && !await comfyAlive()) {
    throw new Error("ComfyUI \u6CA1\u5728\u542C\uFF08127.0.0.1:8188\uFF09\u3002\u5148\u53BB\u300C\u670D\u52A1\u76D1\u542C\u300D\u628A\u5B83\u542F\u52A8\uFF0C\u518D\u56DE\u6765\u51FA\u56FE\u3002");
  }
  let done = 0;
  for (const step of steps) {
    if (options.signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
    options.onProgress?.({
      message: step.kind === "reference" ? "\u6B63\u5728\u751F\u6210\u53C2\u8003\u7ACB\u7ED8" : "\u6B63\u5728\u4ECE\u53C2\u8003\u56FE\u5207\u5F00",
      done,
      total: steps.length
    });
    if (step.kind === "reference") await generateReference(options.name, options.signal);
    else await splitFromReference(options.name, options.signal);
    done += 1;
    options.onProgress?.({
      message: step.kind === "reference" ? "\u53C2\u8003\u7ACB\u7ED8\u5DF2\u843D\u76D8" : "\u90E8\u4EF6\u5DF2\u4ECE\u53C2\u8003\u56FE\u5207\u5F00",
      done,
      total: steps.length
    });
  }
}

// packages/core/src/live2d/jobs.ts
init_paths3();
init_project2();

// packages/core/src/live2d/psd2live.ts
init_paths3();
import { spawn as spawn4 } from "node:child_process";
import fs36 from "node:fs";
import path37 from "node:path";
var EXE_NAMES = /* @__PURE__ */ new Set(["psd2live.exe", "psd2live.bat", "psd2live.cmd"]);
function findPsd2Live(root = LIVE2D_PATHS.tool) {
  if (!fs36.existsSync(root)) return null;
  const found = [];
  walk(root, 0, found);
  found.sort((a, b) => score(b) - score(a) || a.length - b.length);
  const hit = found[0];
  if (!hit) return null;
  const lower = path37.basename(hit).toLowerCase();
  if (lower.endsWith(".bat") || lower.endsWith(".cmd")) {
    return { command: hit, prefixArgs: [], cwd: path37.dirname(hit) };
  }
  return { command: hit, prefixArgs: [], cwd: path37.dirname(hit) };
}
function score(file) {
  const base2 = path37.basename(file).toLowerCase();
  if (base2 === "psd2live.exe") return 3;
  if (base2 === "psd2live.bat" || base2 === "psd2live.cmd") return 2;
  return 1;
}
function walk(dir, depth, found) {
  if (depth > 4) return;
  let entries = [];
  try {
    entries = fs36.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path37.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, depth + 1, found);
    else if (EXE_NAMES.has(entry.name.toLowerCase())) found.push(full);
  }
}
function modelExportArgs(psd, outDir) {
  return ["--input", psd, "--output", outDir, "--lang", "zh"];
}
function runPsd2Live(bin, args, signal, onLine) {
  return new Promise((resolve, reject2) => {
    const child = spawn4(bin.command, [...bin.prefixArgs, ...args], {
      cwd: bin.cwd,
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1" }
    });
    let stdout = "";
    let stderr = "";
    let buffer = "";
    const onAbort = () => {
      child.kill();
      reject2(new Error("\u5DF2\u53D6\u6D88"));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    const take = (chunk, into) => {
      if (into === "out") stdout += chunk;
      else stderr += chunk;
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const text = line.trim();
        if (text) onLine?.(text.slice(0, 400));
      }
    };
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => take(String(chunk), "out"));
    child.stderr.on("data", (chunk) => take(String(chunk), "err"));
    child.on("error", (err) => {
      signal?.removeEventListener("abort", onAbort);
      reject2(err);
    });
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) return;
      if (code === 0) resolve({ stdout, stderr });
      else {
        const tail = (stderr || stdout).trim().slice(-1500);
        reject2(new Error(tail || `PSD2Live \u9000\u51FA ${code}`));
      }
    });
  });
}
var PREVIEW_EXT = [".mp4", ".webm", ".gif"];
function listFiles(dir) {
  const files = [];
  for (const entry of fs36.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) files.push(entry.name);
    else if (entry.isDirectory()) {
      const nested = path37.join(dir, entry.name);
      for (const child of fs36.readdirSync(nested)) {
        if (fs36.statSync(path37.join(nested, child)).isFile()) files.push(`${entry.name}/${child}`);
      }
    }
  }
  return files.sort();
}
function describeOutput(dir) {
  if (!fs36.existsSync(dir)) return { files: [], preview: null, note: "\u6CA1\u6709\u8F93\u51FA\u76EE\u5F55" };
  const files = listFiles(dir);
  const previewName = files.find((name2) => PREVIEW_EXT.some((ext) => name2.toLowerCase().endsWith(ext))) ?? null;
  const hasModel = files.some((name2) => name2.endsWith(".moc3"));
  const hasRuntime = files.some((name2) => name2.endsWith(".model3.json"));
  const hasProject = files.some((name2) => name2.endsWith(".cmo3"));
  if (!hasModel || !hasRuntime || !hasProject) {
    throw new Error(
      `PSD2Live \u6CA1\u6709\u4EA4\u51FA\u5B8C\u6574\u6A21\u578B\u5305\u3002\u76EE\u5F55\u91CC\u6709\uFF1A${files.join(", ") || "\uFF08\u7A7A\uFF09"}`
    );
  }
  const note = previewName ? "\u5F85\u673A\u5FAA\u73AF\u5DF2\u5BFC\u51FA\uFF0C\u53EF\u4EE5\u76F4\u63A5\u64AD\u653E\u3002" : "\u6A21\u578B\u5305\u5DF2\u5BFC\u51FA\u3002\u8FD9\u4E00\u7248\u547D\u4EE4\u884C\u6CA1\u6709\u4EA4\u51FA\u5F85\u673A\u89C6\u9891\uFF0C\u64AD\u653E\u8981\u6253\u5F00 PSD2Live\u3002";
  return {
    files: files.map((name2) => `output/${name2}`),
    preview: previewName ? `output/${previewName}` : null,
    note
  };
}

// packages/core/src/live2d/jobs.ts
function registry3() {
  const g = globalThis;
  if (!g.__live2dJobs) g.__live2dJobs = { jobs: /* @__PURE__ */ new Map(), controllers: /* @__PURE__ */ new Map() };
  return g.__live2dJobs;
}
function nowIso2() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function touch2(job, message) {
  job.events.push({ at: nowIso2(), message });
  if (job.events.length > 400) job.events.splice(0, job.events.length - 400);
  job.updatedAt = nowIso2();
}
var BusyError2 = class extends Error {
};
function getJob2(id) {
  return registry3().jobs.get(id) ?? null;
}
function runningJob2(project) {
  for (const job of registry3().jobs.values()) {
    if (job.status !== "running") continue;
    if (project && job.project !== project) continue;
    return job;
  }
  return null;
}
function cancelJob3(id) {
  const reg = registry3();
  const job = reg.jobs.get(id);
  if (!job || job.status !== "running") return false;
  reg.controllers.get(id)?.abort();
  job.status = "cancelled";
  job.finishedAt = nowIso2();
  touch2(job, "\u5DF2\u8BF7\u6C42\u53D6\u6D88");
  return true;
}
function startJob3(input) {
  const reg = registry3();
  const busy = runningJob2();
  if (busy) {
    throw new BusyError2(`\u5DF2\u6709 Live2D \u4F5C\u4E1A\u5728\u8DD1\uFF08${busy.action} \xB7 ${busy.project}\uFF09\u3002\u7B49\u5B83\u7ED3\u675F\u6216\u5148\u53D6\u6D88\u3002`);
  }
  readProject(input.project);
  const job = {
    id: `l${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    project: input.project,
    action: input.action,
    status: "running",
    createdAt: nowIso2(),
    updatedAt: nowIso2(),
    events: [],
    progress: { done: 0, total: 0 }
  };
  reg.jobs.set(job.id, job);
  const controller = new AbortController();
  reg.controllers.set(job.id, controller);
  void runDetached2(job, input.only ?? [], Boolean(input.force), controller.signal).catch(() => void 0);
  return job;
}
async function runDetached2(job, only, force, signal) {
  try {
    if (job.action === "generate") {
      await runGenerate({
        name: job.project,
        only,
        force,
        signal,
        onProgress: (event) => {
          job.progress = { done: event.done, total: event.total };
          touch2(job, event.message);
        }
      });
    } else {
      await runExport(job, signal);
    }
    if (signal.aborted) return;
    job.status = "succeeded";
    job.finishedAt = nowIso2();
    touch2(job, "\u5B8C\u6210");
  } catch (err) {
    if (signal.aborted || job.status === "cancelled") return;
    job.status = "failed";
    job.error = err instanceof Error ? err.message : String(err);
    job.finishedAt = nowIso2();
    touch2(job, job.error);
  }
}
async function runExport(job, signal) {
  const { projectView: projectView3 } = await Promise.resolve().then(() => (init_project2(), project_exports));
  const view = projectView3(job.project);
  if (view.exportBlocker) throw new Error(view.exportBlocker);
  const bin = findPsd2Live();
  if (!bin) {
    throw new Error("\u8FD8\u6CA1\u88C5 PSD2Live\u3002\u628A\u4FBF\u643A\u5305\u89E3\u538B\u5230 tools/psd2live\uFF0C\u91CC\u9762\u8981\u6709 PSD2Live.exe\u3002");
  }
  touch2(job, "\u6B63\u5728\u5408\u6210 PSD");
  const psd = await packPsd(job.project, signal);
  const outDir = path38.join(projectDir(job.project), "output");
  fs37.rmSync(outDir, { recursive: true, force: true });
  fs37.mkdirSync(outDir, { recursive: true });
  touch2(job, "\u6B63\u5728\u8C03\u7528 PSD2Live");
  await runPsd2Live(bin, modelExportArgs(psd, outDir), signal, (line) => touch2(job, line));
  const described = describeOutput(outDir);
  setExport(job.project, { at: nowIso2(), ...described });
  touch2(job, described.note);
}

// packages/core/src/live2d/http.ts
init_preset();
init_project2();
var TYPES = {
  ".png": "image/png",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".json": "application/json"
};
function json3(body, status = 200) {
  return Response.json(body, { status });
}
function messageOf3(error) {
  return error instanceof Error ? error.message : String(error);
}
function jsonError(error, status = 400) {
  return json3({ error: messageOf3(error) }, error instanceof BusyError2 ? 409 : status);
}
async function bodyOf2(request) {
  return await request.json();
}
function pngSize(buf) {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
function live2dCollectionGet() {
  try {
    return json3({
      projects: listProjects2(),
      presets: loadPresets().map((preset) => ({
        id: preset.id,
        label: preset.label,
        available: preset.available,
        note: preset.note ?? ""
      }))
    });
  } catch (error) {
    return json3({ error: messageOf3(error) }, 500);
  }
}
async function live2dCollectionPost(request) {
  try {
    const body = await bodyOf2(request);
    if (body.action !== "create") return json3({ error: "\u672A\u77E5\u64CD\u4F5C" }, 400);
    const project = createProject2({
      name: String(body.name ?? ""),
      title: body.title == null ? void 0 : String(body.title),
      prompt: String(body.prompt ?? ""),
      preset: body.preset == null ? void 0 : String(body.preset),
      seed: body.seed == null || body.seed === "" ? void 0 : Number(body.seed)
    });
    return json3({ project, projects: listProjects2() });
  } catch (error) {
    return json3({ error: messageOf3(error) }, 400);
  }
}
function live2dProjectGet(name2) {
  try {
    return json3(projectView2(name2, runningJob2(name2)?.id ?? null));
  } catch (error) {
    return jsonError(error);
  }
}
async function live2dProjectPost(request, name2) {
  try {
    const body = await bodyOf2(request);
    const action = String(body.action ?? "");
    if (action === "update") {
      const denoise = body.denoise && typeof body.denoise === "object" ? body.denoise : void 0;
      const view = projectView2(
        updateProject(name2, {
          title: body.title == null ? void 0 : String(body.title),
          prompt: body.prompt == null ? void 0 : String(body.prompt),
          negative: body.negative == null ? void 0 : String(body.negative),
          seed: body.seed == null || body.seed === "" ? void 0 : Number(body.seed),
          confirmed: body.confirmed == null ? void 0 : Boolean(body.confirmed),
          denoise
        }).name,
        runningJob2(name2)?.id ?? null
      );
      return json3(view);
    }
    if (action === "generate" || action === "export") {
      const only = Array.isArray(body.only) ? body.only.map((item) => String(item)) : [];
      const job = startJob3({
        project: name2,
        action,
        only,
        force: Boolean(body.force)
      });
      return json3({ job, view: projectView2(name2, job.id) });
    }
    if (action === "cancel") {
      const id = String(body.jobId ?? "");
      if (!cancelJob3(id)) return json3({ error: "\u6CA1\u6709\u53EF\u53D6\u6D88\u7684\u4F5C\u4E1A" }, 400);
      return json3({ view: projectView2(name2, null) });
    }
    return json3({ error: "\u672A\u77E5\u64CD\u4F5C" }, 400);
  } catch (error) {
    return jsonError(error);
  }
}
function live2dMediaGet(request, name2) {
  try {
    const file = new URL(request.url).searchParams.get("file") ?? "";
    const full = resolveMedia(name2, file);
    const ext = path39.extname(full).toLowerCase();
    const type = TYPES[ext] ?? "application/octet-stream";
    const download = new URL(request.url).searchParams.get("download") === "1";
    const body = fs38.readFileSync(full);
    const headers = {
      "Content-Type": type,
      "Cache-Control": "no-store"
    };
    if (download || type === "application/octet-stream") {
      headers["Content-Disposition"] = `attachment; filename="${path39.basename(full)}"`;
    }
    return new Response(body, { headers });
  } catch (error) {
    return json3({ error: messageOf3(error) }, 404);
  }
}
async function live2dReferencePost(request, name2) {
  try {
    projectView2(name2);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json3({ error: "\u6CA1\u6709\u4E0A\u4F20\u6587\u4EF6" }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length < 24 || bytes.toString("ascii", 1, 4) !== "PNG") {
      return json3({ error: "\u53C2\u8003\u56FE\u8BF7\u4E0A\u4F20 PNG" }, 400);
    }
    const dest = referencePath(name2);
    fs38.mkdirSync(path39.dirname(dest), { recursive: true });
    fs38.writeFileSync(dest, bytes);
    writeProject(readProject(name2));
    return json3(projectView2(name2));
  } catch (error) {
    return json3({ error: messageOf3(error) }, 400);
  }
}
async function live2dLayerPost(request, name2) {
  try {
    const form = await request.formData();
    const layerId = String(form.get("layer") ?? "");
    const file = form.get("file");
    if (!(file instanceof File)) return json3({ error: "\u6CA1\u6709\u4E0A\u4F20\u6587\u4EF6" }, 400);
    const view = projectView2(name2);
    const layer = view.layers.find((item) => item.id === layerId);
    if (!layer) return json3({ error: "\u6CA1\u6709\u8FD9\u4E2A\u56FE\u5C42" }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    const size = pngSize(bytes);
    if (!size) return json3({ error: "\u8BF7\u4E0A\u4F20 PNG" }, 400);
    const anchored = Boolean(view.referenceUrl) || view.layers.some((item) => item.ready && item.id !== layerId);
    if (anchored && (size.width !== view.canvas.width || size.height !== view.canvas.height)) {
      return json3(
        { error: `\u8FD9\u5F20\u56FE\u662F ${size.width}\xD7${size.height}\uFF0C\u8981\u548C\u73B0\u6709\u753B\u5E03 ${view.canvas.width}\xD7${view.canvas.height} \u4E00\u6837\u5927` },
        400
      );
    }
    const dest = layerPath(name2, layerId);
    const temp = path39.join(os2.tmpdir(), `live2d-${name2}-${layerId}.png`);
    fs38.writeFileSync(temp, bytes);
    await matteFile(temp, dest);
    fs38.rmSync(temp, { force: true });
    writeProject(readProject(name2));
    return json3(projectView2(name2));
  } catch (error) {
    return json3({ error: messageOf3(error) }, 400);
  }
}
function live2dJobGet(id) {
  const job = getJob2(id);
  if (!job) return json3({ error: "\u6CA1\u6709\u8FD9\u4E2A\u4F5C\u4E1A" }, 404);
  return json3({ job });
}
function live2dJobCancelPost(id) {
  if (!cancelJob3(id)) return json3({ error: "\u6CA1\u6709\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A" }, 400);
  return json3({ job: getJob2(id) });
}

// packages/plugin/src/host/live2d-route.ts
async function send2(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}
function notAllowed2(res, method) {
  return send2(res, Response.json({ error: "method not allowed", method }, { status: 405 }));
}
async function handleLive2d(req, res, path41) {
  if (path41 !== "/live2d" && !path41.startsWith("/live2d/")) return false;
  const method = String(req.method ?? "GET");
  if (path41 === "/live2d") {
    if (method === "GET") return send2(res, live2dCollectionGet());
    if (method === "POST") return send2(res, await live2dCollectionPost(await rawRequest(req)));
    return notAllowed2(res, method);
  }
  const jobCancel = /^\/live2d\/jobs\/([\w-]+)\/cancel$/.exec(path41);
  if (jobCancel) {
    return method === "POST" ? send2(res, live2dJobCancelPost(jobCancel[1])) : notAllowed2(res, method);
  }
  const job = /^\/live2d\/jobs\/([\w-]+)$/.exec(path41);
  if (job) {
    return method === "GET" ? send2(res, live2dJobGet(job[1])) : notAllowed2(res, method);
  }
  const media = /^\/live2d\/([^/]+)\/media$/.exec(path41);
  if (media) {
    if (method !== "GET") return notAllowed2(res, method);
    await writeWebResponse(req, res, live2dMediaGet(await rawRequest(req), decodeURIComponent(media[1])));
    return true;
  }
  const reference = /^\/live2d\/([^/]+)\/reference$/.exec(path41);
  if (reference) {
    return method === "POST" ? send2(res, await live2dReferencePost(await rawRequest(req), decodeURIComponent(reference[1]))) : notAllowed2(res, method);
  }
  const layer = /^\/live2d\/([^/]+)\/layer$/.exec(path41);
  if (layer) {
    return method === "POST" ? send2(res, await live2dLayerPost(await rawRequest(req), decodeURIComponent(layer[1]))) : notAllowed2(res, method);
  }
  const project = /^\/live2d\/([^/]+)$/.exec(path41);
  if (project) {
    const name2 = decodeURIComponent(project[1]);
    if (method === "GET") return send2(res, live2dProjectGet(name2));
    if (method === "POST") return send2(res, await live2dProjectPost(await rawRequest(req), name2));
    return notAllowed2(res, method);
  }
  return send2(res, Response.json({ error: "not found", path: path41 }, { status: 404 }));
}

// packages/core/src/script/logic.ts
var ScriptError = class extends Error {
  /** 稿已经写入 script.json，但这一步确认没有通过。 */
  saved = false;
};
var DEFAULT_SEED = 20260214;
var STEPS = ["theme", "outline", "plot", "prompts"];
var BANNED_SCENE_TERMS2 = [
  "panel 1",
  "panel 2",
  "2x2",
  "four panels",
  "comic page",
  "grid",
  "split screen"
];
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
function confirmLabel(confirmed) {
  if (confirmed.prompts) return "\u63D0\u793A\u8BCD\u5DF2\u786E\u8BA4";
  if (confirmed.plot) return "\u5267\u60C5\u5DF2\u786E\u8BA4";
  if (confirmed.outline) return "\u5927\u7EB2\u5DF2\u786E\u8BA4";
  if (confirmed.theme) return "\u4E3B\u9898\u5DF2\u786E\u8BA4";
  return "\u8FD8\u6CA1\u786E\u8BA4";
}
function formatPanelId(n) {
  return `p${String(n).padStart(2, "0")}`;
}
function panelNumber(id) {
  const matched = /^p(\d+)$/.exec(id);
  return matched ? Number(matched[1]) : 0;
}
function blankConfirmed() {
  return { theme: false, outline: false, plot: false, prompts: false };
}
function asRecord(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ScriptError("\u7A3F\u7684\u683C\u5F0F\u4E0D\u5BF9");
  }
  return raw;
}
function parseScript(raw) {
  const body = asRecord(raw);
  const script = parseDraft(body);
  const flags = asRecord(body.confirmed ?? {});
  script.confirmed = {
    theme: flags.theme === true,
    outline: flags.outline === true,
    plot: flags.plot === true,
    prompts: flags.prompts === true
  };
  if (!script.confirmed.theme) script.confirmed.outline = false;
  if (!script.confirmed.outline) script.confirmed.plot = false;
  if (!script.confirmed.plot) script.confirmed.prompts = false;
  return script;
}
function parseDraft(raw) {
  const body = asRecord(raw);
  if (!Array.isArray(body.pages)) throw new ScriptError("\u7A3F\u91CC\u6CA1\u6709 pages");
  const seenTags = /* @__PURE__ */ new Set();
  const characterTags = [];
  for (const tag of Array.isArray(body.characterTags) ? body.characterTags : []) {
    const name2 = String(tag).trim();
    if (!name2 || seenTags.has(name2)) continue;
    seenTags.add(name2);
    characterTags.push(name2);
  }
  return {
    theme: String(body.theme ?? ""),
    characterTags,
    styleTag: String(body.styleTag ?? "").trim(),
    negativeTag: String(body.negativeTag ?? "").trim(),
    title: String(body.title ?? ""),
    confirmed: blankConfirmed(),
    pages: body.pages.map(parsePage)
  };
}
function parsePage(raw) {
  const body = asRecord(raw);
  if (!Array.isArray(body.panels)) throw new ScriptError("\u6709\u4E00\u9875\u6CA1\u6709 panels");
  return {
    beat: String(body.beat ?? ""),
    plot: String(body.plot ?? ""),
    panels: body.panels.map(parsePanel)
  };
}
function parsePanel(raw) {
  const body = asRecord(raw);
  return { id: String(body.id ?? "").trim(), scene: String(body.scene ?? "") };
}
function pageIds(pages) {
  return pages.map((page) => page.panels.map((panel) => panel.id));
}
function panelCount(pages) {
  return pages.reduce((sum, page) => sum + page.panels.length, 0);
}
function pageShapeProblem(pages) {
  if (pages.length < 1) return "\u81F3\u5C11\u7559\u4E00\u9875";
  const total = panelCount(pages);
  if (total > 64) return "\u6392\u8FDB\u9875\u7684\u683C\u6700\u591A 64";
  for (const page of pages) {
    if (page.panels.length < 1 || page.panels.length > 2) return "\u6BCF\u9875\u53EA\u80FD\u6709 1 \u683C\u6216 2 \u683C";
  }
  return null;
}
function sameIds(left, right) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
function lastPageEdit(oldIds, newIds, oldIdsSet) {
  if (sameIds(oldIds, newIds)) return true;
  if (oldIds.length === 2 && newIds.length === 1 && newIds[0] === oldIds[0]) return true;
  if (oldIds.length === 1 && newIds.length === 2 && newIds[0] === oldIds[0] && (!newIds[1] || !oldIdsSet.has(newIds[1]))) {
    return true;
  }
  return false;
}
function structureProblem(oldPages, newPages) {
  const oldIds = new Set(oldPages.flat());
  const freshPage = (ids) => ids.every((id) => !id || !oldIds.has(id));
  if (newPages.length <= oldPages.length && newPages.every((page, index) => sameIds(page, oldPages[index]))) {
    return null;
  }
  if (newPages.length > oldPages.length && oldPages.every((page, index) => sameIds(page, newPages[index])) && newPages.slice(oldPages.length).every(freshPage)) {
    return null;
  }
  if (newPages.length === oldPages.length && newPages.length > 0) {
    const last = newPages.length - 1;
    const frontSame = newPages.slice(0, last).every((page, index) => sameIds(page, oldPages[index]));
    if (frontSame && lastPageEdit(oldPages[last], newPages[last], oldIds)) return null;
  }
  return "\u5DF2\u7ECF\u4EA4\u63A5\u4E4B\u540E\uFF0C\u53EA\u80FD\u5728\u672B\u5C3E\u52A0\u51CF\u9875\uFF0C\u6216\u53EA\u6539\u6700\u540E\u4E00\u9875\u7684\u683C\u6570";
}
function renumber(pages) {
  let n = 0;
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      n += 1;
      return { id: formatPanelId(n), scene: panel.scene };
    })
  }));
}
function allocateIds(pages, previousIds, reserved) {
  const reservedSet = new Set(reserved);
  let max = 0;
  for (const id of reserved) max = Math.max(max, panelNumber(id));
  const used = new Set(reserved);
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      if (panel.id && previousIds.has(panel.id)) {
        used.add(panel.id);
        return { id: panel.id, scene: panel.scene };
      }
      if (panel.id && reservedSet.has(panel.id)) {
        throw new ScriptError(`\u683C ${panel.id} \u5DF2\u7ECF\u7528\u8FC7\uFF0C\u4E0D\u80FD\u518D\u653E\u56DE\u9875\u91CC`);
      }
      do {
        max += 1;
      } while (used.has(formatPanelId(max)));
      const id = formatPanelId(max);
      used.add(id);
      return { id, scene: panel.scene };
    })
  }));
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
function reconcile(prev, draft, options) {
  const shape = pageShapeProblem(draft.pages);
  if (shape) throw new ScriptError(shape);
  let pages = draft.pages;
  if (!options.handedOff) {
    pages = renumber(pages);
  } else {
    const problem = structureProblem(pageIds(prev.pages), pageIds(pages));
    if (problem) throw new ScriptError(problem);
    const previousIds = new Set(prev.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
    pages = allocateIds(pages, previousIds, options.reservedIds);
  }
  const next = {
    theme: draft.theme,
    characterTags: draft.characterTags,
    styleTag: draft.styleTag,
    negativeTag: draft.negativeTag,
    title: draft.title,
    confirmed: prev.confirmed,
    pages
  };
  next.confirmed = nextConfirmed(prev, next);
  return next;
}
function themeProblems(script, lib) {
  const errors = [];
  if (!script.theme.trim()) errors.push("\u4E3B\u9898\u4E0D\u80FD\u4E3A\u7A7A");
  if (!script.characterTags.length) errors.push("\u81F3\u5C11\u9009\u4E00\u540D\u89D2\u8272");
  for (const tag of script.characterTags) {
    if (!lib.character[tag]) errors.push(`\u89D2\u8272\u300C${tag}\u300D\u4E0D\u5728\u8BCD\u5E93\u91CC`);
  }
  if (!script.styleTag || !lib.style[script.styleTag]) errors.push("\u753B\u98CE\u8981\u9009\u8BCD\u5E93\u91CC\u7684\u4E00\u9879");
  if (!script.negativeTag || !lib.negative[script.negativeTag]) errors.push("\u8D1F\u5411\u8981\u9009\u8BCD\u5E93\u91CC\u7684\u4E00\u9879");
  return errors;
}
function outlineProblems(script) {
  const errors = [];
  if (!script.title.trim()) errors.push("\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A");
  if (!script.pages.length) errors.push("\u81F3\u5C11\u4E00\u9875");
  const total = panelCount(script.pages);
  if (total < 1 || total > 64) errors.push("\u6392\u8FDB\u9875\u7684\u683C\u8981\u5728 1 \u5230 64 \u4E4B\u95F4");
  script.pages.forEach((page, index) => {
    if (!page.beat.trim()) errors.push(`\u7B2C ${index + 1} \u9875\u7684\u63D0\u8981\u4E0D\u80FD\u4E3A\u7A7A`);
    if (page.panels.length < 1 || page.panels.length > 2) errors.push(`\u7B2C ${index + 1} \u9875\u53EA\u80FD\u6709 1 \u683C\u6216 2 \u683C`);
  });
  return errors;
}
function plotProblems(script) {
  const errors = [];
  script.pages.forEach((page, index) => {
    if (!page.plot.trim()) errors.push(`\u7B2C ${index + 1} \u9875\u7684\u5267\u60C5\u4E0D\u80FD\u4E3A\u7A7A`);
  });
  return errors;
}
function sceneProblems(script) {
  const errors = [];
  const seen = /* @__PURE__ */ new Map();
  for (const page of script.pages) {
    for (const panel of page.panels) {
      const scene = panel.scene.trim();
      if (!scene) {
        errors.push(`[${panel.id}] \u753B\u9762\u63CF\u8FF0\u4E0D\u80FD\u4E3A\u7A7A`);
        continue;
      }
      const previous = seen.get(scene);
      if (previous) errors.push(`[${panel.id}] \u753B\u9762\u63CF\u8FF0\u4E0E ${previous} \u76F8\u540C`);
      else seen.set(scene, panel.id);
      const hit = BANNED_SCENE_TERMS2.filter((term) => scene.toLowerCase().includes(term));
      if (hit.length) errors.push(`[${panel.id}] \u5267\u60C5\u6BB5\u542B\u5206\u683C\u8BCD [${hit.join(", ")}]`);
    }
  }
  return errors;
}
function personaOf(tags, character) {
  return tags.map((tag) => (character[tag] ?? "").trim()).filter(Boolean).join(", ");
}
function blankScript(negativeTag = "panel") {
  return {
    theme: "",
    characterTags: [],
    styleTag: "",
    negativeTag,
    title: "",
    confirmed: blankConfirmed(),
    pages: [{ beat: "", plot: "", panels: [{ id: "p01", scene: "" }, { id: "p02", scene: "" }] }]
  };
}
function dialogueByPanel(spec) {
  const found = /* @__PURE__ */ new Map();
  for (const page of spec?.pages ?? []) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) found.set(id, lines);
  }
  return found;
}
function buildHandoffSpec(script, existing, persona) {
  const flat = script.pages.flatMap((page) => page.panels);
  const previous = new Map((existing?.panels ?? []).map((panel) => [panel.id, panel]));
  const scriptIds = new Set(flat.map((panel) => panel.id));
  const panels = flat.map((panel, index) => {
    const prior = previous.get(panel.id);
    if (!prior) return { id: panel.id, title: `\u7B2C${index + 1}\u683C`, scene: panel.scene.trim() };
    const next = { ...prior, scene: panel.scene.trim() };
    delete next.unfilled;
    return next;
  });
  for (const panel of existing?.panels ?? []) {
    if (!scriptIds.has(panel.id)) panels.push(panel);
  }
  const carried = dialogueByPanel(existing);
  const pages = script.pages.map((page, index) => {
    const ids = page.panels.map((panel) => panel.id);
    const dialogue = {};
    for (const id of ids) {
      const lines = carried.get(id);
      if (lines) dialogue[id] = lines;
    }
    const built = { page: index + 1, caption: `\u7B2C${index + 1}\u9875`, panels: ids };
    if (Object.keys(dialogue).length) built.dialogue = dialogue;
    const old = existing?.pages?.[index];
    if (old?.reference && old.panels.length <= ids.length && old.panels.every((id, panelIndex) => id === ids[panelIndex])) {
      built.reference = old.reference;
    }
    return built;
  });
  const spec = {
    ...existing ?? {},
    title: script.title.trim(),
    character_tag: script.characterTags[0] ?? "",
    style_tag: script.styleTag,
    negative_tag: script.negativeTag,
    persona,
    panels,
    pages
  };
  if (!existing) spec.seed = DEFAULT_SEED;
  return spec;
}
function pageDialogueProblems(spec) {
  const errors = [];
  for (const page of spec.pages) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) {
      lines.forEach((line, index) => {
        if (!(line.text ?? "").trim()) {
          errors.push(`[${id}] \u7B2C ${page.page} \u9875\u4E0A\u7B2C ${index + 1} \u6761\u5BF9\u767D\u662F\u7A7A\u7684\uFF08\u5230\u6F2B\u753B\u6784\u5EFA\u91CC\u586B\u4E0A\u6216\u5220\u6389\uFF09`);
        }
      });
    }
  }
  return errors;
}
function stripFixScenes(fixes, ids) {
  const drop = new Set(ids);
  const next = {};
  let changed2 = false;
  for (const [id, fix] of Object.entries(fixes)) {
    if (!drop.has(id) || fix.scene === void 0) {
      next[id] = fix;
      continue;
    }
    changed2 = true;
    if (fix.seed !== void 0) next[id] = { seed: fix.seed };
  }
  return { fixes: next, changed: changed2 };
}

// packages/core/src/script/disk.ts
init_comic();
init_paths2();
import fs39 from "node:fs";
import os3 from "node:os";
import path40 from "node:path";
function scriptFile(name2) {
  return path40.join(comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D")), "script.json");
}
function comicFile(name2) {
  return path40.join(comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D")), "comic.json");
}
function scriptOptions() {
  const lib = loadPromptLib();
  const usable = (key) => !key.startsWith("_");
  return {
    characters: Object.entries(lib.character).filter(([key]) => usable(key)).map(([tag, text]) => ({ tag, text })),
    styles: Object.keys(lib.style).filter(usable),
    negatives: Object.keys(lib.negative).filter(usable)
  };
}
function handedOff(name2) {
  return fs39.existsSync(comicFile(name2));
}
function reservedIds(name2, script) {
  const ids = new Set(script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  if (handedOff(name2)) {
    for (const panel of loadSpec(name2).spec.panels) ids.add(panel.id);
  }
  return [...ids];
}
function readScript(name2) {
  const file = scriptFile(name2);
  if (!fs39.existsSync(file)) throw new ScriptError(`\u627E\u4E0D\u5230\u6F2B\u753B\u811A\u672C: ${name2}`);
  try {
    return parseScript(JSON.parse(fs39.readFileSync(file, "utf8")));
  } catch (err) {
    if (err instanceof ScriptError) throw err;
    throw new ScriptError(`script.json \u4E0D\u662F\u5408\u6CD5 JSON: ${err instanceof Error ? err.message : err}`);
  }
}
function writeScript(name2, script) {
  const file = scriptFile(name2);
  fs39.mkdirSync(path40.dirname(file), { recursive: true });
  fs39.writeFileSync(file, `${JSON.stringify(script, null, 1)}
`, "utf8");
}
function listScripts() {
  const root = COMIC_PATHS.projects;
  if (!fs39.existsSync(root)) return [];
  const out = [];
  for (const entry of fs39.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path40.join(root, entry.name, "script.json");
    if (!fs39.existsSync(file)) continue;
    try {
      const script = parseScript(JSON.parse(fs39.readFileSync(file, "utf8")));
      out.push({
        name: entry.name,
        title: script.title.trim() || entry.name,
        theme: script.theme.trim(),
        pageCount: script.pages.length,
        panelCount: panelCount(script.pages),
        confirmed: script.confirmed,
        label: confirmLabel(script.confirmed),
        handedOff: fs39.existsSync(path40.join(root, entry.name, "comic.json")),
        updatedAt: fs39.statSync(file).mtime.toISOString()
      });
    } catch {
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
function loadScript(name2) {
  return { script: readScript(name2), handedOff: handedOff(name2) };
}
function createScript(name2) {
  const safe = assertSafeName(name2, "\u9879\u76EE\u540D");
  const file = scriptFile(safe);
  if (fs39.existsSync(file)) return { name: safe, existed: true };
  if (fs39.existsSync(comicFile(safe))) {
    throw new ScriptError(`\u5DF2\u6709\u6F2B\u753B\u9879\u76EE\u300C${safe}\u300D\uFF0C\u8FD9\u4E2A\u5DE5\u5177\u4E0D\u63A5\u624B\u624B\u5EFA\u7684\u7A3F`);
  }
  const options = scriptOptions();
  const negative = options.negatives.includes("panel") ? "panel" : options.negatives[0] ?? "panel";
  writeScript(safe, blankScript(negative));
  return { name: safe, existed: false };
}
function saveDraft(name2, draft) {
  const prev = readScript(name2);
  const next = reconcile(prev, parseDraft(draft), {
    handedOff: handedOff(name2),
    reservedIds: reservedIds(name2, prev)
  });
  writeScript(name2, next);
  return next;
}
function confirmStep(name2, step, draft) {
  const saved = saveDraft(name2, draft);
  try {
    const prior = previousStep(step);
    if (prior && !saved.confirmed[prior]) {
      throw new ScriptError(`\u5148\u786E\u8BA4${stepName(prior)}`);
    }
    const lib = loadPromptLib();
    const problems = step === "theme" ? themeProblems(saved, lib) : step === "outline" ? outlineProblems(saved) : step === "plot" ? plotProblems(saved) : sceneProblems(saved);
    if (problems.length) throw new ScriptError(problems.join("\n"));
    if (step === "prompts") handoff(name2, saved);
    const next = { ...saved, confirmed: { ...saved.confirmed, [step]: true } };
    writeScript(name2, next);
    return next;
  } catch (err) {
    if (err instanceof ScriptError) err.saved = true;
    else {
      const wrapped = new ScriptError(err instanceof Error ? err.message : String(err));
      wrapped.saved = true;
      throw wrapped;
    }
    throw err;
  }
}
function validateInTemp(spec, fixes) {
  const dir = fs39.mkdtempSync(path40.join(os3.tmpdir(), "comic-script-"));
  try {
    const specPath = path40.join(dir, "comic.json");
    fs39.writeFileSync(specPath, `${JSON.stringify(spec, null, 1)}
`, "utf8");
    fs39.writeFileSync(path40.join(dir, "fixes.json"), `${JSON.stringify(fixes, null, 1)}
`, "utf8");
    return validate({ specPath }).errors;
  } finally {
    fs39.rmSync(dir, { recursive: true, force: true });
  }
}
function handoff(name2, script) {
  const existing = handedOff(name2) ? loadSpec(name2).spec : null;
  const lib = loadPromptLib();
  const persona = personaOf(script.characterTags, lib.character);
  const spec = buildHandoffSpec(script, existing, persona);
  const specPath = comicFile(name2);
  const fixes = existing ? loadFixes(specPath) : {};
  const stripped = stripFixScenes(fixes, script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  const errors = [...pageDialogueProblems(spec), ...validateInTemp(spec, stripped.fixes)];
  if (errors.length) throw new ScriptError(errors.join("\n"));
  const dir = path40.dirname(specPath);
  fs39.mkdirSync(panelsDir(specPath), { recursive: true });
  fs39.mkdirSync(pagesDir(specPath), { recursive: true });
  writeSpecFile(specPath, spec);
  const layout = path40.join(dir, "layout.json");
  if (!fs39.existsSync(layout)) writeLayoutFile(layout, DEFAULT_LAYOUT);
  if (existing && stripped.changed) saveFixes(specPath, stripped.fixes);
}

// packages/core/src/script/http.ts
var STEPS2 = /* @__PURE__ */ new Set(["theme", "outline", "plot", "prompts"]);
function json4(body, status = 200) {
  return Response.json(body, { status });
}
function messageOf4(error) {
  return error instanceof Error ? error.message : String(error);
}
function statusOf(error, fallback) {
  return error instanceof ScriptError ? fallback : 500;
}
function scriptCollectionGet() {
  try {
    return json4({ scripts: listScripts(), options: scriptOptions() });
  } catch (error) {
    return json4({ error: messageOf4(error) }, 500);
  }
}
async function scriptCollectionPost(request) {
  try {
    const body = await request.json();
    if (body.action !== "create") return json4({ error: "\u672A\u77E5\u64CD\u4F5C" }, 400);
    const created = createScript(String(body.name ?? ""));
    return json4({ ...created, scripts: listScripts() });
  } catch (error) {
    return json4({ error: messageOf4(error) }, statusOf(error, 400));
  }
}
function scriptDetailGet(name2) {
  try {
    return json4(loadScript(name2));
  } catch (error) {
    return json4({ error: messageOf4(error) }, statusOf(error, 404));
  }
}
async function scriptDetailPost(request, name2) {
  try {
    const body = await request.json();
    const action = String(body.action ?? "");
    if (action === "save") {
      const script = saveDraft(name2, body.draft);
      return json4({ script, handedOff: loadScript(name2).handedOff });
    }
    if (action === "confirm") {
      const step = String(body.step ?? "");
      if (!STEPS2.has(step)) throw new ScriptError("\u672A\u77E5\u7684\u786E\u8BA4\u6B65\u9AA4");
      const script = confirmStep(name2, step, body.draft);
      return json4({ script, handedOff: loadScript(name2).handedOff });
    }
    throw new ScriptError("\u672A\u77E5\u64CD\u4F5C");
  } catch (error) {
    const saved = error instanceof ScriptError && error.saved;
    let script = null;
    let handedOff2 = false;
    if (saved) {
      try {
        const loaded2 = loadScript(name2);
        script = loaded2.script;
        handedOff2 = loaded2.handedOff;
      } catch {
        script = null;
      }
    }
    return json4({ error: messageOf4(error), script, handedOff: handedOff2 }, statusOf(error, 400));
  }
}

// packages/plugin/src/host/script-route.ts
async function send3(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
}
async function handleScript(req, res, path41) {
  if (path41 !== "/script" && !path41.startsWith("/script/")) return false;
  const method = String(req.method ?? "GET");
  if (path41 === "/script" && method === "GET") {
    await send3(res, scriptCollectionGet());
    return true;
  }
  if (path41 === "/script" && method === "POST") {
    await send3(res, await scriptCollectionPost(await nodeRequest(req)));
    return true;
  }
  const detail = /^\/script\/([^/]+)$/.exec(path41);
  if (!detail) {
    await send3(res, Response.json({ error: "not found", path: path41 }, { status: 404 }));
    return true;
  }
  const name2 = decodeURIComponent(detail[1]);
  if (method === "GET") {
    await send3(res, scriptDetailGet(name2));
    return true;
  }
  if (method === "POST") {
    await send3(res, await scriptDetailPost(await nodeRequest(req), name2));
    return true;
  }
  await send3(res, Response.json({ error: "method not allowed", method }, { status: 405 }));
  return true;
}

// packages/plugin/src/host/tools.ts
init_services();
var SERVICE_ACTIONS = /* @__PURE__ */ new Set(["list", "start", "stop", "open"]);
var JOB_ACTIONS = /* @__PURE__ */ new Set(["start", "status", "cancel", "log", "continue"]);
var COMIC_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "gen", "compose", "validate", "export", "models", "models-use", "loras"]);
var SCRIPT_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "create", "save", "confirm"]);
var DUB_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "bind", "unbind", "preview", "export", "job"]);
var LIVE2D_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "create", "update", "generate", "export", "cancel", "job"]);
var ASSET_BASE2 = "/dsh-local/ws/comic";
function textResult(value) {
  return [{ type: "text", text: JSON.stringify(value, null, 2) }];
}
function reject(error) {
  return { ok: false, error };
}
function wsServiceTool() {
  return {
    name: "ws_service",
    description: "\u7BA1\u7406\u672C\u673A GPU \u670D\u52A1\uFF08ComfyUI\u3001IndexTTS\u3001RVC\u3001UVR5\u3001GPT-SoVITS\uFF09\u3002action=list \u5217\u51FA\u7AEF\u53E3\u4E0E\u662F\u5426\u5728\u542C\uFF1Bstart \u542F\u52A8\uFF1Bstop \u505C\u6B62\uFF08\u542B\u4E0D\u662F\u672C\u63D2\u4EF6\u542F\u52A8\u7684\u8FDB\u7A0B\uFF09\uFF1Bopen \u542F\u52A8\u5E76\u9489\u4F4F GPU\uFF0C\u8FD4\u56DE\u9875\u9762\u5730\u5740\u3002\u663E\u5361\u88AB\u5360\u65F6\u8FD4\u56DE code=gpu_busy \u4E0E blocker\uFF0C\u5148 stop \u90A3\u4E2A\u670D\u52A1\u518D\u91CD\u8BD5\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "start", "stop", "open"],
          description: "list \u4E0D\u9700\u8981 id\uFF1B\u5176\u4F59\u52A8\u4F5C\u9700\u8981 id"
        },
        id: {
          type: "string",
          description: "comfyui | indextts | indextts-worker | rvc | uvr | gptsovits"
        }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = args?.action ?? "";
      if (!SERVICE_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001start\u3001stop \u6216 open");
      if (action === "list") return { ok: true, services: await serviceViews() };
      if (!args.id) return reject("start / stop / open \u9700\u8981 id");
      const result = await runServiceAction(args.id, action);
      return result.body;
    }
  };
}
function wsJobTool() {
  return {
    name: "ws_job",
    description: "\u63D0\u4EA4\u6216\u67E5\u770B\u901A\u7528\u4F5C\u4E1A\uFF08\u6587\u751F\u56FE image\u3001\u5FF5\u7A3F tts\u3001\u89D2\u8272\u6784\u5EFA character\uFF09\u3002action=start \u63D0\u4EA4\u5E76\u8FDB\u5165\u961F\u5217\uFF1Bstatus \u770B\u72B6\u6001\uFF1Blog \u770B\u65E5\u5FD7\u5C3E\u90E8\uFF1Bcancel \u53D6\u6D88\u6392\u961F\u6216\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1Bcontinue \u5728\u89D2\u8272\u8BD5\u542C\u540E\u7EE7\u7EED\u8BAD\u7EC3\u3002\u5EFA\u6A21\uFF08model\uFF09\u9700\u8981\u4E0A\u4F20\u56FE\u7247\uFF0C\u8FD9\u4E00\u7248\u5DE5\u5177\u4E0D\u63A5\u53D7\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["start", "status", "cancel", "log", "continue"]
        },
        id: { type: "string", description: "status / log / cancel / continue \u5FC5\u586B" },
        type: { type: "string", enum: ["image", "tts", "character", "model"], description: "start \u5FC5\u586B" },
        image: { type: "string", description: "\u5EFA\u6A21\u7528\u7684\u672C\u5730\u56FE\u7247\u7EDD\u5BF9\u8DEF\u5F84" },
        faces: { type: "number", description: "\u5EFA\u6A21\u9762\u6570\uFF0C\u9ED8\u8BA4 16000\uFF0C\u8303\u56F4 500\u201320000" },
        positive: { type: "string", description: "\u6587\u751F\u56FE\u6B63\u5411\u63D0\u793A\u8BCD" },
        negative: { type: "string" },
        seed: { description: "\u6570\u5B57\uFF0C\u6216\u7A7A\u5B57\u7B26\u4E32\u8868\u793A\u968F\u673A" },
        width: { type: "number" },
        height: { type: "number" },
        character: { type: "string", description: "\u5FF5\u7A3F\u6216\u89D2\u8272\u6784\u5EFA\u7684\u89D2\u8272\u540D" },
        text: { type: "string", description: "\u5FF5\u7A3F\u6587\u7A3F" },
        lang: { type: "string", enum: ["ZH", "JA"] },
        sources: {
          type: "array",
          items: { type: "string" },
          description: "\u89D2\u8272\u6784\u5EFA\u7684\u672C\u5730\u97F3\u89C6\u9891\u7EDD\u5BF9\u8DEF\u5F84"
        },
        uvr: { type: "string" },
        f0Lo: { type: "number" },
        f0Hi: { type: "number" },
        keep: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u7559\u4E0B\u7684\u7247\u6BB5\u540D" },
        restore: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u4ECE\u97F3\u9AD8\u4E0D\u7B26\u91CC\u635E\u56DE\u7684\u7247\u6BB5\u540D" },
        ref: { type: "string", description: "continue\uFF1A\u53C2\u8003\u97F3\u7247\u6BB5\u540D\uFF0C\u53EF\u7701\u7565" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!JOB_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F start\u3001status\u3001cancel\u3001log \u6216 continue");
      const id = typeof args.id === "string" ? args.id : "";
      if (action === "status" || action === "log") {
        if (!id) return reject(`${action} \u9700\u8981 id`);
        return jobStatus(id).body;
      }
      if (action === "cancel") {
        if (!id) return reject("cancel \u9700\u8981 id");
        return (await cancelJobAction(id)).body;
      }
      if (action === "continue") {
        if (!id) return reject("continue \u9700\u8981 id");
        const result = await continueJobAction(id, {
          keep: Array.isArray(args.keep) ? args.keep.map(String) : [],
          restore: Array.isArray(args.restore) ? args.restore.map(String) : [],
          ref: typeof args.ref === "string" ? args.ref : null
        });
        return result.body;
      }
      const type = String(args.type ?? "");
      if (!type) return reject("start \u9700\u8981 type");
      const body = { type };
      for (const key of ["positive", "negative", "seed", "width", "height", "character", "text", "lang", "sources", "uvr", "f0Lo", "f0Hi", "image", "faces"]) {
        if (args[key] !== void 0) body[key] = args[key];
      }
      return (await submitJob(body)).body;
    }
  };
}
function wsComicTool() {
  return {
    name: "ws_comic",
    description: "\u64CD\u4F5C\u6F2B\u753B\u9879\u76EE\u3002action=list \u5217\u9879\u76EE\uFF1Bdetail \u8BFB\u4E00\u90E8\u7684\u5206\u683C\u4E0E\u6210\u54C1\uFF1Bvalidate \u505A\u5951\u7EA6\u6821\u9A8C\uFF1Bgen \u9010\u683C\u51FA\u56FE\uFF1Bcompose \u62FC\u9875\uFF1Bexport \u5BFC\u51FA\u6210\u54C1 zip \u5E76\u8FD4\u56DE\u843D\u76D8\u8DEF\u5F84\u3002models \u5217\u51FA\u5E95\u6A21\uFF1Bmodels-use \u628A\u8BCD\u5E93\u9ED8\u8BA4\u7248\u672C\u6539\u6210 id\uFF1Bloras \u5217\u51FA LoRA \u4E0E\u95EE\u9898\u3002gen / compose \u4F1A\u5360 GPU\uFF0C\u8C03\u7528\u524D\u5148 validate\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "detail", "gen", "compose", "validate", "export", "models", "models-use", "loras"] },
        project: { type: "string", description: "\u9879\u76EE\u76EE\u5F55\u540D\u3002\u9664 list\u3001models\u3001models-use\u3001loras \u5916\u5FC5\u586B" },
        id: { type: "string", description: "models-use \u8981\u8BBE\u6210\u9ED8\u8BA4\u7684\u5E95\u6A21\u7248\u672C id" },
        run: { type: "string", description: "\u53D8\u4F53\u7EC4\u540D\u3002\u7701\u7565\u8868\u793A\u57FA\u51C6\u9879\u76EE" },
        only: { type: "array", items: { type: "string" }, description: "gen \u65F6\u53EA\u51FA\u8FD9\u4E9B\u683C" },
        force: { type: "boolean" },
        panels: { type: "boolean", description: "export \u65F6\u8FDE\u5206\u683C\u539F\u56FE" },
        spec: { type: "boolean", description: "export \u65F6\u8FDE comic.json \u7B49\u89C4\u683C\u6587\u4EF6" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!COMIC_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001gen\u3001compose\u3001validate\u3001export\u3001models\u3001models-use \u6216 loras");
      if (action === "list") return (await comicCollectionGet()).json();
      if (action === "models") return modelsGet().json();
      if (action === "loras") return lorasGet().json();
      if (action === "models-use") {
        const id = String(args.id ?? "");
        if (!id) return reject("models-use \u9700\u8981 id");
        const response2 = await modelsPost(new Request("http://127.0.0.1/models", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "use", id })
        }));
        const body = await response2.json();
        return response2.ok ? body : { ok: false, ...body };
      }
      const project = String(args.project ?? "");
      if (!project) return reject(`${action} \u9700\u8981 project`);
      const run2 = args.run == null || args.run === "" ? null : String(args.run);
      const query = run2 ? `?run=${encodeURIComponent(run2)}` : "";
      if (action === "detail") {
        const response2 = await comicDetailGet(new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/detail${query}`), project, ASSET_BASE2);
        return response2.json();
      }
      if (action === "validate" || action === "gen" || action === "compose") {
        const response2 = await comicJobsPost(
          new Request("http://127.0.0.1/comic/jobs", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              project,
              run: run2,
              action: action === "gen" ? "generate" : action === "compose" ? "compose" : "validate",
              only: Array.isArray(args.only) ? args.only : [],
              force: Boolean(args.force)
            })
          })
        );
        const body = await response2.json();
        return response2.ok ? body : { ok: false, ...body };
      }
      const exportQuery = `${query}${query ? "&" : "?"}${args.panels ? "panels=1&" : ""}${args.spec ? "spec=1" : ""}`;
      const response = await comicExportGet(
        new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/export${exportQuery}`),
        project
      );
      if (!response.ok) return { ok: false, ...await response.json() };
      return {
        ok: true,
        pages: Number(response.headers.get("x-export-pages") ?? 0),
        bytes: Number(response.headers.get("x-export-bytes") ?? 0),
        recomposed: response.headers.get("x-export-recomposed") === "1"
      };
    }
  };
}
function wsScriptTool() {
  return {
    name: "ws_script",
    description: "\u64CD\u4F5C\u6F2B\u753B\u811A\u672C\uFF08\u5199\u7A3F\u9636\u6BB5\u7684 script.json\uFF09\u3002action=list \u5217\u811A\u672C\uFF1Bdetail \u8BFB\u4E00\u4EFD\uFF1Bcreate \u65B0\u5EFA\uFF1Bsave \u5B58\u8349\u7A3F\uFF1Bconfirm \u786E\u8BA4\u67D0\u4E00\u6B65\uFF08theme / outline / plot / prompts\uFF09\u3002\u4E0D\u51FA\u56FE\uFF0C\u4E5F\u4E0D\u5199\u6F2B\u753B\u5BF9\u767D\u2014\u2014\u90A3\u662F ws_comic \u7684\u4E8B\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "detail", "create", "save", "confirm"] },
        name: { type: "string", description: "\u811A\u672C\u76EE\u5F55\u540D\uFF1B\u9664 list \u5916\u5FC5\u586B" },
        step: { type: "string", enum: ["theme", "outline", "plot", "prompts"], description: "confirm \u5FC5\u586B" },
        draft: { type: "object", additionalProperties: true, description: "save / confirm \u7684\u8349\u7A3F\u5BF9\u8C61" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!SCRIPT_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001create\u3001save \u6216 confirm");
      if (action === "list") return (await scriptCollectionGet()).json();
      const name2 = String(args.name ?? "");
      if (!name2) return reject(`${action} \u9700\u8981 name`);
      if (action === "detail") return (await scriptDetailGet(name2)).json();
      const headers = { "content-type": "application/json" };
      if (action === "create") {
        const response2 = await scriptCollectionPost(
          new Request("http://127.0.0.1/script", {
            method: "POST",
            headers,
            body: JSON.stringify({ action: "create", name: name2 })
          })
        );
        const payload2 = await response2.json();
        return response2.ok ? payload2 : { ok: false, ...payload2 };
      }
      const step = String(args.step ?? "");
      if (action === "confirm" && !step) return reject("confirm \u9700\u8981 step");
      const body = action === "save" ? { action: "save", draft: args.draft ?? {} } : { action: "confirm", step, draft: args.draft ?? {} };
      const response = await scriptDetailPost(
        new Request(`http://127.0.0.1/script/${encodeURIComponent(name2)}`, {
          method: "POST",
          headers,
          body: JSON.stringify(body)
        }),
        name2
      );
      const payload = await response.json();
      return response.ok ? payload : { ok: false, ...payload };
    }
  };
}
function wsDubTool() {
  return {
    name: "ws_dub",
    description: "\u64CD\u4F5C\u6709\u58F0\u6F2B\u753B\u3002action=list \u770B\u8BF4\u8BDD\u4EBA/\u6743\u91CD/\u53EF\u914D\u97F3\u9879\u76EE\uFF1Bdetail \u770B\u4E00\u90E8\u9879\u76EE\u7684\u7ED1\u5B9A\uFF1Bbind/unbind \u7ED9\u67D0\u683C\u67D0\u6761\u6C14\u6CE1\u6307\u5B9A\u6216\u6E05\u9664\u8BF4\u8BDD\u4EBA\uFF1Bpreview \u8BD5\u542C\u4E00\u6761\uFF1Bexport \u51FA\u6574\u7247\uFF08mode=bubble|subtitle\uFF09\uFF1Bjob \u67E5\u4F5C\u4E1A\u3002preview/export \u4F1A\u5360 GPU\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "detail", "bind", "unbind", "preview", "export", "job"] },
        name: { type: "string", description: "\u6F2B\u753B\u9879\u76EE\u540D\uFF1Blist \u4E0E job \u5916\u5FC5\u586B" },
        panel: { type: "string", description: "\u683C\u5B50 id\uFF0C\u4F8B\u5982 p01" },
        index: { type: "number", description: "\u8BE5\u683C\u7B2C\u51E0\u6761\u6C14\u6CE1\uFF0C\u4ECE 0 \u8D77" },
        speaker: { type: "string", description: "bind \u7684\u8BF4\u8BDD\u4EBA id" },
        tone: { type: "string", description: "bind \u53EF\u9009\u7684\u8BED\u6C14\u6807\u8BB0" },
        mode: { type: "string", enum: ["bubble", "subtitle"], description: "export \u7684\u753B\u9762\u6837\u5F0F" },
        job: { type: "string", description: "job \u7684\u4F5C\u4E1A id" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!DUB_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001bind\u3001unbind\u3001preview\u3001export \u6216 job");
      if (action === "list") return (await dubCollectionGet()).json();
      if (action === "job") {
        const id = String(args.job ?? "");
        if (!id) return reject("job \u9700\u8981 job id");
        return (await dubJobGet(id)).json();
      }
      const name2 = String(args.name ?? "");
      if (!name2) return reject(`${action} \u9700\u8981 name`);
      const headers = { "content-type": "application/json" };
      const post = (path41, payload) => new Request(`http://127.0.0.1/dub${path41}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
      const encoded = encodeURIComponent(name2);
      if (action === "detail") return (await dubProjectGet(name2)).json();
      if (action === "bind" || action === "unbind") {
        const panel = String(args.panel ?? "");
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject("bind/unbind \u9700\u8981 panel \u4E0E index");
        const payload = { panel, index };
        if (action === "bind") {
          const speaker = String(args.speaker ?? "");
          if (!speaker) return reject("bind \u9700\u8981 speaker");
          payload.speaker = speaker;
          if (args.tone !== void 0) payload.tone = String(args.tone);
        }
        const response2 = await dubProjectPost(await post(`/${encoded}`, payload), name2);
        const body2 = await response2.json();
        return response2.ok ? body2 : { ok: false, ...body2 };
      }
      if (action === "preview") {
        const panel = String(args.panel ?? "");
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject("preview \u9700\u8981 panel \u4E0E index");
        const response2 = await dubPreviewPost(await post(`/${encoded}/preview`, { panel, index }), name2);
        const body2 = await response2.json();
        return response2.ok ? body2 : { ok: false, ...body2 };
      }
      const mode = String(args.mode ?? "");
      if (mode !== "bubble" && mode !== "subtitle") return reject("export \u7684 mode \u53EA\u80FD\u662F bubble \u6216 subtitle");
      const response = await dubExportPost(await post(`/${encoded}/export`, { mode }), name2);
      const body = await response.json();
      return response.ok ? body : { ok: false, ...body };
    }
  };
}
function wsLive2dTool() {
  return {
    name: "ws_live2d",
    description: "\u64CD\u4F5C Live2D \u9879\u76EE\u3002action=list \u770B\u9879\u76EE\u548C\u9884\u8BBE\uFF1Bdetail \u770B\u4E00\u90E8\uFF1Bcreate \u65B0\u5EFA\uFF1Bupdate \u6539\u8BBE\u5B9A\uFF1Bgenerate \u51FA\u56FE\u5C42\uFF1Bexport \u5BFC\u51FA\uFF1Bcancel \u53D6\u6D88\u9879\u76EE\u4E0A\u7684\u4F5C\u4E1A\uFF1Bjob \u67E5\u4F5C\u4E1A\u3002\u4E0D\u4E0A\u4F20\u53C2\u8003\u56FE\u548C\u56FE\u5C42\u3002\u5DF2\u6709\u4F5C\u4E1A\u5728\u8DD1\u65F6\u8FD4\u56DE code=busy\uFF0C\u4E0D\u629B\u5F02\u5E38\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "detail", "create", "update", "generate", "export", "cancel", "job"]
        },
        name: { type: "string", description: "\u9879\u76EE\u540D\u3002list \u4E0E job \u4EE5\u5916\u5FC5\u586B" },
        title: { type: "string" },
        prompt: { type: "string" },
        negative: { type: "string" },
        preset: { type: "string" },
        seed: { type: "number" },
        confirmed: { type: "boolean" },
        denoise: { type: "object", additionalProperties: { type: "number" } },
        only: { type: "array", items: { type: "string" }, description: "generate/export \u53EA\u5904\u7406\u8FD9\u4E9B\u56FE\u5C42" },
        force: { type: "boolean" },
        job: { type: "string", description: "job \u7684\u4F5C\u4E1A id\uFF0C\u6216 cancel \u8981\u53D6\u6D88\u7684\u4F5C\u4E1A id" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!LIVE2D_ACTIONS.has(action)) {
        return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001create\u3001update\u3001generate\u3001export\u3001cancel \u6216 job");
      }
      if (action === "list") return (await live2dCollectionGet()).json();
      if (action === "job") {
        const id = String(args.job ?? "");
        if (!id) return reject("job \u9700\u8981 job id");
        return (await live2dJobGet(id)).json();
      }
      const headers = { "content-type": "application/json" };
      if (action === "create") {
        const name3 = String(args.name ?? "");
        if (!name3) return reject("create \u9700\u8981 name");
        const response2 = await live2dCollectionPost(
          new Request("http://127.0.0.1/live2d", {
            method: "POST",
            headers,
            body: JSON.stringify({
              action: "create",
              name: name3,
              title: args.title,
              prompt: args.prompt ?? "",
              preset: args.preset,
              seed: args.seed
            })
          })
        );
        const payload2 = await response2.json();
        return response2.ok ? payload2 : { ok: false, ...payload2 };
      }
      const name2 = String(args.name ?? "");
      if (!name2) return reject(`${action} \u9700\u8981 name`);
      if (action === "detail") return (await live2dProjectGet(name2)).json();
      const payload = { action };
      if (action === "update") {
        if (args.title !== void 0) payload.title = args.title;
        if (args.prompt !== void 0) payload.prompt = args.prompt;
        if (args.negative !== void 0) payload.negative = args.negative;
        if (args.seed !== void 0) payload.seed = args.seed;
        if (args.confirmed !== void 0) payload.confirmed = args.confirmed;
        if (args.denoise !== void 0) payload.denoise = args.denoise;
      } else if (action === "generate" || action === "export") {
        payload.only = Array.isArray(args.only) ? args.only : [];
        payload.force = Boolean(args.force);
      } else if (action === "cancel") {
        const id = String(args.job ?? "");
        if (!id) return reject("cancel \u9700\u8981 job id");
        payload.jobId = id;
      }
      const response = await live2dProjectPost(
        new Request(`http://127.0.0.1/live2d/${encodeURIComponent(name2)}`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload)
        }),
        name2
      );
      const body = await response.json();
      if (response.status === 409) return { ok: false, code: "busy", error: body.error ?? "\u5DF2\u6709\u4F5C\u4E1A\u5728\u8DD1" };
      return response.ok ? body : { ok: false, ...body };
    }
  };
}

// packages/plugin/src/host/index.ts
var name = "@local/local-ai-workstation";
var inject = ["webServer", "tools"];
var VERSION = "0.1.0";
var PREFIX = "/dsh-local/ws";
var Config = import_schemastery.default.object({
  root: import_schemastery.default.string().default("D:\\Local_AI").description("Local_AI \u6839\u76EE\u5F55\uFF08\u542B models/\u3001tools/\u3001projects/\uFF09"),
  workstation: import_schemastery.default.string().default("").description("workstation \u76EE\u5F55\uFF0C\u7559\u7A7A\u8868\u793A root/workstation"),
  ffmpegDir: import_schemastery.default.string().default("").description("ffmpeg \u6240\u5728\u76EE\u5F55\uFF0C\u7559\u7A7A\u7528\u5185\u7F6E\u9ED8\u8BA4\u503C"),
  rvcPython: import_schemastery.default.string().default("").description("RVC \u7684 python.exe\uFF0C\u7559\u7A7A\u7528 D:\\anaconda3\\envs\\rvc\\python.exe"),
  gptsovitsPython: import_schemastery.default.string().default("").description("GPT-SoVITS \u7684 python.exe\uFF0C\u7559\u7A7A\u7528 D:\\anaconda3\\envs\\GPTSoVits\\python.exe"),
  manageProcesses: import_schemastery.default.boolean().default(true).description("\u662F\u5426\u5728\u542F\u52A8/\u5378\u8F7D\u65F6\u5BF9\u8D26\u5E76\u56DE\u6536\u672C\u63D2\u4EF6\u62C9\u8D77\u8FC7\u7684\u8FDB\u7A0B")
});
var LOOPBACK = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
var SERVICE_ACTIONS2 = /* @__PURE__ */ new Set(["start", "stop", "open"]);
function isLoopback(req) {
  const address = req?.socket?.remoteAddress;
  return typeof address === "string" && LOOPBACK.has(address);
}
function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(text));
  res.end(text);
}
async function readJson3(req) {
  if (req.body != null && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let text = "";
  if (typeof req.body === "string") text = req.body;
  else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString("utf8");
  }
  const trimmed = text.trim();
  if (!trimmed) return {};
  return JSON.parse(trimmed);
}
async function route(req, res) {
  const url2 = new URL(req.url ?? "/", "http://localhost");
  const path41 = url2.pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
  if (path41 === "/models" && req.method === "GET") {
    await writeWebResponse(req, res, modelsGet());
    return;
  }
  if (path41 === "/models" && req.method === "POST") {
    let body = {};
    try {
      body = await readJson3(req);
    } catch {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    const request = new Request("http://127.0.0.1/models", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    await writeWebResponse(req, res, await modelsPost(request));
    return;
  }
  if (path41 === "/loras" && req.method === "GET") {
    await writeWebResponse(req, res, lorasGet());
    return;
  }
  if (await handleComic(req, res, path41)) return;
  if (await handleScript(req, res, path41)) return;
  if (await handleDub(req, res, path41)) return;
  if (await handleLive2d(req, res, path41)) return;
  if (req.method === "GET" && (path41 === "/" || path41 === "/ping")) {
    sendJson(res, 200, {
      ok: true,
      plugin: name,
      version: VERSION,
      node: process.version,
      pid: process.pid,
      root: localAiRoot(),
      now: (/* @__PURE__ */ new Date()).toISOString()
    });
    return;
  }
  if (req.method === "GET" && path41 === "/services") {
    sendJson(res, 200, { ok: true, root: localAiRoot(), services: await serviceViews() });
    return;
  }
  const serviceWrite = /^\/services\/([^/]+)\/(start|stop|open)$/.exec(path41);
  if (req.method === "POST" && serviceWrite && SERVICE_ACTIONS2.has(serviceWrite[2])) {
    const result = await runServiceAction(serviceWrite[1], serviceWrite[2]);
    sendJson(res, result.status, result.body);
    return;
  }
  if (req.method === "GET" && path41 === "/media") {
    const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
    await writeWebResponse(req, res, jobMediaGet(new Request(href)));
    return;
  }
  if (req.method === "GET" && path41 === "/voices") {
    await writeWebResponse(req, res, voicesGet());
    return;
  }
  if (req.method === "GET" && path41 === "/jobs") {
    const limit = Math.min(Number.parseInt(url2.searchParams.get("limit") ?? "20", 10) || 20, 100);
    const jobs = listJobs().slice(0, limit);
    sendJson(res, 200, { ok: true, total: jobs.length, jobs });
    return;
  }
  if (req.method === "POST" && path41 === "/jobs") {
    const job = await createJob(await rawRequest(req));
    sendJson(res, 200, { ok: true, job });
    return;
  }
  const jobCancel = /^\/jobs\/([\w-]+)\/cancel$/.exec(path41);
  if (req.method === "POST" && jobCancel) {
    const result = await cancelJobAction(jobCancel[1]);
    sendJson(res, result.status, result.body);
    return;
  }
  const jobContinue = /^\/jobs\/([\w-]+)\/continue$/.exec(path41);
  if (req.method === "POST" && jobContinue) {
    let body = {};
    try {
      body = await readJson3(req);
    } catch {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    const record = body && typeof body === "object" && !Array.isArray(body) ? body : {};
    const result = await continueJobAction(jobContinue[1], {
      keep: Array.isArray(record.keep) ? record.keep.map(String) : [],
      restore: Array.isArray(record.restore) ? record.restore.map(String) : [],
      ref: typeof record.ref === "string" ? record.ref : null
    });
    sendJson(res, result.status, result.body);
    return;
  }
  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path41);
  if (req.method === "GET" && jobDetail) {
    const result = jobStatus(jobDetail[1]);
    sendJson(res, result.status, result.body);
    return;
  }
  sendJson(res, 404, { ok: false, error: "not found", path: path41 });
}
async function handler(req, res) {
  res.on("error", () => {
  });
  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: "loopback only" });
    return;
  }
  try {
    await route(req, res);
  } catch (error) {
    const failure = failureOf(error);
    sendJson(res, failure.status, failure.body);
  }
}
async function startupReconcile() {
  try {
    recoverInterruptedJobs();
    await reapOwned();
  } catch (error) {
    console.error("[local-ai-workstation] \u542F\u52A8\u5BF9\u8D26\u5931\u8D25", error);
  }
}
async function releaseManaged() {
  try {
    await stopOwnedAll();
    await reapOwned();
  } catch (error) {
    console.error("[local-ai-workstation] \u91CA\u653E\u6258\u7BA1\u8FDB\u7A0B\u5931\u8D25", error);
  }
}
function apply(ctx, config) {
  configureCore({
    root: config.root,
    workstation: config.workstation || void 0,
    ffmpegDir: config.ffmpegDir || void 0,
    rvcPython: config.rvcPython || void 0,
    gptsovitsPython: config.gptsovitsPython || void 0
  });
  if (config.manageProcesses !== false) void startupReconcile();
  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler }),
    "local-ai-workstation: /dsh-local/ws"
  );
  ctx.effect(() => () => {
    void releaseManaged();
  }, "local-ai-workstation: release owned");
  ctx.tools.register(wsServiceTool());
  ctx.tools.register(wsJobTool());
  ctx.tools.register(wsComicTool());
  ctx.tools.register(wsScriptTool());
  ctx.tools.register(wsDubTool());
  ctx.tools.register(wsLive2dTool());
}
export {
  Config,
  apply,
  inject,
  name
};
