import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { SetupNotice } from '@/components/SetupNotice';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {isSupabaseConfigured ? (
        <AuthProvider>
          <Stack
            screenOptions={{
              headerTintColor: colors.primary,
              headerTitleStyle: { color: colors.text, fontWeight: '700' },
              contentStyle: { backgroundColor: colors.bg },
              headerBackTitle: 'Geri',
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="transaction/new" options={{ presentation: 'modal', title: 'Yeni əməliyyat' }} />
            <Stack.Screen name="loan/new" options={{ presentation: 'modal', title: 'Kredit / borc əlavə et' }} />
            <Stack.Screen name="loan/[id]" options={{ title: 'Kredit detalları' }} />
          </Stack>
        </AuthProvider>
      ) : (
        <SetupNotice />
      )}
    </SafeAreaProvider>
  );
}
