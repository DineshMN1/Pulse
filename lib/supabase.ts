import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing Supabase environment variables. Check your .env file.');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Types for database
export interface Profile {
  id: string;
  email: string;
  name: string;
  nickname?: string;
  gender?: 'male' | 'female' | 'other';
  created_at: string;
  notification_enabled: boolean;
  streak: number;
}

export interface HabitRecord {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  reminder_time: string;
  created_at: string;
  is_active: boolean;
}

export interface CompletionRecord {
  id: string;
  user_id: string;
  habit_id: string;
  completed_date: string;
  completed_at: string;
}

export interface ReflectionRecord {
  id: string;
  user_id: string;
  date: string;
  mood?: string;
  thoughts?: string;
  created_at: string;
}

// Auth functions
export async function signUp(email: string, password: string, name: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
    },
  });

  if (error) throw error;

  // Create profile
  if (data.user) {
    await supabase.from('profiles').insert({
      id: data.user.id,
      email,
      name,
      notification_enabled: false,
      streak: 0,
    });
  }

  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

// Profile functions
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return null;
  return data;
}

export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);

  if (error) throw error;
}

// Habit functions
export async function createHabitRecord(userId: string, name: string, icon: string, reminderTime: string) {
  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      name,
      icon,
      reminder_time: reminderTime,
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserHabits(userId: string): Promise<HabitRecord[]> {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function updateHabitRecord(habitId: string, updates: Partial<HabitRecord>) {
  const { error } = await supabase
    .from('habits')
    .update(updates)
    .eq('id', habitId);

  if (error) throw error;
}

export async function deleteHabitRecord(habitId: string) {
  const { error } = await supabase
    .from('habits')
    .update({ is_active: false })
    .eq('id', habitId);

  if (error) throw error;
}

// Completion functions
export async function toggleHabitCompletion(userId: string, habitId: string, date: string): Promise<boolean> {
  // Check if already completed
  const { data: existing } = await supabase
    .from('completions')
    .select('id')
    .eq('user_id', userId)
    .eq('habit_id', habitId)
    .eq('completed_date', date)
    .single();

  if (existing) {
    // Remove completion
    await supabase
      .from('completions')
      .delete()
      .eq('id', existing.id);
    return false;
  } else {
    // Add completion
    await supabase
      .from('completions')
      .insert({
        user_id: userId,
        habit_id: habitId,
        completed_date: date,
      });
    return true;
  }
}

export async function getCompletionsForDate(userId: string, date: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('completions')
    .select('habit_id')
    .eq('user_id', userId)
    .eq('completed_date', date);

  if (error) return [];
  return data.map(c => c.habit_id);
}

export async function getStreak(userId: string): Promise<number> {
  // Get all completion dates ordered
  const { data } = await supabase
    .from('completions')
    .select('completed_date')
    .eq('user_id', userId)
    .order('completed_date', { ascending: false });

  if (!data || data.length === 0) return 0;

  const uniqueDates = [...new Set(data.map(c => c.completed_date))];
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < uniqueDates.length; i++) {
    const expectedDate = new Date(today);
    expectedDate.setDate(today.getDate() - i);
    const expectedStr = expectedDate.toISOString().split('T')[0];

    if (uniqueDates.includes(expectedStr)) {
      streak++;
    } else if (i === 0) {
      // Today not completed yet, check from yesterday
      continue;
    } else {
      break;
    }
  }

  return streak;
}

// Reflection functions
export async function saveReflectionRecord(userId: string, date: string, mood?: string, thoughts?: string) {
  const { data: existing } = await supabase
    .from('reflections')
    .select('id')
    .eq('user_id', userId)
    .eq('date', date)
    .single();

  if (existing) {
    await supabase
      .from('reflections')
      .update({ mood, thoughts })
      .eq('id', existing.id);
  } else {
    await supabase
      .from('reflections')
      .insert({
        user_id: userId,
        date,
        mood,
        thoughts,
      });
  }
}

export async function getReflectionForDate(userId: string, date: string): Promise<ReflectionRecord | null> {
  const { data } = await supabase
    .from('reflections')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .single();

  return data;
}

// Stats
export async function getWeeklyProgress(userId: string): Promise<number> {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);

  const { data: habits } = await supabase
    .from('habits')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true);

  if (!habits || habits.length === 0) return 0;

  const { data: completions } = await supabase
    .from('completions')
    .select('*')
    .eq('user_id', userId)
    .gte('completed_date', weekAgo.toISOString().split('T')[0])
    .lte('completed_date', today.toISOString().split('T')[0]);

  const totalPossible = habits.length * 7;
  const completed = completions?.length || 0;

  return Math.round((completed / totalPossible) * 100);
}
