"use client";

/**
 * 外壳适配层：导航与刷新是唯一由壳提供的运行时能力。
 *
 * 组件不直接 `import Link from 'next/link'`，也不调 `useRouter`：
 *   - Next 壳：默认实现 —— `Link` 输出普通 `<a href>`，`navigate` 退化为整页跳转，
 *     `refresh` 退化为整页重载；
 *   - 插件壳：`ShellProvider` 提供 navigate / refresh，换成就地面板切换，不刷新页面。
 *
 * 将来 Next 壳想要客户端导航，只要在一个 client 组件里包一层
 * `<ShellProvider navigate={router.push} refresh={router.refresh}>` 即可，组件不用改。
 */

import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react';

export type ShellNavigate = (href: string) => void;
export type ShellRefresh = () => void;

interface ShellValue {
  navigate: ShellNavigate;
  refresh: ShellRefresh;
}

const defaultNavigate: ShellNavigate = (href) => {
  if (typeof window !== 'undefined') window.location.assign(href);
};

const defaultRefresh: ShellRefresh = () => {
  if (typeof window !== 'undefined') window.location.reload();
};

const ShellContext = createContext<ShellValue>({ navigate: defaultNavigate, refresh: defaultRefresh });

export function ShellProvider({
  navigate,
  refresh,
  children,
}: {
  navigate?: ShellNavigate;
  refresh?: ShellRefresh;
  children: ReactNode;
}) {
  return (
    <ShellContext.Provider
      value={{ navigate: navigate ?? defaultNavigate, refresh: refresh ?? defaultRefresh }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useShell(): ShellValue {
  return useContext(ShellContext);
}

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  children?: ReactNode;
}

export function Link({ href, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useShell();
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // 让浏览器处理新窗口、新标签页与中键点击。
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (!href.startsWith('/')) return;
        event.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
