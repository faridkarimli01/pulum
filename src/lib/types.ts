export type TxType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string | null;
  date: string; // YYYY-MM-DD
  created_at?: string;
}

export interface Budget {
  id: string;
  month: string; // YYYY-MM
  category: string;
  limit_amount: number;
}

export type LoanKind = 'bank' | 'borrowed' | 'lent';

export interface Loan {
  id: string;
  kind: LoanKind;
  title: string;
  counterparty: string | null;
  principal: number;
  annual_rate: number;
  term_months: number | null;
  monthly_payment: number | null;
  start_date: string;
  payment_day: number | null;
  status: 'active' | 'closed';
  created_at?: string;
}

export interface LoanPayment {
  id: string;
  loan_id: string;
  amount: number;
  paid_at: string;
  note: string | null;
  transaction_id: string | null;
}

export interface AiAnalysis {
  summary: string;
  health_score: number;
  observations: string[];
  tips: string[];
}
