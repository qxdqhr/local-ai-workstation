import { PageLoading } from '../ui/page-feedback';

export function DraftNotice({ recovered, conflict }: { recovered: boolean; conflict: boolean }) {
  if (conflict) return <PageLoading>另一个窗口已修改此草稿，或原始数据已变化。自动恢复写入已暂停；请核对后再提交。</PageLoading>;
  return recovered ? <PageLoading>已恢复未提交的本地草稿。</PageLoading> : null;
}
