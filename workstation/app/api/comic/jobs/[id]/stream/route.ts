import { getJob } from "@/lib/comic";
import type { ComicJob } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 作业进度流（SSE）。
 *
 * 用 SSE 而不是 WebSocket：这是单向的、低频的（1 秒一次），
 * Next.js 的 Route Handler 直接返回 ReadableStream 就能做，
 * 不需要额外依赖，也不用像现有 UI 那样轮询整个作业列表。
 *
 * 收尾的两个坑（都踩过，所以在这里写清楚为什么这么排）：
 *   1. **终态那一帧必须真正送到客户端再关流。** 如果在同一个 tick 里
 *      「enqueue(job) -> enqueue(end) -> close()」，关闭会抢在数据刷出前发生，
 *      浏览器只拿到 job 帧、拿不到 end 帧，前端就会一直等。
 *      所以终态是先 enqueue，再排到下一个宏任务里关流。
 *   2. **客户端的 abort 不能抢先触发关闭。** request.signal 的 abort 在
 *      正常收尾时也会冒出来，如果它无条件 close，就会盖掉还没送出的 end 帧。
 *      所以用 finished 标志区分「已经正常收尾」和「客户端真的断了」。
 */
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const initial = getJob(id);
  if (!initial) return Response.json({ error: "找不到作业" }, { status: 404 });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let finished = false;
      let timer: ReturnType<typeof setInterval> | null = null;
      let lastSignature = "";

      const stopTimer = () => {
        if (timer) clearInterval(timer);
        timer = null;
      };

      const enqueue = (chunk: string): boolean => {
        if (finished) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          // 客户端已断开，controller 不可写
          finished = true;
          stopTimer();
          return false;
        }
      };

      const send = (event: string, data: unknown) =>
        enqueue(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      const close = () => {
        try {
          controller.close();
        } catch {
          /* 已经关了 */
        }
      };

      /** 先把最后一帧送出去，再在下一个宏任务里关流，保证数据刷得出去。 */
      const finish = (job: ComicJob) => {
        if (finished) return;
        stopTimer();
        send("end", { job });
        setTimeout(() => {
          finished = true;
          close();
        }, 0);
      };

      const tick = () => {
        const job = getJob(id);
        if (!job) {
          finish({ ...initial, status: "failed", error: "作业记录已被回收" });
          return;
        }
        const signature = `${job.status}|${job.events.length}|${job.progress.done}/${job.progress.total}`;
        if (signature !== lastSignature) {
          lastSignature = signature;
          if (!send("job", job)) return;
        }
        if (job.status !== "running") finish(job);
      };

      timer = setInterval(tick, 1000);
      tick();

      request.signal.addEventListener("abort", () => {
        // 正常收尾时 abort 也会来，这时不能抢着关
        if (finished) return;
        finished = true;
        stopTimer();
        close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // 关掉中间层缓冲，否则进度会攒着一起到
      "X-Accel-Buffering": "no",
    },
  });
}
