import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { saveAlbum } from '../src/db/operations'
import { getAlbumDetails, searchAlbums, type MusicBrainzSearchResult } from '../src/services/musicbrainz'

export default function SearchScreen() {
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState('')
  const [results, setResults] = useState<MusicBrainzSearchResult[]>([])
  const [loading, setLoading] = useState(false)

  const handleSearch = async () => {
    if (!searchTerm.trim()) return
    
    setLoading(true)
    try {
      const albums = await searchAlbums(searchTerm)
      setResults(albums)
    } catch (error) {
      Alert.alert('Error', 'Failed to search albums. Please try again.')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddAlbum = async (result: MusicBrainzSearchResult) => {
    try {
      // Fetch full album details including tracks
      const albumDetails = await getAlbumDetails(result.id)
      
      // Save to local database
      const albumId = await saveAlbum({
        musicbrainz_id: albumDetails.id,
        title: albumDetails.title,
        artist: albumDetails.artist,
        release_date: albumDetails.releaseDate,
        cover_art_url: albumDetails.coverArtUrl,
        tracks: albumDetails.tracks.map(track => ({
          track_number: track.position,
          title: track.title,
          duration_ms: track.length
        }))
      })
      
      Alert.alert('Success', 'Album added to your library!')
      
      // Navigate to album detail screen
      router.push(`/album/${albumId}`)
    } catch (error) {
      Alert.alert('Error', 'Failed to add album. Please try again.')
      console.error(error)
    }
  }

  const renderAlbum = ({ item }: { item: MusicBrainzSearchResult }) => (
    <TouchableOpacity 
      style={styles.albumItem}
      onPress={() => handleAddAlbum(item)}
    >
      {item.coverArtUrl ? (
        <Image 
          source={{ uri: item.coverArtUrl }} 
          style={styles.coverArt}
        />
      ) : (
        <View style={[styles.coverArt, styles.placeholderCover]}>
          <Text style={styles.placeholderText}>No Cover</Text>
        </View>
      )}
      
      <View style={styles.albumInfo}>
        <Text style={styles.albumTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.albumArtist} numberOfLines={1}>{item.artist}</Text>
        {item.date && (
          <Text style={styles.albumDate}>{item.date}</Text>
        )}
      </View>
      
      <Text style={styles.addButton}>+</Text>
    </TouchableOpacity>
  )

  return (
    <View style={styles.container}>
      <View style={styles.searchSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search for albums or artists..."
          value={searchTerm}
          onChangeText={setSearchTerm}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity 
          style={styles.searchButton}
          onPress={handleSearch}
          disabled={loading}
        >
          <Text style={styles.searchButtonText}>
            {loading ? 'Searching...' : 'Search'}
          </Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      )}

      {!loading && results.length > 0 && (
        <FlatList
          data={results}
          renderItem={renderAlbum}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.resultsList}
        />
      )}

      {!loading && searchTerm && results.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No results found</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  searchSection: {
    padding: 16,
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultsList: {
    padding: 16,
    gap: 12,
  },
  albumItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    alignItems: 'center',
    gap: 12,
  },
  coverArt: {
    width: 60,
    height: 60,
    borderRadius: 4,
  },
  placeholderCover: {
    backgroundColor: '#e5e5e5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 10,
    color: '#999',
  },
  albumInfo: {
    flex: 1,
  },
  albumTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  albumArtist: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  albumDate: {
    fontSize: 12,
    color: '#999',
  },
  addButton: {
    fontSize: 32,
    color: '#3b82f6',
    fontWeight: '300',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
})