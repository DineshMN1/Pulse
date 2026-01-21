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
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import { GREETINGS, DAILY_QUOTES, NOTIFICATION_ALERT } from '@/constants/Habits';
import {
  getUserHabits,
  getCompletionsForDate,
  toggleHabitCompletion,
  getStreak,
  getWeeklyProgress,
  saveReflectionRecord,
  HabitRecord,
} from '@/lib/supabase';

export default function HomeScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const router = useRouter();
  const { user, profile } = useAuth();

  const [habits, setHabits] = useState<HabitRecord[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [progress, setProgress] = useState(0);
  const [quote, setQuote] = useState('');
  const [journalText, setJournalText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showNotificationAlert, setShowNotificationAlert] = useState(true);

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

      // Random quote
      setQuote(DAILY_QUOTES[Math.floor(Math.random() * DAILY_QUOTES.length)]);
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
      // Refresh streak
      const newStreak = await getStreak(user.id);
      setStreak(newStreak);
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const handleSaveJournal = async () => {
    if (!user || !journalText.trim()) return;

    try {
      await saveReflectionRecord(user.id, today, undefined, journalText.trim());
      setJournalText('');
      Alert.alert('Saved', 'Your thoughts have been saved');
    } catch (error) {
      console.error('Error saving reflection:', error);
    }
  };

  const getGreeting = () => {
    const gender = profile?.gender || 'other';
    const greetings = GREETINGS[gender] || GREETINGS.other;
    const greeting = greetings[Math.floor(Math.random() * greetings.length)];
    const name = profile?.name?.split(' ')[0] || 'there';
    return `Hi ${name}`;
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Notification Alert Bar */}
      {showNotificationAlert && !profile?.notification_enabled && (
        <TouchableOpacity
          style={[styles.alertBar, { backgroundColor: Colors.warning + '20' }]}
          onPress={() => {
            // Handle notification permission request
            setShowNotificationAlert(false);
          }}
        >
          <Feather name="bell" size={16} color={Colors.warning} />
          <Text style={[styles.alertText, { color: colors.text }]}>
            {NOTIFICATION_ALERT.message}
          </Text>
          <TouchableOpacity onPress={() => setShowNotificationAlert(false)}>
            <Feather name="x" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.profileSection}
            onPress={() => router.push('/profile')}
          >
            <View style={[styles.avatar, { backgroundColor: Colors.primary + '20' }]}>
              <Text style={styles.avatarText}>
                {profile?.name?.[0]?.toUpperCase() || 'U'}
              </Text>
            </View>
            <Text style={[styles.greeting, { color: colors.text }]}>
              {getGreeting()}
            </Text>
          </TouchableOpacity>

          <View style={[styles.streakBadge, { backgroundColor: colors.card }]}>
            <Feather name="zap" size={16} color={Colors.warning} />
            <Text style={[styles.streakCount, { color: colors.text }]}>{streak}</Text>
          </View>
        </View>

        {/* Progress Card */}
        <TouchableOpacity
          style={[styles.progressCard, { backgroundColor: Colors.primary }]}
          onPress={() => router.push('/insights')}
          activeOpacity={0.9}
        >
          <Text style={styles.progressLabel}>Your Improvement</Text>
          <Text style={styles.progressValue}>{progress}%</Text>
          <Text style={styles.progressHint}>Tap to view details</Text>
        </TouchableOpacity>

        {/* Habits Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Today's Habits
          </Text>
          {habits.length === 0 ? (
            <TouchableOpacity
              style={[styles.emptyCard, { backgroundColor: colors.card }]}
              onPress={() => router.push('/select-habits')}
            >
              <Feather name="plus" size={24} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Add your first habit
              </Text>
            </TouchableOpacity>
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
                  </View>
                  {getIconComponent(habit.icon, isCompleted)}
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Quote Section */}
        <View style={[styles.quoteCard, { backgroundColor: colors.card }]}>
          <Feather name="bookmark" size={18} color={Colors.primary} />
          <Text style={[styles.quoteText, { color: colors.text }]}>{quote}</Text>
        </View>

        {/* Journal Input */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Any thoughts, happy moments to save
          </Text>
          <View style={[styles.journalCard, { backgroundColor: colors.card }]}>
            <TextInput
              style={[styles.journalInput, { color: colors.text }]}
              placeholder="Write something..."
              placeholderTextColor={colors.textSecondary}
              value={journalText}
              onChangeText={setJournalText}
              multiline
              numberOfLines={3}
            />
            {journalText.trim() && (
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: Colors.primary }]}
                onPress={handleSaveJournal}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  alertBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Layout.spacing.md,
    gap: Layout.spacing.sm,
  },
  alertText: {
    flex: 1,
    fontSize: Layout.fontSize.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.lg,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '600',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.full,
  },
  streakCount: {
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
  progressCard: {
    padding: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    marginBottom: Layout.spacing.lg,
  },
  progressLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: Layout.fontSize.sm,
    marginBottom: 4,
  },
  progressValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '700',
  },
  progressHint: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: Layout.fontSize.xs,
    marginTop: 4,
  },
  section: {
    marginBottom: Layout.spacing.lg,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
    marginBottom: Layout.spacing.md,
  },
  emptyCard: {
    padding: Layout.spacing.xl,
    borderRadius: Layout.borderRadius.lg,
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  emptyText: {
    fontSize: Layout.fontSize.sm,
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
  },
  habitCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  quoteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Layout.spacing.md,
    padding: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    marginBottom: Layout.spacing.lg,
  },
  quoteText: {
    flex: 1,
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  journalCard: {
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
  },
  journalInput: {
    fontSize: Layout.fontSize.md,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.md,
    marginTop: Layout.spacing.sm,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: Layout.fontSize.sm,
    fontWeight: '600',
  },
});
