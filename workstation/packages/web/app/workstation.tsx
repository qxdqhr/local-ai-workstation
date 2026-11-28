'use client';
import dynamic from 'next/dynamic';
const App = dynamic(() => import('../../ui/src/app/workstation-app').then(m => m.WorkstationApp), {
 ssr: false,
 loading: () => <p className="p-6 text-ws-dim" role="status">正在加载工作站…</p>,
});
export default function Workstation() {
 return <div className="ws-window ws-scope flex h-screen min-h-0 flex-col overflow-hidden bg-ws-bg font-ws-sans text-ws-text"><App standalone /></div>;
}
