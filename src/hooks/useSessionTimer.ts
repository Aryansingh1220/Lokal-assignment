import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

interface UseSessionTimerOptions {
  startedAt: number | null;
  isActive: boolean;
}

export const useSessionTimer = ({
  startedAt,
  isActive,
}: UseSessionTimerOptions) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (!isActive || !startedAt) {
      setElapsedSeconds(0);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const updateElapsed = () => {
      const diffSeconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSeconds(diffSeconds >= 0 ? diffSeconds : 0);
    };

    updateElapsed();
    intervalRef.current = setInterval(updateElapsed, 1000);

    const handleAppStateChange = (nextState: AppStateStatus) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (prevState.match(/inactive|background/) && nextState === 'active') {
        updateElapsed();
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      subscription.remove();
    };
  }, [startedAt, isActive]);

  const formatted = useMemo(() => {
    const minutes = Math.floor(elapsedSeconds / 60)
      .toString()
      .padStart(2, '0');
    const seconds = (elapsedSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }, [elapsedSeconds]);

  return { elapsedSeconds, formatted };
};

