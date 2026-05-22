export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  type: 'income' | 'expense';
}

export interface MonthlyGoal {
  month: string; // YYYY-MM
  goal: number;
}

export const CATEGORIES = {
  expense: [
    '🍔 Alimentação',
    '🚗 Transporte',
    '🏠 Moradia',
    '💡 Contas',
    '🎮 Lazer',
    '🛒 Compras',
    '💊 Saúde',
    '📚 Educação',
    '👕 Vestuário',
    '📱 Outros',
  ],
  income: [
    '💰 Salário',
    '💼 Freelance',
    '🎁 Extra',
    '📊 Investimentos',
  ],
};
