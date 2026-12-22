import 'react-native-url-polyfill/auto';
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { createClient } from '@supabase/supabase-js';

// ВСТАВЬ СВОИ ДАННЫЕ ИЗ SUPABASE
const SUPABASE_URL = 'https://ТВОЙ_ПРОЕКТ.supabase.co';
const SUPABASE_ANON_KEY = 'ТВОЙ_ANON_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  // Временный ID для тестов (позже заменим на реальную авторизацию)
  const currentUserId = '00000000-0000-0000-0000-000000000001';

  useEffect(() => {
    updateLocationAndFetch();
  }, []);

  const updateLocationAndFetch = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Доступ к геолокации запрещен');
        setLoading(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Обновляем свои координаты
      await supabase
        .from('profiles')
        .upsert({
          id: currentUserId,
          name: 'Я (Тест)',
          age: 25,
          location: `POINT(${longitude} ${latitude})`,
          updated_at: new Date()
        });

      // Ищем людей в радиусе 1000 метров
      const { data, error } = await supabase.rpc('get_nearby_users', {
        lat: latitude,
        long: longitude,
        radius_meters: 1000,
        current_user_id: currentUserId
      });

      if (error) throw error;
      if (data) setUsers(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (targetUserId) => {
    await supabase.from('likes').insert({
      from_user: currentUserId,
      to_user: targetUserId
    });
    setUsers(users.filter(user => user.id !== targetUserId));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#ff4b6e" />
        <Text style={{ marginTop: 10 }}>Ищем людей рядом...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Рядом с вами</Text>
      {errorMsg && <Text style={styles.error}>{errorMsg}</Text>}
      
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>Пока никого нет в радиусе 1 км</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Image 
              source={{ uri: item.avatar_url || 'https://placehold.co/600x400/png' }} 
              style={styles.avatar} 
            />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}, {item.age}</Text>
              <Text style={styles.bio}>{item.bio || 'Без описания'}</Text>
              <TouchableOpacity 
                style={styles.likeButton} 
                onPress={() => handleLike(item.id)}
              >
                <Text style={styles.likeText}>Лайкнуть</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5', paddingTop: 50 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { fontSize: 26, fontWeight: 'bold', marginBottom: 20 },
  error: { color: 'red', marginBottom: 10 },
  empty: { textAlign: 'center', color: '#888', marginTop: 50, fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 15, marginBottom: 20, overflow: 'hidden', elevation: 3 },
  avatar: { width: '100%', height: 300 },
  info: { padding: 15 },
  name: { fontSize: 20, fontWeight: 'bold' },
  bio: { color: '#666', marginVertical: 8 },
  likeButton: { backgroundColor: '#ff4b6e', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  likeText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
