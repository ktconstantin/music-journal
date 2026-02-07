// app/index.tsx
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import { getDatabase } from '../src/db/database'
import type { Album, ListeningSession, Tag } from '../src/db/operations'
import { getAllTags } from '../src/db/operations'
import { colors } from '../src/theme/colors'

type SortOption = 'date_desc' | 'date_asc' | 'title_asc' | 'artist_asc' | 'rating_desc'

export default function HomeScreen() {
  const router = useRouter()
  const [albums, setAlbums] = useState<Album[]>([])
  const [filteredAlbums, setFilteredAlbums] = useState<Album[]>([])
  const [recentSessions, setRecentSessions] = useState<(ListeningSession & { album_title: string, artist: string })[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filters and sorting
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('date_desc')
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const db = getDatabase()
      
      const albumData = await db.getAllAsync(
        'SELECT * FROM albums ORDER BY created_at DESC'
      ) as Album[]
      setAlbums(albumData)
      
      const sessionData = await db.getAllAsync(
        `SELECT ls.*, a.title as album_title, a.artist 
         FROM listening_sessions ls
         JOIN albums a ON ls.album_id = a.id
         ORDER BY ls.listened_at DESC
         LIMIT 10`
      ) as (ListeningSession & { album_title: string, artist: string })[]
      setRecentSessions(sessionData)
      
      const tags = await getAllTags()
      setAllTags(tags)
    } catch (error) {
      console.error(error)
      console.log('Database not ready yet, will retry...')
      setTimeout(() => {
        loadData()
      }, 100)
      return
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadData()
    }, [loadData])
  )

  const sortAlbums = useCallback(async (albumList: Album[], sortOption: SortOption): Promise<Album[]> => {
    const sorted = [...albumList]
    
    switch (sortOption) {
      case 'date_desc':
        return sorted.sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      
      case 'date_asc':
        return sorted.sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      
      case 'title_asc':
        return sorted.sort((a, b) => a.title.localeCompare(b.title))
      
      case 'artist_asc':
        return sorted.sort((a, b) => a.artist.localeCompare(b.artist))
      
      case 'rating_desc':
        const db = getDatabase()
        const ratingsData = await db.getAllAsync(
          `SELECT album_id, AVG(overall_rating) as avg_rating
          FROM listening_sessions
          GROUP BY album_id`
        ) as { album_id: string, avg_rating: number }[]
        
        const ratingsMap = new Map(ratingsData.map(r => [r.album_id, r.avg_rating]))
        
        return sorted.sort((a, b) => {
          const ratingA = ratingsMap.get(a.id) || 0
          const ratingB = ratingsMap.get(b.id) || 0
          return ratingB - ratingA
        })
      
      default:
        return sorted
    }
  }, [])

  const applyFiltersAndSort = useCallback(async () => {
    let result = [...albums]

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(album => 
        album.title.toLowerCase().includes(query) ||
        album.artist.toLowerCase().includes(query)
      )
    }

    // Apply tag filter
    if (selectedTagFilter) {
      const db = getDatabase()
      const albumsWithTag = await db.getAllAsync(
        `SELECT a.* FROM albums a
        JOIN album_tags at ON a.id = at.album_id
        WHERE at.tag_id = ?`,
        [selectedTagFilter]
      ) as Album[]
      
      const taggedAlbumIds = new Set(albumsWithTag.map(a => a.id))
      result = result.filter(album => taggedAlbumIds.has(album.id))
    }

    // Apply sorting
    result = await sortAlbums(result, sortBy)

    setFilteredAlbums(result)
  }, [albums, searchQuery, selectedTagFilter, sortBy, sortAlbums])

  // Filter and sort albums whenever filters change
  useEffect(() => {
    applyFiltersAndSort()
  }, [applyFiltersAndSort])

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedTagFilter(null)
    setSortBy('date_desc')
  }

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
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading your library...</Text>
      </View>
    )
  }

  const hasActiveFilters = searchQuery || selectedTagFilter || sortBy !== 'date_desc'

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
          <Text style={styles.sectionTitle}>Your Library ({filteredAlbums.length})</Text>
          <TouchableOpacity onPress={() => router.push('/tags')}>
            <Text style={styles.tagsLink}>Manage Tags →</Text>
          </TouchableOpacity>
        </View>

        {albums.length > 0 && (
          <>
            {/* Search bar */}
            <TextInput
              style={styles.searchInput}
              placeholder="Search library..."
              placeholderTextColor={colors.placeholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            {/* Filters toggle */}
            <TouchableOpacity 
              style={styles.filtersToggle}
              onPress={() => setShowFilters(!showFilters)}
            >
              <Text style={styles.filtersToggleText}>
                {showFilters ? '− Hide Filters' : '+ Show Filters'}
              </Text>
              {hasActiveFilters && (
                <View style={styles.activeFilterDot} />
              )}
            </TouchableOpacity>

            {/* Filters section */}
            {showFilters && (
              <View style={styles.filtersSection}>
                {/* Sort options */}
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>Sort by:</Text>
                  <View style={styles.sortButtons}>
                    <TouchableOpacity
                      style={[styles.sortButton, sortBy === 'date_desc' && styles.sortButtonActive]}
                      onPress={() => setSortBy('date_desc')}
                    >
                      <Text style={[styles.sortButtonText, sortBy === 'date_desc' && styles.sortButtonTextActive]}>
                        Newest
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sortButton, sortBy === 'date_asc' && styles.sortButtonActive]}
                      onPress={() => setSortBy('date_asc')}
                    >
                      <Text style={[styles.sortButtonText, sortBy === 'date_asc' && styles.sortButtonTextActive]}>
                        Oldest
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sortButton, sortBy === 'title_asc' && styles.sortButtonActive]}
                      onPress={() => setSortBy('title_asc')}
                    >
                      <Text style={[styles.sortButtonText, sortBy === 'title_asc' && styles.sortButtonTextActive]}>
                        Title
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sortButton, sortBy === 'artist_asc' && styles.sortButtonActive]}
                      onPress={() => setSortBy('artist_asc')}
                    >
                      <Text style={[styles.sortButtonText, sortBy === 'artist_asc' && styles.sortButtonTextActive]}>
                        Artist
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.sortButton, sortBy === 'rating_desc' && styles.sortButtonActive]}
                      onPress={() => setSortBy('rating_desc')}
                    >
                      <Text style={[styles.sortButtonText, sortBy === 'rating_desc' && styles.sortButtonTextActive]}>
                        Rating
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Tag filter */}
                {allTags.length > 0 && (
                  <View style={styles.filterGroup}>
                    <Text style={styles.filterLabel}>Filter by tag:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.tagFilters}>
                        <TouchableOpacity
                          style={[styles.tagFilterChip, !selectedTagFilter && styles.tagFilterChipActive]}
                          onPress={() => setSelectedTagFilter(null)}
                        >
                          <Text style={[styles.tagFilterText, !selectedTagFilter && styles.tagFilterTextActive]}>
                            All
                          </Text>
                        </TouchableOpacity>
                        {allTags.map((tag) => (
                          <TouchableOpacity
                            key={tag.id}
                            style={[styles.tagFilterChip, selectedTagFilter === tag.id && styles.tagFilterChipActive]}
                            onPress={() => setSelectedTagFilter(selectedTagFilter === tag.id ? null : tag.id)}
                          >
                            <View style={[styles.tagFilterColor, { backgroundColor: tag.color || colors.textTertiary }]} />
                            <Text style={[styles.tagFilterText, selectedTagFilter === tag.id && styles.tagFilterTextActive]}>
                              {tag.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                )}

                {/* Clear filters */}
                {hasActiveFilters && (
                  <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
                    <Text style={styles.clearButtonText}>Clear All Filters</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}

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
        ) : filteredAlbums.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No albums found</Text>
            <Text style={styles.emptyText}>
              Try adjusting your search or filters
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredAlbums}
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
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.textSecondary,
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
    color: colors.textPrimary,
  },
  searchButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  searchButtonText: {
    color: colors.textPrimary,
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
    color: colors.textPrimary,
  },
  tagsLink: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filtersToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 12,
  },
  filtersToggleText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  activeFilterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  filtersSection: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  filterGroup: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  sortButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortButton: {
    backgroundColor: colors.background,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  sortButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  sortButtonTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  tagFilters: {
    flexDirection: 'row',
    gap: 8,
  },
  tagFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagFilterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tagFilterColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  tagFilterText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tagFilterTextActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  clearButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  clearButtonText: {
    fontSize: 14,
    color: colors.error,
    fontWeight: '500',
  },
  sessionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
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
    color: colors.textPrimary,
  },
  sessionArtist: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  ratingBadge: {
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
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
    backgroundColor: colors.surface,
  },
  placeholderCover: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 40,
    color: colors.textTertiary,
  },
  albumCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    color: colors.textPrimary,
  },
  albumCardArtist: {
    fontSize: 12,
    color: colors.textSecondary,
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
    color: colors.textPrimary,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  emptyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
})