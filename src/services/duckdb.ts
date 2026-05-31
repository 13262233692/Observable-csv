import {
  AsyncDuckDB,
  ConsoleLogger,
  selectBundle,
  getJsDelivrBundles,
} from '@duckdb/duckdb-wasm'
import type { TableInfo, ColumnInfo, ColumnStats, QueryResult, JoinConfig, TableEntry } from '@/types'

class DuckDBService {
  private db: AsyncDuckDB | null = null
  private isInitialized = false

  async init(): Promise<void> {
    if (this.isInitialized) return

    const bundles = getJsDelivrBundles()
    const bundle = await selectBundle(bundles)

    const workerUrl = URL.createObjectURL(
      new Blob([`importScripts("${bundle.mainWorker}");`], {
        type: 'text/javascript',
      })
    )

    const worker = new Worker(workerUrl)
    const logger = new ConsoleLogger()
    this.db = new AsyncDuckDB(logger, worker)
    await this.db.instantiate(bundle.mainModule, bundle.pthreadWorker)

    URL.revokeObjectURL(workerUrl)

    const conn = await this.db.connect()
    await conn.query(`SET autoinstall_known_extensions=1;`)
    await conn.query(`SET autoload_known_extensions=1;`)
    await conn.close()

    this.isInitialized = true
  }

  async loadCSV(tableName: string, csvContent: string): Promise<TableInfo> {
    if (!this.db) throw new Error('DuckDB not initialized')

    const conn = await this.db.connect()
    
    try {
      await conn.query(`DROP TABLE IF EXISTS ${tableName}`)
      
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const buffer = await blob.arrayBuffer()
      await this.db.registerFileBuffer(`${tableName}.csv`, new Uint8Array(buffer))
      
      await conn.query(`
        CREATE TABLE ${tableName} AS 
        SELECT * FROM read_csv_auto(
          '${tableName}.csv',
          header=true,
          sample_size=-1,
          quote='"',
          escape='"',
          ignore_errors=true,
          null_padding=true
        )
      `)

      const columnsResult = await conn.query(`
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_name = '${tableName}'
        ORDER BY ordinal_position
      `)
      
      const columns: ColumnInfo[] = columnsResult.toArray().map((row: any) => ({
        name: row.column_name,
        type: row.data_type,
        nullable: row.is_nullable === 'YES',
      }))

      const countResult = await conn.query(`SELECT COUNT(*) as count FROM ${tableName}`)
      const rowCount = Number(countResult.toArray()[0].count)

      return {
        name: tableName,
        rowCount,
        columns,
      }
    } finally {
      await conn.close()
    }
  }

  async dropTable(tableName: string): Promise<void> {
    if (!this.db) throw new Error('DuckDB not initialized')

    const conn = await this.db.connect()
    try {
      await conn.query(`DROP TABLE IF EXISTS ${tableName}`)
    } finally {
      await conn.close()
    }
  }

