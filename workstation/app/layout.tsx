import type { Metadata } from "next";
import "./globals.css";
import "./ws-theme.css";
import "./ws-tailwind.css";

export const metadata: Metadata = {
  title: "Local_AI 工作站",
  description: "本地模型工具的导航与作业台",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <main>{children}</main>
      </body>
    </html>
  );
}
