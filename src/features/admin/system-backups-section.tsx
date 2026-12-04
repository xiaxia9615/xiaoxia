import { useQuery } from "@tanstack/react-query";
import { getSystemBackups } from "@/lib/api/admin";

/** 字节数格式化：B / KB / MB。 */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** 数据库备份区块：文件名、大小、时间表格。 */
export function SystemBackupsSection() {
  const { data: backups } = useQuery({
    queryKey: ["admin-system-backups"],
    queryFn: () => getSystemBackups(),
  });

  return (
    <section>
      <h3 className="mb-3 text-sm font-medium text-slate-300">数据库备份</h3>
      {backups && backups.length > 0 ? (
        <div className="rounded-lg border border-white/10 bg-black/40">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-500">
                <th className="px-4 py-2 text-left">文件名</th>
                <th className="px-4 py-2 text-right">大小</th>
                <th className="px-4 py-2 text-right">时间</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((b) => (
                <tr key={b.name} className="border-b border-white/5">
                  <td className="px-4 py-2 font-mono text-xs text-slate-300">{b.name}</td>
                  <td className="px-4 py-2 text-right font-mono text-slate-400">
                    {formatBytes(b.size)}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-500">{b.mtime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-slate-500">暂无备份文件</p>
      )}
    </section>
  );
}
