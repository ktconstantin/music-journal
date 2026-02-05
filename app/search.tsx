// app/search.tsx
import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'

export default function SearchScreen() {
  const [searchTerm, setSearchTerm] = useState('')

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search for albums..."
        value={searchTerm}
        onChangeText={setSearchTerm}
      />
      
      <Text>Search results will appear here</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
})