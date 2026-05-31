import React, { useState, useEffect, useRef } from 'react'
import * as Plot from '@observablehq/plot'
import { ScatterChart, BarChart3, Loader2 } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { cn } from '@/lib/utils'

export function ChartGenerator() {
  const { state, getActiveTable } = useData()
  const activeTable = getActiveTable()
  const chartRef = useRef<HTMLDivElement>(null)
  const [chartType, setChartType] = useState<'scatter' | 'histogram'>('scatter')
  const [xField, setXField] = useState<string>('')
  const [yField, setYField] = useState<string>('')
  const [bins, setBins] = useState<number>(20)
  const [isLoading, setIsLoading] = useState(false)

  const isJoinResult = state.joins.length > 0 && state.queryResult?.columns.some(c => c.includes('.'))

  const numericColumns = (() => {
    if (isJoinResult && state.queryResult) {
      return state.queryResult.columns.filter((col) => {
        const rows = state.queryResult!.rows.slice(0, 50)
        return rows.some(row => {
          const val = row[state.queryResult!.columns.indexOf(col)]
          return val !== null && !isNaN(Number(val))
        })
      })
    }
    return activeTable?.tableInfo.columns.filter((col) =>
      ['INTEGER', 'BIGINT', 'DOUBLE', 'FLOAT', 'DECIMAL'].includes(col.type.toUpperCase())
    ).map(c => c.name) || []
  })()

  useEffect(() => {
    if (numericColumns.length > 0) {
      setXField(numericColumns[0])
      if (numericColumns.length > 1) {
        setYField(numericColumns[1])
      }
    }
  }, [numericColumns.map(c => c).join(',')])

  useEffect(() => {
    if (!chartRef.current || !state.queryResult || state.queryResult.rows.length === 0) return

    const generateChart = async () => {
      setIsLoading(true)
      try {
        const data = state.queryResult!.rows.map((row) => {
          const obj: Record<string, any> = {}
          state.queryResult!.columns.forEach((col, idx) => {
            obj[col] = row[idx]
          })
          return obj
        })

        let plot: Plot.Plot | null = null

        if (chartType === 'scatter' && xField && yField) {
          plot = Plot.plot({
            width: chartRef.current!.clientWidth - 32,
            height: 400,
            style: {
              background: 'transparent',
              color: '#e4e4e7',
            },
            marks: [
              Plot.dot(data, {
                x: xField,
                y: yField,
                fill: isJoinResult ? (d: any) => {
                  const prefix = xField.split('.')[0]
                  return prefix
                } : '#3b82f6',
                fillOpacity: 0.6,
                r: 3,
                tip: true,
              }),
            ],
            x: {
              grid: true,
              label: xField,
            },
            y: {
              grid: true,
              label: yField,
            },
          })
        } else if (chartType === 'histogram' && xField) {
          plot = Plot.plot({
            width: chartRef.current!.clientWidth - 32,
            height: 400,
            style: {
              background: 'transparent',
              color: '#e4e4e7',
            },
            marks: [
              Plot.rectY(data, Plot.binX({ y: 'count' }, { x: xField, thresholds: bins })),
              Plot.ruleY([0]),
            ],
            x: {
              grid: true,
              label: xField,
            },
            y: {
              grid: true,
              label: '计数',
            },
            color: {
              scheme: 'blues',
            },
          })
        }

        if (plot) {
          chartRef.current!.innerHTML = ''
          chartRef.current!.appendChild(plot as unknown as Node)
        }
      } catch (error) {
        console.error('Chart generation error:', error)
      } finally {
        setIsLoading(false)
      }
    }

    const timeout = setTimeout(generateChart, 100)
    return () => clearTimeout(timeout)
  }, [chartType, xField, yField, bins, state.queryResult])

  if (!activeTable && !isJoinResult) {
    return null
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">
          图表
          {isJoinResult && <span className="ml-2 text-xs text-blue-400 font-normal">JOIN 结果</span>}
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex bg-zinc-800 rounded-lg p-1">
            <button
              onClick={() => setChartType('scatter')}
              className={cn(
                'p-2 rounded-md transition-colors',
                chartType === 'scatter'
                  ? 'bg-blue-500 text-white'
                  : 'text-zinc-400 hover:text-white'
              )}
              title="散点图"
            >
              <ScatterChart className="w-4 h-4" />
            </button>
            <button
              onClick={() => setChartType('histogram')}
              className={cn(
                'p-2 rounded-md transition-colors',
                chartType === 'histogram'
                  ? 'bg-blue-500 text-white'
                  : 'text-zinc-400 hover:text-white'
              )}
              title="直方图"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm text-zinc-400">X 轴:</label>
          <select
            value={xField}
            onChange={(e) => setXField(e.target.value)}
            className="bg-zinc-800 text-white text-sm rounded px-3 py-1.5 border border-zinc-700 focus:border-blue-500 focus:outline-none max-w-[200px]"
          >
            {numericColumns.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>

        {chartType === 'scatter' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-400">Y 轴:</label>
            <select
              value={yField}
              onChange={(e) => setYField(e.target.value)}
              className="bg-zinc-800 text-white text-sm rounded px-3 py-1.5 border border-zinc-700 focus:border-blue-500 focus:outline-none max-w-[200px]"
            >
              {numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        )}

        {chartType === 'histogram' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-400">分箱:</label>
            <input
              type="number"
              value={bins}
              onChange={(e) => setBins(Math.max(5, Math.min(100, parseInt(e.target.value) || 20)))}
              className="bg-zinc-800 text-white text-sm rounded px-3 py-1.5 border border-zinc-700 focus:border-blue-500 focus:outline-none w-20"
              min="5"
              max="100"
            />
          </div>
        )}
      </div>

      <div className="flex-1 bg-zinc-900 rounded-xl border border-zinc-700 p-4 overflow-hidden">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
          </div>
        ) : (
          <div ref={chartRef} className="w-full h-full" />
        )}
      </div>
    </div>
  )
}
