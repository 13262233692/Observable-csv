import React, { useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { sql } from '@codemirror/lang-sql'
import { Play, Download, Loader2, AlertCircle } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { cn } from '@/lib/utils'

export function SQLEditor() {
  const { state, executeQuery, dispatch } = useData()
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 50

  const handleExecute = () => {
    if (state.currentQuery.trim()) {
      executeQuery(state.currentQuery)
      setCurrentPage(1)
    }
  }

  const handleQueryChange = (value: string) => {
    dispatch({ type: 'SET_QUERY', payload: value })
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleExecute()
    }
  }

  const handleExport = () => {
    if (!state.queryResult) return
    const csvContent = [
      state.queryResult.columns.join(','),
      ...state.queryResult.rows.map((row) =>
        row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'query_result.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const totalPages = state.queryResult
    ? Math.ceil(state.queryResult.rowCount / pageSize)
    : 0
  const paginatedRows = state.queryResult?.rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  const hasTables = state.tables.length > 0

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">SQL 编辑器</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExecute}
            disabled={state.isLoading || !state.currentQuery.trim()}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              state.isLoading
                ? 'bg-blue-500/50 text-white/50 cursor-not-allowed'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            )}
          >
            {state.isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            执行
          </button>
          {state.queryResult && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              导出
            </button>
          )}
        </div>
      </div>

      <div
        className="mb-4 rounded-lg overflow-hidden border border-zinc-700"
        onKeyDown={handleKeyDown}
      >
        <CodeMirror
          value={state.currentQuery}
          height="120px"
          extensions={[sql()]}
          onChange={handleQueryChange}
          theme="dark"
          placeholder="输入 SQL 查询..."
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
          }}
        />
      </div>

      <p className="text-xs text-zinc-500 mb-4">
        提示: 按 Ctrl+Enter 执行查询
        {hasTables && (
          <>，可用表: {state.tables.map(t => (
            <code key={t.id} className="bg-zinc-800 px-1.5 py-0.5 rounded ml-1">{t.tableInfo.name}</code>
          ))}</>
        )}
      </p>

      {state.error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-400">查询错误</p>
            <p className="text-sm text-red-300 mt-1">{state.error}</p>
          </div>
        </div>
      )}

      {state.queryResult && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-zinc-400">
              共 {state.queryResult.rowCount.toLocaleString()} 行结果
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2 py-1 text-sm bg-zinc-800 text-white rounded hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  上一页
                </button>
                <span className="text-sm text-zinc-400">
                  {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 text-sm bg-zinc-800 text-white rounded hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  下一页
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-auto bg-zinc-900 rounded-lg border border-zinc-700">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-zinc-800 z-10">
                <tr>
                  {state.queryResult.columns.map((col) => (
                    <th
                      key={col}
                      className="px-3 py-2 text-left font-medium text-zinc-300 border-b border-zinc-700 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedRows?.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className="hover:bg-zinc-800/50 transition-colors"
                  >
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className="px-3 py-2 border-b border-zinc-800 text-zinc-300 font-mono text-xs"
                      >
                        {cell === null ? (
                          <span className="text-zinc-600">NULL</span>
                        ) : (
                          String(cell)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
