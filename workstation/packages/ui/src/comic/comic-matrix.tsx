"use client";
import { PageEmpty } from '../shared/ui/page-feedback';
import { Button } from '../primitives';

/**
 * 跨组矩阵：行 = 分格，列 = 组（基准 + 各变体）。
 *
 * 解决的是这个产品最初那个需求留下的缺口：用户原话是「让 ktn_test 工程可以以每一种
 * 风格 tag 都跑一组分格出来」。功能做了，但「**同一格在 7 种风格下长什么样**」
 * 一直没有地方能一眼看完 —— 只能来回切组、靠记忆比。
 *
 * 只读：点任意格子**跳到**那一组的这一格，不在原地做跨组写入。
 * （跨组「采用」会把那一格的风格段也换掉，是语义变更，先不做。）
 */

export interface MatrixCell {
  panelId: string;
  /** 空串 = 基准 */
  runId: string;
  image: string;
  thumb: string;
  mtimeMs: number;
}

export interface MatrixColumn {
  /** 空串 = 基准 */
  runId: string;
  label: string;
  style: string;
  /** 这一组已出图的格数 */
  generated: number;
  total: number;
}

export default function ComicMatrix({
  columns,
  panelIds,
  cells,
  currentRun,
  onOpen,
  onPrepare,
}: {
  columns: MatrixColumn[];
  panelIds: string[];
  cells: MatrixCell[];
  /** 当前视图（空串 = 基准），用来标出你正在看哪一列 */
  currentRun: string;
  /** 跳到某一组的某一格 */
  onOpen: (runId: string, panelId: string) => void;
  onPrepare?: (step: 'group' | 'generate') => void;
}) {
  // 按「格 → 组」建索引：O(1) 查，避免 N×M 次扫描
  const index = new Map<string, MatrixCell>();
  for (const c of cells) index.set(`${c.panelId}\u0000${c.runId}`, c);

  if (!columns.length || !panelIds.length || !cells.length) {
    const step = columns.length < 2 ? 'group' : 'generate';
    return <PageEmpty title="还没有可以对比的分格" action={onPrepare ? <Button onClick={() => onPrepare(step)}>{step === 'group' ? '创建风格组' : '前往出图'}</Button> : undefined}>{step === 'group' ? '先创建风格组，再生成分格进行对比。' : '风格组已就绪，先为当前组生成分格。'}</PageEmpty>;
  }

  return (
    <div className="matrix-wrap">
      <p className="text-ws-dim matrix-hint">
        行 = 分格，列 = 组（基准 + 各变体）。点任意一格跳到那一组的这一格 —— 矩阵只用来对比，
        不做跨组改写（跨组采用会连风格段一起换掉，要换请到那一组里去换）。
      </p>
      {/*
        用原生 table：这是真正的二维表格（行与列都有表头），
        table 自带的行列语义对读屏是白送的，div 网格要手写一堆 role。
      */}
      <div className="matrix-scroll">
        <table className="matrix">
          <thead>
            <tr>
              <th scope="col" className="mx-corner">
                格 \ 组
              </th>
              {columns.map((col) => (
                <th
                  key={col.runId || "__base__"}
                  scope="col"
                  className={col.runId === currentRun ? "mx-head current" : "mx-head"}
                >
                  <span className="mx-head-name">{col.label}</span>
                  <span className="mx-head-style">{col.style}</span>
                  <span className="mx-head-count">
                    {col.generated}/{col.total}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {panelIds.map((pid, rowIndex) => (
              <tr key={pid}>
                <th scope="row" className="mx-row">
                  <span className="mx-row-id">{pid}</span>
                  <span className="text-ws-dim">#{rowIndex + 1}</span>
                </th>
                {columns.map((col) => {
                  const cell = index.get(`${pid}\u0000${col.runId}`);
                  const isCurrent = col.runId === currentRun;
                  return (
                    <td key={col.runId || "__base__"} className={isCurrent ? "mx-cell current" : "mx-cell"}>
                      {cell ? (
                        <button
                          type="button"
                          className="mx-thumb"
                          onClick={() => onOpen(col.runId, pid)}
                          title={
                            `打开 ${col.label} 的 ${pid}` +
                            (isCurrent ? "（就是当前这一组）" : "")
                          }
                          aria-label={`打开 ${col.label} 的 ${pid}`}
                        >
                          <img src={cell.thumb} alt={`${col.label} 的 ${pid}`} loading="lazy" />
                        </button>
                      ) : (
                        /* 没出图：明确的空缺，不是错误 */
                        <span className="mx-empty" title={`${col.label} 的 ${pid} 还没出图`}>
                          未出图
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
