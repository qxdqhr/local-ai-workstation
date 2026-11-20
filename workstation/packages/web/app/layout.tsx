import type { ReactNode } from 'react';
import './globals.css';
export const metadata = { title: 'Local_AI 工作站', description: '本地 AI 创作工作站' };
export default function Layout({ children }: { children: ReactNode }) {
 return <html lang="zh-CN"><body className="m-0 bg-ws-bg font-ws-sans text-ws-text">{children}</body></html>;
}
