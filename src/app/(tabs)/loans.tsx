import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, EmptyState, ErrorText, Loading, ProgressBar, SectionTitle, ui } from '@/components/ui';
import { listLoanPayments, listLoans } from '@/lib/api';
import { formatAZN, formatDate } from '@/lib/format';
import { LOAN_KIND_LABEL, loanStatus } from '@/lib/loans';
import { colors } from '@/lib/theme';
import type { Loan, LoanKind } from '@/lib/types';
import { useFocusData } from '@/lib/useAsync';

const KIND_ICON: Record<LoanKind, 'business-outline' | 'arrow-down-circle-outline' | 'arrow-up-circle-outline'> = {
  bank: 'business-outline',
  borrowed: 'arrow-down-circle-outline',
  lent: 'arrow-up-circle-outline',
};

export default function LoansScreen() {
  const { data, loading, refreshing, error, refresh } = useFocusData(async () => {
    const [loans, payments] = await Promise.all([listLoans(), listLoanPayments()]);
    return loans.map((loan) => ({ loan, st: loanStatus(loan, payments.filter((p) => p.loan_id === loan.id)) }));
  });

  if (loading && !data) return <Loading />;

  const items = data ?? [];
  const active = items.filter((x) => x.loan.status === 'active');
  const closed = items.filter((x) => x.loan.status === 'closed');
  const iOwe = active.filter((x) => x.loan.kind !== 'lent').reduce((s, x) => s + x.st.remaining, 0);
  const owedToMe = active.filter((x) => x.loan.kind === 'lent').reduce((s, x) => s + x.st.remaining, 0);
  const monthlyTotal = active
    .filter((x) => x.loan.kind !== 'lent')
    .reduce((s, x) => s + (x.st.monthly ?? 0), 0);

  const renderLoan = ({ loan, st: s }: { loan: Loan; st: ReturnType<typeof loanStatus> }) => (
    <Pressable key={loan.id} onPress={() => router.push({ pathname: '/loan/[id]', params: { id: loan.id } })}>
      <Card style={loan.status === 'closed' ? { opacity: 0.6 } : undefined}>
        <View style={ui.row}>
          <View style={st.kindIcon}>
            <Ionicons name={KIND_ICON[loan.kind]} size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={st.title} numberOfLines={1}>{loan.title}</Text>
            <Text style={ui.muted}>
              {LOAN_KIND_LABEL[loan.kind]}
              {loan.counterparty ? ` · ${loan.counterparty}` : ''}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={st.remaining}>{formatAZN(s.remaining)}</Text>
            <Text style={ui.muted}>qalıq</Text>
          </View>
        </View>
        <View style={{ marginTop: 12 }}>
          <ProgressBar value={s.progress} color={colors.primary} />
        </View>
        <View style={[ui.row, { justifyContent: 'space-between', marginTop: 8 }]}>
          <Text style={ui.muted}>
            {Math.round(s.progress * 100)}% ödənilib{s.monthly ? ` · ayda ${formatAZN(s.monthly)}` : ''}
          </Text>
          {s.nextDue && (
            <Text style={[st.due, s.overdue && { color: colors.expense }]}>
              {s.overdue ? 'Gecikib: ' : ''}
              {formatDate(s.nextDue)}
            </Text>
          )}
        </View>
      </Card>
    </Pressable>
  );

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={ui.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <ErrorText error={error} />
      <View style={[ui.row, { gap: 10 }]}>
        <Card style={{ flex: 1 }}>
          <Text style={ui.muted}>Mənim borcum</Text>
          <Text style={[st.sum, { color: colors.expense }]}>{formatAZN(iOwe)}</Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={ui.muted}>Mənə borclar</Text>
          <Text style={[st.sum, { color: colors.income }]}>{formatAZN(owedToMe)}</Text>
        </Card>
      </View>
      {monthlyTotal > 0 && (
        <Text style={[ui.muted, { textAlign: 'center', marginBottom: 12 }]}>
          Aylıq ödəniş yükü: {formatAZN(monthlyTotal)}
        </Text>
      )}

      <Button title="Kredit / borc əlavə et" icon="add" onPress={() => router.push('/loan/new')} style={{ marginBottom: 8 }} />

      <SectionTitle>Aktiv</SectionTitle>
      {active.length === 0 ? <EmptyState icon="card-outline" text="Aktiv kredit və ya borc yoxdur" /> : active.map(renderLoan)}

      {closed.length > 0 && (
        <>
          <SectionTitle>Bağlanmış</SectionTitle>
          {closed.map(renderLoan)}
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  kindIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  remaining: { fontSize: 16, fontWeight: '800', color: colors.text },
  due: { fontSize: 12, fontWeight: '700', color: colors.primary },
  sum: { fontSize: 20, fontWeight: '800', marginTop: 4 },
});
