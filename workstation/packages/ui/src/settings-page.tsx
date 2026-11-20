"use client";
import { request } from './shared/api/request';

import { useCallback, useState } from "react";
import { settingsClient, isSettings, type Settings, type SettingsResult, type ConfigIssue } from './shared/api/settings-client';
import { ApiError } from './shared/api/request';
import { useDomainResource } from './shared/api/use-domain-resource';
import { useEditorDraft } from './shared/drafts/use-editor-draft';
import { ListPage } from './shared/ui/page-layout';
import { PageError, PageLoading } from './shared/ui/page-feedback';
import { Button, Card, Field, Input, Pill, Tabs, TabsScope, TabPanel } from "./primitives";

const SERVICE_LABELS: Record<string, string> = {
  comfyui: "ComfyUI",
  indextts: "IndexTTS 页面",
  "indextts-worker": "IndexTTS 念稿",
  rvc: "RVC",
  uvr: "UVR5",
  gptsovits: "GPT-SoVITS",
  lyricgrid: "词格工具",
};

export default function SettingsPage() {
  const resource = useDomainResource(settingsClient.load, 'settings');
  return <ListPage>
    {resource.error ? <><PageError>{resource.error}{resource.data ? '（显示上次成功读取的配置）' : ''}</PageError><Button onClick={resource.refresh}>重试</Button></> : null}
    {resource.loading ? <PageLoading>读取配置…</PageLoading> : null}
    {resource.data ? <SettingsEditor initial={resource.data} reload={resource.refresh} /> : null}
  </ListPage>;
}
function SettingsEditor({ initial, reload }: { initial: SettingsResult; reload: () => void }) {
  const draft = useEditorDraft('settings', 'config', initial.settings, isSettings);
  const settings = draft.value;
  const setSettings = draft.setValue;
  const file = initial.file ?? '';
  const [issues, setIssues] = useState<ConfigIssue[]>(initial.issues ?? []);
  const fieldError = (field: string) => issues.filter(issue => issue.level === 'error' && issue.field === field).map(issue => issue.message).join('；') || undefined;
  const [tab, setTab] = useState('路径');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [check, setCheck] = useState(false);
  const loadDoctor = useCallback((signal: AbortSignal) => check ? settingsClient.doctor(signal) : Promise.resolve(null), [check]);
  const doctorResource = useDomainResource(loadDoctor, 'settings');
  const doctor = doctorResource.data;
  const doctorBusy = doctorResource.loading;
  const runCheck = () => { setCheck(true); doctorResource.refresh(); };
  const load = reload;

  function patch(next: Settings) {
    setSettings(next);
    setMessage("");
  }

  function setService(id: string, patchValue: Partial<Settings["services"][string]>) {
    if (!settings) return;
    patch({
      ...settings,
      services: { ...settings.services, [id]: { ...settings.services[id], ...patchValue } },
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
      setMessage("已保存。root / 端口 / Python 的改动需要重启对应服务；换 root 后建议重启工作站服务。");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }


  return (
    <TabsScope value={tab}><div className="grid gap-4 [&_.ws-card]:max-w-[1000px] [&_.ws-card]:rounded-none [&_.ws-card]:border-0 [&_.ws-card]:p-0">
      {draft.recovered ? <PageLoading>已恢复设置草稿。</PageLoading> : null}
      {draft.conflict ? <PageError>另一窗口修改了配置或草稿，已暂停自动写入。保存前请核对当前内容。</PageError> : null}
      {doctorResource.error ? <PageError>{doctorResource.error}</PageError> : null}
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-ws-title font-semibold">工作站设置</h1>
          <p className="mt-1 mb-0 text-ws-dim">
            所有路径和端口都写在 <code>{file || "config.json"}</code>。
          </p>
        </div>
        <span className="flex items-center gap-2">
          {issues.some(item=>item.level==='error') ? <span className="text-xs text-ws-bad">配置有错误</span> : null}
          <Button onClick={() => void load()} busy={busy}>
            重新读取
          </Button>
          <Button tone="primary" className="enabled:bg-ws-brand enabled:text-ws-bg" onClick={() => void save()} busy={busy}>
            保存
          </Button>
        </span>
      </header>

      {error ? <PageError>{error}</PageError> : null}
      {message ? <p className="mb-3 rounded-[10px] border border-ws-border bg-ws-surface px-3 py-2 text-sm">{message}</p> : null}
      {issues.length ? (
        <div className="mb-3 flex flex-col gap-1">
          {issues.map((issue) => (
            <p
              key={`${issue.field}-${issue.message}`}
              className={
                issue.level === "error"
                  ? "m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-xs"
                  : "m-0 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-xs"
              }
            >
              {issue.field ? `${issue.field}：` : ""}
              {issue.message}
            </p>
          ))}
        </div>
      ) : null}

      <Tabs label="设置分区" value={tab} onChange={setTab} items={['路径','服务端口','下载','Civitai','配置文件','环境检查'].map(key => ({key,label:key}))} />
      <div className="grid gap-3">
        <TabPanel tab="Civitai"><CivitaiTokenSettings /></TabPanel>
        <TabPanel tab="路径"><Card title="路径">
          <div className="flex flex-col gap-3">
            <Field label="根目录（含 models / tools / projects / config.json）" hint="换 root 后需要重启工作站服务。" error={fieldError('root')}>
              <Input value={settings.root} onChange={(event) => patch({ ...settings, root: event.target.value })} />
            </Field>
            <Field label="workstation 目录" error={fieldError('workstation')}>
              <Input value={settings.workstation} onChange={(event) => patch({ ...settings, workstation: event.target.value })} />
            </Field>
            <Field label="设备" error={fieldError('device')}>
              <Input value={settings.device} onChange={(event) => patch({ ...settings, device: event.target.value })} />
            </Field>
          </div>
        </Card></TabPanel>

        <TabPanel tab="服务端口"><Card title="服务端口">
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {Object.keys(SERVICE_LABELS).map((id) => {
              const item = settings.services[id] ?? { port: 0, enabled: true };
              return (
                <div key={id} className="flex flex-col gap-1">
                  <span className="flex items-center justify-between text-xs">
                    <span>{SERVICE_LABELS[id]}</span>
                    <label className="flex items-center gap-1 text-ws-dim">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(event) => setService(id, { enabled: event.target.checked })}
                      />
                      启用
                    </label>
                  </span>
                  <Field label={`${SERVICE_LABELS[id]} 端口`} error={fieldError(`services.${id}.port`)}>
                  <Input
                    type="number"
                    min={1}
                    max={65535}
                    value={item.port}
                    onChange={(event) => setService(id, { port: Number(event.target.value) })}
                  />
                  </Field>
                </div>
              );
            })}
          </div>
        </Card></TabPanel>

        <TabPanel tab="下载"><Card title="下载">
          <div className="flex flex-col gap-3">
            <Field label="代理" hint="留空表示直连；支持 http://host:port。" error={fieldError('download.proxy')}>
              <Input
                value={settings.download.proxy}
                onChange={(event) => patch({ ...settings, download: { ...settings.download, proxy: event.target.value } })}
              />
            </Field>
            <Field label="HF 镜像" error={fieldError('download.hfEndpoint')}>
              <Input
                value={settings.download.hfEndpoint}
                onChange={(event) =>
                  patch({ ...settings, download: { ...settings.download, hfEndpoint: event.target.value } })
                }
              />
            </Field>
            <Field label="并发下载数（1–4）" error={fieldError('download.concurrency')}>
              <Input
                type="number"
                min={1}
                max={4}
                value={settings.download.concurrency}
                onChange={(event) =>
                  patch({ ...settings, download: { ...settings.download, concurrency: Number(event.target.value) } })
                }
              />
            </Field>
          </div>
        </Card></TabPanel>

        <TabPanel tab="配置文件"><Card title="配置文件">
          <p className="m-0 break-all text-ws-dim">{file || "（还没生成）"}</p>
          <p className="mt-2 mb-0 text-ws-dim">
            这是项目内唯一配置源。旧的 <code>launcher-ports.json</code> 不再读取；端口以这里为准。
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => void load()} busy={busy}>
              刷新配置（保留未保存修改）
            </Button>
            <Button tone="primary" onClick={() => void save()} busy={busy}>
              保存到 config.json
            </Button>
          </div>
        </Card></TabPanel>

        <TabPanel tab="环境检查"><Card
          title="环境检查"
          actions={
            <span className="flex items-center gap-2 normal-case tracking-normal">
              {doctor ? (
                <span className="text-ws-dim">
                  {doctor.summary.ok} 正常 · {doctor.summary.warn} 提醒 · {doctor.summary.error} 错误
                </span>
              ) : null}
              <Button onClick={() => void runCheck()} busy={doctorBusy}>
                运行检查
              </Button>
            </span>
          }
        >
          {!doctor ? (
            <p className="m-0 text-ws-dim">
              检查 Node、root、ffmpeg、Python、权重目录和端口。不会修改任何文件。
            </p>
          ) : (
            <div className="flex max-h-[320px] flex-col gap-1 overflow-auto">
              {doctor.checks.map((item) => (
                <div key={item.id} className="flex items-start gap-2 border border-ws-border py-1 last:border-0">
                  <span
                    className={
                      item.level === "error"
                        ? "mt-1 size-1.5 flex-none rounded-full bg-ws-bad"
                        : item.level === "warn"
                          ? "mt-1 size-1.5 flex-none rounded-full bg-ws-warn"
                          : "mt-1 size-1.5 flex-none rounded-full bg-ws-ok"
                    }
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <strong className="text-xs">{item.label}</strong>
                    <span className="ml-2 break-all text-ws-dim">{item.detail}</span>
                    {item.fix ? <span className="block text-ws-dim">{item.fix}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card></TabPanel>
      </div>
    </div></TabsScope>
  );
}

function CivitaiTokenSettings() {
  const loadToken = useCallback((signal: AbortSignal) => request<{configured:boolean}>('/config/civitai-token', {signal}), []);
  const resource = useDomainResource(loadToken, 'settings');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function save(value: string) {
    setBusy(true); setMessage(''); setError('');
    try {
      await request('/config/civitai-token', {method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({token:value})});
      setToken(''); resource.refresh(); setMessage(value ? 'Token 已保存，下一次导入立即使用。' : 'Token 已清除。');
    } catch (problem) { setError(problem instanceof Error ? problem.message : '保存失败'); }
    finally { setBusy(false); }
  }
  return <Card title="Civitai 下载认证">
    {resource.loading ? <PageLoading>读取 Token 状态…</PageLoading> : null}
    {resource.data ? <p>{resource.data.configured ? '已配置 Token（不回显）' : '尚未配置 Token'}{resource.error ? '（上次成功读取的状态）' : ''}</p> : null}
    {resource.error ? <><PageError>{resource.error}</PageError><Button onClick={resource.refresh}>重试 Token 状态</Button></> : null}
    <Field label="API Token" error={error || undefined} hint="从 Civitai 账号设置获取。单独保存在本机，不进入设置草稿；保存后无需重启。">
      <Input type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} placeholder="输入新的 Token" />
    </Field>
    <div className="mt-3 flex gap-2">
      <Button tone="primary" busy={busy} disabled={!token.trim()} onClick={() => void save(token)}>保存 Token</Button>
      <Button tone="danger" busy={busy} disabled={!resource.data?.configured} onClick={() => void save('')}>清除 Token</Button>
    </div>
    {message ? <p role="status">{message}</p> : null}
    {error ? <PageError>{error}</PageError> : null}
  </Card>;
}
