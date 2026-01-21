import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { MOODS, Mood } from '@/constants/Habits';
import { useColorScheme } from './useColorScheme';

interface MoodSelectorProps {
  selectedMood: Mood | null;
  onSelect: (mood: Mood) => void;
}

export function MoodSelector({ selectedMood, onSelect }: MoodSelectorProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const handleSelect = async (mood: Mood) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(mood);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>How was your day?</Text>
      <View style={styles.moodContainer}>
        {MOODS.map((mood) => (
          <TouchableOpacity
            key={mood}
            style={[
              styles.moodButton,
              {
                backgroundColor: selectedMood === mood ? Colors.primary + '20' : 'transparent',
                borderColor: selectedMood === mood ? Colors.primary : colors.border,
              },
            ]}
            onPress={() => handleSelect(mood)}
            activeOpacity={0.7}
          >
            <Text style={styles.moodEmoji}>{mood}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Layout.spacing.lg,
  },
  label: {
    fontSize: Layout.fontSize.lg,
    fontWeight: Layout.fontWeight.semibold,
    marginBottom: Layout.spacing.md,
    textAlign: 'center',
  },
  moodContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Layout.spacing.md,
  },
  moodButton: {
    width: 56,
    height: 56,
    borderRadius: Layout.borderRadius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodEmoji: {
    fontSize: 28,
  },
});

export default MoodSelector;
