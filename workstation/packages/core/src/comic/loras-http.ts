/**
 * 顶层 /loras。不要挂在 /comic/ 下。
 */

import { listLoras, type LoraEntry } from "./loras.ts";

export type LoraView = Omit<LoraEntry, "compatibleWith">;

export function lorasGet(): Response {
  const items: LoraView[] = listLoras().map((item) => ({
    name: item.name,
    label: item.label,
    kind: item.kind,
    trigger: item.trigger,
    baseModels: item.baseModels,
    strengthHint: item.strengthHint,
    note: item.note,
    present: item.present,
    catalogued: item.catalogued,
    usedBy: item.usedBy,
  }));
  return Response.json({ items });
}
