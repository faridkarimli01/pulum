import { supabase } from './supabase';
import { monthRange } from './format';
import type { AiAnalysis, Budget, Loan, LoanPayment, Transaction, TxType } from './types';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

const num = <T extends Record<string, any>>(row: T, keys: (keyof T)[]): T => {
  const r = { ...row };
  for (const k of keys) if (r[k] !== null && r[k] !== undefined) (r as any)[k] = Number(r[k]);
  return r;
};

// ---------- Əməliyyatlar ----------
export async function listTransactions(opts: { from?: string; to?: string; type?: TxType } = {}) {
  let q = supabase.from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false });
  if (opts.from) q = q.gte('date', opts.from);
  if (opts.to) q = q.lte('date', opts.to);
  if (opts.type) q = q.eq('type', opts.type);
  const rows = check<Transaction[]>(await q);
  return rows.map((r) => num(r, ['amount']));
}

export async function listMonthTransactions(month: string, type?: TxType) {
  return listTransactions({ ...monthRange(month), type });
}

export async function addTransaction(t: Omit<Transaction, 'id' | 'created_at'>) {
  return check<Transaction>(await supabase.from('transactions').insert(t).select().single());
}

export async function deleteTransaction(id: string) {
  check(await supabase.from('transactions').delete().eq('id', id));
}

// ---------- Büdcə ----------
export async function listBudgets(month: string) {
  const rows = check<Budget[]>(await supabase.from('budgets').select('*').eq('month', month).order('category'));
  return rows.map((r) => num(r, ['limit_amount']));
}

export async function upsertBudget(month: string, category: string, limit_amount: number) {
  check(
    await supabase
      .from('budgets')
      .upsert({ month, category, limit_amount }, { onConflict: 'user_id,month,category' }),
  );
}

export async function deleteBudget(id: string) {
  check(await supabase.from('budgets').delete().eq('id', id));
}

/** Keçən ayın limitlərini bu aya köçürür (mövcud olanların üzərinə yazmır). */
export async function copyBudgets(fromMonth: string, toMonth: string): Promise<number> {
  const [prev, current] = await Promise.all([listBudgets(fromMonth), listBudgets(toMonth)]);
  const existing = new Set(current.map((b) => b.category));
  const rows = prev
    .filter((b) => !existing.has(b.category))
    .map((b) => ({ month: toMonth, category: b.category, limit_amount: b.limit_amount }));
  if (rows.length) check(await supabase.from('budgets').insert(rows));
  return rows.length;
}

// ---------- Kreditlər ----------
const LOAN_NUM: (keyof Loan)[] = ['principal', 'annual_rate', 'monthly_payment'];

export async function listLoans() {
  const rows = check<Loan[]>(await supabase.from('loans').select('*').order('status').order('created_at', { ascending: false }));
  return rows.map((r) => num(r, LOAN_NUM));
}

export async function getLoan(id: string) {
  return num(check<Loan>(await supabase.from('loans').select('*').eq('id', id).single()), LOAN_NUM);
}

export async function addLoan(l: Omit<Loan, 'id' | 'created_at' | 'status'>) {
  return check<Loan>(await supabase.from('loans').insert(l).select().single());
}

export async function updateLoanStatus(id: string, status: Loan['status']) {
  check(await supabase.from('loans').update({ status }).eq('id', id));
}

export async function deleteLoan(id: string) {
  check(await supabase.from('loans').delete().eq('id', id));
}

export async function listLoanPayments(loanId?: string) {
  let q = supabase.from('loan_payments').select('*').order('paid_at', { ascending: false });
  if (loanId) q = q.eq('loan_id', loanId);
  return check<LoanPayment[]>(await q).map((r) => num(r, ['amount']));
}

/** Ödəniş əlavə edir; istəyə görə eyni məbləği xərc (və ya "lent" üçün gəlir) kimi də yazır. */
export async function addLoanPayment(
  loan: Loan,
  p: { amount: number; paid_at: string; note: string | null },
  recordAsTransaction: boolean,
) {
  let transaction_id: string | null = null;
  if (recordAsTransaction) {
    const isIncome = loan.kind === 'lent';
    const tx = await addTransaction({
      type: isIncome ? 'income' : 'expense',
      amount: p.amount,
      category: isIncome ? 'debt_return' : 'loan',
      note: `${loan.title}${p.note ? ' — ' + p.note : ''}`,
      date: p.paid_at,
    });
    transaction_id = tx.id;
  }
  check(await supabase.from('loan_payments').insert({ loan_id: loan.id, ...p, transaction_id }));
}

export async function deleteLoanPayment(id: string) {
  check(await supabase.from('loan_payments').delete().eq('id', id));
}

// ---------- AI analiz ----------
export async function analyzeExpenses(): Promise<AiAnalysis> {
  const { data, error } = await supabase.functions.invoke('analyze-expenses', { body: {} });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as any).context;
      if (ctx && typeof ctx.json === 'function') {
        const body = await ctx.json();
        if (body?.error) msg = body.error;
      }
    } catch {}
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data as AiAnalysis;
}
