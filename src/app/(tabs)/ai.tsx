import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ErrorText, SectionTitle, ui } from '@/components/ui';
import { analyzeExpenses } from '@/lib/api';
import { colors } from '@/lib/theme';
import type { AiAnalysis } from '@/lib/types';

function scoreColor(score: number) {
  if (score >= 70) return colors.income;
  if (score >= 40) return colors.warning;
  return colors.expense;
}

export default function AiScreen() {
  const [result, setResult] = useState<AiAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      setResult(await analyzeExpenses());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <Card>
        <View style={ui.row}>
          <Ionicons name="sparkles" size={26} color={colors.primary} />
          <Text style={st.title}>Xərclərin AI təhlili</Text>
        </View>
        <Text style={[ui.muted, { marginTop: 8, lineHeight: 19 }]}>
          Son 3 ayın kateqoriya üzrə toplu rəqəmləri və ən böyük 10 xərc təhlil olunur. Xam əməliyyat qeydləriniz
          göndərilmir.
        </Text>
        <Button
          title={result ? 'Yenidən təhlil et' : 'Təhlil et'}
          icon="analytics-outline"
          onPress={run}
          loading={loading}
          style={{ marginTop: 14 }}
        />
      </Card>

      <ErrorText error={error} />

      {result && (
        <>
          <Card style={{ alignItems: 'center' }}>
            <Text style={ui.muted}>Maliyyə sağlamlığı balı</Text>
            <Text style={[st.score, { color: scoreColor(result.health_score) }]}>{Math.round(result.health_score)}</Text>
            <Text style={ui.muted}>/ 100</Text>
          </Card>

          <SectionTitle>Xülasə</SectionTitle>
          <Card>
            <Text style={st.body}>{result.summary}</Text>
          </Card>

          {result.observations.length > 0 && (
            <>
              <SectionTitle>Müşahidələr</SectionTitle>
              <Card>
                {result.observations.map((o, i) => (
                  <View key={i} style={st.item}>
                    <Ionicons name="eye-outline" size={18} color={colors.primary} />
                    <Text style={st.itemText}>{o}</Text>
                  </View>
                ))}
              </Card>
            </>
          )}

          {result.tips.length > 0 && (
            <>
              <SectionTitle>Qənaət tövsiyələri</SectionTitle>
              <Card>
                {result.tips.map((t, i) => (
                  <View key={i} style={st.item}>
                    <Ionicons name="bulb-outline" size={18} color={colors.warning} />
                    <Text style={st.itemText}>{t}</Text>
                  </View>
                ))}
              </Card>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '800', color: colors.text, marginLeft: 10 },
  score: { fontSize: 56, fontWeight: '900', marginTop: 4 },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  item: { flexDirection: 'row', gap: 10, paddingVertical: 6 },
  itemText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
});
