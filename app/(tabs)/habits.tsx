import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import { PRESET_HABITS } from '@/constants/Habits';
import {
  getUserHabits,
  createHabitRecord,
  deleteHabitRecord,
  toggleHabitCompletion,
  getCompletionsForDate,
  getStreak,
  getWeeklyProgress,
  HabitRecord,
} from '@/lib/supabase';

const ICON_OPTIONS = [
  { name: 'activity', label: 'Activity' },
  { name: 'droplet', label: 'Water' },
  { name: 'book-open', label: 'Book' },
  { name: 'wind', label: 'Meditate' },
  { name: 'moon', label: 'Sleep' },
  { name: 'x-circle', label: 'Avoid' },
  { name: 'navigation', label: 'Walk' },
  { name: 'edit-3', label: 'Write' },
  { name: 'code', label: 'Code' },
  { name: 'heart', label: 'Health' },
  { name: 'music', label: 'Music' },
  { name: 'coffee', label: 'Coffee' },
];

export default function HabitsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { user } = useAuth();

  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('activity');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [streak, setStreak] = useState(0);
  const [progress, setProgress] = useState(0);

  const today = new Date().toISOString().split('T')[0];

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const [habitsData, completions, streakCount, weeklyProgress] = await Promise.all([
        getUserHabits(user.id),
        getCompletionsForDate(user.id, today),
        getStreak(user.id),
        getWeeklyProgress(user.id),
      ]);

      setHabits(habitsData);
      setCompletedIds(completions);
      setStreak(streakCount);
      setProgress(weeklyProgress);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  }, [user, today]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleHabit = async (habitId: string) => {
    if (!user) return;

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const isCompleted = await toggleHabitCompletion(user.id, habitId, today);
      if (isCompleted) {
        setCompletedIds([...completedIds, habitId]);
      } else {
        setCompletedIds(completedIds.filter((id) => id !== habitId));
      }
      // Refresh stats
      const [newStreak, newProgress] = await Promise.all([
        getStreak(user.id),
        getWeeklyProgress(user.id),
      ]);
      setStreak(newStreak);
      setProgress(newProgress);
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const handleAddHabit = async () => {
    if (!user || !newHabitName.trim()) {
      Alert.alert('Error', 'Please enter a habit name');
      return;
    }

    try {
      await createHabitRecord(user.id, newHabitName.trim(), selectedIcon, reminderTime);
      await loadData();
      setShowAddModal(false);
      setNewHabitName('');
      setSelectedIcon('activity');
      setReminderTime('09:00');
      Alert.alert('Success', 'Habit added successfully!');
    } catch (error) {
      console.error('Error adding habit:', error);
      Alert.alert('Error', 'Failed to add habit');
    }
  };

  const handleDeleteHabit = async (habitId: string, habitName: string) => {
    Alert.alert(
      'Delete Habit',
      `Are you sure you want to delete "${habitName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteHabitRecord(habitId);
              await loadData();
            } catch (error) {
              console.error('Error deleting habit:', error);
            }
          },
        },
      ]
    );
  };

  const getIconComponent = (iconName: string, isCompleted: boolean) => {
    const iconMap: Record<string, keyof typeof Feather.glyphMap> = {
      'dumbbell': 'activity',
      'droplet': 'droplet',
      'activity': 'activity',
      'book-open': 'book-open',
      'wind': 'wind',
      'moon': 'moon',
      'x-circle': 'x-circle',
      'footprints': 'navigation',
      'edit-3': 'edit-3',
      'code': 'code',
      'heart': 'heart',
      'music': 'music',
      'coffee': 'coffee',
      'navigation': 'navigation',
    };

    return (
      <Feather
        name={iconMap[iconName] || 'circle'}
        size={20}
        color={isCompleted ? Colors.success : colors.textSecondary}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Habits</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: Colors.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.card }]}>
          <Feather name="zap" size={18} color={Colors.warning} />
          <Text style={[styles.statValue, { color: colors.text }]}>{streak}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Streak</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card }]}>
          <Feather name="trending-up" size={18} color={Colors.success} />
          <Text style={[styles.statValue, { color: colors.text }]}>{progress}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Weekly</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card }]}>
          <Feather name="check-circle" size={18} color={Colors.primary} />
          <Text style={[styles.statValue, { color: colors.text }]}>
            {completedIds.length}/{habits.length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Today</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {habits.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Feather name="target" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No habits yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Tap the + button to add your first habit
            </Text>
          </View>
        ) : (
          habits.map((habit) => {
            const isCompleted = completedIds.includes(habit.id);
            return (
              <TouchableOpacity
                key={habit.id}
                style={[
                  styles.habitCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: isCompleted ? Colors.success : colors.border,
                  },
                ]}
                onPress={() => handleToggleHabit(habit.id)}
                onLongPress={() => handleDeleteHabit(habit.id, habit.name)}
                activeOpacity={0.8}
              >
                <View style={styles.habitLeft}>
                  <View
                    style={[
                      styles.habitCheck,
                      {
                        backgroundColor: isCompleted ? Colors.success : 'transparent',
                        borderColor: isCompleted ? Colors.success : colors.border,
                      },
                    ]}
                  >
                    {isCompleted && <Feather name="check" size={14} color="#fff" />}
                  </View>
                  <View style={styles.habitInfo}>
                    <Text
                      style={[
                        styles.habitName,
                        {
                          color: colors.text,
                          textDecorationLine: isCompleted ? 'line-through' : 'none',
                          opacity: isCompleted ? 0.6 : 1,
                        },
                      ]}
                    >
                      {habit.name}
                    </Text>
                    <Text style={[styles.habitTime, { color: colors.textSecondary }]}>
                      {habit.reminder_time}
                    </Text>
                  </View>
                </View>
                {getIconComponent(habit.icon, isCompleted)}
              </TouchableOpacity>
            );
          })
        )}

        {/* Preset Habits Suggestion */}
        {habits.length < 5 && (
          <View style={styles.suggestSection}>
            <Text style={[styles.suggestTitle, { color: colors.text }]}>
              Suggested Habits
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {PRESET_HABITS.filter(
                (preset) => !habits.find((h) => h.name === preset.name)
              )
                .slice(0, 5)
                .map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.suggestCard, { backgroundColor: colors.card }]}
                    onPress={async () => {
                      if (!user) return;
                      try {
                        await createHabitRecord(
                          user.id,
                          preset.name,
                          preset.icon,
                          preset.defaultTime
                        );
                        await loadData();
                      } catch (error) {
                        console.error('Error adding preset habit:', error);
                      }
                    }}
                  >
                    <Feather
                      name={
                        ({
                          dumbbell: 'activity',
                          droplet: 'droplet',
                          activity: 'activity',
                          'book-open': 'book-open',
                          wind: 'wind',
                          moon: 'moon',
                          'x-circle': 'x-circle',
                          footprints: 'navigation',
                          'edit-3': 'edit-3',
                          code: 'code',
                        }[preset.icon] as keyof typeof Feather.glyphMap) || 'circle'
                      }
                      size={20}
                      color={Colors.primary}
                    />
                    <Text style={[styles.suggestName, { color: colors.text }]}>
                      {preset.name}
                    </Text>
                    <Feather name="plus" size={16} color={Colors.primary} />
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Add Habit Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Add New Habit
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Feather name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Habit Name
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="e.g., Morning Walk"
                  placeholderTextColor={colors.textSecondary}
                  value={newHabitName}
                  onChangeText={setNewHabitName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Icon
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.iconScroll}
                >
                  {ICON_OPTIONS.map((icon) => (
                    <TouchableOpacity
                      key={icon.name}
                      style={[
                        styles.iconOption,
                        {
                          backgroundColor:
                            selectedIcon === icon.name
                              ? Colors.primary + '20'
                              : colors.card,
                          borderColor:
                            selectedIcon === icon.name
                              ? Colors.primary
                              : colors.border,
                        },
                      ]}
                      onPress={() => setSelectedIcon(icon.name)}
                    >
                      <Feather
                        name={icon.name as keyof typeof Feather.glyphMap}
                        size={20}
                        color={
                          selectedIcon === icon.name
                            ? Colors.primary
                            : colors.textSecondary
                        }
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Reminder Time
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  placeholder="09:00"
                  placeholderTextColor={colors.textSecondary}
                  value={reminderTime}
                  onChangeText={setReminderTime}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.addHabitButton, { backgroundColor: Colors.primary }]}
              onPress={handleAddHabit}
            >
              <Text style={styles.addHabitButtonText}>Add Habit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Layout.spacing.lg,
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  statCard: {
    flex: 1,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Layout.spacing.lg,
    paddingTop: 0,
    paddingBottom: Layout.spacing.xxl,
  },
  emptyCard: {
    padding: Layout.spacing.xxl,
    borderRadius: Layout.borderRadius.lg,
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: Layout.fontSize.sm,
    textAlign: 'center',
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1,
    marginBottom: Layout.spacing.sm,
  },
  habitLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
    flex: 1,
  },
  habitCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  habitTime: {
    fontSize: Layout.fontSize.xs,
    marginTop: 2,
  },
  suggestSection: {
    marginTop: Layout.spacing.xl,
  },
  suggestTitle: {
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
    marginBottom: Layout.spacing.md,
  },
  suggestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    marginRight: Layout.spacing.sm,
  },
  suggestName: {
    fontSize: Layout.fontSize.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: Layout.borderRadius.xl,
    borderTopRightRadius: Layout.borderRadius.xl,
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.lg,
  },
  modalTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
  },
  modalBody: {
    gap: Layout.spacing.lg,
  },
  inputGroup: {
    gap: Layout.spacing.xs,
  },
  inputLabel: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
    marginLeft: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    fontSize: Layout.fontSize.md,
    height: 52,
  },
  iconScroll: {
    flexDirection: 'row',
  },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.sm,
    borderWidth: 1.5,
  },
  addHabitButton: {
    height: 52,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Layout.spacing.lg,
  },
  addHabitButtonText: {
    color: '#fff',
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
});
