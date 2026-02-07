// app/tags.tsx
import { useEffect, useState } from 'react'
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { createTag, getAllTags, type Tag } from '../src/db/operations'
import { colors } from '../src/theme/colors'

export default function TagsScreen() {
  const [tags, setTags] = useState<Tag[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [selectedColor, setSelectedColor] = useState('#3b82f6')

  const tagColors = [
    '#3b82f6', // blue
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // orange
    '#8b5cf6', // purple
    '#ec4899', // pink
    '#14b8a6', // teal
    '#f97316', // orange-red
  ]

  useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    const allTags = await getAllTags()
    setTags(allTags)
  }

  const handleCreateTag = async () => {
    if (!newTagName.trim()) {
      Alert.alert('Error', 'Please enter a tag name')
      return
    }

    try {
      await createTag(newTagName.trim(), selectedColor)
      setNewTagName('')
      loadTags()
      Alert.alert('Success', 'Tag created!')
    } catch (error) {
      Alert.alert('Error', 'Tag name already exists')
      console.error(error)
    }
  }

  const renderTag = ({ item }: { item: Tag }) => (
    <View style={styles.tagItem}>
      <View style={[styles.tagColor, { backgroundColor: item.color || colors.textTertiary }]} />
      <Text style={styles.tagName}>{item.name}</Text>
    </View>
  )

  return (
    <View style={styles.container}>
      <View style={styles.createSection}>
        <Text style={styles.sectionTitle}>Create New Tag</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Tag name (e.g., 'workout', 'sad', 'epic')"
          placeholderTextColor={colors.placeholder}
          value={newTagName}
          onChangeText={setNewTagName}
        />

        <Text style={styles.colorLabel}>Choose Color:</Text>
        <View style={styles.colorPicker}>
          {tagColors.map((color) => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorOption,
                { backgroundColor: color },
                selectedColor === color && styles.colorOptionSelected
              ]}
              onPress={() => setSelectedColor(color)}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.createButton} onPress={handleCreateTag}>
          <Text style={styles.createButtonText}>Create Tag</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>Your Tags ({tags.length})</Text>
        
        {tags.length === 0 ? (
          <Text style={styles.emptyText}>No tags yet. Create your first tag above!</Text>
        ) : (
          <FlatList
            data={tags}
            renderItem={renderTag}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.tagList}
          />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  createSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  listSection: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    color: colors.textPrimary,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
  },
  colorLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 10,
    color: colors.textSecondary,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: colors.textPrimary,
    borderWidth: 3,
  },
  createButton: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  tagList: {
    gap: 10,
  },
  tagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  tagColor: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 12,
  },
  tagName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 20,
  },
})