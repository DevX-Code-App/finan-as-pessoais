import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Transaction } from '../types';
import { storage } from '../utils/storage';
import {
  formatCurrency,
  formatDate,
  getCurrentMonth,
  filterTransactionsByMonth,
  calculateTotal,
} from '../utils/helpers';

export default function HomeScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthTransactions, setMonthTransactions] = useState<Transaction[]>([]);
  const [currentMonth, setCurrentMonth] = useState(getCurrentMonth());
  const [monthlyGoal, setMonthlyGoal] = useState<number>(0);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalInput, setGoalInput] = useState('');

  const loadData = async () => {
    const txs = await storage.getTransactions();
    const goals = await storage.getGoals();
    
    setTransactions(txs);
    const filtered = filterTransactionsByMonth(txs, currentMonth);
    setMonthTransactions(filtered);

    const currentGoal = goals.find((g) => g.month === currentMonth);
    if (currentGoal) {
      setMonthlyGoal(currentGoal.goal);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [currentMonth])
  );

  const totalIncome = calculateTotal(monthTransactions, 'income');
  const totalExpense = calculateTotal(monthTransactions, 'expense');
  const balance = totalIncome - totalExpense;
  const goalProgress = monthlyGoal > 0 ? (totalExpense / monthlyGoal) * 100 : 0;

  const saveGoal = async () => {
    const value = parseFloat(goalInput.replace(',', '.'));
    if (isNaN(value) || value <= 0) {
      Alert.alert('Erro', 'Digite um valor válido');
      return;
    }

    const goals = await storage.getGoals();
    const existingIndex = goals.findIndex((g) => g.month === currentMonth);

    if (existingIndex >= 0) {
      goals[existingIndex].goal = value;
    } else {
      goals.push({ month: currentMonth, goal: value });
    }

    await storage.saveGoals(goals);
    setMonthlyGoal(value);
    setShowGoalModal(false);
    setGoalInput('');
  };

  const deleteTransaction = async (id: string) => {
    Alert.alert('Confirmar', 'Excluir este lançamento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const updated = transactions.filter((t) => t.id !== id);
          await storage.saveTransactions(updated);
          loadData();
        },
      },
    ]);
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      style={styles.transactionCard}
      onLongPress={() => deleteTransaction(item.id)}
    >
      <View style={styles.transactionLeft}>
        <Text style={styles.transactionCategory}>{item.category}</Text>
        {item.description ? (
          <Text style={styles.transactionDescription}>{item.description}</Text>
        ) : null}
      </View>
      <View style={styles.transactionRight}>
        <Text
          style={[
            styles.transactionAmount,
            item.type === 'income' ? styles.incomeColor : styles.expenseColor,
          ]}
        >
          {item.type === 'income' ? '+' : '-'}
          {formatCurrency(item.amount)}
        </Text>
        <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Finanças</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Receitas</Text>
            <Text style={[styles.summaryValue, styles.incomeColor]}>
              {formatCurrency(totalIncome)}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Despesas</Text>
            <Text style={[styles.summaryValue, styles.expenseColor]}>
              {formatCurrency(totalExpense)}
            </Text>
          </View>
        </View>
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Saldo do mês</Text>
          <Text
            style={[
              styles.balanceValue,
              balance >= 0 ? styles.incomeColor : styles.expenseColor,
            ]}
          >
            {formatCurrency(balance)}
          </Text>
        </View>
      </View>

      <View style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Meta mensal de gastos</Text>
          <TouchableOpacity onPress={() => setShowGoalModal(true)}>
            <Text style={styles.goalEdit}>Definir</Text>
          </TouchableOpacity>
        </View>
        {monthlyGoal > 0 ? (
          <>
            <Text style={styles.goalAmount}>{formatCurrency(monthlyGoal)}</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(goalProgress, 100)}%`,
                    backgroundColor: goalProgress > 100 ? '#ef4444' : '#22c55e',
                  },
                ]}
              />
            </View>
            <Text style={styles.goalProgress}>
              {goalProgress.toFixed(0)}% da meta
              {goalProgress > 100 ? ' (excedido!)' : ''}
            </Text>
          </>
        ) : (
          <Text style={styles.goalEmpty}>Nenhuma meta definida</Text>
        )}
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Lançamentos do mês</Text>
      </View>

      {monthTransactions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Nenhum lançamento ainda</Text>
          <Text style={styles.emptyHint}>Toque no + para adicionar</Text>
        </View>
      ) : (
        <FlatList
          data={monthTransactions}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
        />
      )}

      <Modal visible={showGoalModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Definir meta mensal</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ex: 3000"
              keyboardType="numeric"
              value={goalInput}
              onChangeText={setGoalInput}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowGoalModal(false);
                  setGoalInput('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveGoal}
              >
                <Text style={styles.saveButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  summaryCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryItem: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '600',
  },
  balanceContainer: {
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  incomeColor: {
    color: '#22c55e',
  },
  expenseColor: {
    color: '#ef4444',
  },
  goalCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  goalEdit: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '600',
  },
  goalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalProgress: {
    fontSize: 14,
    color: '#64748b',
  },
  goalEmpty: {
    fontSize: 14,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  transactionCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  transactionLeft: {
    flex: 1,
  },
  transactionCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 12,
    color: '#94a3b8',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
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
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f1f5f9',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  saveButton: {
    backgroundColor: '#6366f1',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
