import React, { useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useStats, HabitStats } from '@/hooks/useStats';
import { ProgressBar } from '@/components/ProgressBar';

export default function InsightsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { weeklyStats, loading, refreshStats } = useStats();
  const [refreshing, setRefreshing] = React.useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshStats();
    }, [refreshStats])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshStats();
    setRefreshing(false);
  }, [refreshStats]);

  const getDayLabels = () => {
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return days;
  };

  const getIconComponent = (iconName: string) => {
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
        size={16}
        color={Colors.primary}
      />
    );
  };

  if (!weeklyStats || weeklyStats.habits.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Insights</Text>
        </View>
        <View style={styles.emptyState}>
          <Feather name="bar-chart-2" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No data yet
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Complete some habits to see your insights
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Insights</Text>
      </View>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Weekly Overview Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            This Week
          </Text>
          <View style={styles.weeklyStats}>
            <ProgressBar
              progress={(weeklyStats.daysCompleted / weeklyStats.totalDays) * 100}
              showPercentage={false}
              height={12}
            />
            <Text style={[styles.weeklyText, { color: colors.textSecondary }]}>
              {weeklyStats.daysCompleted}/{weeklyStats.totalDays} perfect days
            </Text>
          </View>
        </View>

        {/* Habit Stats */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Habits
          </Text>
          {weeklyStats.habits.map((habit: HabitStats) => (
            <View key={habit.habitId} style={styles.habitStat}>
              <View style={styles.habitHeader}>
                <View style={styles.habitNameRow}>
                  {getIconComponent(habit.habitIcon)}
                  <Text style={[styles.habitName, { color: colors.text }]}>
                    {habit.habitName}
                  </Text>
                </View>
                <Text style={[styles.habitDays, { color: colors.textSecondary }]}>
                  {habit.completedDays}/{habit.totalDays} days
                </Text>
              </View>
              <ProgressBar
                progress={habit.percentage}
                showPercentage={true}
                height={8}
              />
              {habit.currentStreak > 0 && (
                <View style={styles.streakRow}>
                  <Feather name="zap" size={14} color={Colors.warning} />
                  <Text style={[styles.streakText, { color: Colors.primary }]}>
                    {habit.currentStreak} day streak
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Mood Trends */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Mood Trends
          </Text>
          <View style={styles.moodContainer}>
            {weeklyStats.moods.map((mood, index) => (
              <View key={index} style={styles.moodDay}>
                <View
                  style={[
                    styles.moodDot,
                    {
                      backgroundColor: mood
                        ? getMoodColor(mood)
                        : colors.border,
                    },
                  ]}
                />
                <Text style={[styles.dayLabel, { color: colors.textSecondary }]}>
                  {getDayLabels()[index]}
                </Text>
              </View>
            ))}
          </View>
          {weeklyStats.moods.every((m) => !m) && (
            <Text style={[styles.moodHint, { color: colors.textSecondary }]}>
              Add reflections to track your mood
            </Text>
          )}
        </View>

        {/* Insights Card */}
        <View style={[styles.card, { backgroundColor: Colors.primary + '10' }]}>
          <Feather name="zap" size={24} color={Colors.primary} />
          <Text style={[styles.insightText, { color: colors.text }]}>
            {getInsightMessage(weeklyStats)}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getMoodColor(mood: string): string {
  const moodColors: Record<string, string> = {
    great: Colors.success,
    good: Colors.primary,
    okay: Colors.warning,
    bad: Colors.error,
    terrible: '#8B0000',
  };
  return moodColors[mood.toLowerCase()] || Colors.primary;
}

function getInsightMessage(stats: any): string {
  const avgPercentage =
    stats.habits.reduce((sum: number, h: any) => sum + h.percentage, 0) /
    stats.habits.length;

  if (avgPercentage >= 90) {
    return 'Amazing week! You\'re crushing it. Keep up the momentum.';
  } else if (avgPercentage >= 70) {
    return 'Great progress this week. You\'re building strong habits.';
  } else if (avgPercentage >= 50) {
    return 'Good effort. Try completing habits earlier in the day.';
  } else {
    return 'Every step counts. Focus on just one habit today.';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Layout.spacing.lg,
    paddingTop: 0,
    paddingBottom: Layout.spacing.xxl,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Layout.spacing.md,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: Layout.fontSize.md,
    textAlign: 'center',
  },
  card: {
    padding: Layout.spacing.lg,
    borderRadius: Layout.borderRadius.lg,
    marginBottom: Layout.spacing.md,
  },
  cardTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
    marginBottom: Layout.spacing.md,
  },
  weeklyStats: {
    gap: Layout.spacing.sm,
  },
  weeklyText: {
    fontSize: Layout.fontSize.sm,
    marginTop: Layout.spacing.xs,
  },
  habitStat: {
    marginBottom: Layout.spacing.lg,
  },
  habitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.sm,
  },
  habitNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  habitName: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  habitDays: {
    fontSize: Layout.fontSize.sm,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Layout.spacing.xs,
  },
  streakText: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
  },
  moodContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.spacing.sm,
  },
  moodDay: {
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  moodDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  dayLabel: {
    fontSize: Layout.fontSize.xs,
  },
  moodHint: {
    fontSize: Layout.fontSize.sm,
    textAlign: 'center',
    marginTop: Layout.spacing.md,
  },
  insightText: {
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    marginTop: Layout.spacing.sm,
  },
});
