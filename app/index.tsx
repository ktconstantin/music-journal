// app/index.tsx
import { useRouter } from 'expo-router'
import { Button, StyleSheet, Text, View } from 'react-native'

export default function HomeScreen() {
  const router = useRouter()

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Music Diary</Text>
      
      <Button 
        title="Search Albums" 
        onPress={() => router.push('/search')}
      />
      
      <Button 
        title="My Tags" 
        onPress={() => router.push('/tags')}
      />
      
      <Text style={styles.subtitle}>Recent Listening Sessions</Text>
      {/* List of recent sessions will go here */}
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
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 30,
    marginBottom: 10,
  },
})