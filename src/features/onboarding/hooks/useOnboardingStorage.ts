import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@harmoniqai/onboarding_completed';

export function useOnboardingStorage() {
  const [completed, setCompleted] = useState<boolean | null>(null); // null = loading

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => setCompleted(value === 'true'))
      .catch(() => setCompleted(false));
  }, []);

  const markCompleted = useCallback(async () => {
    await AsyncStorage.setItem(STORAGE_KEY, 'true');
    setCompleted(true);
  }, []);

  const reset = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setCompleted(false);
  }, []);

  return { completed, loading: completed === null, markCompleted, reset };
}
