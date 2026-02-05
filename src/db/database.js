import * as SQLite from 'expo-sqlite'
import { createTables } from './schema'

let db = null

export const initDatabase = async () => {
  if (db) return db
  
  db = await SQLite.openDatabaseAsync('music-diary.db')
  
  // Create tables
  await db.execAsync(createTables)
  
  console.log('Database initialized')
  return db
}

export const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

// Helper to generate UUIDs (sync-friendly)
export const generateId = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}