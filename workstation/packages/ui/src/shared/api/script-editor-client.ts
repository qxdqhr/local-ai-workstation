import type { ComicScript, ScriptStep } from '@ws/core/script/logic';
import { invalidate, mutate } from './request';

export const scriptEditorClient = {
  async send(name: string, action: 'save' | 'confirm', draft: ComicScript, step?: ScriptStep) {
    const result = await mutate<{ script?: ComicScript; handedOff?: boolean }>(
      'script', `/script/${encodeURIComponent(name)}`, { action, step, draft }, 'POST', name,
    );
    if (result.handedOff) invalidate('comic', name);
    return result;
  },
};
