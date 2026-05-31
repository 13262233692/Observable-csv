import React, { useRef, useEffect, useState } from 'react'
import { GitBranch } from 'lucide-react'
import { useData } from '@/contexts/DataContext'

const BOX_W = 120
const BOX_H = 60
const GAP = 80
const SVG_H = 200

export function RelationGraph() {
  const { state, dispatch } = useData()
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const obs = new ResizeObserver(entries => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width)
      }
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const { tables, joins, activeTableId } = state

  if (tables.length < 2) {
    return (
      <div ref={containerRef} className="flex items-center justify-center h-[200px] bg-zinc-900 rounded-xl border border-zinc-700">
        <div className="flex flex-col items-center gap-2">
          <GitBranch className="w-8 h-8 text-zinc-600" />
          <p className="text-sm text-zinc-500">请先加载至少两个数据表</p>
        </div>
      </div>
    )
  }

  const totalW = tables.length * BOX_W + (tables.length - 1) * GAP
  const svgW = Math.max(width, totalW)
  const startX = (svgW - totalW) / 2
  const cy = SVG_H / 2 - BOX_H / 2

  const positions = tables.map((t, i) => ({
    table: t,
    x: startX + i * (BOX_W + GAP),
    y: cy,
  }))

  const posOf = (id: string) => positions.find(p => p.table.id === id)

  return (
    <div ref={containerRef} className="bg-zinc-900 rounded-xl border border-zinc-700 overflow-hidden">
      <svg width="100%" height={SVG_H} viewBox={`0 0 ${svgW} ${SVG_H}`}>
        <defs>
          <marker id="rg-arrow" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
          </marker>
        </defs>

        {joins.map(join => {
          const lp = posOf(join.leftTableId)
          const rp = posOf(join.rightTableId)
          if (!lp || !rp) return null

          const left = lp.x < rp.x ? lp : rp
          const right = lp.x < rp.x ? rp : lp

          const x1 = left.x + BOX_W
          const y1 = left.y + BOX_H / 2
          const x2 = right.x
          const y2 = right.y + BOX_H / 2
          const mx = (x1 + x2) / 2

          return (
            <g key={join.id}>
              <path
                d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                fill="none"
                stroke="#3b82f6"
                strokeWidth={2}
                markerEnd="url(#rg-arrow)"
              />
              <text
                x={mx}
                y={Math.min(y1, y2) - 10}
                textAnchor="middle"
                fill="#a1a1aa"
                fontSize={11}
              >
                {join.leftColumn} = {join.rightColumn} ({join.joinType})
              </text>
            </g>
          )
        })}

        {positions.map(({ table, x, y }) => {
          const active = table.id === activeTableId
          const name = table.tableInfo.name.length > 14
            ? table.tableInfo.name.slice(0, 12) + '…'
            : table.tableInfo.name

          return (
            <g
              key={table.id}
              onClick={() => dispatch({ type: 'SET_ACTIVE_TABLE', payload: table.id })}
              className="cursor-pointer"
            >
              <rect
                x={x} y={y}
                width={BOX_W} height={BOX_H}
                rx={8}
                fill="#27272a"
                stroke={active ? '#3b82f6' : '#3f3f46'}
                strokeWidth={active ? 2.5 : 1.5}
              />
              <text
                x={x + BOX_W / 2}
                y={y + BOX_H / 2 - 6}
                textAnchor="middle"
                fill="white"
                fontSize={13}
                fontWeight={600}
              >
                {name}
              </text>
              <text
                x={x + BOX_W / 2}
                y={y + BOX_H / 2 + 12}
                textAnchor="middle"
                fill="#71717a"
                fontSize={11}
              >
                {table.tableInfo.columns.length} 列 · {table.tableInfo.rowCount} 行
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
