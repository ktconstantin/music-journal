// src/services/musicbrainz.ts

// MusicBrainz API requires a User-Agent with contact info
const USER_AGENT = 'MusicDiaryApp/1.0.0 (kconstantin@pme.me)'

// Base URLs
const MUSICBRAINZ_API = 'https://musicbrainz.org/ws/2'
const COVERART_API = 'https://coverartarchive.org'

// Rate limit: MusicBrainz allows 1 request per second
let lastRequestTime = 0
const RATE_LIMIT_MS = 1000

async function rateLimitedFetch(url: string): Promise<Response> {
  const now = Date.now()
  const timeSinceLastRequest = now - lastRequestTime
  
  if (timeSinceLastRequest < RATE_LIMIT_MS) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS - timeSinceLastRequest))
  }
  
  lastRequestTime = Date.now()
  
  return fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json'
    }
  })
}

export interface MusicBrainzSearchResult {
  id: string
  title: string
  artist: string
  date?: string
  coverArtUrl?: string
}

export interface MusicBrainzAlbum {
  id: string
  title: string
  artist: string
  releaseDate?: string
  coverArtUrl?: string
  tracks: {
    position: number
    title: string
    length?: number
  }[]
}

export async function searchAlbums(query: string): Promise<MusicBrainzSearchResult[]> {
  try {
    // Search for releases (albums)
    const searchUrl = `${MUSICBRAINZ_API}/release/?query=${encodeURIComponent(query)}&fmt=json&limit=20`
    
    const response = await rateLimitedFetch(searchUrl)
    if (!response.ok) {
      throw new Error(`MusicBrainz API error: ${response.status}`)
    }
    
    const data = await response.json()
    
    // Transform results
    const results: MusicBrainzSearchResult[] = data.releases.map((release: any) => ({
      id: release.id,
      title: release.title,
      artist: release['artist-credit']?.[0]?.name || 'Unknown Artist',
      date: release.date,
    }))
    
    // Fetch cover art URLs (in parallel, respecting rate limit)
    const resultsWithCovers = await Promise.all(
      results.map(async (result) => {
        try {
          const coverUrl = await getCoverArtUrl(result.id)
          return { ...result, coverArtUrl: coverUrl }
        } catch {
          return result
        }
      })
    )
    
    return resultsWithCovers
  } catch (error) {
    console.error('Error searching MusicBrainz:', error)
    throw error
  }
}

export async function getAlbumDetails(mbid: string): Promise<MusicBrainzAlbum> {
  try {
    // Get release with recordings (tracks)
    const releaseUrl = `${MUSICBRAINZ_API}/release/${mbid}?inc=recordings+artist-credits&fmt=json`
    
    const response = await rateLimitedFetch(releaseUrl)
    if (!response.ok) {
      throw new Error(`MusicBrainz API error: ${response.status}`)
    }
    
    const release = await response.json()
    
    // Extract tracks from media (typically CD, Vinyl, etc.)
    const tracks: MusicBrainzAlbum['tracks'] = []
    if (release.media && release.media.length > 0) {
      release.media.forEach((medium: any) => {
        medium.tracks.forEach((track: any) => {
          tracks.push({
            position: parseInt(track.position),
            title: track.recording.title,
            length: track.length ? parseInt(track.length) : undefined
          })
        })
      })
    }
    
    // Get cover art
    let coverArtUrl: string | undefined
    try {
      coverArtUrl = await getCoverArtUrl(mbid)
    } catch {
      // Cover art not available
    }
    
    return {
      id: release.id,
      title: release.title,
      artist: release['artist-credit']?.[0]?.name || 'Unknown Artist',
      releaseDate: release.date,
      coverArtUrl,
      tracks
    }
  } catch (error) {
    console.error('Error fetching album details:', error)
    throw error
  }
}

async function getCoverArtUrl(mbid: string): Promise<string | undefined> {
  try {
    const coverUrl = `${COVERART_API}/release/${mbid}/front-250`
    
    // Don't use rateLimitedFetch for cover art (different domain)
    const response = await fetch(coverUrl, { method: 'HEAD' })
    
    if (response.ok) {
      return coverUrl
    }
    return undefined
  } catch {
    return undefined
  }
}