import { Transaction } from '../types';

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatDate = (date: string): string => {
  const d = new Date(date);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

export const getCurrentMonth = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const getMonthName = (monthStr: string): string => {
  const [year, month] = monthStr.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};

export const filterTransactionsByMonth = (
  transactions: Transaction[],
  month: string
): Transaction[] => {
  return transactions.filter((t) => t.date.startsWith(month));
};

export const calculateTotal = (
  transactions: Transaction[],
  type: 'income' | 'expense'
): number => {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + t.amount, 0);
};

export const groupByCategory = (
  transactions: Transaction[]
): Record<string, number> => {
  const groups: Record<string, number> = {};
  transactions.forEach((t) => {
    groups[t.category] = (groups[t.category] || 0) + t.amount;
  });
  return groups;
};
