import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import {
  EmptyState,
  ErrorText,
  Loading,
  MonthSwitcher,
  Segmented,
  TransactionRow,
  confirmAction,
  notify,
  ui,
} from '@/components/ui';
import { deleteTransaction, listMonthTransactions } from '@/lib/api';
import { currentMonth, formatAZN, formatDate, shiftMonth } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { Transaction, TxType } from '@/lib/types';
import { useFocusData } from '@/lib/useAsync';

type Filter = 'all' | TxType;

export default function Transactions() {
  const [month, setMonth] = useState(currentMonth());
  const [filter, setFilter] = useState<Filter>('all');
  const { data, loading, refreshing, error, refresh, reload } = useFocusData(
    () => listMonthTransactions(month, filter === 'all' ? undefined : filter),
    [month, filter],
  );

  const sections = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    (data ?? []).forEach((t) => (groups[t.date] ??= []).push(t));
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({ title: date, data: groups[date] }));
  }, [data]);

  const income = (data ?? []).filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = (data ?? []).filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  function onDelete(tx: Transaction) {
    confirmAction('Əməliyyatı sil', `${formatAZN(tx.amount)} — bu əməliyyat silinsin?`, async () => {
      try {
        await deleteTransaction(tx.id);
        reload();
      } catch (e) {
        notify('Xəta', e instanceof Error ? e.message : String(e));
      }
    });
  }

  return (
    <View style={ui.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => t.id}
        contentContainerStyle={ui.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View>
            <MonthSwitcher month={month} onChange={(d) => setMonth(shiftMonth(month, d))} />
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'Hamısı' },
                { value: 'income', label: 'Gəlir' },
                { value: 'expense', label: 'Xərc' },
              ]}
            />
            <View style={st.totals}>
              {filter !== 'expense' && <Text style={[st.total, { color: colors.income }]}>+{formatAZN(income)}</Text>}
              {filter !== 'income' && <Text style={[st.total, { color: colors.expense }]}>−{formatAZN(expense)}</Text>}
            </View>
            <ErrorText error={error} />
            {loading && !data ? <Loading /> : null}
            {sections.length > 0 && <Text style={st.hint}>Silmək üçün əməliyyatı uzun basın</Text>}
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={st.dateHeader}>{formatDate(section.title)}</Text>}
        renderItem={({ item }) => (
          <View style={st.item}>
            <TransactionRow tx={item} onLongPress={() => onDelete(item)} />
          </View>
        )}
        ListEmptyComponent={!loading ? <EmptyState icon="receipt-outline" text="Bu ay üçün əməliyyat yoxdur" /> : undefined}
      />
      <Pressable style={st.fab} onPress={() => router.push('/transaction/new')}>
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  totals: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginBottom: 8 },
  total: { fontSize: 16, fontWeight: '700' },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginBottom: 4 },
  dateHeader: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 14, marginBottom: 4 },
  item: { backgroundColor: colors.card, paddingHorizontal: 12, borderRadius: 12, marginBottom: 6 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
