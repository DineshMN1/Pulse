import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import {
  supabase,
  getCompletionsForDate,
  getUserHabits,
  getReflectionForDate,
  getStreak,
  HabitRecord,
  ReflectionRecord,
} from '@/lib/supabase';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface DayStats {
  date: string;
  completions: number;
  totalHabits: number;
  percentage: number;
}

interface HabitInsight {
  id: string;
  name: string;
  icon: string;
  completedDays: number;
  totalDays: number;
  percentage: number;
  streak: number;
}

interface ThoughtEntry {
  date: string;
  thoughts: string;
}

export default function InsightsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Stats
  const [currentStreak, setCurrentStreak] = useState(0);
  const [totalCompletions, setTotalCompletions] = useState(0);
  const [completionRate, setCompletionRate] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [habits, setHabits] = useState<HabitInsight[]>([]);

  // Calendar
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarData, setCalendarData] = useState<Record<string, DayStats>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedDayData, setSelectedDayData] = useState<{
    completions: string[];
    habits: HabitRecord[];
    reflection: ReflectionRecord | null;
    stats: DayStats | null;
  } | null>(null);
  const [showDayModal, setShowDayModal] = useState(false);
  const [recentThoughts, setRecentThoughts] = useState<ThoughtEntry[]>([]);

  // Load all insights data
  const loadInsights = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get habits
      const { data: habitsData } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!habitsData || habitsData.length === 0) {
        setHabits([]);
        setLoading(false);
        return;
      }

      // Get all completions
      const { data: allCompletions } = await supabase
        .from('completions')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_date', { ascending: false });

      // Calculate current streak
      const streak = await getStreak(user.id);
      setCurrentStreak(streak);

      // Total completions
      setTotalCompletions(allCompletions?.length || 0);

      // Calculate completion rate (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentCompletions = (allCompletions || []).filter(
        (c) => new Date(c.completed_date) >= thirtyDaysAgo
      );
      const possibleCompletions = habitsData.length * 30;
      const rate = possibleCompletions > 0
        ? Math.round((recentCompletions.length / possibleCompletions) * 100)
        : 0;
      setCompletionRate(rate);

      // Calculate best streak
      const uniqueDates = [...new Set((allCompletions || []).map((c) => c.completed_date))].sort();
      let maxStreak = 0;
      let tempStreak = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const prev = new Date(uniqueDates[i - 1]);
        const curr = new Date(uniqueDates[i]);
        const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else {
          maxStreak = Math.max(maxStreak, tempStreak);
          tempStreak = 1;
        }
      }
      maxStreak = Math.max(maxStreak, tempStreak);
      setBestStreak(maxStreak);

      // Calculate habit insights (last 7 days)
      const today = new Date();
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 6);

      const habitInsights: HabitInsight[] = habitsData.map((habit) => {
        const habitCompletions = (allCompletions || []).filter(
          (c) =>
            c.habit_id === habit.id &&
            new Date(c.completed_date) >= weekAgo &&
            new Date(c.completed_date) <= today
        );

        // Calculate streak for this habit
        let habitStreak = 0;
        for (let i = 0; i <= 30; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(today.getDate() - i);
          const dateStr = checkDate.toISOString().split('T')[0];
          const hasCompletion = (allCompletions || []).some(
            (c) => c.habit_id === habit.id && c.completed_date === dateStr
          );
          if (hasCompletion) {
            habitStreak++;
          } else if (i > 0) {
            break;
          }
        }

        return {
          id: habit.id,
          name: habit.name,
          icon: habit.icon,
          completedDays: habitCompletions.length,
          totalDays: 7,
          percentage: Math.round((habitCompletions.length / 7) * 100),
          streak: habitStreak,
        };
      });

      setHabits(habitInsights);

      // Load recent thoughts
      const { data: reflections } = await supabase
        .from('reflections')
        .select('date, thoughts')
        .eq('user_id', user.id)
        .not('thoughts', 'is', null)
        .order('date', { ascending: false })
        .limit(10);

      if (reflections) {
        setRecentThoughts(
          reflections
            .filter((r) => r.thoughts && r.thoughts.trim())
            .map((r) => ({ date: r.date, thoughts: r.thoughts! }))
        );
      }
    } catch (error) {
      console.error('Error loading insights:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Load calendar data for the month
  const loadCalendarData = useCallback(async () => {
    if (!user) return;

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const startDate = new Date(year, month, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

    try {
      const [habitsRes, completionsRes] = await Promise.all([
        supabase.from('habits').select('id').eq('user_id', user.id).eq('is_active', true),
        supabase
          .from('completions')
          .select('completed_date, habit_id')
          .eq('user_id', user.id)
          .gte('completed_date', startDate)
          .lte('completed_date', endDate),
      ]);

      const totalHabits = habitsRes.data?.length || 0;
      const completions = completionsRes.data || [];

      // Group by date
      const dateStats: Record<string, DayStats> = {};
      completions.forEach((c) => {
        if (!dateStats[c.completed_date]) {
          dateStats[c.completed_date] = {
            date: c.completed_date,
            completions: 0,
            totalHabits,
            percentage: 0,
          };
        }
        dateStats[c.completed_date].completions++;
      });

      // Calculate percentages
      Object.keys(dateStats).forEach((date) => {
        dateStats[date].percentage = totalHabits > 0
          ? Math.round((dateStats[date].completions / totalHabits) * 100)
          : 0;
      });

      setCalendarData(dateStats);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    }
  }, [user, currentMonth]);

  // Load day details
  const loadDayData = useCallback(async (date: string) => {
    if (!user) return;

    try {
      const [completions, habits, reflection] = await Promise.all([
        getCompletionsForDate(user.id, date),
        getUserHabits(user.id),
        getReflectionForDate(user.id, date),
      ]);

      setSelectedDayData({
        completions,
        habits,
        reflection,
        stats: calendarData[date] || null,
      });
      setShowDayModal(true);
    } catch (error) {
      console.error('Error loading day data:', error);
    }
  }, [user, calendarData]);

  useFocusEffect(
    useCallback(() => {
      loadInsights();
      loadCalendarData();
    }, [loadInsights, loadCalendarData])
  );

  useEffect(() => {
    loadCalendarData();
  }, [currentMonth, loadCalendarData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadInsights(), loadCalendarData()]);
    setRefreshing(false);
  }, [loadInsights, loadCalendarData]);

  // Calendar helpers
  const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date: Date) => {
    const day = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  const formatMonthYear = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const getActivityColor = (percentage: number) => {
    if (percentage === 0) return colors.border;
    if (percentage < 50) return Colors.primary + '40';
    if (percentage < 100) return Colors.primary + '80';
    return Colors.success;
  };

  const getIconName = (iconName: string): keyof typeof Feather.glyphMap => {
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
    return iconMap[iconName] || 'circle';
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDay = getFirstDayOfMonth(currentMonth);
    const days = [];
    const today = new Date().toISOString().split('T')[0];
    const totalHabits = habits.length || 1;

    // Empty cells
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarCell} />);
    }

    // Days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayData = calendarData[dateStr];
      const isToday = dateStr === today;
      const isFuture = new Date(dateStr) > new Date();
      const percentage = dayData?.percentage || 0;

      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.calendarCell,
            !isFuture && {
              backgroundColor: getActivityColor(percentage),
            },
            isToday && styles.calendarCellToday,
          ]}
          onPress={() => !isFuture && handleDayPress(day)}
          disabled={isFuture}
        >
          <Text
            style={[
              styles.calendarCellText,
              { color: isFuture ? colors.textSecondary : percentage >= 50 ? '#fff' : colors.text },
              isToday && { fontWeight: '700' },
            ]}
          >
            {day}
          </Text>
        </TouchableOpacity>
      );
    }

    return days;
  };

  const handleDayPress = (day: number) => {
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(dateStr);
    loadDayData(dateStr);
  };

  if (loading && habits.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Insights</Text>
        </View>
        <View style={styles.emptyState}>
          <Feather name="bar-chart-2" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (habits.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Insights</Text>
        </View>
        <View style={styles.emptyState}>
          <Feather name="bar-chart-2" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No data yet</Text>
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Overview Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="zap" size={18} color={Colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>{currentStreak}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Streak</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="trending-up" size={18} color={Colors.success} />
            <Text style={[styles.statValue, { color: colors.text }]}>{completionRate}%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>30 Days</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="award" size={18} color={Colors.warning} />
            <Text style={[styles.statValue, { color: colors.text }]}>{bestStreak}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Best</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="check-circle" size={18} color={Colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalCompletions}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Done</Text>
          </View>
        </View>

        {/* Calendar Heatmap */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={() => {
              const newMonth = new Date(currentMonth);
              newMonth.setMonth(newMonth.getMonth() - 1);
              setCurrentMonth(newMonth);
            }}>
              <Feather name="chevron-left" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.calendarTitle, { color: colors.text }]}>
              {formatMonthYear(currentMonth)}
            </Text>
            <TouchableOpacity onPress={() => {
              const newMonth = new Date(currentMonth);
              newMonth.setMonth(newMonth.getMonth() + 1);
              setCurrentMonth(newMonth);
            }}>
              <Feather name="chevron-right" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Week days */}
          <View style={styles.calendarWeekDays}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <Text key={i} style={[styles.calendarWeekDay, { color: colors.textSecondary }]}>{d}</Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.calendarGrid}>{renderCalendar()}</View>

          {/* Legend */}
          <View style={styles.legend}>
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Less</Text>
            <View style={[styles.legendBox, { backgroundColor: colors.border }]} />
            <View style={[styles.legendBox, { backgroundColor: Colors.primary + '40' }]} />
            <View style={[styles.legendBox, { backgroundColor: Colors.primary + '80' }]} />
            <View style={[styles.legendBox, { backgroundColor: Colors.success }]} />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>More</Text>
          </View>
        </View>

        {/* Recent Thoughts */}
        {recentThoughts.length > 0 && (
          <View style={styles.thoughtsSection}>
            <Text style={[styles.cardTitle, { color: colors.text, marginBottom: Layout.spacing.sm }]}>
              Recent Thoughts
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thoughtsScroll}
            >
              {recentThoughts.map((item, index) => {
                const date = new Date(item.date + 'T00:00:00');
                const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                const dayNum = date.getDate();
                return (
                  <TouchableOpacity
                    key={index}
                    style={[styles.thoughtCard, { backgroundColor: colors.card }]}
                    onPress={() => {
                      setSelectedDate(item.date);
                      loadDayData(item.date);
                    }}
                  >
                    <View style={styles.thoughtDate}>
                      <Text style={[styles.thoughtDay, { color: Colors.primary }]}>{dayName}</Text>
                      <Text style={[styles.thoughtNum, { color: colors.text }]}>{dayNum}</Text>
                    </View>
                    <Text
                      style={[styles.thoughtText, { color: colors.textSecondary }]}
                      numberOfLines={3}
                    >
                      {item.thoughts}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Habit Breakdown */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>This Week</Text>
          {habits.map((habit) => (
            <View key={habit.id} style={styles.habitRow}>
              <View style={styles.habitInfo}>
                <Feather name={getIconName(habit.icon)} size={18} color={Colors.primary} />
                <Text style={[styles.habitName, { color: colors.text }]}>{habit.name}</Text>
              </View>
              <View style={styles.habitStats}>
                <View style={styles.habitProgressBar}>
                  <View
                    style={[
                      styles.habitProgressFill,
                      {
                        width: `${habit.percentage}%`,
                        backgroundColor: habit.percentage >= 70 ? Colors.success : Colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.habitPercentage, { color: colors.textSecondary }]}>
                  {habit.completedDays}/7
                </Text>
              </View>
              {habit.streak > 0 && (
                <View style={styles.habitStreak}>
                  <Feather name="zap" size={12} color={Colors.warning} />
                  <Text style={[styles.habitStreakText, { color: Colors.warning }]}>{habit.streak}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Tips */}
        <View style={[styles.tipCard, { backgroundColor: Colors.primary + '15' }]}>
          <Feather name="info" size={20} color={Colors.primary} />
          <Text style={[styles.tipText, { color: colors.text }]}>
            {completionRate >= 80
              ? "You're doing great! Keep maintaining this consistency."
              : completionRate >= 50
              ? 'Good progress! Try to complete habits earlier in the day.'
              : 'Start small - focus on just 2-3 habits consistently.'}
          </Text>
        </View>
      </ScrollView>

      {/* Day Detail Modal */}
      <Modal
        visible={showDayModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDayModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {selectedDate
                    ? new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })
                    : ''}
                </Text>
                {selectedDayData?.stats && (
                  <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                    {selectedDayData.stats.completions}/{selectedDayData.stats.totalHabits} habits completed
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={() => setShowDayModal(false)} style={styles.modalClose}>
                <Feather name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Show thoughts first if exists */}
              {selectedDayData?.reflection?.thoughts && (
                <View style={[styles.reflectionCard, { backgroundColor: Colors.primary + '10', borderColor: Colors.primary + '30' }]}>
                  <View style={styles.reflectionHeader}>
                    <Feather name="edit-3" size={16} color={Colors.primary} />
                    <Text style={[styles.reflectionTitle, { color: colors.text }]}>Thoughts</Text>
                  </View>
                  <Text style={[styles.reflectionText, { color: colors.text }]}>
                    {selectedDayData.reflection.thoughts}
                  </Text>
                </View>
              )}

              {/* Habits section */}
              {selectedDayData?.habits && selectedDayData.habits.length > 0 && (
                <View style={styles.habitsSection}>
                  <Text style={[styles.habitsSectionTitle, { color: colors.textSecondary }]}>Habits</Text>
                  {selectedDayData.habits.map((habit) => {
                    const isCompleted = selectedDayData.completions.includes(habit.id);
                    return (
                      <View
                        key={habit.id}
                        style={[
                          styles.modalHabitItem,
                          {
                            backgroundColor: isCompleted ? Colors.success + '10' : colors.card,
                            borderColor: isCompleted ? Colors.success + '40' : colors.border,
                          },
                        ]}
                      >
                        <Feather
                          name={isCompleted ? 'check-circle' : 'circle'}
                          size={18}
                          color={isCompleted ? Colors.success : colors.textSecondary}
                        />
                        <Text style={[styles.modalHabitName, { color: colors.text }]}>{habit.name}</Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {selectedDayData?.completions.length === 0 && !selectedDayData?.reflection?.thoughts && (
                <View style={styles.noDataContainer}>
                  <Feather name="calendar" size={40} color={colors.textSecondary} />
                  <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
                    No activity on this day
                  </Text>
                </View>
              )}
            </ScrollView>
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
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.md,
  },
  statCard: {
    width: (SCREEN_WIDTH - Layout.spacing.lg * 2 - Layout.spacing.sm * 3) / 4,
    padding: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 10,
    textAlign: 'center',
  },
  // Card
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
  // Calendar
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.md,
  },
  calendarTitle: {
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
  calendarWeekDays: {
    flexDirection: 'row',
    marginBottom: Layout.spacing.xs,
  },
  calendarWeekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '500',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    margin: 1,
  },
  calendarCellToday: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  calendarCellText: {
    fontSize: 12,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Layout.spacing.md,
    paddingTop: Layout.spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  legendBox: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 10,
  },
  // Habits
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Layout.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  habitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    flex: 1,
  },
  habitName: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
  },
  habitStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
  },
  habitProgressBar: {
    width: 60,
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  habitProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  habitPercentage: {
    fontSize: 11,
    width: 28,
  },
  habitStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: Layout.spacing.sm,
  },
  habitStreakText: {
    fontSize: 11,
    fontWeight: '600',
  },
  // Tip
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Layout.spacing.sm,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
  },
  tipText: {
    flex: 1,
    fontSize: Layout.fontSize.sm,
    lineHeight: 20,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: Layout.borderRadius.xl,
    borderTopRightRadius: Layout.borderRadius.xl,
    maxHeight: '80%',
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: Layout.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  modalTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
  },
  modalSubtitle: {
    fontSize: Layout.fontSize.sm,
    marginTop: 2,
  },
  modalClose: {
    padding: Layout.spacing.xs,
  },
  modalBody: {
    flex: 1,
    padding: Layout.spacing.lg,
  },
  modalBodyContent: {
    paddingBottom: Layout.spacing.xl,
  },
  habitsSection: {
    marginTop: Layout.spacing.md,
  },
  habitsSectionTitle: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
    marginBottom: Layout.spacing.sm,
  },
  modalHabitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1,
    marginBottom: Layout.spacing.sm,
  },
  modalHabitName: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  reflectionCard: {
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1,
  },
  // Thoughts horizontal scroll
  thoughtsSection: {
    marginBottom: Layout.spacing.md,
  },
  thoughtsScroll: {
    paddingRight: Layout.spacing.lg,
  },
  thoughtCard: {
    width: 160,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    marginRight: Layout.spacing.sm,
  },
  thoughtDate: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: Layout.spacing.xs,
  },
  thoughtDay: {
    fontSize: 11,
    fontWeight: '600',
  },
  thoughtNum: {
    fontSize: 14,
    fontWeight: '700',
  },
  thoughtText: {
    fontSize: 12,
    lineHeight: 16,
  },
  reflectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.sm,
    marginBottom: Layout.spacing.sm,
  },
  reflectionTitle: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '600',
  },
  reflectionText: {
    fontSize: Layout.fontSize.md,
    lineHeight: 22,
  },
  noDataContainer: {
    alignItems: 'center',
    padding: Layout.spacing.xl,
    gap: Layout.spacing.md,
  },
  noDataText: {
    fontSize: Layout.fontSize.md,
  },
});
