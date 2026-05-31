export interface ColumnInfo {
  name: string
  type: string
  nullable: boolean
}

export interface TableInfo {
  name: string
  rowCount: number
  columns: ColumnInfo[]
}

export interface ColumnStats {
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

export interface FileInfo {
  name: string
  size: number
  type: string
}

export interface TableEntry {
  id: string
  fileName: string
  fileSize: number
  tableInfo: TableInfo
  columnStats: ColumnStats[]
}

export type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL' | 'CROSS'

export interface JoinConfig {
  id: string
  leftTableId: string
  rightTableId: string
  leftColumn: string
  rightColumn: string
  joinType: JoinType
}

export interface RelationLine {
  joinId: string
  leftTableId: string
  rightTableId: string
  leftColumn: string
  rightColumn: string
  joinType: JoinType
}

export interface ChartConfig {
  type: 'scatter' | 'histogram'
  xField: string
  yField?: string
  bins?: number
  width: number
  height: number
}

export interface QueryResult {
  columns: string[]
  rows: any[][]
  rowCount: number
}

export interface DataState {
  isInitialized: boolean
  isLoading: boolean
  error: string | null
  tables: TableEntry[]
  activeTableId: string | null
  joins: JoinConfig[]
  queryResult: QueryResult | null
  currentQuery: string
}

export type DataAction =
  | { type: 'INIT_START' }
  | { type: 'INIT_SUCCESS' }
  | { type: 'INIT_ERROR'; payload: string }
  | { type: 'LOAD_FILE_START' }
  | { type: 'LOAD_FILE_SUCCESS'; payload: TableEntry }
  | { type: 'LOAD_FILE_ERROR'; payload: string }
  | { type: 'REMOVE_TABLE'; payload: string }
  | { type: 'SET_ACTIVE_TABLE'; payload: string | null }
  | { type: 'ADD_JOIN'; payload: JoinConfig }
  | { type: 'REMOVE_JOIN'; payload: string }
  | { type: 'UPDATE_JOIN'; payload: JoinConfig }
  | { type: 'QUERY_START' }
  | { type: 'QUERY_SUCCESS'; payload: QueryResult }
  | { type: 'QUERY_ERROR'; payload: string }
  | { type: 'SET_QUERY'; payload: string }
  | { type: 'CLEAR_ERROR' }
