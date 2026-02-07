// app/session/new.tsx
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import StarRating from 'react-native-star-rating-widget'
import {
  addTagToAlbum,
  addTagToTrack,
  createListeningSession,
  getAlbumWithTracks,
  getAllTags,
  type AlbumWithTracks,
  type Tag,
  type Track
} from '../../src/db/operations'
import { colors } from '../../src/theme/colors'

export default function NewSessionScreen() {
  const router = useRouter()
  const { albumId } = useLocalSearchParams()
  const [album, setAlbum] = useState<AlbumWithTracks | null>(null)
  const [overallRating, setOverallRating] = useState(0)
  const [notes, setNotes] = useState('')
  const [trackRatings, setTrackRatings] = useState<{ [trackId: string]: number }>({})
  const [saving, setSaving] = useState(false)
  
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [selectedAlbumTags, setSelectedAlbumTags] = useState<Set<string>>(new Set())
  const [selectedTrackTags, setSelectedTrackTags] = useState<{ [trackId: string]: Set<string> }>({})
  const [showTrackTags, setShowTrackTags] = useState<{ [trackId: string]: boolean }>({})

  useEffect(() => {
    async function loadData() {
      const id = Array.isArray(albumId) ? albumId[0] : albumId
      if (!id) return
      
      const data = await getAlbumWithTracks(id)
      setAlbum(data)
      
      const tags = await getAllTags()
      setAllTags(tags)
      
      if (data?.tracks) {
        const initialRatings: { [trackId: string]: number } = {}
        const initialTrackTags: { [trackId: string]: Set<string> } = {}
        data.tracks.forEach(track => {
          initialRatings[track.id] = 0
          initialTrackTags[track.id] = new Set()
        })
        setTrackRatings(initialRatings)
        setSelectedTrackTags(initialTrackTags)
      }
    }
    loadData()
  }, [albumId])

  const handleSave = async () => {
    if (!album) return
    
    if (overallRating === 0) {
      Alert.alert('Rating Required', 'Please provide at least an overall rating for the album.')
      return
    }

    setSaving(true)
    try {
      const ratedTracks = Object.entries(trackRatings)
        .filter(([_, rating]) => rating > 0)
        .map(([track_id, rating]) => ({ track_id, rating }))

      await createListeningSession({
        album_id: album.id,
        listened_at: new Date().toISOString(),
        overall_rating: overallRating,
        notes: notes.trim() || undefined,
        track_ratings: ratedTracks.length > 0 ? ratedTracks : undefined
      })

      for (const tagId of selectedAlbumTags) {
        await addTagToAlbum(album.id, tagId)
      }

      for (const [trackId, tagIds] of Object.entries(selectedTrackTags)) {
        for (const tagId of tagIds) {
          await addTagToTrack(trackId, tagId)
        }
      }

      Alert.alert('Success', 'Listening session saved!', [
        { text: 'OK', onPress: () => router.back() }
      ])
    } catch (error) {
      Alert.alert('Error', 'Failed to save session. Please try again.')
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  const updateTrackRating = (trackId: string, rating: number) => {
    setTrackRatings(prev => ({
      ...prev,
      [trackId]: rating
    }))
  }

  const toggleAlbumTag = (tagId: string) => {
    setSelectedAlbumTags(prev => {
      const newSet = new Set(prev)
      if (newSet.has(tagId)) {
        newSet.delete(tagId)
      } else {
        newSet.add(tagId)
      }
      return newSet
    })
  }

  const toggleTrackTag = (trackId: string, tagId: string) => {
    setSelectedTrackTags(prev => {
      const newTags = { ...prev }
      const trackTags = new Set(newTags[trackId] || new Set())
      
      if (trackTags.has(tagId)) {
        trackTags.delete(tagId)
      } else {
        trackTags.add(tagId)
      }
      
      newTags[trackId] = trackTags
      return newTags
    })
  }

  const toggleShowTrackTags = (trackId: string) => {
    setShowTrackTags(prev => ({
      ...prev,
      [trackId]: !prev[trackId]
    }))
  }

  if (!album) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.albumHeader}>
        <Text style={styles.albumTitle}>{album.title}</Text>
        <Text style={styles.albumArtist}>{album.artist}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Overall Album Rating</Text>
        <StarRating
          rating={overallRating}
          onChange={setOverallRating}
          starSize={40}
          color={colors.star}
          starStyle={styles.star}
        />
        <Text style={styles.ratingText}>
          {overallRating > 0 ? `${overallRating.toFixed(1)} / 5.0` : 'Not rated'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Album Tags</Text>
        <Text style={styles.sectionSubtitle}>
          Tap to add tags to this album
        </Text>
        {allTags.length === 0 ? (
          <Text style={styles.emptyTags}>
            No tags yet. Create some in the Tags screen!
          </Text>
        ) : (
          <View style={styles.tagContainer}>
            {allTags.map((tag) => (
              <TouchableOpacity
                key={tag.id}
                style={[
                  styles.tagChip,
                  selectedAlbumTags.has(tag.id) && styles.tagChipSelected
                ]}
                onPress={() => toggleAlbumTag(tag.id)}
              >
                <View 
                  style={[
                    styles.tagChipColor, 
                    { backgroundColor: tag.color || colors.textTertiary }
                  ]} 
                />
                <Text style={[
                  styles.tagChipText,
                  selectedAlbumTags.has(tag.id) && styles.tagChipTextSelected
                ]}>
                  {tag.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notes</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="How did you feel about this album? What stood out?"
          placeholderTextColor={colors.placeholder}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Track Ratings (Optional)</Text>
        <Text style={styles.sectionSubtitle}>
          Rate and tag individual tracks
        </Text>
        
        {album.tracks.map((track: Track) => (
          <View key={track.id} style={styles.trackContainer}>
            <View style={styles.trackItem}>
              <View style={styles.trackInfo}>
                <Text style={styles.trackNumber}>{track.track_number}</Text>
                <Text style={styles.trackTitle} numberOfLines={1}>
                  {track.title}
                </Text>
              </View>
              <StarRating
                rating={trackRatings[track.id] || 0}
                onChange={(rating) => updateTrackRating(track.id, rating)}
                starSize={24}
                color={colors.star}
                starStyle={styles.trackStar}
              />
            </View>
            
            {allTags.length > 0 && (
              <>
                <TouchableOpacity 
                  style={styles.trackTagsToggle}
                  onPress={() => toggleShowTrackTags(track.id)}
                >
                  <Text style={styles.trackTagsToggleText}>
                    {showTrackTags[track.id] ? '− Hide tags' : '+ Add tags'}
                  </Text>
                </TouchableOpacity>
                
                {showTrackTags[track.id] && (
                  <View style={styles.trackTagsContainer}>
                    {allTags.map((tag) => (
                      <TouchableOpacity
                        key={tag.id}
                        style={[
                          styles.trackTagChip,
                          selectedTrackTags[track.id]?.has(tag.id) && styles.trackTagChipSelected
                        ]}
                        onPress={() => toggleTrackTag(track.id, tag.id)}
                      >
                        <View 
                          style={[
                            styles.trackTagChipColor, 
                            { backgroundColor: tag.color || colors.textTertiary }
                          ]} 
                        />
                        <Text style={[
                          styles.trackTagChipText,
                          selectedTrackTags[track.id]?.has(tag.id) && styles.trackTagChipTextSelected
                        ]}>
                          {tag.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}
          </View>
        ))}
      </View>

      <TouchableOpacity 
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.saveButtonText}>
          {saving ? 'Saving...' : 'Save Listening Session'}
        </Text>
      </TouchableOpacity>

      <View style={styles.bottomPadding} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
  },
  loadingText: {
    color: colors.textPrimary,
    padding: 20,
  },
  albumHeader: {
    marginBottom: 30,
    alignItems: 'center',
  },
  albumTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: colors.textPrimary,
  },
  albumArtist: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  star: {
    marginHorizontal: 2,
  },
  ratingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
    gap: 6,
  },
  tagChipSelected: {
    backgroundColor: colors.primary,
  },
  tagChipColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  tagChipText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  tagChipTextSelected: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  emptyTags: {
    fontSize: 14,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  notesInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
  },
  trackContainer: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  trackNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textTertiary,
    width: 30,
  },
  trackTitle: {
    fontSize: 16,
    flex: 1,
    color: colors.textPrimary,
  },
  trackStar: {
    marginHorizontal: 0,
  },
  trackTagsToggle: {
    marginTop: 8,
    paddingVertical: 4,
  },
  trackTagsToggleText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  trackTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    paddingLeft: 30,
  },
  trackTagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    gap: 4,
  },
  trackTagChipSelected: {
    backgroundColor: colors.surfaceElevated,
  },
  trackTagChipColor: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  trackTagChipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  trackTagChipTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    backgroundColor: colors.primaryDark,
    opacity: 0.6,
  },
  saveButtonText: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 40,
  },
})