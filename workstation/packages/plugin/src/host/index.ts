import z from 'schemastery';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configureCore } from '@ws/core';
import { handler, startupReconcile, releaseManaged } from '../../../server/src/index';
import { wsComicTool, wsDubTool, wsJobTool, wsScriptTool, wsServiceTool } from './tools';
export const name = '@local/local-ai-workstation';
export const inject = ['webServer', 'tools'];
export const Config = z.object({
 root: z.string().default(resolve(dirname(fileURLToPath(import.meta.url)), '../../../..')),
 workstation: z.string().default(''),
 manageProcesses: z.boolean().default(true),
});
export function apply(ctx: any, config: any) {
 configureCore({root:config.root || undefined,workstation:config.workstation || undefined});
 if(config.manageProcesses !== false) void startupReconcile();
 ctx.effect(() => ctx.webServer.register({kind:'prefix',path:'/dsh-local/ws',handler}), 'local-ai-workstation: routes');
 ctx.effect(() => () => releaseManaged(), 'local-ai-workstation: release owned');
 ctx.tools.register(wsServiceTool()); ctx.tools.register(wsJobTool()); ctx.tools.register(wsComicTool()); ctx.tools.register(wsScriptTool()); ctx.tools.register(wsDubTool());
}
