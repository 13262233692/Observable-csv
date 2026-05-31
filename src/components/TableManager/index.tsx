import { Table2, X, Database, Trash2 } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { cn } from '@/lib/utils'

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

export function TableManager() {
  const { state, dispatch, removeTable } = useData()

  if (state.tables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
        <Database className="w-10 h-10 mb-3 text-zinc-600" />
        <p className="text-sm">暂无数据表</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {state.tables.map((table) => (
        <div
          key={table.id}
          onClick={() => dispatch({ type: 'SET_ACTIVE_TABLE', payload: table.id })}
          className={cn(
            'group relative flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all',
            state.activeTableId === table.id
              ? 'bg-blue-500/10 border-blue-500'
              : 'bg-zinc-900 border-zinc-700 hover:border-zinc-600'
          )}
        >
          <div className={cn(
            'p-2 rounded',
            state.activeTableId === table.id
              ? 'bg-blue-500/20'
              : 'bg-zinc-800'
          )}>
            <Table2 className={cn(
              'w-4 h-4',
              state.activeTableId === table.id ? 'text-blue-400' : 'text-zinc-400'
            )} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{table.fileName}</p>
            <div className="flex gap-3 mt-0.5 text-xs text-zinc-500">
              <span>{table.tableInfo.rowCount.toLocaleString()} 行</span>
              <span>{table.tableInfo.columns.length} 列</span>
              <span>{formatFileSize(table.fileSize)}</span>
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              removeTable(table.id)
            }}
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-700 transition-all"
          >
            <X className="w-3.5 h-3.5 text-zinc-400 hover:text-red-400" />
          </button>
        </div>
      ))}
    </div>
  )
}
