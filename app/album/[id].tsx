// app/album/[id].tsx
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { getAlbumWithTracks } from '../../src/db/operations'

// Import the type
type AlbumWithTracks = Awaited<ReturnType<typeof getAlbumWithTracks>>

export default function AlbumDetailScreen() {
  const { id } = useLocalSearchParams()
  const [album, setAlbum] = useState<AlbumWithTracks>(null)

  useEffect(() => {
    async function loadAlbum() {
      // Handle id being string or string[]
      const albumId = Array.isArray(id) ? id[0] : id
      if (!albumId) return
      
      const data = await getAlbumWithTracks(albumId)
      setAlbum(data)
    }
    loadAlbum()
  }, [id])

  if (!album) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{album.title}</Text>
      <Text style={styles.artist}>{album.artist}</Text>
      
      <Text style={styles.sectionTitle}>Tracks:</Text>
      {album.tracks.map((track) => (
        <Text key={track.id}>
          {track.track_number}. {track.title}
        </Text>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  artist: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 10,
  },
})