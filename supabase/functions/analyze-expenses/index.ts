// Supabase Edge Function: analyze-expenses
// Son 3 ayın toplu rəqəmlərini OpenAI-a göndərir və Azərbaycan dilində təhlil qaytarır.
// Secret-lər: OPENAI_API_KEY (məcburi), OPENAI_MODEL (istəyə bağlı, default gpt-4o-mini)
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) return json({ error: "OPENAI_API_KEY secret təyin edilməyib" }, 500);
    const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Avtorizasiya tələb olunur" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) return json({ error: "İstifadəçi tapılmadı" }, 401);

    const from = new Date();
    from.setMonth(from.getMonth() - 2, 1);
    const fromStr = from.toISOString().slice(0, 10);

    const { data: txs, error } = await supabase
      .from("transactions")
      .select("type, amount, category, date, note")
      .gte("date", fromStr)
      .order("date", { ascending: true });
    if (error) return json({ error: error.message }, 500);

    const rows = txs ?? [];
    if (rows.length === 0) {
      return json({ error: "Son 3 ayda əməliyyat yoxdur — əvvəlcə gəlir və xərclərinizi daxil edin." }, 400);
    }

    // Toplu rəqəmlər: ay × növ × kateqoriya
    const months: Record<string, { income: number; expense: number; byCategory: Record<string, number> }> = {};
    for (const t of rows) {
      const m = String(t.date).slice(0, 7);
      months[m] ??= { income: 0, expense: 0, byCategory: {} };
      const amt = Number(t.amount);
      if (t.type === "income") months[m].income += amt;
      else {
        months[m].expense += amt;
        months[m].byCategory[t.category] = (months[m].byCategory[t.category] ?? 0) + amt;
      }
    }
    const topExpenses = rows
      .filter((t) => t.type === "expense")
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 10)
      .map((t) => ({ amount: Number(t.amount), category: t.category, date: t.date }));

    const { data: loans } = await supabase
      .from("loans")
      .select("kind, principal, annual_rate, monthly_payment, status")
      .eq("status", "active");

    const payload = { currency: "AZN", months, topExpenses, activeLoans: loans ?? [] };

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Sən Azərbaycanda yaşayan istifadəçilər üçün şəxsi maliyyə məsləhətçisisən. " +
              "Yalnız Azərbaycan dilində, qısa və konkret yaz. Məbləğlər AZN-dədir. " +
              'Cavabı yalnız bu JSON formatında ver: {"summary": string, "health_score": number (0-100), ' +
              '"observations": string[] (3-5 maddə), "tips": string[] (3-5 konkret qənaət tövsiyəsi)}',
          },
          { role: "user", content: `Son 3 ayın toplu məlumatları:\n${JSON.stringify(payload)}` },
        ],
      }),
    });

    if (!aiRes.ok) {
      const text = await aiRes.text();
      return json({ error: `OpenAI xətası: ${aiRes.status} ${text.slice(0, 200)}` }, 502);
    }
    const ai = await aiRes.json();
    const content = ai.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content);

    return json({
      summary: String(parsed.summary ?? ""),
      health_score: Math.max(0, Math.min(100, Number(parsed.health_score ?? 0))),
      observations: Array.isArray(parsed.observations) ? parsed.observations.map(String) : [],
      tips: Array.isArray(parsed.tips) ? parsed.tips.map(String) : [],
      months,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
