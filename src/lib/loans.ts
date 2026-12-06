import type { Loan, LoanKind, LoanPayment } from './types';
import { toISODate } from './format';

export const LOAN_KIND_LABEL: Record<LoanKind, string> = {
  bank: 'Bank krediti',
  borrowed: 'Borc aldım',
  lent: 'Borc verdim',
};

/** Annuitet düsturu: A = P · r / (1 − (1 + r)^−n), r = aylıq faiz */
export function annuityPayment(principal: number, annualRatePct: number, months: number): number {
  if (!months || months <= 0) return principal;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export function monthlyPaymentOf(loan: Loan): number | null {
  if (loan.monthly_payment && loan.monthly_payment > 0) return Number(loan.monthly_payment);
  if (loan.term_months) return annuityPayment(Number(loan.principal), Number(loan.annual_rate), loan.term_months);
  return null;
}

export function totalToPay(loan: Loan): number {
  const m = monthlyPaymentOf(loan);
  if (m && loan.term_months) return m * loan.term_months;
  return Number(loan.principal);
}

function addMonthsClamped(startISO: string, months: number, day: number | null): Date {
  const start = new Date(startISO + 'T00:00:00');
  const target = new Date(start.getFullYear(), start.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day ?? start.getDate(), lastDay));
  return target;
}

export interface LoanStatus {
  monthly: number | null;
  total: number;
  paid: number;
  remaining: number;
  progress: number; // 0..1
  paymentsCount: number;
  nextDue: string | null; // YYYY-MM-DD
  daysUntilDue: number | null;
  overdue: boolean;
}

export function loanStatus(loan: Loan, payments: LoanPayment[]): LoanStatus {
  const monthly = monthlyPaymentOf(loan);
  const total = totalToPay(loan);
  const paid = payments.reduce((s, p) => s + Number(p.amount), 0);
  const remaining = Math.max(0, total - paid);
  const progress = total > 0 ? Math.min(1, paid / total) : 0;

  let nextDue: string | null = null;
  let daysUntilDue: number | null = null;
  if (loan.status === 'active' && remaining > 0.009 && (loan.term_months || loan.payment_day)) {
    // Ödənilmiş "tam aylıq ödəniş" sayı əsasında növbəti tarix
    const covered = monthly && monthly > 0 ? Math.floor((paid + 0.01) / monthly) : payments.length;
    const due = addMonthsClamped(loan.start_date, covered + 1, loan.payment_day);
    nextDue = toISODate(due);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    daysUntilDue = Math.round((due.getTime() - today.getTime()) / 86400000);
  }

  return {
    monthly,
    total,
    paid,
    remaining,
    progress,
    paymentsCount: payments.length,
    nextDue,
    daysUntilDue,
    overdue: daysUntilDue !== null && daysUntilDue < 0,
  };
}
