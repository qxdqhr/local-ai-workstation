/**
 * 极简日志器（AUDIT-005）。
 *
 * 背景：全仓 90 处裸 `console.log`，没有级别、没有模块名、没有时间戳，
 * 出错时只能靠肉眼在几百行里定位。这里不引第三方库，只做三件事：
 * - 级别（debug/info/warn/error），`WS_LOG_LEVEL` 控制输出下限
 * - 模块名前缀，一眼看出是谁在说话
 * - 结构化字段拼成 `key=value`，避免又变成散文
 *
 * 为什么不用 pino/winston：本机单进程、日志最终进 `data/logs/*.log`，
 * 引依赖换来的收益不如 30 行可控代码。
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function threshold(): number {
  const raw = String(process.env.WS_LOG_LEVEL ?? "").toLowerCase() as LogLevel;
  return ORDER[raw] ?? ORDER.info;
}

function format(fields: Record<string, unknown> | undefined): string {
  if (!fields || !Object.keys(fields).length) return "";
  return (
    " " +
    Object.entries(fields)
      .map(([key, value]) => `${key}=${typeof value === "string" ? value : JSON.stringify(value)}`)
      .join(" ")
  );
}

export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
}

export function createLogger(module: string): Logger {
  const write = (level: LogLevel, message: string, fields?: Record<string, unknown>) => {
    if (ORDER[level] < threshold()) return;
    const line = `[${new Date().toISOString()}] ${level.toUpperCase().padEnd(5)} ${module} ${message}${format(fields)}`;
    if (level === "error") process.stderr.write(line + "\n");
    else process.stdout.write(line + "\n");
  };
  return {
    debug: (message, fields) => write("debug", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
    error: (message, fields) => write("error", message, fields),
  };
}
