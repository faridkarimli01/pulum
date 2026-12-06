import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Loading, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} size={size} color={color as string} />;

export default function TabsLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#94A3B8',
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'İcmal', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="transactions" options={{ title: 'Əməliyyatlar', tabBarIcon: icon('list-outline') }} />
      <Tabs.Screen name="budget" options={{ title: 'Büdcə', tabBarIcon: icon('pie-chart-outline') }} />
      <Tabs.Screen name="loans" options={{ title: 'Kreditlər', tabBarIcon: icon('card-outline') }} />
      <Tabs.Screen name="ai" options={{ title: 'AI analiz', tabBarIcon: icon('sparkles-outline') }} />
    </Tabs>
  );
}
