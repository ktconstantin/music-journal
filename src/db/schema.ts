// src/db/schema.ts
export const createTables = `
  -- Albums (cached from MusicBrainz/Spotify)
  CREATE TABLE IF NOT EXISTS albums (
    id TEXT PRIMARY KEY,
    musicbrainz_id TEXT,
    spotify_id TEXT,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    release_date TEXT,
    cover_art_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Tracks belonging to albums
  CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY,
    album_id TEXT NOT NULL,
    track_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    duration_ms INTEGER,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
  );

  -- Listening sessions (core feature)
  CREATE TABLE IF NOT EXISTS listening_sessions (
    id TEXT PRIMARY KEY,
    album_id TEXT NOT NULL,
    listened_at TEXT NOT NULL,
    overall_rating REAL CHECK(overall_rating >= 0 AND overall_rating <= 5),
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
  );

  -- Individual track ratings within a session
  CREATE TABLE IF NOT EXISTS track_ratings (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    track_id TEXT NOT NULL,
    rating REAL CHECK(rating >= 0 AND rating <= 5),
    FOREIGN KEY (session_id) REFERENCES listening_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE,
    UNIQUE(session_id, track_id)
  );

  -- User-created tags
  CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    color TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Album tags (many-to-many)
  CREATE TABLE IF NOT EXISTS album_tags (
    album_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (album_id, tag_id),
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
  );

  -- Track tags (many-to-many)
  CREATE TABLE IF NOT EXISTS track_tags (
    track_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (track_id, tag_id),
    FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
  );

  -- Indexes for performance
  CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_album ON listening_sessions(album_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_date ON listening_sessions(listened_at);
  CREATE INDEX IF NOT EXISTS idx_track_ratings_session ON track_ratings(session_id);
  CREATE INDEX IF NOT EXISTS idx_album_tags_album ON album_tags(album_id);
  CREATE INDEX IF NOT EXISTS idx_album_tags_tag ON album_tags(tag_id);
  CREATE INDEX IF NOT EXISTS idx_track_tags_track ON track_tags(track_id);
  CREATE INDEX IF NOT EXISTS idx_track_tags_tag ON track_tags(tag_id);
`