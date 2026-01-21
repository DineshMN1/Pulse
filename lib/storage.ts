import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ONBOARDING_COMPLETED: '@pulse/onboarding_completed',
  DARK_MODE: '@pulse/dark_mode',
  REFLECTION_TIME: '@pulse/reflection_time',
  NOTIFICATION_PERMISSION: '@pulse/notification_permission',
};

export async function setOnboardingCompleted(completed: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETED, JSON.stringify(completed));
}

export async function getOnboardingCompleted(): Promise<boolean> {
  const value = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETED);
  return value ? JSON.parse(value) : false;
}

export async function setDarkMode(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.DARK_MODE, JSON.stringify(enabled));
}

export async function getDarkMode(): Promise<boolean | null> {
  const value = await AsyncStorage.getItem(KEYS.DARK_MODE);
  return value ? JSON.parse(value) : null;
}

export async function setReflectionTime(time: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.REFLECTION_TIME, time);
}

export async function getReflectionTime(): Promise<string> {
  const value = await AsyncStorage.getItem(KEYS.REFLECTION_TIME);
  return value || '21:00';
}

export async function setNotificationPermission(granted: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.NOTIFICATION_PERMISSION, JSON.stringify(granted));
}

export async function getNotificationPermission(): Promise<boolean> {
  const value = await AsyncStorage.getItem(KEYS.NOTIFICATION_PERMISSION);
  return value ? JSON.parse(value) : false;
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
