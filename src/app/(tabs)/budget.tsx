import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Banner,
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  ErrorText,
  Loading,
  MonthSwitcher,
  ProgressBar,
  SectionTitle,
  confirmAction,
  notify,
  ui,
} from '@/components/ui';
import { copyBudgets, deleteBudget, listBudgets, listMonthTransactions, upsertBudget } from '@/lib/api';
import { EXPENSE_CATEGORIES, getCategory } from '@/lib/categories';
import { currentMonth, formatAZN, monthLabel, parseAmount, shiftMonth } from '@/lib/format';
import { colors } from '@/lib/theme';
import { useFocusData } from '@/lib/useAsync';

export default function BudgetScreen() {
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  const { data, loading, refreshing, error, refresh, reload } = useFocusData(async () => {
    const [budgets, txs] = await Promise.all([listBudgets(month), listMonthTransactions(month, 'expense')]);
    const spent: Record<string, number> = {};
    txs.forEach((t) => (spent[t.category] = (spent[t.category] ?? 0) + t.amount));
    return { budgets, spent };
  }, [month]);

  if (loading && !data) return <Loading />;

  const budgets = data?.budgets ?? [];
  const spent = data?.spent ?? {};
  const budgetMap = new Map(budgets.map((b) => [b.category, b]));
  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spent[b.category] ?? 0), 0);
  const unbudgeted = EXPENSE_CATEGORIES.filter((c) => !budgetMap.has(c.key));

  function startEdit(category: string) {
    const b = budgetMap.get(category);
    setEditing(category);
    setValue(b ? String(b.limit_amount) : '');
  }

  async function save() {
    if (!editing) return;
    const n = parseAmount(value);
    if (!(n >= 0)) return notify('Xəta', 'Düzgün məbləğ daxil edin');
    setBusy(true);
    try {
      await upsertBudget(month, editing, n);
      setEditing(null);
      reload();
    } catch (e) {
      notify('Xəta', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function copyPrev() {
    setBusy(true);
    try {
      const n = await copyBudgets(shiftMonth(month, -1), month);
      notify(n ? `${n} limit köçürüldü` : 'Köçürüləcək yeni limit tapılmadı');
      reload();
    } catch (e) {
      notify('Xəta', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function remove(id: string, label: string) {
    confirmAction('Limiti sil', `${label} üçün limit silinsin?`, async () => {
      try {
        await deleteBudget(id);
        reload();
      } catch (e) {
        notify('Xəta', e instanceof Error ? e.message : String(e));
      }
    });
  }

  const editor = (category: string) =>
    editing === category ? (
      <View style={st.editor}>
        <TextInput
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          placeholder="Aylıq limit, ₼"
          placeholderTextColor="#94A3B8"
          style={st.editInput}
          autoFocus
          onSubmitEditing={save}
        />
        <Button title="Yadda saxla" onPress={save} loading={busy} style={{ height: 42 }} />
        <Button title="Ləğv" variant="ghost" onPress={() => setEditing(null)} style={{ height: 42 }} />
      </View>
    ) : null;

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={ui.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <MonthSwitcher month={month} onChange={(d) => setMonth(shiftMonth(month, d))} />
      <ErrorText error={error} />

      <Card>
        <Text style={ui.muted}>Ümumi büdcə — {monthLabel(month)}</Text>
        <Text style={[ui.big, { marginVertical: 6 }]}>
          {formatAZN(totalSpent)} <Text style={st.of}>/ {formatAZN(totalLimit)}</Text>
        </Text>
        <ProgressBar value={totalLimit ? totalSpent / totalLimit : 0} />
        <Text style={[ui.muted, { marginTop: 8 }]}>
          {totalLimit >= totalSpent
            ? `Qalıq: ${formatAZN(totalLimit - totalSpent)}`
            : `Aşma: ${formatAZN(totalSpent - totalLimit)}`}
        </Text>
      </Card>

      {budgets.length === 0 && (
        <Button
          title="Keçən ayın limitlərini köçür"
          icon="copy-outline"
          variant="secondary"
          onPress={copyPrev}
          loading={busy}
          style={{ marginBottom: 12 }}
        />
      )}

      <SectionTitle>Limitlər</SectionTitle>
      {budgets.length === 0 && <EmptyState icon="pie-chart-outline" text="Aşağıdan kateqoriya seçib limit təyin edin" />}
      {budgets.map((b) => {
        const c = getCategory(b.category);
        const used = spent[b.category] ?? 0;
        const ratio = b.limit_amount > 0 ? used / b.limit_amount : used > 0 ? 2 : 0;
        return (
          <Card key={b.id}>
            <Pressable onPress={() => startEdit(b.category)} onLongPress={() => remove(b.id, c.label)} style={ui.row}>
              <CategoryIcon category={b.category} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={[ui.row, { justifyContent: 'space-between' }]}>
                  <Text style={st.catLabel}>{c.label}</Text>
                  <Text style={st.amt}>
                    {formatAZN(used)} / {formatAZN(b.limit_amount)}
                  </Text>
                </View>
                <View style={{ marginTop: 8 }}>
                  <ProgressBar value={ratio} />
                </View>
              </View>
            </Pressable>
            {ratio > 1 && (
              <View style={{ marginTop: 10, marginBottom: -12 }}>
                <Banner tone="danger" icon="warning-outline" text={`Limit ${formatAZN(used - b.limit_amount)} aşılıb`} />
              </View>
            )}
            {ratio > 0.85 && ratio <= 1 && (
              <View style={{ marginTop: 10, marginBottom: -12 }}>
                <Banner tone="warning" icon="alert-circle-outline" text={`Limitin ${Math.round(ratio * 100)}%-i istifadə olunub`} />
              </View>
            )}
            {editor(b.category)}
          </Card>
        );
      })}

      {unbudgeted.length > 0 && (
        <>
          <SectionTitle>Limit əlavə et</SectionTitle>
          <Card>
            {unbudgeted.map((c) => (
              <View key={c.key}>
                <Pressable onPress={() => startEdit(c.key)} style={[ui.row, { paddingVertical: 8 }]}>
                  <CategoryIcon category={c.key} size={32} />
                  <Text style={[st.catLabel, { flex: 1, marginLeft: 10 }]}>{c.label}</Text>
                  {spent[c.key] ? <Text style={ui.muted}>{formatAZN(spent[c.key])}</Text> : null}
                  <Text style={{ color: colors.primary, fontWeight: '700', marginLeft: 10 }}>+</Text>
                </Pressable>
                {editor(c.key)}
              </View>
            ))}
          </Card>
        </>
      )}
      {budgets.length > 0 && <Text style={st.hint}>Dəyişmək üçün toxunun, silmək üçün uzun basın</Text>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  of: { fontSize: 16, color: colors.muted, fontWeight: '600' },
  catLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  amt: { fontSize: 13, fontWeight: '700', color: colors.text },
  editor: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  editInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#fff',
  },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 4 },
});
