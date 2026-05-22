import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { Transaction } from '../types';
import { storage } from '../utils/storage';
import {
  getCurrentMonth,
  filterTransactionsByMonth,
  calculateTotal,
  groupByCategory,
  formatCurrency,
  getMonthName,
} from '../utils/helpers';

const screenWidth = Dimensions.get('window').width;

export default function StatsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentMonth] = useState(getCurrentMonth());

  const loadData = async () => {
    const txs = await storage.getTransactions();
    setTransactions(txs);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const monthTransactions = filterTransactionsByMonth(transactions, currentMonth);
  const expenses = monthTransactions.filter((t) => t.type === 'expense');
  const expensesByCategory = groupByCategory(expenses);

  // Prepare data for the last 6 months
  const getLastMonths = (count: number) => {
    const months = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.push(monthStr);
    }
    return months;
  };

  const last6Months = getLastMonths(6);
  const monthlyExpenses = last6Months.map((month) => {
    const monthTxs = filterTransactionsByMonth(transactions, month);
    return calculateTotal(monthTxs, 'expense');
  });

  const monthLabels = last6Months.map((month) => {
    const [, m] = month.split('-');
    return ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][
      parseInt(m) - 1
    ];
  });

  // Pie chart data for categories
  const categoryColors = [
    '#ef4444',
    '#f97316',
    '#f59e0b',
    '#84cc16',
    '#10b981',
    '#14b8a6',
    '#06b6d4',
    '#3b82f6',
    '#6366f1',
    '#a855f7',
  ];

  const pieData = Object.entries(expensesByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([category, amount], index) => ({
      name: category,
      amount,
      color: categoryColors[index % categoryColors.length],
      legendFontColor: '#64748b',
      legendFontSize: 12,
    }));

  const totalExpense = calculateTotal(monthTransactions, 'expense');

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Estatísticas</Text>
        <Text style={styles.headerSubtitle}>{getMonthName(currentMonth)}</Text>
      </View>

      <View style={styles.content}>
        {monthlyExpenses.some((v) => v > 0) ? (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Gastos dos últimos 6 meses</Text>
            <LineChart
              data={{
                labels: monthLabels,
                datasets: [
                  {
                    data: monthlyExpenses,
                  },
                ],
              }}
              width={screenWidth - 64}
              height={220}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: '4',
                  strokeWidth: '2',
                  stroke: '#6366f1',
                },
              }}
              bezier
              style={styles.chart}
            />
          </View>
        ) : null}

        {pieData.length > 0 ? (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Gastos por categoria</Text>
            <Text style={styles.chartSubtitle}>
              Total: {formatCurrency(totalExpense)}
            </Text>
            <PieChart
              data={pieData}
              width={screenWidth - 64}
              height={200}
              chartConfig={{
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="0"
              absolute
            />
            <View style={styles.categoryList}>
              {pieData.map((item, index) => (
                <View key={index} style={styles.categoryItem}>
                  <View style={styles.categoryItemLeft}>
                    <View
                      style={[styles.categoryDot, { backgroundColor: item.color }]}
                    />
                    <Text style={styles.categoryName}>{item.name}</Text>
                  </View>
                  <Text style={styles.categoryAmount}>
                    {formatCurrency(item.amount)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Sem dados ainda</Text>
            <Text style={styles.emptyHint}>
              Adicione lançamentos para ver seus gráficos
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#6366f1',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#c7d2fe',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  content: {
    padding: 20,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  chartSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  categoryList: {
    marginTop: 16,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  categoryItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    color: '#1e293b',
    flex: 1,
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  emptyHint: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
});
