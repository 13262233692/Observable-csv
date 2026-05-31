## 1. 架构设计

```mermaid
graph TD
    subgraph "浏览器端"
        UI["React UI 层"]
        FileLoader["文件加载器模块"]
        DuckDBMgr["DuckDB 管理器模块"]
        ChartGen["图表生成器模块"]
        StatsPanel["统计面板模块"]
        SQLEditor["SQL 编辑器模块"]
    end
    
    UI --> FileLoader
    UI --> StatsPanel
    UI --> ChartGen
    UI --> SQLEditor
    
    FileLoader --> DuckDBMgr
    StatsPanel --> DuckDBMgr
    ChartGen --> DuckDBMgr
    SQLEditor --> DuckDBMgr
    
    DuckDBMgr --> DuckDBWASM["DuckDB-WASM"]
    ChartGen --> ObservablePlot["Observable Plot"]
```

## 2. 技术描述
- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：TailwindCSS@3
- **数据库引擎**：DuckDB-WASM (@duckdb/duckdb-wasm)
- **图表库**：Observable Plot (@observablehq/plot)
- **代码编辑器**：CodeMirror 6 (@codemirror)
- **状态管理**：React Context + useReducer

## 3. 模块设计

### 3.1 文件加载器 (FileLoader)
- 功能：处理文件拖拽、文件选择、读取 CSV 内容
- 接口：
  ```typescript
  interface FileLoaderProps {
    onFileLoaded: (file: File, data: string) => void
  }
  ```

### 3.2 DuckDB 管理器 (DuckDBManager)
- 功能：初始化 DuckDB、创建表、执行 SQL 查询、获取数据
- 接口：
  ```typescript
  interface DuckDBService {
    init(): Promise<void>
    loadCSV(tableName: string, csvContent: string): Promise<TableInfo>
    query(sql: string): Promise<any[]>
    getTableInfo(tableName: string): Promise<TableInfo>
    getColumnStats(tableName: string, column: string): Promise<ColumnStats>
  }
  ```

### 3.3 图表生成器 (ChartGenerator)
- 功能：生成散点图、直方图，处理交互事件
- 接口：
  ```typescript
  interface ChartConfig {
    type: 'scatter' | 'histogram'
    xField: string
    yField?: string
    bins?: number
    width: number
    height: number
  }
  ```

### 3.4 统计面板 (StatsPanel)
- 功能：计算并展示各列统计信息
- 统计指标：数据类型、行数、非空值、唯一值、最小/最大、均值、中位数

### 3.5 SQL 编辑器 (SQLEditor)
- 功能：SQL 语法高亮、执行查询、结果展示
- 特性：历史查询、导出 CSV

## 4. 数据模型

### 4.1 表格信息
```typescript
interface TableInfo {
  name: string
  rowCount: number
  columns: ColumnInfo[]
}

interface ColumnInfo {
  name: string
  type: string
  nullable: boolean
}
```

### 4.2 列统计
```typescript
interface ColumnStats {
  columnName: string
  dataType: string
  rowCount: number
  nonNullCount: number
  uniqueCount: number
  nullRatio: number
  min?: number | string
  max?: number | string
  mean?: number
  median?: number
  stddev?: number
}
```

## 5. 核心技术要点

### 5.1 DuckDB-WASM 初始化
- 使用 CDN 加载 DuckDB-WASM 二进制
- 配置内存大小和工作线程
- 异步初始化，避免阻塞 UI

### 5.2 大数据处理
- 流式读取大文件
- DuckDB 原生支持 CSV 导入
- 分页查询结果展示

### 5.3 图表渲染
- Observable Plot 基于 D3，支持大数据量
- SVG 渲染，支持交互
- 响应式布局调整

## 6. 项目结构
```
src/
├── components/
│   ├── FileLoader/
│   ├── StatsPanel/
│   ├── ChartGenerator/
│   ├── SQLEditor/
│   └── common/
├── services/
│   └── duckdb.ts
├── contexts/
│   └── DataContext.tsx
├── hooks/
│   ├── useDuckDB.ts
│   └── useChart.ts
├── types/
│   └── index.ts
├── utils/
│   └── formatters.ts
├── App.tsx
├── main.tsx
└── index.css
```