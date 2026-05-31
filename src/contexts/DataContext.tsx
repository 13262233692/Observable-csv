import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import { DataState, DataAction, JoinConfig, TableEntry } from '@/types'
import { duckDBService } from '@/services/duckdb'

const initialState: DataState = {
  isInitialized: false,
  isLoading: false,
  error: null,
  tables: [],
  activeTableId: null,
  joins: [],
  queryResult: null,
  currentQuery: '',
}

function dataReducer(state: DataState, action: DataAction): DataState {
  switch (action.type) {
    case 'INIT_START':
      return { ...state, isLoading: true, error: null }
    case 'INIT_SUCCESS':
      return { ...state, isLoading: false, isInitialized: true }
    case 'INIT_ERROR':
      return { ...state, isLoading: false, error: action.payload }
    case 'LOAD_FILE_START':
      return { ...state, isLoading: true, error: null }
    case 'LOAD_FILE_SUCCESS': {
      const newTables = [...state.tables, action.payload]
      const newActiveId = state.activeTableId || action.payload.id
      return {
        ...state,
        isLoading: false,
        tables: newTables,
        activeTableId: newActiveId,
        currentQuery: `SELECT * FROM ${action.payload.tableInfo.name} LIMIT 100`,
      }
    }
    case 'LOAD_FILE_ERROR':
      return { ...state, isLoading: false, error: action.payload }
    case 'REMOVE_TABLE': {
      const filteredTables = state.tables.filter(t => t.id !== action.payload)
      const filteredJoins = state.joins.filter(j =>
        j.leftTableId !== action.payload && j.rightTableId !== action.payload
      )
      return {
        ...state,
        tables: filteredTables,
        joins: filteredJoins,
        activeTableId: state.activeTableId === action.payload
          ? (filteredTables[0]?.id || null)
          : state.activeTableId,
      }
    }
    case 'SET_ACTIVE_TABLE':
      return { ...state, activeTableId: action.payload }
    case 'ADD_JOIN':
      return { ...state, joins: [...state.joins, action.payload] }
    case 'REMOVE_JOIN':
      return { ...state, joins: state.joins.filter(j => j.id !== action.payload) }
    case 'UPDATE_JOIN':
      return {
        ...state,
        joins: state.joins.map(j => j.id === action.payload.id ? action.payload : j),
      }
    case 'QUERY_START':
      return { ...state, isLoading: true, error: null }
    case 'QUERY_SUCCESS':
      return { ...state, isLoading: false, queryResult: action.payload }
    case 'QUERY_ERROR':
      return { ...state, isLoading: false, error: action.payload }
    case 'SET_QUERY':
      return { ...state, currentQuery: action.payload }
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    default:
      return state
  }
}

interface DataContextType {
  state: DataState
  dispatch: React.Dispatch<DataAction>
  initDuckDB: () => Promise<void>
  loadCSVFile: (file: File, content: string) => Promise<void>
  removeTable: (tableId: string) => Promise<void>
  executeQuery: (sql: string) => Promise<void>
  executeJoinQuery: () => Promise<void>
  addJoin: (join: JoinConfig) => void
  removeJoin: (joinId: string) => void
  updateJoin: (join: JoinConfig) => void
  getActiveTable: () => TableEntry | undefined
}

const DataContext = createContext<DataContextType | null>(null)

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(dataReducer, initialState)

  const initDuckDB = useCallback(async () => {
    if (state.isInitialized) return
    dispatch({ type: 'INIT_START' })
    try {
      await duckDBService.init()
      dispatch({ type: 'INIT_SUCCESS' })
    } catch (error) {
      dispatch({ type: 'INIT_ERROR', payload: error instanceof Error ? error.message : 'Failed to initialize DuckDB' })
    }
  }, [state.isInitialized])

  const loadCSVFile = useCallback(async (file: File, content: string) => {
    dispatch({ type: 'LOAD_FILE_START' })
    try {
      const tableId = 'tbl_' + Date.now()
      const tableName = tableId
      const tableInfo = await duckDBService.loadCSV(tableName, content)
      const stats = await duckDBService.getAllColumnStats(tableName, tableInfo.columns)

      const entry: TableEntry = {
        id: tableId,
        fileName: file.name,
        fileSize: file.size,
        tableInfo,
        columnStats: stats,
      }

      dispatch({ type: 'LOAD_FILE_SUCCESS', payload: entry })
      await executeQueryInternal(`SELECT * FROM ${tableName} LIMIT 100`)
    } catch (error) {
      dispatch({ type: 'LOAD_FILE_ERROR', payload: error instanceof Error ? error.message : 'Failed to load CSV file' })
    }
  }, [])

  const removeTable = useCallback(async (tableId: string) => {
    const entry = state.tables.find(t => t.id === tableId)
    if (entry) {
      try {
        await duckDBService.dropTable(entry.tableInfo.name)
      } catch {}
    }
    dispatch({ type: 'REMOVE_TABLE', payload: tableId })
  }, [state.tables])

  const executeQueryInternal = async (sql: string) => {
    try {
      const result = await duckDBService.query(sql)
      dispatch({ type: 'QUERY_SUCCESS', payload: result })
    } catch (error) {
      dispatch({ type: 'QUERY_ERROR', payload: error instanceof Error ? error.message : 'Query execution failed' })
    }
  }

  const executeQuery = useCallback(async (sql: string) => {
    dispatch({ type: 'SET_QUERY', payload: sql })
    dispatch({ type: 'QUERY_START' })
    await executeQueryInternal(sql)
  }, [])

  const executeJoinQuery = useCallback(async () => {
    const sql = duckDBService.buildJoinQuery(state.tables, state.joins)
    if (sql) {
      dispatch({ type: 'SET_QUERY', payload: sql })
      dispatch({ type: 'QUERY_START' })
      await executeQueryInternal(sql)
    }
  }, [state.tables, state.joins])

  const addJoin = useCallback((join: JoinConfig) => {
    dispatch({ type: 'ADD_JOIN', payload: join })
  }, [])

  const removeJoin = useCallback((joinId: string) => {
    dispatch({ type: 'REMOVE_JOIN', payload: joinId })
  }, [])

  const updateJoin = useCallback((join: JoinConfig) => {
    dispatch({ type: 'UPDATE_JOIN', payload: join })
  }, [])

  const getActiveTable = useCallback(() => {
    return state.tables.find(t => t.id === state.activeTableId)
  }, [state.tables, state.activeTableId])

  useEffect(() => {
    initDuckDB()
  }, [initDuckDB])

  return (
    <DataContext.Provider value={{
      state, dispatch, initDuckDB, loadCSVFile, removeTable,
      executeQuery, executeJoinQuery, addJoin, removeJoin, updateJoin, getActiveTable,
    }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}
