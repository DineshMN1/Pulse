export interface Habit {
  id: number;
  name: string;
  emoji: string;
  reminderTime: string; // HH:MM format
  notificationVariants: string[];
  createdAt: string;
  isActive: boolean;
}

export interface Completion {
  id: number;
  habitId: number;
  completedDate: string; // YYYY-MM-DD format
  completedAt: string;
}

export interface Reflection {
  id: number;
  date: string; // YYYY-MM-DD format
  mood: string | null;
  achievement: string | null;
  happyMoment: string | null;
  gratitude: string | null;
  createdAt: string;
}

export interface HabitWithStats extends Habit {
  isCompletedToday: boolean;
  currentStreak: number;
}

export interface DayCompletion {
  date: string;
  completedCount: number;
  totalHabits: number;
}

export interface HabitStats {
  habitId: number;
  habitName: string;
  habitEmoji: string;
  completedDays: number;
  totalDays: number;
  percentage: number;
  currentStreak: number;
}

export interface WeeklyStats {
  daysCompleted: number;
  totalDays: number;
  habits: HabitStats[];
  moods: (string | null)[];
}

export type ColorScheme = 'light' | 'dark';
