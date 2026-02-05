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
  createListeningSession,
  getAlbumWithTracks,
  type AlbumWithTracks,
  type Track
} from '../../src/db/operations'

export default function NewSessionScreen() {
  const router = useRouter()
  const { albumId } = useLocalSearchParams()
  const [album, setAlbum] = useState<AlbumWithTracks | null>(null)
  const [overallRating, setOverallRating] = useState(0)
  const [notes, setNotes] = useState('')
  const [trackRatings, setTrackRatings] = useState<{ [trackId: string]: number }>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function loadAlbum() {
      const id = Array.isArray(albumId) ? albumId[0] : albumId
      if (!id) return
      
      const data = await getAlbumWithTracks(id)
      setAlbum(data)
      
      // Initialize track ratings to 0
      if (data?.tracks) {
        const initialRatings: { [trackId: string]: number } = {}
        data.tracks.forEach(track => {
          initialRatings[track.id] = 0
        })
        setTrackRatings(initialRatings)
      }
    }
    loadAlbum()
  }, [albumId])

  const handleSave = async () => {
    if (!album) return
    
    // Validate at least overall rating
    if (overallRating === 0) {
      Alert.alert('Rating Required', 'Please provide at least an overall rating for the album.')
      return
    }

    setSaving(true)
    try {
      // Build track ratings array (only include rated tracks)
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

  if (!album) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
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
          color="#3b82f6"
          starStyle={styles.star}
        />
        <Text style={styles.ratingText}>
          {overallRating > 0 ? `${overallRating.toFixed(1)} / 5.0` : 'Not rated'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notes</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="How did you feel about this album? What stood out?"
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
          Rate individual tracks
        </Text>
        
        {album.tracks.map((track: Track) => (
          <View key={track.id} style={styles.trackItem}>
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
              color="#3b82f6"
              starStyle={styles.trackStar}
            />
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
    backgroundColor: '#fff',
  },
  content: {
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
  },
  albumArtist: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  star: {
    marginHorizontal: 2,
  },
  ratingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
    color: '#999',
    width: 30,
  },
  trackTitle: {
    fontSize: 16,
    flex: 1,
  },
  trackStar: {
    marginHorizontal: 0,
  },
  saveButton: {
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 40,
  },
})