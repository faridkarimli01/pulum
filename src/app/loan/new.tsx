import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Banner, Button, ErrorText, Field, Segmented, ui } from '@/components/ui';
import { addLoan } from '@/lib/api';
import { formatAZN, isValidISODate, parseAmount, todayISO } from '@/lib/format';
import { annuityPayment } from '@/lib/loans';
import type { LoanKind } from '@/lib/types';

export default function NewLoan() {
  const [kind, setKind] = useState<LoanKind>('bank');
  const [title, setTitle] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [term, setTerm] = useState('');
  const [monthly, setMonthly] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [payDay, setPayDay] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const p = parseAmount(principal);
  const r = rate ? parseAmount(rate) : 0;
  const n = parseInt(term, 10);
  const estimate = p > 0 && n > 0 && r >= 0 ? annuityPayment(p, r, n) : null;

  async function save() {
    setError(null);
    if (!title.trim()) return setError('Ad daxil edin');
    if (!(p > 0)) return setError('Məbləği daxil edin');
    if (rate && !(r >= 0)) return setError('Faiz dərəcəsi yanlışdır');
    if (term && !(n > 0)) return setError('Müddət (ay) yanlışdır');
    if (!isValidISODate(startDate)) return setError('Başlama tarixi formatı: İİİİ-AA-GG');
    const day = payDay ? parseInt(payDay, 10) : null;
    if (day !== null && !(day >= 1 && day <= 31)) return setError('Ödəniş günü 1–31 arasında olmalıdır');
    const m = monthly ? parseAmount(monthly) : null;
    if (m !== null && !(m > 0)) return setError('Aylıq ödəniş yanlışdır');

    setSaving(true);
    try {
      await addLoan({
        kind,
        title: title.trim(),
        counterparty: counterparty.trim() || null,
        principal: p,
        annual_rate: r || 0,
        term_months: n > 0 ? n : null,
        monthly_payment: m,
        start_date: startDate,
        payment_day: day,
      });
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
          value={kind}
          onChange={setKind}
          options={[
            { value: 'bank', label: 'Bank krediti' },
            { value: 'borrowed', label: 'Borc aldım' },
            { value: 'lent', label: 'Borc verdim' },
          ]}
        />
        <ErrorText error={error} />
        <Field
          label="Ad"
          value={title}
          onChangeText={setTitle}
          placeholder={kind === 'bank' ? 'Məs.: Nağd kredit' : 'Məs.: Telefon üçün borc'}
        />
        <Field
          label={kind === 'bank' ? 'Bank' : kind === 'borrowed' ? 'Kimdən' : 'Kimə'}
          value={counterparty}
          onChangeText={setCounterparty}
          placeholder={kind === 'bank' ? 'Məs.: Kapital Bank' : 'Ad'}
        />
        <Field label="Məbləğ, ₼" value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad" placeholder="0.00" />
        {kind === 'bank' && (
          <Field label="İllik faiz, %" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="Məs.: 18" />
        )}
        <Field label="Müddət, ay (istəyə bağlı)" value={term} onChangeText={setTerm} keyboardType="number-pad" placeholder="Məs.: 24" />
        {estimate !== null && (
          <Banner tone="info" icon="calculator-outline" text={`Təxmini aylıq ödəniş (annuitet): ${formatAZN(estimate)}`} />
        )}
        <Field
          label="Aylıq ödəniş, ₼ (bankın qrafikindən — dəqiqlik üçün)"
          value={monthly}
          onChangeText={setMonthly}
          keyboardType="decimal-pad"
          placeholder={estimate ? estimate.toFixed(2) : 'İstəyə bağlı'}
        />
        <Field label="Başlama tarixi (İİİİ-AA-GG)" value={startDate} onChangeText={setStartDate} autoCapitalize="none" />
        <Field label="Ödəniş günü (1–31, istəyə bağlı)" value={payDay} onChangeText={setPayDay} keyboardType="number-pad" placeholder="Məs.: 15" />
        <Text style={[ui.muted, { marginBottom: 14 }]}>
          Hesablama annuitet düsturu ilə təxminidir. Dəqiq rəqəm üçün bankın qrafikindəki aylıq məbləği daxil edin.
        </Text>
        <Button title="Yadda saxla" icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
