import type { ComicSpec } from '@ws/core/comic';
import type { PanelState } from './comic-panels';
export interface ComicEditorAction { type: 'panel'; panelId: string; patch: Partial<PanelState> }
export function comicEditorReducer(prev: ComicSpec | null, { panelId, patch }: ComicEditorAction): ComicSpec | null {
      if (!prev) return prev;
      const next = structuredClone(prev);
      const target = next.panels.find((p) => p.id === panelId);
      if (!target) return prev;
      if (patch.scene !== undefined) {
        target.scene = patch.scene;
        if (patch.scene.trim()) target.unfilled = false;
      }
      if (patch.title !== undefined) target.title = patch.title;
      if (patch.cast !== undefined) target.cast = patch.cast;
      if (patch.mode !== undefined) target.mode = patch.mode ?? undefined;
      if (patch.reference_panel !== undefined) target.reference_panel = patch.reference_panel.trim() || undefined;
      if (patch.mask !== undefined) target.mask = patch.mask ?? undefined;
      if (patch.denoise !== undefined) target.denoise = patch.denoise ?? undefined;
      if (patch.lora_scale !== undefined) target.lora_scale = patch.lora_scale ?? undefined;
      if (patch.dialogue !== undefined) target.dialogue = patch.dialogue;
      if (patch.dialogueDefaults !== undefined) target.dialogueDefaults = patch.dialogueDefaults;
      if (patch.persona !== undefined) {
        // 空串 = 不留覆盖，回到词库默认人设
        target.persona = patch.persona.trim() ? patch.persona : undefined;
      }
      if (patch.negative !== undefined) {
        target.negative = patch.negative.trim() ? patch.negative : undefined;
      }
      if (patch.seed !== undefined) {
        target.seed = patch.seed === null || patch.seed === "" ? undefined : patch.seed;
      }
      return next;
}