  buildJoinQuery(tables: TableEntry[], joins: JoinConfig[], limit = 100): string {
    if (tables.length === 0) return ''
    if (joins.length === 0) {
      const t = tables[0]
      return `SELECT * FROM ${t.tableInfo.name} LIMIT ${limit}`
    }

    const usedTableIds = new Set<string>()
    const firstJoin = joins[0]
    usedTableIds.add(firstJoin.leftTableId)
    usedTableIds.add(firstJoin.rightTableId)

    const leftEntry = tables.find(t => t.id === firstJoin.leftTableId)
    const rightEntry = tables.find(t => t.id === firstJoin.rightTableId)
    if (!leftEntry || !rightEntry) return ''

    const selectCols = tables
      .filter(t => usedTableIds.has(t.id) || joins.some(j => j.leftTableId === t.id || j.rightTableId === t.id))
      .map(t => t.tableInfo.columns.map(c => `${t.tableInfo.name}."${c.name}" AS "${t.tableInfo.name}.${c.name}"`).join(', '))
      .join(', ')

    let sql = `SELECT ${selectCols} FROM ${leftEntry.tableInfo.name}`

    sql += ` ${firstJoin.joinType} JOIN ${rightEntry.tableInfo.name} ON ${leftEntry.tableInfo.name}."${firstJoin.leftColumn}" = ${rightEntry.tableInfo.name}."${firstJoin.rightColumn}"`

    for (let i = 1; i < joins.length; i++) {
      const join = joins[i]
      const rightTable = tables.find(t => t.id === join.rightTableId)
      const leftTable = tables.find(t => t.id === join.leftTableId)
      if (!rightTable || !leftTable) continue

      usedTableIds.add(join.leftTableId)
      usedTableIds.add(join.rightTableId)

      sql += ` ${join.joinType} JOIN ${rightTable.tableInfo.name} ON ${leftTable.tableInfo.name}."${join.leftColumn}" = ${rightTable.tableInfo.name}."${join.rightColumn}"`
    }

    sql += ` LIMIT ${limit}`
    return sql
  }

  async query(sql: string): Promise<QueryResult> {
    if (!this.db) throw new Error('DuckDB not initialized')

    const conn = await this.db.connect()
    
    try {
      const result = await conn.query(sql)
      const rows = result.toArray()
      const columns = result.schema.fields.map((f) => f.name)
      
      return {
        columns,
        rows: rows.map((row) => columns.map((col) => row[col])),
        rowCount: rows.length,
      }
    } finally {
      await conn.close()
    }
  }

  async getColumnStats(tableName: string, column: ColumnInfo): Promise<ColumnStats> {
    if (!this.db) throw new Error('DuckDB not initialized')

    const conn = await this.db.connect()
    
    try {
      const isNumeric = ['INTEGER', 'BIGINT', 'DOUBLE', 'FLOAT', 'DECIMAL'].includes(
        column.type.toUpperCase()
      )

      const statsQuery = isNumeric
        ? `
          SELECT 
            COUNT(*) as total,
            COUNT("${column.name}") as non_null,
            COUNT(DISTINCT "${column.name}") as unique_count,
            MIN("${column.name}") as min_val,
            MAX("${column.name}") as max_val,
            AVG("${column.name}") as mean,
            MEDIAN("${column.name}") as median,
            STDDEV("${column.name}") as stddev
          FROM ${tableName}
        `
        : `
          SELECT 
            COUNT(*) as total,
            COUNT("${column.name}") as non_null,
            COUNT(DISTINCT "${column.name}") as unique_count,
            MIN("${column.name}"::VARCHAR) as min_val,
            MAX("${column.name}"::VARCHAR) as max_val,
            NULL as mean,
            NULL as median,
            NULL as stddev
          FROM ${tableName}
        `

      const result = await conn.query(statsQuery)
      const row = result.toArray()[0]

      return {
        columnName: column.name,
        dataType: column.type,
        rowCount: Number(row.total),
        nonNullCount: Number(row.non_null),
        uniqueCount: Number(row.unique_count),
        nullRatio: (Number(row.total) - Number(row.non_null)) / Number(row.total),
        min: row.min_val !== null ? (isNumeric ? Number(row.min_val) : String(row.min_val)) : undefined,
        max: row.max_val !== null ? (isNumeric ? Number(row.max_val) : String(row.max_val)) : undefined,
        mean: row.mean !== null ? Number(row.mean) : undefined,
        median: row.median !== null ? Number(row.median) : undefined,
        stddev: row.stddev !== null ? Number(row.stddev) : undefined,
      }
    } finally {
      await conn.close()
    }
  }

  async getAllColumnStats(tableName: string, columns: ColumnInfo[]): Promise<ColumnStats[]> {
    return Promise.all(columns.map((col) => this.getColumnStats(tableName, col)))
  }

  isReady(): boolean {
    return this.isInitialized && this.db !== null
  }
}

export const duckDBService = new DuckDBService()
