import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView,
} from 'react-native';
import * as Location from 'expo-location';

// আবহাওয়ার কোড থেকে আইকন ও বাংলা বর্ণনা
const getWeatherInfo = (code: number) => {
  if (code === 0) return { icon: '☀️', text: 'পরিষ্কার আকাশ' };
  if (code === 1 || code === 2) return { icon: '🌤️', text: 'আংশিক মেঘলা' };
  if (code === 3) return { icon: '☁️', text: 'মেঘলা' };
  if (code === 45 || code === 48) return { icon: '🌫️', text: 'কুয়াশা' };
  if (code >= 51 && code <= 57) return { icon: '🌦️', text: 'গুঁড়ি গুঁড়ি বৃষ্টি' };
  if (code >= 61 && code <= 67) return { icon: '🌧️', text: 'বৃষ্টি' };
  if (code >= 71 && code <= 77) return { icon: '❄️', text: 'তুষারপাত' };
  if (code >= 80 && code <= 82) return { icon: '🌧️', text: 'ভারী বর্ষণ' };
  if (code === 85 || code === 86) return { icon: '🌨️', text: 'তুষার বর্ষণ' };
  if (code >= 95) return { icon: '⛈️', text: 'বজ্রসহ বৃষ্টি' };
  return { icon: '🌡️', text: 'অজানা' };
};

const dayNames = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'];

export default function Index() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState<any>(null);
  const [forecast, setForecast] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // অ্যাপ খুললেই GPS দিয়ে আবহাওয়া আনবে
  useEffect(() => {
    getByGPS();
  }, []);

  // latitude/longitude দিয়ে আবহাওয়া ও ৭ দিনের পূর্বাভাস আনা
  const fetchWeather = async (lat: number, lon: number, place: string) => {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,apparent_temperature,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&forecast_days=7`;

    const res = await fetch(url);
    const data = await res.json();

    setWeather({
      place,
      temp: Math.round(data.current.temperature_2m),
      feels: Math.round(data.current.apparent_temperature),
      humidity: data.current.relative_humidity_2m,
      wind: data.current.wind_speed_10m,
      code: data.current.weather_code,
    });

    const days = data.daily.time.map((date: string, i: number) => ({
      date,
      code: data.daily.weather_code[i],
      max: Math.round(data.daily.temperature_2m_max[i]),
      min: Math.round(data.daily.temperature_2m_min[i]),
      rain: data.daily.precipitation_probability_max[i],
    }));
    setForecast(days);
  };

  // GPS দিয়ে নিজের লোকেশন
  const getByGPS = async () => {
    setLoading(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('লোকেশনের অনুমতি দেওয়া হয়নি। শহরের নাম লিখে খুঁজুন।');
        setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;

      // জায়গার নাম বের করার চেষ্টা
      let place = 'আপনার অবস্থান';
      try {
        const geo = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (geo.length > 0) {
          const g = geo[0];
          place = [g.city || g.subregion || g.district, g.country]
            .filter(Boolean)
            .join(', ') || place;
        }
      } catch (e) {}

      await fetchWeather(latitude, longitude, place);
    } catch (e) {
      setError('লোকেশন পাওয়া যায়নি। GPS চালু আছে কিনা দেখুন।');
    }
    setLoading(false);
  };

  // শহরের নাম দিয়ে খোঁজা
  const getByCity = async () => {
    if (!city.trim()) return;
    setLoading(true);
    setError('');
    try {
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
      await fetchWeather(latitude, longitude, `${name}, ${country}`);
    } catch (e) {
      setError('ইন্টারনেট সংযোগ চেক করুন');
    }
    setLoading(false);
  };

  const info = weather ? getWeatherInfo(weather.code) : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>আবহাওয়া</Text>

      <TextInput
        style={styles.input}
        placeholder="শহরের নাম লিখুন (যেমন Dhaka)"
        value={city}
        onChangeText={setCity}
        onSubmitEditing={getByCity}
      />

      <View style={styles.row}>
        <TouchableOpacity style={[styles.button, { flex: 1 }]} onPress={getByCity}>
          <Text style={styles.buttonText}>🔍 খুঁজুন</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.gpsButton, { flex: 1 }]}
          onPress={getByGPS}
        >
          <Text style={styles.buttonText}>📍 আমার লোকেশন</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" style={{ marginTop: 20 }} />}
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {weather && info && (
        <View style={styles.card}>
          <Text style={styles.place}>{weather.place}</Text>
          <Text style={styles.bigIcon}>{info.icon}</Text>
          <Text style={styles.temp}>{weather.temp}°C</Text>
          <Text style={styles.desc}>{info.text}</Text>
          <Text style={styles.detail}>🌡️ অনুভূত হচ্ছে: {weather.feels}°C</Text>
          <Text style={styles.detail}>💧 আর্দ্রতা: {weather.humidity}%</Text>
          <Text style={styles.detail}>💨 বাতাস: {weather.wind} কিমি/ঘণ্টা</Text>
        </View>
      )}

      {forecast.length > 0 && (
        <View style={styles.forecastBox}>
          <Text style={styles.forecastTitle}>৭ দিনের পূর্বাভাস</Text>
          {forecast.map((d, i) => {
            const dayInfo = getWeatherInfo(d.code);
            const dayName =
              i === 0 ? 'আজ' : dayNames[new Date(d.date + 'T12:00:00').getDay()];
            return (
              <View key={d.date} style={styles.forecastRow}>
                <Text style={styles.fDay}>{dayName}</Text>
                <Text style={styles.fIcon}>{dayInfo.icon}</Text>
                <Text style={styles.fRain}>🌧 {d.rain ?? 0}%</Text>
                <Text style={styles.fTemp}>
                  {d.max}° / {d.min}°
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60, backgroundColor: '#e8f4fd' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#fff', padding: 14, borderRadius: 10, fontSize: 16 },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: { backgroundColor: '#1e88e5', padding: 14, borderRadius: 10 },
  gpsButton: { backgroundColor: '#43a047' },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 15, fontWeight: '600' },
  error: { color: 'red', marginTop: 16, textAlign: 'center' },
  card: {
    backgroundColor: '#fff', padding: 24, borderRadius: 16,
    marginTop: 20, alignItems: 'center',
  },
  place: { fontSize: 20, fontWeight: '600' },
  bigIcon: { fontSize: 72, marginTop: 8 },
  temp: { fontSize: 52, fontWeight: 'bold' },
  desc: { fontSize: 18, marginBottom: 12, color: '#444' },
  detail: { fontSize: 15, marginTop: 4 },
  forecastBox: { backgroundColor: '#fff', padding: 16, borderRadius: 16, marginTop: 20 },
  forecastTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  forecastRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  fDay: { width: 80, fontSize: 15 },
  fIcon: { width: 40, fontSize: 22 },
  fRain: { flex: 1, fontSize: 14, color: '#1e88e5' },
  fTemp: { fontSize: 15, fontWeight: '600' },
});