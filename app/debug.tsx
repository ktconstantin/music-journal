// app/debug.tsx
import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { getDatabase } from '../src/db/database'
import { colors } from '../src/theme/colors'

export default function DebugScreen() {
  const [tables, setTables] = useState<any[]>([])
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [tableData, setTableData] = useState<any[]>([])

  useEffect(() => {
    loadTables()
  }, [])

  const loadTables = async () => {
    const db = getDatabase()
    const result = await db.getAllAsync(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )
    setTables(result as any[])
  }

  const loadTableData = async (tableName: string) => {
    const db = getDatabase()
    const data = await db.getAllAsync(`SELECT * FROM ${tableName}`)
    setSelectedTable(tableName)
    setTableData(data as any[])
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Database Tables</Text>
      
      <View style={styles.tableList}>
        {tables.map((table) => (
          <TouchableOpacity
            key={table.name}
            style={[
              styles.tableButton,
              selectedTable === table.name && styles.tableButtonActive
            ]}
            onPress={() => loadTableData(table.name)}
          >
            <Text style={[
              styles.tableButtonText,
              selectedTable === table.name && styles.tableButtonTextActive
            ]}>
              {table.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {selectedTable && (
        <View style={styles.dataSection}>
          <Text style={styles.dataTitle}>
            {selectedTable} ({tableData.length} rows)
          </Text>
          
          <ScrollView horizontal>
            <View>
              {tableData.map((row, idx) => (
                <View key={idx} style={styles.row}>
                  <Text style={styles.rowData}>
                    {JSON.stringify(row, null, 2)}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 20,
  },
  tableList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  tableButton: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
  },
  tableButtonActive: {
    backgroundColor: colors.primary,
  },
  tableButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  tableButtonTextActive: {
    fontWeight: '600',
  },
  dataSection: {
    marginTop: 16,
  },
  dataTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  row: {
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 8,
    borderRadius: 4,
  },
  rowData: {
    color: colors.textPrimary,
    fontSize: 12,
    fontFamily: 'monospace',
  },
})