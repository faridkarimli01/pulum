import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorText,
  Field,
  Loading,
  ProgressBar,
  SectionTitle,
  confirmAction,
  notify,
  ui,
} from '@/components/ui';
import { addLoanPayment, deleteLoan, deleteLoanPayment, getLoan, listLoanPayments, updateLoanStatus } from '@/lib/api';
import { formatAZN, formatDate, isValidISODate, parseAmount, todayISO } from '@/lib/format';
import { LOAN_KIND_LABEL, loanStatus } from '@/lib/loans';
import { colors } from '@/lib/theme';
import { useFocusData } from '@/lib/useAsync';

export default function LoanDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, refreshing, error, refresh, reload } = useFocusData(async () => {
    const [loan, payments] = await Promise.all([getLoan(id), listLoanPayments(id)]);
    return { loan, payments, st: loanStatus(loan, payments) };
  }, [id]);

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [asTx, setAsTx] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorText error={error ?? 'Tapılmadı'} />;

  const { loan, payments, st: s } = data;
  const isLent = loan.kind === 'lent';

  async function pay() {
    setFormError(null);
    const n = parseAmount(amount || (s.monthly ? s.monthly.toFixed(2) : ''));
    if (!(n > 0)) return setFormError('Məbləği daxil edin');
    if (!isValidISODate(date)) return setFormError('Tarix formatı: İİİİ-AA-GG');
    setSaving(true);
    try {
      await addLoanPayment(loan, { amount: Math.round(n * 100) / 100, paid_at: date, note: note.trim() || null }, asTx);
      setAmount('');
      setNote('');
      const remainingAfter = s.remaining - n;
      if (remainingAfter <= 0.01 && loan.status === 'active') {
        confirmAction('Tam ödənildi', 'Bu kredit/borc bağlansın?', async () => {
          await updateLoanStatus(loan.id, 'closed');
          reload();
        }, 'Bağla');
      }
      reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  function removePayment(pid: string, amt: number) {
    confirmAction('Ödənişi sil', `${formatAZN(amt)} ödəniş silinsin? (Əlaqəli xərc qeydi qalacaq)`, async () => {
      try {
        await deleteLoanPayment(pid);
        reload();
      } catch (e) {
        notify('Xəta', e instanceof Error ? e.message : String(e));
      }
    });
  }

  function removeLoan() {
    confirmAction('Silmək', `"${loan.title}" və bütün ödəniş tarixçəsi silinsin?`, async () => {
      try {
        await deleteLoan(loan.id);
        router.back();
      } catch (e) {
        notify('Xəta', e instanceof Error ? e.message : String(e));
      }
    });
  }

  async function toggleStatus() {
    try {
      await updateLoanStatus(loan.id, loan.status === 'active' ? 'closed' : 'active');
      reload();
    } catch (e) {
      notify('Xəta', e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={ui.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Stack.Screen options={{ title: loan.title }} />
      <ErrorText error={error} />

      <Card>
        <Text style={ui.muted}>
          {LOAN_KIND_LABEL[loan.kind]}
          {loan.counterparty ? ` · ${loan.counterparty}` : ''}
          {loan.status === 'closed' ? ' · bağlanıb' : ''}
        </Text>
        <Text style={[ui.big, { marginTop: 6 }]}>{formatAZN(s.remaining)}</Text>
        <Text style={ui.muted}>qalıq · cəmi {formatAZN(s.total)}</Text>
        <View style={{ marginVertical: 12 }}>
          <ProgressBar value={s.progress} color={colors.primary} />
        </View>
        <View style={st.grid}>
          <Info label="Məbləğ" value={formatAZN(loan.principal)} />
          <Info label="Ödənilib" value={formatAZN(s.paid)} />
          {loan.annual_rate > 0 && <Info label="İllik faiz" value={`${loan.annual_rate}%`} />}
          {loan.term_months ? <Info label="Müddət" value={`${loan.term_months} ay`} /> : null}
          {s.monthly ? <Info label="Aylıq ödəniş" value={formatAZN(s.monthly)} /> : null}
          <Info label="Başlama" value={formatDate(loan.start_date)} />
        </View>
      </Card>

      {s.nextDue && (
        <Banner
          tone={s.overdue ? 'danger' : (s.daysUntilDue ?? 99) <= 3 ? 'warning' : 'info'}
          icon={s.overdue ? 'alarm-outline' : 'calendar-outline'}
          text={
            s.overdue
              ? `Ödəniş gecikib: ${formatDate(s.nextDue)} (${Math.abs(s.daysUntilDue ?? 0)} gün)`
              : `Növbəti ödəniş: ${formatDate(s.nextDue)}${s.daysUntilDue === 0 ? ' — bu gün' : ` — ${s.daysUntilDue} gün sonra`}`
          }
        />
      )}

      {loan.status === 'active' && (
        <>
          <SectionTitle>{isLent ? 'Qaytarılan məbləğ' : 'Ödəniş əlavə et'}</SectionTitle>
          <Card>
            <ErrorText error={formError} />
            <Field
              label="Məbləğ, ₼"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder={s.monthly ? s.monthly.toFixed(2) : '0.00'}
            />
            <Field label="Tarix (İİİİ-AA-GG)" value={date} onChangeText={setDate} autoCapitalize="none" />
            <Field label="Qeyd (istəyə bağlı)" value={note} onChangeText={setNote} />
            <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 14 }]}>
              <Text style={{ flex: 1, color: colors.text }}>
                {isLent ? 'Gəlir kimi də yaz' : 'Xərc kimi də yaz'}
              </Text>
              <Switch value={asTx} onValueChange={setAsTx} trackColor={{ true: colors.primary }} />
            </View>
            <Button title="Ödənişi qeyd et" icon="checkmark" onPress={pay} loading={saving} />
          </Card>
        </>
      )}

      <SectionTitle>Ödəniş tarixçəsi</SectionTitle>
      <Card>
        {payments.length === 0 ? (
          <EmptyState icon="time-outline" text="Hələ ödəniş yoxdur" />
        ) : (
          payments.map((p) => (
            <Pressable key={p.id} onLongPress={() => removePayment(p.id, p.amount)} style={st.payRow}>
              <Ionicons name="checkmark-circle" size={20} color={colors.income} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontWeight: '600', color: colors.text }}>{formatDate(p.paid_at)}</Text>
                {p.note ? <Text style={ui.muted}>{p.note}</Text> : null}
              </View>
              <Text style={{ fontWeight: '700', color: colors.text }}>{formatAZN(p.amount)}</Text>
            </Pressable>
          ))
        )}
      </Card>

      <Button
        title={loan.status === 'active' ? 'Bağlanmış kimi işarələ' : 'Yenidən aktiv et'}
        variant="secondary"
        icon={loan.status === 'active' ? 'lock-closed-outline' : 'refresh-outline'}
        onPress={toggleStatus}
        style={{ marginBottom: 10 }}
      />
      <Button title="Sil" variant="ghost" icon="trash-outline" onPress={removeLoan} />
    </ScrollView>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.info}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={{ fontWeight: '700', color: colors.text, marginTop: 2 }}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  info: { width: '50%', paddingVertical: 6 },
  payRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
});
