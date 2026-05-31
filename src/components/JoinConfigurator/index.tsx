import { useState } from 'react'
import { Link2, Plus, Trash2, Play } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { JoinType, JoinConfig } from '@/types'
import { cn } from '@/lib/utils'

const JOIN_TYPES: { value: JoinType; label: string; color: string }[] = [
  { value: 'INNER', label: 'INNER', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { value: 'LEFT', label: 'LEFT', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { value: 'RIGHT', label: 'RIGHT', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  { value: 'FULL', label: 'FULL', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  { value: 'CROSS', label: 'CROSS', color: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30' },
]

function JoinTypeBadge({ value, selected, onClick }: { value: JoinType; selected: boolean; onClick: () => void }) {
  const config = JOIN_TYPES.find(t => t.value === value)!
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-2.5 py-1 text-xs font-medium rounded border transition-colors',
        config.color,
        selected && 'ring-1 ring-white/30'
      )}
    >
      {config.label}
    </button>
  )
}

export function JoinConfigurator() {
  const { state, addJoin, removeJoin, updateJoin, executeJoinQuery } = useData()
  const [executing, setExecuting] = useState(false)

  const tables = state.tables

  const handleAddJoin = () => {
    if (tables.length < 2) return
    const join: JoinConfig = {
      id: 'join_' + Date.now(),
      leftTableId: tables[0].id,
      rightTableId: tables[1].id,
      leftColumn: tables[0].tableInfo.columns[0]?.name || '',
      rightColumn: tables[1].tableInfo.columns[0]?.name || '',
      joinType: 'INNER',
    }
    addJoin(join)
  }

  const handleExecute = async () => {
    setExecuting(true)
    try {
      await executeJoinQuery()
    } finally {
      setExecuting(false)
    }
  }

  const getColumns = (tableId: string) => {
    const table = tables.find(t => t.id === tableId)
    return table?.tableInfo.columns || []
  }

  if (tables.length < 2) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-3">
        <Link2 className="w-10 h-10 opacity-40" />
        <p className="text-sm">请至少加载 2 个表以配置关联</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Link2 className="w-5 h-5" />
          表关联
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={handleAddJoin}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            添加关联
          </button>
          <button
            onClick={handleExecute}
            disabled={executing || state.joins.length === 0}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              executing || state.joins.length === 0
                ? 'bg-blue-500/50 text-white/50 cursor-not-allowed'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            )}
          >
            <Play className="w-4 h-4" />
            执行 JOIN 查询
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {state.joins.map((join) => (
          <div
            key={join.id}
            className="bg-zinc-900 rounded-lg border border-zinc-700 p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {JOIN_TYPES.map(t => (
                  <JoinTypeBadge
                    key={t.value}
                    value={t.value}
                    selected={join.joinType === t.value}
                    onClick={() => updateJoin({ ...join, joinType: t.value })}
                  />
                ))}
              </div>
              <button
                onClick={() => removeJoin(join.id)}
                className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-2">
                <select
                  value={join.leftTableId}
                  onChange={e => {
                    const newTableId = e.target.value
                    const cols = getColumns(newTableId)
                    updateJoin({
                      ...join,
                      leftTableId: newTableId,
                      leftColumn: cols[0]?.name || '',
                    })
                  }}
                  className="w-full bg-zinc-800 border border-zinc-600 text-white text-sm rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  {tables.map(t => (
                    <option key={t.id} value={t.id}>{t.fileName}</option>
                  ))}
                </select>
                <select
                  value={join.leftColumn}
                  onChange={e => updateJoin({ ...join, leftColumn: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-600 text-white text-sm rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  {getColumns(join.leftTableId).map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="text-zinc-500 flex-shrink-0 px-1">
                <Link2 className="w-4 h-4" />
              </div>

              <div className="flex-1 space-y-2">
                <select
                  value={join.rightTableId}
                  onChange={e => {
                    const newTableId = e.target.value
                    const cols = getColumns(newTableId)
                    updateJoin({
                      ...join,
                      rightTableId: newTableId,
                      rightColumn: cols[0]?.name || '',
                    })
                  }}
                  className="w-full bg-zinc-800 border border-zinc-600 text-white text-sm rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  {tables.map(t => (
                    <option key={t.id} value={t.id}>{t.fileName}</option>
                  ))}
                </select>
                <select
                  value={join.rightColumn}
                  onChange={e => updateJoin({ ...join, rightColumn: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-600 text-white text-sm rounded px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  {getColumns(join.rightTableId).map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}

        {state.joins.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-zinc-500 gap-2">
            <Link2 className="w-8 h-8 opacity-40" />
            <p className="text-sm">点击"添加关联"配置表之间的 JOIN 关系</p>
          </div>
        )}
      </div>
    </div>
  )
}
