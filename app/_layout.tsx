import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { initDatabase } from '../src/db/database'

export default function RootLayout() {
  useEffect(() => {
    initDatabase().catch(console.error)
  }, [])

  return (
      <Stack>
      <Stack.Screen name="index" options={{ title: 'Music Diary' }} />
      <Stack.Screen name="search" options={{ title: 'Search Albums' }} />
      <Stack.Screen name="album/[id]" options={{ title: 'Album Details' }} />
      <Stack.Screen name="session/new" options={{ title: 'Log Session' }} />
      <Stack.Screen name="tags" options={{ title: 'Manage Tags' }} />
      <Stack.Screen name="debug" options={{ title: 'Database Debug' }} />
    </Stack>
  )
}