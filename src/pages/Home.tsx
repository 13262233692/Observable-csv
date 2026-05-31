import { useState, useEffect } from 'react'
import { Database, BarChart3, Table, Link2, GitBranch } from 'lucide-react'
import { DataProvider, useData } from '@/contexts/DataContext'
import { FileLoader } from '@/components/FileLoader'
import { TableManager } from '@/components/TableManager'
import { StatsPanel } from '@/components/StatsPanel'
import { ChartGenerator } from '@/components/ChartGenerator'
import { SQLEditor } from '@/components/SQLEditor'
import { JoinConfigurator } from '@/components/JoinConfigurator'
import { RelationGraph } from '@/components/RelationGraph'
import { cn } from '@/lib/utils'

type ActiveTab = 'chart' | 'sql' | 'join'

function HomeContent() {
  const { state } = useData()
  const [activeTab, setActiveTab] = useState<ActiveTab>('chart')
  const [leftPanelWidth, setLeftPanelWidth] = useState(280)
  const [isResizing, setIsResizing] = useState(false)

  const handleMouseDown = () => {
    setIsResizing(true)
  }

  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(220, Math.min(460, e.clientX))
      setLeftPanelWidth(newWidth)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  const hasData = state.tables.length > 0

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-white overflow-hidden">
      <header className="flex-shrink-0 px-6 py-3 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Database className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold">CSV 数据探索工具</h1>
              <p className="text-xs text-zinc-500">DuckDB-WASM + Observable Plot · 支持多表关联查询</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {hasData && (
              <span className="text-xs text-zinc-400">
                {state.tables.length} 表 · {state.joins.length} 关联
              </span>
            )}
            <span className={cn(
              'px-3 py-1 rounded-full text-xs font-medium',
              state.isInitialized
                ? 'bg-green-500/10 text-green-400'
                : 'bg-yellow-500/10 text-yellow-400'
            )}>
              {state.isInitialized ? 'DuckDB 已就绪' : '初始化中...'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <div
          className="flex-shrink-0 flex flex-col border-r border-zinc-800 bg-zinc-900/30"
          style={{ width: leftPanelWidth }}
        >
          <div className="flex-shrink-0 p-3 border-b border-zinc-800">
            <TableManager />
          </div>
          <div className="flex-1 overflow-hidden p-3">
            <StatsPanel />
          </div>
        </div>

        <div
          className={cn(
            'flex-shrink-0 w-1 cursor-col-resize bg-zinc-800 hover:bg-blue-500 transition-colors',
            isResizing && 'bg-blue-500'
          )}
          onMouseDown={handleMouseDown}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-shrink-0 p-3">
            <FileLoader />
          </div>

          {hasData && (
            <>
              <div className="flex-shrink-0 px-3">
                <div className="flex gap-1 p-1 bg-zinc-900 rounded-lg w-fit">
                  <button
                    onClick={() => setActiveTab('chart')}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                      activeTab === 'chart'
                        ? 'bg-zinc-700 text-white'
                        : 'text-zinc-400 hover:text-white'
                    )}
                  >
                    <BarChart3 className="w-4 h-4" />
                    图表
                  </button>
                  <button
                    onClick={() => setActiveTab('sql')}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                      activeTab === 'sql'
                        ? 'bg-zinc-700 text-white'
                        : 'text-zinc-400 hover:text-white'
                    )}
                  >
                    <Table className="w-4 h-4" />
                    SQL 查询
                  </button>
                  <button
                    onClick={() => setActiveTab('join')}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                      activeTab === 'join'
                        ? 'bg-zinc-700 text-white'
                        : 'text-zinc-400 hover:text-white'
                    )}
                  >
                    <Link2 className="w-4 h-4" />
                    关联查询
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-hidden p-3 pt-2">
                {activeTab === 'chart' && <ChartGenerator />}
                {activeTab === 'sql' && <SQLEditor />}
                {activeTab === 'join' && (
                  <div className="h-full flex flex-col gap-3">
                    <div className="flex-shrink-0">
                      <RelationGraph />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <JoinConfigurator />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {!hasData && state.isInitialized && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-4 bg-zinc-800 rounded-full flex items-center justify-center">
                  <Database className="w-10 h-10 text-zinc-600" />
                </div>
                <h3 className="text-lg font-medium text-zinc-400 mb-2">暂无数据</h3>
                <p className="text-sm text-zinc-600">请上传 CSV 文件开始探索</p>
                <p className="text-xs text-zinc-700 mt-2">支持多文件导入和跨表关联查询</p>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="flex-shrink-0 px-6 py-2 border-t border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>纯浏览器端运行 · 数据不上传服务器</span>
          {hasData && (
            <span>
              {state.tables.map(t => t.fileName).join(', ')} · 共 {state.tables.reduce((s, t) => s + t.tableInfo.rowCount, 0).toLocaleString()} 行
            </span>
          )}
        </div>
      </footer>
    </div>
  )
}

export default function Home() {
  return (
    <DataProvider>
      <HomeContent />
    </DataProvider>
  )
}
