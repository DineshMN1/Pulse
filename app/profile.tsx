import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
  Linking,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { Colors } from '@/constants/Colors';
import { Layout } from '@/constants/Layout';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuth } from '@/context/AuthContext';
import { updateProfile, getStreak, supabase, getUserHabits } from '@/lib/supabase';

type Gender = 'male' | 'female' | 'other';

export default function ProfileScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const router = useRouter();
  const { user, profile, signOut, refreshProfile } = useAuth();

  const [name, setName] = useState(profile?.name || '');
  const [gender, setGender] = useState<Gender>((profile?.gender as Gender) || 'other');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notification_enabled || false
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [streak, setStreak] = useState(0);
  const [daysActive, setDaysActive] = useState(0);

  // Fetch streak and days active
  const loadStats = useCallback(async () => {
    if (!user) return;

    try {
      // Get streak
      const currentStreak = await getStreak(user.id);
      setStreak(currentStreak);

      // Get days active (unique days with at least one completion)
      const { data: completions } = await supabase
        .from('completions')
        .select('completed_date')
        .eq('user_id', user.id);

      if (completions) {
        const uniqueDays = new Set(completions.map(c => c.completed_date));
        setDaysActive(uniqueDays.size);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      // Request permission
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please enable notifications in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }

      // Set up Android channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('habits', {
          name: 'Habit Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
        });
      }

      // Schedule notifications for existing habits
      if (user) {
        const habits = await getUserHabits(user.id);
        for (const habit of habits) {
          const [hours, minutes] = habit.reminder_time.split(':').map(Number);
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `Time for: ${habit.name}`,
              body: "Don't break your streak!",
              sound: true,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: hours,
              minute: minutes,
            },
          });
        }
      }

      setNotificationsEnabled(true);
    } else {
      // Cancel all notifications
      await Notifications.cancelAllScheduledNotificationsAsync();
      setNotificationsEnabled(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      await updateProfile(user.id, {
        name: name.trim(),
        gender,
        notification_enabled: notificationsEnabled,
      });
      await refreshProfile();
      Alert.alert('Saved', 'Profile updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await signOut();
              router.replace('/auth');
            } catch (error) {
              console.error('Sign out error:', error);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const genderOptions: { value: Gender; label: string }[] = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: Colors.primary + '20' }]}>
            <Text style={styles.avatarText}>
              {name?.[0]?.toUpperCase() || profile?.name?.[0]?.toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={[styles.email, { color: colors.textSecondary }]}>
            {profile?.email}
          </Text>
        </View>

        {/* Stats */}
        <View style={[styles.statsCard, { backgroundColor: colors.card }]}>
          <View style={styles.statItem}>
            <Feather name="zap" size={20} color={Colors.warning} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {streak}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Day Streak
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Feather name="calendar" size={20} color={Colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {daysActive}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Days Active
            </Text>
          </View>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Name</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.card,
                  color: colors.text,
                  borderColor: colors.border,
                },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              How should we greet you?
            </Text>
            <View style={styles.genderOptions}>
              {genderOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.genderOption,
                    {
                      backgroundColor:
                        gender === option.value
                          ? Colors.primary + '15'
                          : colors.card,
                      borderColor:
                        gender === option.value ? Colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setGender(option.value)}
                >
                  <Text
                    style={[
                      styles.genderText,
                      {
                        color:
                          gender === option.value ? Colors.primary : colors.text,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.settingRow, { backgroundColor: colors.card }]}>
            <View style={styles.settingLeft}>
              <Feather name="bell" size={20} color={colors.text} />
              <View>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Notifications
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                  Get reminded about your habits
                </Text>
              </View>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: colors.border, true: Colors.primary + '60' }}
              thumbColor={notificationsEnabled ? Colors.primary : colors.textSecondary}
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: Colors.primary }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={[styles.signOutButton, { borderColor: Colors.error }]}
          onPress={handleSignOut}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={Colors.error} />
          ) : (
            <>
              <Feather name="log-out" size={18} color={Colors.error} />
              <Text style={[styles.signOutText, { color: Colors.error }]}>
                Sign Out
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appName, { color: colors.textSecondary }]}>
            Pulse
          </Text>
          <Text style={[styles.appVersion, { color: colors.textSecondary }]}>
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.spacing.md,
    paddingVertical: Layout.spacing.sm,
  },
  backButton: {
    padding: Layout.spacing.xs,
  },
  headerTitle: {
    fontSize: Layout.fontSize.lg,
    fontWeight: '600',
  },
  headerRight: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Layout.spacing.lg,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: Layout.spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.sm,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '600',
    color: Colors.primary,
  },
  email: {
    fontSize: Layout.fontSize.sm,
  },
  statsCard: {
    flexDirection: 'row',
    borderRadius: Layout.borderRadius.lg,
    padding: Layout.spacing.lg,
    marginBottom: Layout.spacing.xl,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: Layout.spacing.xs,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: Layout.fontSize.xs,
  },
  statDivider: {
    width: 1,
    marginHorizontal: Layout.spacing.md,
  },
  form: {
    gap: Layout.spacing.lg,
  },
  inputGroup: {
    gap: Layout.spacing.xs,
  },
  label: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
    marginLeft: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.borderRadius.md,
    padding: Layout.spacing.md,
    fontSize: Layout.fontSize.md,
    height: 52,
  },
  genderOptions: {
    flexDirection: 'row',
    gap: Layout.spacing.sm,
  },
  genderOption: {
    flex: 1,
    paddingVertical: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  genderText: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.md,
  },
  settingTitle: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  settingDesc: {
    fontSize: Layout.fontSize.xs,
    marginTop: 2,
  },
  saveButton: {
    height: 52,
    borderRadius: Layout.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: Layout.fontSize.md,
    fontWeight: '600',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Layout.spacing.sm,
    paddingVertical: Layout.spacing.md,
    borderRadius: Layout.borderRadius.md,
    borderWidth: 1.5,
    marginTop: Layout.spacing.xl,
  },
  signOutText: {
    fontSize: Layout.fontSize.md,
    fontWeight: '500',
  },
  appInfo: {
    alignItems: 'center',
    marginTop: Layout.spacing.xxl,
    gap: 4,
  },
  appName: {
    fontSize: Layout.fontSize.sm,
    fontWeight: '500',
  },
  appVersion: {
    fontSize: Layout.fontSize.xs,
  },
});
