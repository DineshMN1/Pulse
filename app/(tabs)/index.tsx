import React, { useState, useCallback, useRef } from 'react';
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
  KeyboardAvoidingView,
  Platform,
  Image,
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
  const [showThoughtsModal, setShowThoughtsModal] = useState(false);

  const journalInputRef = useRef<TextInput>(null);
  const today = new Date().toISOString().split('T')[0];

  /* BACKUP: Animated Flame with Sparks
  // Flame animation refs
  const flameScale = useRef(new Animated.Value(1)).current;
  const flameOpacity = useRef(new Animated.Value(1)).current;
  const spark1Y = useRef(new Animated.Value(0)).current;
  const spark1Opacity = useRef(new Animated.Value(0)).current;
  const spark2Y = useRef(new Animated.Value(0)).current;
  const spark2Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Flame flicker animation
    const flameFlicker = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(flameScale, {
            toValue: 1.15,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(flameOpacity, {
            toValue: 0.8,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(flameScale, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(flameOpacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    // Spark 1 animation
    const sparkAnim1 = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(spark1Y, {
            toValue: -12,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(spark1Opacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(spark1Opacity, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
        ]),
        Animated.timing(spark1Y, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    // Spark 2 animation (delayed)
    const sparkAnim2 = Animated.loop(
      Animated.sequence([
        Animated.delay(300),
        Animated.parallel([
          Animated.timing(spark2Y, {
            toValue: -10,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(spark2Opacity, {
              toValue: 1,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(spark2Opacity, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }),
          ]),
        ]),
        Animated.timing(spark2Y, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    flameFlicker.start();
    sparkAnim1.start();
    sparkAnim2.start();

    return () => {
      flameFlicker.stop();
      sparkAnim1.stop();
      sparkAnim2.stop();
    };
  }, []);

  // Animated streak badge JSX:
  <View style={[styles.streakBadge, { backgroundColor: colors.card }]}>
    <View style={styles.flameContainer}>
      <Animated.View style={[styles.spark, { left: 2, transform: [{ translateY: spark1Y }], opacity: spark1Opacity }]} />
      <Animated.View style={[styles.spark, { right: 2, transform: [{ translateY: spark2Y }], opacity: spark2Opacity }]} />
      <Animated.Text style={[styles.flameEmoji, { transform: [{ scale: flameScale }], opacity: flameOpacity }]}>🔥</Animated.Text>
    </View>
    <Text style={[styles.streakCount, { color: colors.text }]}>{streak}</Text>
  </View>

  // Styles needed for animated flame:
  flameContainer: {
    position: 'relative',
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flameEmoji: {
    fontSize: 16,
  },
  spark: {
    position: 'absolute',
    top: 0,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FF6B35',
  },
  END BACKUP */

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
      // Refresh streak and progress immediately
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

  const handleSaveJournal = async () => {
    if (!user || !journalText.trim()) return;

    try {
      await saveReflectionRecord(user.id, today, undefined, journalText.trim());
      setJournalText('');
      setShowThoughtsModal(false);
      Alert.alert('Saved', 'Your thoughts have been saved');
    } catch (error) {
      console.error('Error saving reflection:', error);
    }
  };

  const openThoughtsModal = () => {
    setShowThoughtsModal(true);
    // Focus input after modal opens
    setTimeout(() => {
      journalInputRef.current?.focus();
    }, 100);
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
            <Image
              source={require('@/assets/images/flame.gif')}
              style={styles.flameGif}
            />
            <Text style={[styles.streakCount, { color: colors.text }]}>{streak}</Text>
          </View>
        </View>

        {/* Progress Card - Compact */}
        <TouchableOpacity
          style={[styles.progressCard, { backgroundColor: Colors.primary }]}
          onPress={() => router.push('/insights')}
          activeOpacity={0.9}
        >
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>Your Improvement</Text>
            <Text style={styles.progressValue}>{progress}%</Text>
          </View>
        </TouchableOpacity>

        {/* Quote Section */}
        <View style={[styles.quoteCard, { backgroundColor: colors.card }]}>
          <Feather name="bookmark" size={18} color={Colors.primary} />
          <Text style={[styles.quoteText, { color: colors.text }]}>{quote}</Text>
        </View>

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
      </ScrollView>

      {/* Floating Action Button for Thoughts */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: Colors.primary }]}
        onPress={openThoughtsModal}
        activeOpacity={0.9}
      >
        <View style={styles.fabInner}>
          <Feather name="edit-2" size={22} color="#fff" />
        </View>
      </TouchableOpacity>

      {/* Thoughts Modal */}
      <Modal
        visible={showThoughtsModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowThoughtsModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalKeyboard}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowThoughtsModal(false)}
            />
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              {/* Handle bar */}
              <View style={styles.modalHandle} />

              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Today's Thoughts
                </Text>
                <TouchableOpacity
                  onPress={handleSaveJournal}
                  disabled={!journalText.trim()}
                  style={[
                    styles.modalSaveButton,
                    { backgroundColor: journalText.trim() ? Colors.primary : colors.border },
                  ]}
                >
                  <Text style={styles.modalSaveText}>Save</Text>
                </TouchableOpacity>
              </View>

              {/* Input */}
              <TextInput
                ref={journalInputRef}
                style={[styles.modalInput, { color: colors.text, backgroundColor: colors.card }]}
                placeholder="What's on your mind?"
                placeholderTextColor={colors.textSecondary}
                value={journalText}
                onChangeText={setJournalText}
                multiline
                autoFocus
                textAlignVertical="top"
              />

              {/* Quick prompts */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.promptsScroll}
                contentContainerStyle={styles.promptsContainer}
              >
                {['What made me smile?', 'One thing I learned', "I'm grateful for...", 'Today\'s win'].map(
                  (prompt, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[styles.promptChip, { backgroundColor: colors.card }]}
                      onPress={() => setJournalText(prompt + ' ')}
                    >
                      <Text style={[styles.promptText, { color: colors.textSecondary }]}>
                        {prompt}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingBottom: 100, // Extra padding for FAB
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
    gap: 6,
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.full,
  },
  flameGif: {
    width: 22,
    height: 22,
  },
  streakCount: {
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
  progressCard: {
    paddingHorizontal: Layout.spacing.lg,
    paddingVertical: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    marginBottom: Layout.spacing.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
  },
  progressValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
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
    marginBottom: Layout.spacing.md,
  },
  quoteText: {
    flex: 1,
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  // Floating Action Button
  fab: {
    position: 'absolute',
    right: Layout.spacing.lg,
    bottom: Layout.spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Modal styles
  modalKeyboard: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalContent: {
    borderTopLeftRadius: Layout.borderRadius.xl,
    borderTopRightRadius: Layout.borderRadius.xl,
    padding: Layout.spacing.lg,
    paddingTop: Layout.spacing.sm,
    maxHeight: '70%',
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Layout.spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Layout.spacing.md,
  },
  modalTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
  },
  modalSaveButton: {
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.full,
  },
  modalSaveText: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '600',
    color: '#fff',
  },
  modalInput: {
    fontSize: Layout.fontSize.md,
    lineHeight: 24,
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    minHeight: 120,
    maxHeight: 200,
  },
  promptsScroll: {
    marginTop: Layout.spacing.md,
  },
  promptsContainer: {
    gap: Layout.spacing.sm,
  },
  promptChip: {
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.full,
  },
  promptText: {
    fontSize: Layout.fontSize.xs,
  },
});
