import React, { useState } from 'react'
import { BarChart3, Hash, Type, Calendar, ChevronDown, ChevronUp } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { ColumnStats } from '@/types'
import { cn } from '@/lib/utils'

function getDataTypeIcon(type: string) {
  const upperType = type.toUpperCase()
  if (['INTEGER', 'BIGINT', 'DOUBLE', 'FLOAT', 'DECIMAL'].includes(upperType)) {
    return <Hash className="w-4 h-4" />
  } else if (['VARCHAR', 'TEXT', 'STRING'].includes(upperType)) {
    return <Type className="w-4 h-4" />
  } else if (['DATE', 'TIMESTAMP', 'DATETIME'].includes(upperType)) {
    return <Calendar className="w-4 h-4" />
  }
  return <BarChart3 className="w-4 h-4" />
}

function getDataTypeColor(type: string) {
  const upperType = type.toUpperCase()
  if (['INTEGER', 'BIGINT', 'DOUBLE', 'FLOAT', 'DECIMAL'].includes(upperType)) {
    return 'text-blue-400 bg-blue-500/10'
  } else if (['VARCHAR', 'TEXT', 'STRING'].includes(upperType)) {
    return 'text-green-400 bg-green-500/10'
  } else if (['DATE', 'TIMESTAMP', 'DATETIME'].includes(upperType)) {
    return 'text-orange-400 bg-orange-500/10'
  }
  return 'text-zinc-400 bg-zinc-500/10'
}

function ColumnCard({ stats }: { stats: ColumnStats }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isNumeric = stats.mean !== undefined

  return (
    <div className="bg-zinc-900 rounded-lg border border-zinc-700 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-3 flex items-center justify-between hover:bg-zinc-800/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className={cn('p-1.5 rounded', getDataTypeColor(stats.dataType))}>
            {getDataTypeIcon(stats.dataType)}
          </div>
          <div className="text-left">
            <p className="font-medium text-white text-xs">{stats.columnName}</p>
            <p className="text-[10px] text-zinc-500">{stats.dataType}</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-3 h-3 text-zinc-400" />
        ) : (
          <ChevronDown className="w-3 h-3 text-zinc-400" />
        )}
      </button>
      
      <div className="px-3 pb-3">
        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all"
            style={{ width: `${(1 - stats.nullRatio) * 100}%` }}
          />
        </div>
        <div className="flex justify-between mt-1 text-[10px] text-zinc-500">
          <span>{stats.nonNullCount.toLocaleString()} 非空</span>
          <span>{(stats.nullRatio * 100).toFixed(1)}% 空值</span>
        </div>
      </div>

      {isExpanded && (
        <div className="px-3 pb-3 space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <StatItem label="总行数" value={stats.rowCount.toLocaleString()} />
            <StatItem label="唯一值" value={stats.uniqueCount.toLocaleString()} />
            {isNumeric && (
              <>
                <StatItem label="最小值" value={stats.min?.toString()} />
                <StatItem label="最大值" value={stats.max?.toString()} />
                <StatItem label="平均值" value={stats.mean?.toFixed(2)} />
                <StatItem label="中位数" value={stats.median?.toFixed(2)} />
                <StatItem label="标准差" value={stats.stddev?.toFixed(2)} />
              </>
            )}
            {!isNumeric && (
              <>
                <StatItem label="最小值" value={String(stats.min)} />
                <StatItem label="最大值" value={String(stats.max)} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function StatItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="bg-zinc-800/50 rounded p-1.5">
      <p className="text-[10px] text-zinc-500">{label}</p>
      <p className="text-xs text-white font-mono truncate">{value || '-'}</p>
    </div>
  )
}

export function StatsPanel() {
  const { state, getActiveTable } = useData()
  const activeTable = getActiveTable()

  if (!activeTable || activeTable.columnStats.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-zinc-600">请选择数据表</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white">列统计</h2>
        <span className="text-xs text-zinc-500">
          {activeTable.columnStats.length} 列
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {activeTable.columnStats.map((stats) => (
          <ColumnCard key={stats.columnName} stats={stats} />
        ))}
      </div>
    </div>
  )
}
