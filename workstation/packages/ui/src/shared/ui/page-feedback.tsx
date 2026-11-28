"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from '../../primitives';

export function PageError({ children, task = '操作未完成', recovery = '请检查详情中的字段、路径或任务状态，修正后在本页重新执行；读取仍失败时检查对应服务连接。', onRetry }: { children: ReactNode; task?: string; recovery?: string; onRetry?: () => void }) {
  const details = useRef<HTMLDivElement>(null);
  const [copy, setCopy] = useState('');
  return <div role="alert" className="grid gap-2 text-ws-bad">
    <strong>{task}</strong><p>{recovery}</p>
    {onRetry ? <Button onClick={onRetry}>重试读取</Button> : null}
    <details><summary>错误详情</summary><div ref={details}>{children}</div>
      <Button onClick={() => { void navigator.clipboard.writeText(details.current?.textContent ?? '').then(() => setCopy('已复制详情'), () => setCopy('复制失败，请选中详情手动复制')); }}>复制详情</Button>
      {copy ? <span role="status">{copy}</span> : null}
    </details>
  </div>;
}

export function PageLoading({ children }: { children: ReactNode }) {
  return <p role="status" className="text-ws-dim">{children}</p>;
}

export function PageEmpty({ children, title, action }: { children: ReactNode; title?: string; action?: ReactNode }) {
  return <div className="grid gap-2 text-ws-dim">{title ? <strong className="text-ws-text">{title}</strong> : null}<p>{children}</p>{action ? <div>{action}</div> : null}</div>;
}
