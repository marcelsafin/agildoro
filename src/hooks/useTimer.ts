import { useState, useEffect, useRef, useCallback } from 'react';
import { UseTimerProps } from '../types';

const POMODORO_TIME = 25 * 60;
const SHORT_BREAK = 5 * 60;

export const useTimer = ({ onSessionComplete, onSequenceComplete }: UseTimerProps = {}) => {
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [timeLeft, setTimeLeft] = useState(POMODORO_TIME);
  const [isActive, setIsActive] = useState(false);

  const endTimeRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const onSequenceCompleteRef = useRef(onSequenceComplete);
  const [timerRunId, setTimerRunId] = useState(0);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
    onSequenceCompleteRef.current = onSequenceComplete;
  }, [onSessionComplete, onSequenceComplete]);

  const totalDuration = mode === 'work' ? POMODORO_TIME : SHORT_BREAK;

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearPendingTimeout();
    endTimeRef.current = Date.now() + timeLeft * 1000;
    setIsActive(true);
    setTimerRunId((id) => id + 1);
  }, [clearPendingTimeout, timeLeft]);

  const pauseTimer = useCallback(() => {
    setIsActive(false);
    clearPendingTimeout();
    endTimeRef.current = null;
  }, [clearPendingTimeout]);

  const toggleTimer = useCallback(() => {
    if (isActive) {
      pauseTimer();
    } else {
      startTimer();
    }
  }, [isActive, pauseTimer, startTimer]);

  const resetTimer = useCallback(
    (autoStart = false) => {
      pauseTimer();
      setMode('work');
      setTimeLeft(POMODORO_TIME);

      if (autoStart) {
        endTimeRef.current = Date.now() + POMODORO_TIME * 1000;
        setIsActive(true);
        setTimerRunId((id) => id + 1);
      }
    },
    [pauseTimer]
  );

  useEffect(() => {
    if (!isActive || endTimeRef.current === null) return;

    const tick = () => {
      if (endTimeRef.current === null) return;

      const now = Date.now();
      const remainingMs = Math.max(0, endTimeRef.current - now);
      const remaining = Math.ceil(remainingMs / 1000);

      setTimeLeft(remaining);

      if (remaining <= 0) {
        timeoutRef.current = null;
        if (mode === 'work') {
          setMode('break');
          const nextTime = SHORT_BREAK;
          setTimeLeft(nextTime);
          endTimeRef.current = now + nextTime * 1000;

          onSessionCompleteRef.current?.(25);
          if ('vibrate' in navigator) navigator.vibrate([200, 100, 200]);
        } else {
          pauseTimer();
          setTimeLeft(0);

          if ('vibrate' in navigator) navigator.vibrate([200, 100, 200, 100, 500]);
          onSequenceCompleteRef.current?.();
        }
      } else {
        const delay = remainingMs % 1000 || 1000;
        timeoutRef.current = setTimeout(tick, delay);
      }
    };

    const scheduleInitialTick = () => {
      if (endTimeRef.current === null) return;
      const remainingMs = Math.max(0, endTimeRef.current - Date.now());
      const delay = remainingMs === 0 ? 0 : remainingMs % 1000 || 1000;
      timeoutRef.current = setTimeout(tick, delay);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearPendingTimeout();
        tick();
      }
    };

    scheduleInitialTick();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearPendingTimeout();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isActive, mode, timerRunId, pauseTimer, clearPendingTimeout]);

  return {
    timeLeft,
    isActive,
    mode,
    toggleTimer,
    resetTimer,
    totalDuration,
    startTimer,
    pauseTimer,
  };
};
