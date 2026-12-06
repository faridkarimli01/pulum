import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

/** .env-də Supabase açarları olmadıqda göstərilir. */
export function SetupNotice() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={st.wrap}>
        <Ionicons name="construct-outline" size={56} color={colors.primary} />
        <Text style={st.title}>Supabase qoşulmayıb</Text>
        <Text style={st.text}>Tətbiqin işləməsi üçün layihənin kök qovluğunda .env faylı yaradın:</Text>
        <View style={st.code}>
          <Text style={st.codeText}>cp .env.example .env</Text>
        </View>
        <Text style={st.text}>Sonra faylda bu dəyərləri yazın (Supabase → Project Settings → API):</Text>
        <View style={st.code}>
          <Text style={st.codeText}>EXPO_PUBLIC_SUPABASE_URL=https://....supabase.co</Text>
          <Text style={st.codeText}>EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...</Text>
        </View>
        <Text style={st.text}>
          Supabase SQL Editor-da supabase/migrations/001_init.sql faylını işə salın, sonra Expo serverini yenidən başladın:
        </Text>
        <View style={st.code}>
          <Text style={st.codeText}>npx expo start --tunnel -c</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 24, alignItems: 'center', gap: 12 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  text: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 21 },
  code: { backgroundColor: '#0F172A', borderRadius: 10, padding: 12, alignSelf: 'stretch' },
  codeText: { color: '#E2E8F0', fontFamily: 'monospace', fontSize: 12 },
});
