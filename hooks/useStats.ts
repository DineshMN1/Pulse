import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export interface HabitStats {
  habitId: string;
  habitName: string;
  habitIcon: string;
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

export function useStats() {
  const { user } = useAuth();
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!user) {
      setWeeklyStats(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const today = new Date();
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 6); // Last 7 days including today

      // Get user's habits
      const { data: habits } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!habits || habits.length === 0) {
        setWeeklyStats({
          daysCompleted: 0,
          totalDays: 7,
          habits: [],
          moods: Array(7).fill(null),
        });
        setLoading(false);
        return;
      }

      // Get completions for the week
      const { data: completions } = await supabase
        .from('completions')
        .select('*')
        .eq('user_id', user.id)
        .gte('completed_date', weekAgo.toISOString().split('T')[0])
        .lte('completed_date', today.toISOString().split('T')[0]);

      // Get reflections for mood
      const { data: reflections } = await supabase
        .from('reflections')
        .select('date, mood')
        .eq('user_id', user.id)
        .gte('date', weekAgo.toISOString().split('T')[0])
        .lte('date', today.toISOString().split('T')[0]);

      // Calculate habit stats
      const habitStats: HabitStats[] = habits.map((habit) => {
        const habitCompletions = (completions || []).filter(
          (c) => c.habit_id === habit.id
        );
        const completedDays = habitCompletions.length;
        const percentage = Math.round((completedDays / 7) * 100);

        // Calculate streak
        let currentStreak = 0;
        for (let i = 0; i <= 7; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(today.getDate() - i);
          const dateStr = checkDate.toISOString().split('T')[0];

          const hasCompletion = habitCompletions.some(
            (c) => c.completed_date === dateStr
          );

          if (hasCompletion) {
            currentStreak++;
          } else if (i > 0) {
            break;
          }
        }

        return {
          habitId: habit.id,
          habitName: habit.name,
          habitIcon: habit.icon,
          completedDays,
          totalDays: 7,
          percentage,
          currentStreak,
        };
      });

      // Calculate days where all habits were completed
      let daysCompleted = 0;
      for (let i = 0; i < 7; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];

        const completionsForDay = (completions || []).filter(
          (c) => c.completed_date === dateStr
        );

        if (completionsForDay.length >= habits.length) {
          daysCompleted++;
        }
      }

      // Get moods for each day of the week
      const moods: (string | null)[] = [];
      for (let i = 6; i >= 0; i--) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];

        const reflection = (reflections || []).find((r) => r.date === dateStr);
        moods.push(reflection?.mood || null);
      }

      setWeeklyStats({
        daysCompleted,
        totalDays: 7,
        habits: habitStats,
        moods,
      });
      setError(null);
    } catch (err) {
      setError('Failed to load stats');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  return {
    weeklyStats,
    loading,
    error,
    refreshStats: loadStats,
  };
}

export default useStats;
