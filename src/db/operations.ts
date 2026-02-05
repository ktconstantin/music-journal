import { generateId, getDatabase } from './database'

// ========== TYPE DEFINITIONS ==========
interface Track {
  id: string
  album_id: string
  track_number: number
  title: string
  duration_ms: number | null
}

interface Album {
  id: string
  musicbrainz_id: string | null
  spotify_id: string | null
  title: string
  artist: string
  release_date: string | null
  cover_art_url: string | null
  created_at: string
}

interface AlbumWithTracks extends Album {
  tracks: Track[]
}

interface Tag {
  id: string
  name: string
  color: string | null
  created_at: string
}

interface ListeningSession {
  id: string
  album_id: string
  listened_at: string
  overall_rating: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

interface TrackRating {
  id: string
  session_id: string
  track_id: string
  rating: number
}

interface TrackRatingWithDetails extends TrackRating {
  title: string
  track_number: number
}

interface SessionWithRatings extends ListeningSession {
  track_ratings: TrackRatingWithDetails[]
}

interface TrackWithAlbumInfo extends Track {
  album_title: string
  artist: string
}

interface AlbumInput {
  musicbrainz_id?: string
  spotify_id?: string
  title: string
  artist: string
  release_date?: string
  cover_art_url?: string
  tracks?: {
    track_number: number
    title: string
    duration_ms?: number
  }[]
}

interface SessionInput {
  album_id: string
  listened_at?: string
  overall_rating?: number
  notes?: string
  track_ratings?: {
    track_id: string
    rating: number
  }[]
}

export type {
  Album,
  AlbumWithTracks, ListeningSession, SessionWithRatings, Tag, Track, TrackRating,
  TrackRatingWithDetails, TrackWithAlbumInfo
}

// ========== ALBUMS ==========

export const saveAlbum = async (albumData: AlbumInput): Promise<string> => {
  const db = getDatabase()
  const albumId = generateId()
  
  await db.runAsync(
    `INSERT INTO albums (id, musicbrainz_id, spotify_id, title, artist, release_date, cover_art_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      albumId,
      albumData.musicbrainz_id || null,
      albumData.spotify_id || null,
      albumData.title,
      albumData.artist,
      albumData.release_date || null,
      albumData.cover_art_url || null
    ]
  )
  
  if (albumData.tracks) {
    for (const track of albumData.tracks) {
      const trackId = generateId()
      await db.runAsync(
        `INSERT INTO tracks (id, album_id, track_number, title, duration_ms)
         VALUES (?, ?, ?, ?, ?)`,
        [trackId, albumId, track.track_number, track.title, track.duration_ms || null]
      )
    }
  }
  
  return albumId
}

export const getAlbumWithTracks = async (albumId: string): Promise<AlbumWithTracks | null> => {
  const db = getDatabase()
  
  const album = await db.getFirstAsync('SELECT * FROM albums WHERE id = ?', [albumId]) as Album | null
  if (!album) return null
  
  const tracks = await db.getAllAsync(
    'SELECT * FROM tracks WHERE album_id = ? ORDER BY track_number',
    [albumId]
  ) as Track[]
  
  return { ...album, tracks }
}

export const searchAlbums = async (searchTerm: string): Promise<Album[]> => {
  const db = getDatabase()
  const query = `%${searchTerm}%`
  
  return await db.getAllAsync(
    `SELECT * FROM albums 
     WHERE title LIKE ? OR artist LIKE ?
     ORDER BY artist, title`,
    [query, query]
  ) as Album[]
}

// ========== LISTENING SESSIONS ==========

export const createListeningSession = async (sessionData: SessionInput): Promise<string> => {
  const db = getDatabase()
  const sessionId = generateId()
  
  await db.runAsync(
    `INSERT INTO listening_sessions (id, album_id, listened_at, overall_rating, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [
      sessionId,
      sessionData.album_id,
      sessionData.listened_at || new Date().toISOString(),
      sessionData.overall_rating || null,
      sessionData.notes || null
    ]
  )
  
  if (sessionData.track_ratings) {
    for (const trackRating of sessionData.track_ratings) {
      const ratingId = generateId()
      await db.runAsync(
        `INSERT INTO track_ratings (id, session_id, track_id, rating)
         VALUES (?, ?, ?, ?)`,
        [ratingId, sessionId, trackRating.track_id, trackRating.rating]
      )
    }
  }
  
  return sessionId
}

export const getSessionsForAlbum = async (albumId: string): Promise<ListeningSession[]> => {
  const db = getDatabase()
  
  return await db.getAllAsync(
    `SELECT * FROM listening_sessions 
     WHERE album_id = ?
     ORDER BY listened_at DESC`,
    [albumId]
  ) as ListeningSession[]
}

export const getSessionWithRatings = async (sessionId: string): Promise<SessionWithRatings | null> => {
  const db = getDatabase()
  
  const session = await db.getFirstAsync(
    'SELECT * FROM listening_sessions WHERE id = ?',
    [sessionId]
  ) as ListeningSession | null
  
  if (!session) return null
  
  const trackRatings = await db.getAllAsync(
    `SELECT tr.*, t.title, t.track_number
     FROM track_ratings tr
     JOIN tracks t ON tr.track_id = t.id
     WHERE tr.session_id = ?
     ORDER BY t.track_number`,
    [sessionId]
  ) as TrackRatingWithDetails[]
  
  return { ...session, track_ratings: trackRatings }
}

// ========== TAGS ==========

export const createTag = async (name: string, color: string | null = null): Promise<string> => {
  const db = getDatabase()
  const tagId = generateId()
  
  await db.runAsync(
    'INSERT INTO tags (id, name, color) VALUES (?, ?, ?)',
    [tagId, name, color]
  )
  
  return tagId
}

export const getAllTags = async (): Promise<Tag[]> => {
  const db = getDatabase()
  return await db.getAllAsync('SELECT * FROM tags ORDER BY name') as Tag[]
}

export const addTagToAlbum = async (albumId: string, tagId: string): Promise<void> => {
  const db = getDatabase()
  
  await db.runAsync(
    'INSERT OR IGNORE INTO album_tags (album_id, tag_id) VALUES (?, ?)',
    [albumId, tagId]
  )
}

export const addTagToTrack = async (trackId: string, tagId: string): Promise<void> => {
  const db = getDatabase()
  
  await db.runAsync(
    'INSERT OR IGNORE INTO track_tags (track_id, tag_id) VALUES (?, ?)',
    [trackId, tagId]
  )
}

export const getAlbumsWithTag = async (tagId: string): Promise<Album[]> => {
  const db = getDatabase()
  
  return await db.getAllAsync(
    `SELECT a.* FROM albums a
     JOIN album_tags at ON a.id = at.album_id
     WHERE at.tag_id = ?
     ORDER BY a.artist, a.title`,
    [tagId]
  ) as Album[]
}

export const getTracksWithTag = async (tagId: string): Promise<TrackWithAlbumInfo[]> => {
  const db = getDatabase()
  
  return await db.getAllAsync(
    `SELECT t.*, a.title as album_title, a.artist
     FROM tracks t
     JOIN track_tags tt ON t.id = tt.track_id
     JOIN albums a ON t.album_id = a.id
     WHERE tt.tag_id = ?
     ORDER BY a.artist, a.title, t.track_number`,
    [tagId]
  ) as TrackWithAlbumInfo[]
}