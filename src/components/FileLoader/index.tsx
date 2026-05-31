import React, { useState, useCallback, useRef } from 'react'
import { Upload, FileText, Loader2, Plus } from 'lucide-react'
import { useData } from '@/contexts/DataContext'
import { cn } from '@/lib/utils'

export function FileLoader() {
  const { state, loadCSVFile } = useData()
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      if (!file.name.endsWith('.csv')) continue
      const reader = new FileReader()
      const content = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string)
        reader.readAsText(file)
      })
      await loadCSVFile(file, content)
    }
  }, [loadCSVFile])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }, [handleFiles])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
      e.target.value = ''
    }
  }, [handleFiles])

  if (!state.isInitialized) {
    return (
      <div className="flex items-center justify-center p-6 bg-zinc-900 rounded-xl border border-zinc-700">
        <Loader2 className="w-6 h-6 text-blue-500 animate-spin mr-3" />
        <p className="text-zinc-400 text-sm">正在初始化 DuckDB...</p>
      </div>
    )
  }

  if (state.tables.length > 0) {
    return (
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'flex items-center gap-3 p-3 rounded-xl border transition-all',
          isDragging
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-zinc-700 bg-zinc-900'
        )}
      >
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          添加 CSV 文件
        </button>
        <span className="text-xs text-zinc-500">
          拖拽或点击添加更多数据表（支持多文件）
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>
    )
  }

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => fileInputRef.current?.click()}
      className={cn(
        'flex flex-col items-center justify-center p-12 rounded-xl border-2 border-dashed cursor-pointer transition-all',
        isDragging
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-zinc-700 bg-zinc-900 hover:border-zinc-500 hover:bg-zinc-800/50'
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />
      {state.isLoading ? (
        <>
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-zinc-400">正在加载文件...</p>
        </>
      ) : (
        <>
          <div className="p-4 bg-zinc-800 rounded-full mb-4">
            {isDragging ? (
              <FileText className="w-10 h-10 text-blue-500" />
            ) : (
              <Upload className="w-10 h-10 text-zinc-400" />
            )}
          </div>
          <p className="text-lg font-medium text-white mb-2">
            {isDragging ? '释放文件以上传' : '拖拽 CSV 文件到此处'}
          </p>
          <p className="text-sm text-zinc-500">或点击选择文件（支持多文件）</p>
        </>
      )}
    </div>
  )
}
