import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native'
import { getDatabase } from '../src/db/database'
import type { Album, ListeningSession } from '../src/db/operations'

export default function HomeScreen() {
  const router = useRouter()
  const [albums, setAlbums] = useState<Album[]>([])
  const [recentSessions, setRecentSessions] = useState<(ListeningSession & { album_title: string, artist: string })[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    try {
      const db = getDatabase()
      
      // Get all albums
      const albumData = await db.getAllAsync(
        'SELECT * FROM albums ORDER BY created_at DESC'
      ) as Album[]
      setAlbums(albumData)
      
      // Get recent sessions with album info
      const sessionData = await db.getAllAsync(
        `SELECT ls.*, a.title as album_title, a.artist 
         FROM listening_sessions ls
         JOIN albums a ON ls.album_id = a.id
         ORDER BY ls.listened_at DESC
         LIMIT 10`
      ) as (ListeningSession & { album_title: string, artist: string })[]
      setRecentSessions(sessionData)
    } catch (error) {
      console.error(error)
      console.log('Database not ready yet, will retry...')
      // Database might not be initialized yet, wait a bit and retry
      setTimeout(() => {
        loadData()
      }, 100)
      return
    } finally {
      setLoading(false)
    }
  }, [])

  // Load data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData()
    }, [loadData])
  )

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    })
  }

  const renderAlbum = ({ item }: { item: Album }) => (
    <TouchableOpacity 
      style={styles.albumCard}
      onPress={() => router.push(`/album/${item.id}`)}
    >
      {item.cover_art_url ? (
        <Image 
          source={{ uri: item.cover_art_url }} 
          style={styles.albumCover}
        />
      ) : (
        <View style={[styles.albumCover, styles.placeholderCover]}>
          <Text style={styles.placeholderText}>♪</Text>
        </View>
      )}
      <Text style={styles.albumCardTitle} numberOfLines={2}>{item.title}</Text>
      <Text style={styles.albumCardArtist} numberOfLines={1}>{item.artist}</Text>
    </TouchableOpacity>
  )

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading your library...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Music Diary</Text>
        <TouchableOpacity 
          style={styles.searchButton}
          onPress={() => router.push('/search')}
        >
          <Text style={styles.searchButtonText}>🔍 Search Albums</Text>
        </TouchableOpacity>
      </View>

      {recentSessions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Listening Sessions</Text>
          {recentSessions.map((session) => (
            <TouchableOpacity
              key={session.id}
              style={styles.sessionCard}
              onPress={() => router.push(`/album/${session.album_id}`)}
            >
              <View style={styles.sessionInfo}>
                <Text style={styles.sessionAlbum}>{session.album_title}</Text>
                <Text style={styles.sessionArtist}>{session.artist}</Text>
                <Text style={styles.sessionDate}>{formatDate(session.listened_at)}</Text>
              </View>
              {session.overall_rating && (
                <View style={styles.ratingBadge}>
                  <Text style={styles.ratingText}>
                    ⭐ {session.overall_rating.toFixed(1)}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Library ({albums.length})</Text>
          <TouchableOpacity onPress={() => router.push('/tags')}>
            <Text style={styles.tagsLink}>Manage Tags →</Text>
          </TouchableOpacity>
        </View>

        {albums.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎵</Text>
            <Text style={styles.emptyTitle}>No albums yet</Text>
            <Text style={styles.emptyText}>
              Search for albums to start building your music diary
            </Text>
            <TouchableOpacity 
              style={styles.emptyButton}
              onPress={() => router.push('/search')}
            >
              <Text style={styles.emptyButtonText}>Search Albums</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={albums}
            renderItem={renderAlbum}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={styles.albumRow}
            contentContainerStyle={styles.albumGrid}
          />
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  searchButton: {
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  tagsLink: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  sessionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionAlbum: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sessionArtist: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 12,
    color: '#999',
  },
  ratingBadge: {
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
  },
  albumGrid: {
    paddingBottom: 20,
  },
  albumRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  albumCard: {
    width: '48%',
  },
  albumCover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
  },
  placeholderCover: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 40,
    color: '#ccc',
  },
  albumCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  albumCardArtist: {
    fontSize: 12,
    color: '#666',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  emptyButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
})