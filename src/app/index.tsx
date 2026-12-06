import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';

export default function Index() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState<any>(null)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getWeather = async () => {
    if (!city.trim()) return;
    setLoading(true);
    setError('');
    setWeather(null);

    try {
      // ১. শহরের নাম থেকে latitude/longitude বের করা
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
      );
      const geoData = await geoRes.json();

      if (!geoData.results) {
        setError('শহরটি খুঁজে পাওয়া যায়নি');
        setLoading(false);
        return;
      }

      const { latitude, longitude, name, country } = geoData.results[0];

      // ২. ওই লোকেশনের আবহাওয়া আনা
      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`
      );
      const wData = await wRes.json();

      setWeather({
        place: `${name}, ${country}`,
        temp: wData.current.temperature_2m,
        humidity: wData.current.relative_humidity_2m,
        wind: wData.current.wind_speed_10m,
      });
    } catch (e) {
      setError('ইন্টারনেট সংযোগ চেক করুন');
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🌤️ আবহাওয়া</Text>

      <TextInput
        style={styles.input}
        placeholder="শহরের নাম লিখুন (যেমন Dhaka)"
        value={city}
        onChangeText={setCity}
      />

      <TouchableOpacity style={styles.button} onPress={getWeather}>
        <Text style={styles.buttonText}>আবহাওয়া দেখুন</Text>
      </TouchableOpacity>

      {loading && <ActivityIndicator size="large" style={{ marginTop: 20 }} />}
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {weather && (
        <View style={styles.card}>
          <Text style={styles.place}>{weather.place}</Text>
          <Text style={styles.temp}>{weather.temp}°C</Text>
          <Text>💧 আর্দ্রতা: {weather.humidity}%</Text>
          <Text>💨 বাতাস: {weather.wind} কিমি/ঘণ্টা</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 80, backgroundColor: '#e8f4fd' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 24 },
  input: { backgroundColor: '#fff', padding: 14, borderRadius: 10, fontSize: 16 },
  button: { backgroundColor: '#1e88e5', padding: 14, borderRadius: 10, marginTop: 12 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: '600' },
  error: { color: 'red', marginTop: 16, textAlign: 'center' },
  card: { backgroundColor: '#fff', padding: 24, borderRadius: 16, marginTop: 24, alignItems: 'center' },
  place: { fontSize: 20, fontWeight: '600' },
  temp: { fontSize: 48, fontWeight: 'bold', marginVertical: 8 },
});