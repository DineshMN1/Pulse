import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { HabitWithStats } from '@/lib/types';
import { useColorScheme } from './useColorScheme';
import { Swipeable } from 'react-native-gesture-handler';

interface HabitCardProps {
  habit: HabitWithStats;
  onToggle: (habitId: number) => void;
  onLongPress: (habit: HabitWithStats) => void;
  onDelete: (habitId: number) => void;
}

export function HabitCard({ habit, onToggle, onLongPress, onDelete }: HabitCardProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeableRef = useRef<Swipeable>(null);

  const handlePress = async () => {
    // Animate
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Haptic feedback
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    onToggle(habit.id);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Habit',
      `Are you sure you want to delete "${habit.name}"? This will also delete all completion history.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => swipeableRef.current?.close() },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            swipeableRef.current?.close();
            onDelete(habit.id);
          },
        },
      ]
    );
  };

  const renderRightActions = () => (
    <TouchableOpacity style={styles.deleteAction} onPress={handleDelete}>
      <Text style={styles.deleteText}>Delete</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      friction={2}
      rightThreshold={40}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: habit.isCompletedToday ? Colors.success : colors.border,
              borderWidth: habit.isCompletedToday ? 2 : 1,
            },
          ]}
          onPress={handlePress}
          onLongPress={() => onLongPress(habit)}
          activeOpacity={0.9}
        >
          <View style={styles.leftSection}>
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: habit.isCompletedToday ? Colors.success : 'transparent',
                  borderColor: habit.isCompletedToday ? Colors.success : colors.border,
                },
              ]}
            >
              {habit.isCompletedToday && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={styles.habitInfo}>
              <Text style={[styles.habitName, { color: colors.text }]}>
                {habit.emoji} {habit.name}
              </Text>
              <Text style={[styles.streakText, { color: colors.textSecondary }]}>
                {habit.currentStreak > 0
                  ? `Streak: ${habit.currentStreak} day${habit.currentStreak !== 1 ? 's' : ''}`
                  : 'Tap to complete'}
              </Text>
            </View>
          </View>
          {habit.currentStreak >= 7 && (
            <Text style={styles.fireEmoji}>🔥</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    marginBottom: Layout.spacing.sm,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: Layout.borderRadius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.md,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  habitInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: Layout.fontSize.md,
    fontWeight: Layout.fontWeight.semibold,
  },
  streakText: {
    fontSize: Layout.fontSize.sm,
    marginTop: 2,
  },
  fireEmoji: {
    fontSize: 20,
  },
  deleteAction: {
    backgroundColor: Colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginBottom: Layout.spacing.sm,
    borderRadius: Layout.borderRadius.lg,
  },
  deleteText: {
    color: '#FFFFFF',
    fontWeight: Layout.fontWeight.semibold,
    fontSize: Layout.fontSize.sm,
  },
});

export default HabitCard;
