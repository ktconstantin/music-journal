// app/album/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import {
  getAlbumWithTracks,
  getSessionsForAlbum,
  type AlbumWithTracks,
  type ListeningSession
} from '../../src/db/operations'
import { colors } from '../../src/theme/colors'

export default function AlbumDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams()
  const [album, setAlbum] = useState<AlbumWithTracks | null>(null)
  const [sessions, setSessions] = useState<ListeningSession[]>([])

  useEffect(() => {
    const loadData = async () => {
      const albumId = Array.isArray(id) ? id[0] : id
      if (!albumId) return
      
      const albumData = await getAlbumWithTracks(albumId)
      setAlbum(albumData)
      
      if (albumData) {
        const sessionData = await getSessionsForAlbum(albumData.id)
        setSessions(sessionData)
      }
    }
    
    loadData()
  }, [id])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    })
  }

  if (!album) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      {album.cover_art_url && (
        <Image 
          source={{ uri: album.cover_art_url }} 
          style={styles.coverArt}
        />
      )}
      
      <View style={styles.content}>
        <Text style={styles.title}>{album.title}</Text>
        <Text style={styles.artist}>{album.artist}</Text>
        {album.release_date && (
          <Text style={styles.releaseDate}>{album.release_date}</Text>
        )}

        <TouchableOpacity 
          style={styles.logButton}
          onPress={() => router.push(`/session/new?albumId=${album.id}`)}
        >
          <Text style={styles.logButtonText}>+ Log Listening Session</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tracks</Text>
          {album.tracks.map((track) => (
            <View key={track.id} style={styles.trackItem}>
              <Text style={styles.trackNumber}>{track.track_number}.</Text>
              <Text style={styles.trackTitle}>{track.title}</Text>
              {track.duration_ms && (
                <Text style={styles.trackDuration}>
                  {Math.floor(track.duration_ms / 60000)}:
                  {String(Math.floor((track.duration_ms % 60000) / 1000)).padStart(2, '0')}
                </Text>
              )}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Listening Sessions ({sessions.length})
          </Text>
          
          {sessions.length === 0 ? (
            <Text style={styles.emptyText}>
              No listening sessions yet. Log your first one above!
            </Text>
          ) : (
            sessions.map((session) => (
              <View key={session.id} style={styles.sessionItem}>
                <View style={styles.sessionHeader}>
                  <Text style={styles.sessionDate}>
                    {formatDate(session.listened_at)}
                  </Text>
                  {session.overall_rating && (
                    <View style={styles.ratingBadge}>
                      <Text style={styles.ratingText}>
                        ⭐ {session.overall_rating.toFixed(1)}
                      </Text>
                    </View>
                  )}
                </View>
                {session.notes && (
                  <Text style={styles.sessionNotes} numberOfLines={3}>
                    {session.notes}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingText: {
    color: colors.textPrimary,
    padding: 20,
  },
  coverArt: {
    width: '100%',
    height: 300,
    backgroundColor: colors.surface,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: colors.textPrimary,
  },
  artist: {
    fontSize: 20,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  releaseDate: {
    fontSize: 14,
    color: colors.textTertiary,
    marginBottom: 20,
  },
  logButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 32,
  },
  logButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: colors.textPrimary,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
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
  trackDuration: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  sessionItem: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionDate: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  ratingBadge: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sessionNotes: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },
})