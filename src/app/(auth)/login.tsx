import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorText, Field, Segmented, notify } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

type Mode = 'signin' | 'signup';

export default function Login() {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) return setError('Düzgün e-poçt ünvanı daxil edin');
    if (password.length < 6) return setError('Şifrə ən azı 6 simvol olmalıdır');

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: e, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email: e, password });
        if (error) throw error;
        if (!data.session) {
          notify('Təsdiq lazımdır', 'E-poçtunuza göndərilən linklə hesabı təsdiqləyin, sonra daxil olun.');
          setMode('signin');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg.includes('Invalid login') ? 'E-poçt və ya şifrə yanlışdır' : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
          <View style={st.logo}>
            <Ionicons name="wallet" size={40} color="#fff" />
          </View>
          <Text style={st.title}>Pulum</Text>
          <Text style={st.subtitle}>Şəxsi maliyyə meneceriniz</Text>

          <View style={{ alignSelf: 'stretch', marginTop: 28 }}>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'signin', label: 'Giriş' },
                { value: 'signup', label: 'Qeydiyyat' },
              ]}
            />
            <ErrorText error={error} />
            <Field
              label="E-poçt"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="ad@mail.az"
            />
            <Field
              label="Şifrə"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'signin' ? 'password' : 'new-password'}
              placeholder="••••••"
              onSubmitEditing={submit}
            />
            <Button title={mode === 'signin' ? 'Daxil ol' : 'Hesab yarat'} onPress={submit} loading={loading} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, marginTop: 14 },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 4 },
});
