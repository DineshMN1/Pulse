import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import { PRESET_HABITS } from '@/constants/Habits';
import { createHabitRecord, supabase } from '@/lib/supabase';

interface SelectedHabit {
  name: string;
  icon: string;
  time: string;
}

export default function SelectHabitsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [selectedHabits, setSelectedHabits] = useState<SelectedHabit[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);

  // Get user directly from supabase if not available from context
  useEffect(() => {
    if (!user && !authLoading) {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          setCurrentUser(data.user);
        }
      });
    } else {
      setCurrentUser(user);
    }
  }, [user, authLoading]);

  const toggleHabit = (habit: typeof PRESET_HABITS[0]) => {
    const exists = selectedHabits.find((h) => h.name === habit.name);
    if (exists) {
      setSelectedHabits(selectedHabits.filter((h) => h.name !== habit.name));
    } else {
      setSelectedHabits([
        ...selectedHabits,
        { name: habit.name, icon: habit.icon, time: habit.defaultTime },
      ]);
    }
  };

  const handleContinue = async () => {
    if (selectedHabits.length === 0) {
      Alert.alert('Select habits', 'Pick at least one habit to track');
      return;
    }

    // Get user from state or directly from supabase
    let userId = currentUser?.id;
    if (!userId) {
      const { data } = await supabase.auth.getUser();
      userId = data.user?.id;
    }

    if (!userId) {
      Alert.alert('Error', 'Please sign in first');
      router.replace('/auth');
      return;
    }

    setLoading(true);
    try {
      for (const habit of selectedHabits) {
        await createHabitRecord(userId, habit.name, habit.icon, habit.time);
      }
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save habits');
    } finally {
      setLoading(false);
    }
  };

  const getIconComponent = (iconName: string, isSelected: boolean) => {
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
        size={22}
        color={isSelected ? Colors.primary : colors.textSecondary}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Choose your habits
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Select the habits you want to build. We'll remind you.
        </Text>
      </View>

      {/* Habits Grid */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      >
        {PRESET_HABITS.map((habit) => {
          const isSelected = selectedHabits.some((h) => h.name === habit.name);
          return (
            <TouchableOpacity
              key={habit.name}
              style={[
                styles.habitCard,
                {
                  backgroundColor: isSelected ? Colors.primary + '12' : colors.card,
                  borderColor: isSelected ? Colors.primary : colors.border,
                },
              ]}
              onPress={() => toggleHabit(habit)}
              activeOpacity={0.7}
            >
              <View style={styles.habitIcon}>
                {getIconComponent(habit.icon, isSelected)}
              </View>
              <Text
                style={[
                  styles.habitName,
                  { color: isSelected ? Colors.primary : colors.text },
                ]}
              >
                {habit.name}
              </Text>
              {isSelected && (
                <View style={[styles.checkBadge, { backgroundColor: Colors.primary }]}>
                  <Feather name="check" size={12} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Text style={[styles.selectedCount, { color: colors.textSecondary }]}>
          {selectedHabits.length} selected
        </Text>
        <TouchableOpacity
          style={[
            styles.continueButton,
            {
              backgroundColor: selectedHabits.length > 0 ? Colors.primary : colors.border,
            },
          ]}
          onPress={handleContinue}
          disabled={loading || selectedHabits.length === 0}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.continueText}>Continue</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: Layout.spacing.lg,
    paddingBottom: Layout.spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: Layout.spacing.xs,
  },
  subtitle: {
    fontSize: Layout.fontSize.md,
    lineHeight: 22,
  },
  scrollView: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: Layout.spacing.md,
    gap: Layout.spacing.sm,
  },
  habitCard: {
    width: '47%',
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: Layout.spacing.sm,
    position: 'relative',
  },
  habitIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
    textAlign: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    padding: Layout.spacing.lg,
    borderTopWidth: 1,
    gap: Layout.spacing.md,
  },
  selectedCount: {
    fontSize: Layout.fontSize.sm,
    textAlign: 'center',
  },
  continueButton: {
    height: 52,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueText: {
    color: '#fff',
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
});
