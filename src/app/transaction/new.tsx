import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, CategoryIcon, ErrorText, Field, Segmented, ui } from '@/components/ui';
import { addTransaction } from '@/lib/api';
import { categoriesFor } from '@/lib/categories';
import { isValidISODate, parseAmount, todayISO } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { TxType } from '@/lib/types';

export default function NewTransaction() {
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<TxType>(params.type === 'income' ? 'income' : 'expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cats = categoriesFor(type);

  async function save() {
    setError(null);
    const n = parseAmount(amount);
    if (!(n > 0)) return setError('Məbləği daxil edin');
    if (!category) return setError('Kateqoriya seçin');
    if (!isValidISODate(date)) return setError('Tarix formatı: İİİİ-AA-GG');
    setSaving(true);
    try {
      await addTransaction({ type, amount: Math.round(n * 100) / 100, category, date, note: note.trim() || null });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Segmented
          value={type}
          onChange={(t) => {
            setType(t);
            setCategory(null);
          }}
          options={[
            { value: 'expense', label: 'Xərc' },
            { value: 'income', label: 'Gəlir' },
          ]}
        />
        <ErrorText error={error} />
        <Field
          label="Məbləğ, ₼"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          style={{ fontSize: 24, fontWeight: '700' }}
          autoFocus
        />

        <Text style={st.label}>Kateqoriya</Text>
        <View style={st.grid}>
          {cats.map((c) => {
            const active = c.key === category;
            return (
              <Pressable
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[st.cat, active && { borderColor: c.color, backgroundColor: c.color + '14' }]}
              >
                <CategoryIcon category={c.key} size={34} />
                <Text style={[st.catText, active && { color: colors.text, fontWeight: '700' }]} numberOfLines={2}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Field label="Tarix (İİİİ-AA-GG)" value={date} onChangeText={setDate} placeholder="2026-12-06" autoCapitalize="none" />
        <Field label="Qeyd (istəyə bağlı)" value={note} onChangeText={setNote} placeholder="Məs.: Bazar Store" />

        <Button title="Yadda saxla" icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 13, color: colors.muted, marginBottom: 8, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  cat: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#fff',
    gap: 6,
  },
  catText: { fontSize: 12, color: colors.muted, textAlign: 'center' },
});
