import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  ErrorText,
  Loading,
  ProgressBar,
  SectionTitle,
  TransactionRow,
  ui,
} from '@/components/ui';
import { listBudgets, listLoanPayments, listLoans, listMonthTransactions } from '@/lib/api';
import { getCategory } from '@/lib/categories';
import { currentMonth, formatAZN, monthLabel } from '@/lib/format';
import { loanStatus } from '@/lib/loans';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import { useFocusData } from '@/lib/useAsync';

export default function Overview() {
  const month = currentMonth();
  const { data, loading, refreshing, error, refresh } = useFocusData(async () => {
    const [txs, budgets, loans, payments] = await Promise.all([
      listMonthTransactions(month),
      listBudgets(month),
      listLoans(),
      listLoanPayments(),
    ]);
    return { txs, budgets, loans, payments };
  });

  if (loading && !data) return <Loading />;

  const txs = data?.txs ?? [];
  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  const byCat: Record<string, number> = {};
  txs.filter((t) => t.type === 'expense').forEach((t) => (byCat[t.category] = (byCat[t.category] ?? 0) + t.amount));
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const overBudget = (data?.budgets ?? []).filter((b) => (byCat[b.category] ?? 0) > b.limit_amount);

  const activeLoans = (data?.loans ?? []).filter((l) => l.status === 'active');
  const loanInfos = activeLoans.map((l) => ({
    loan: l,
    st: loanStatus(l, (data?.payments ?? []).filter((p) => p.loan_id === l.id)),
  }));
  const overdue = loanInfos.filter((x) => x.st.overdue);
  const upcoming = loanInfos
    .filter((x) => x.st.nextDue && !x.st.overdue && (x.st.daysUntilDue ?? 99) <= 7)
    .sort((a, b) => (a.st.daysUntilDue ?? 0) - (b.st.daysUntilDue ?? 0));
  const debtTotal = loanInfos.filter((x) => x.loan.kind !== 'lent').reduce((s, x) => s + x.st.remaining, 0);

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={ui.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <ErrorText error={error} />

      <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
        <Text style={st.heroLabel}>{monthLabel(month)} · balans</Text>
        <Text style={st.heroValue}>{formatAZN(balance)}</Text>
        <View style={[ui.row, { marginTop: 14 }]}>
          <View style={{ flex: 1 }}>
            <Text style={st.heroLabel}>Gəlir</Text>
            <Text style={st.heroSmall}>{formatAZN(income)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.heroLabel}>Xərc</Text>
            <Text style={st.heroSmall}>{formatAZN(expense)}</Text>
          </View>
        </View>
      </Card>

      <View style={[ui.row, { gap: 10, marginBottom: 12 }]}>
        <Button
          title="Xərc"
          icon="remove-circle-outline"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense' } })}
        />
        <Button
          title="Gəlir"
          icon="add-circle-outline"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'income' } })}
        />
      </View>

      {overdue.map(({ loan }) => (
        <Banner key={loan.id} tone="danger" icon="alarm-outline" text={`Gecikmiş ödəniş: ${loan.title}`} />
      ))}
      {upcoming.map(({ loan, st: s }) => (
        <Banner
          key={loan.id}
          tone="warning"
          icon="calendar-outline"
          text={`${loan.title}: ${s.daysUntilDue === 0 ? 'bu gün' : `${s.daysUntilDue} gün sonra`} ödəniş${s.monthly ? ` — ${formatAZN(s.monthly)}` : ''}`}
        />
      ))}
      {overBudget.map((b) => (
        <Banner
          key={b.id}
          tone="warning"
          icon="warning-outline"
          text={`${getCategory(b.category).label} büdcəsi aşılıb: ${formatAZN(byCat[b.category])} / ${formatAZN(b.limit_amount)}`}
        />
      ))}

      <SectionTitle>Ən çox xərclənən</SectionTitle>
      <Card>
        {topCats.length === 0 ? (
          <EmptyState icon="pie-chart-outline" text="Bu ay hələ xərc yoxdur" />
        ) : (
          topCats.map(([cat, amt]) => (
            <View key={cat} style={st.catRow}>
              <CategoryIcon category={cat} size={32} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
                  <Text style={st.catLabel}>{getCategory(cat).label}</Text>
                  <Text style={st.catAmt}>{formatAZN(amt)}</Text>
                </View>
                <ProgressBar value={expense ? amt / expense : 0} color={getCategory(cat).color} />
              </View>
            </View>
          ))
        )}
      </Card>

      {activeLoans.length > 0 && (
        <Pressable onPress={() => router.push('/(tabs)/loans')}>
          <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="card-outline" size={24} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.catLabel}>Aktiv kreditlər / borclar: {activeLoans.length}</Text>
              <Text style={ui.muted}>Qalıq borc: {formatAZN(debtTotal)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Card>
        </Pressable>
      )}

      <SectionTitle
        right={
          <Pressable onPress={() => router.push('/(tabs)/transactions')}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Hamısı</Text>
          </Pressable>
        }
      >
        Son əməliyyatlar
      </SectionTitle>
      <Card>
        {txs.length === 0 ? (
          <EmptyState icon="receipt-outline" text="Əməliyyat əlavə etmək üçün yuxarıdakı düymələrdən istifadə edin" />
        ) : (
          txs.slice(0, 5).map((t) => <TransactionRow key={t.id} tx={t} />)
        )}
      </Card>

      <Button title="Çıxış" variant="ghost" icon="log-out-outline" onPress={() => supabase.auth.signOut()} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  heroLabel: { color: '#CCFBF1', fontSize: 13, fontWeight: '600' },
  heroValue: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 },
  heroSmall: { color: '#fff', fontSize: 17, fontWeight: '700', marginTop: 2 },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  catLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  catAmt: { fontSize: 14, fontWeight: '700', color: colors.text },
});
