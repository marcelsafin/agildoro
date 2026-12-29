import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { TimerSession, UseTimerProps } from '../types';
import {
  DEFAULT_TIMER_SESSION,
  POMODORO_TIME,
  WORK_CREDIT_MINUTES,
  clampRemainingSeconds,
  getPhaseDuration,
  reconcileTimerSession,
} from '../utils/storage';

const hasSessionChanged = (a: TimerSession, b: TimerSession): boolean =>
  a.mode !== b.mode ||
  a.isActive !== b.isActive ||
  a.endTimeMs !== b.endTimeMs ||
  a.remainingSeconds !== b.remainingSeconds ||
  a.workCredited !== b.workCredited ||
  a.cycleComplete !== b.cycleComplete ||
  a.lastLoggedMinutes !== b.lastLoggedMinutes;

export const useTimer = ({
  session,
  onSessionChange,
  onSessionComplete,
  onSequenceComplete,
}: UseTimerProps = {}) => {
  const [internalSession, setInternalSession] = useState<TimerSession>(() => ({
    ...DEFAULT_TIMER_SESSION,
  }));
  const [sessionKey, setSessionKey] = useState(0);

  const currentSession = session ?? internalSession;
  const sessionRef = useRef<TimerSession>(currentSession);
  const onSessionChangeRef = useRef(onSessionChange);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const onSequenceCompleteRef = useRef(onSequenceComplete);

  useLayoutEffect(() => {
    sessionRef.current = currentSession;
    onSessionChangeRef.current = onSessionChange;
    onSessionCompleteRef.current = onSessionComplete;
    onSequenceCompleteRef.current = onSequenceComplete;
  }, [currentSession, onSessionChange, onSessionComplete, onSequenceComplete]);

  const updateSession = useCallback((updater: (prev: TimerSession) => TimerSession) => {
    if (onSessionChangeRef.current) {
      onSessionChangeRef.current(updater);
    } else {
      setInternalSession(updater);
    }
  }, []);

  const totalDuration = getPhaseDuration(currentSession.mode);

  const reconcileNow = useCallback(() => {
    const prev = sessionRef.current;
    if (!prev.isActive) return;

    const result = reconcileTimerSession(prev, Date.now());
    if (hasSessionChanged(prev, result.session)) {
      sessionRef.current = result.session;
      updateSession(() => result.session);
    }

    if (result.creditWorkMinutes > 0) {
      onSessionCompleteRef.current?.(result.creditWorkMinutes);
      if (!result.sequenceCompleted && 'vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    }

    if (result.sequenceCompleted) {
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200, 100, 500]);
      }
      onSequenceCompleteRef.current?.();
    }
  }, [updateSession]);

  const startTimer = useCallback(() => {
    const prev = sessionRef.current;
    const now = Date.now();
    const duration =
      prev.remainingSeconds > 0
        ? clampRemainingSeconds(prev.remainingSeconds, prev.mode)
        : getPhaseDuration(prev.mode);

    const nextSession: TimerSession = {
      ...prev,
      isActive: true,
      endTimeMs: now + duration * 1000,
      remainingSeconds: duration,
      cycleComplete: false,
    };
    sessionRef.current = nextSession;
    updateSession(() => nextSession);
  }, [updateSession]);

  const pauseTimer = useCallback(() => {
    const prev = sessionRef.current;
    const now = Date.now();
    let remaining = clampRemainingSeconds(prev.remainingSeconds, prev.mode);

    if (prev.isActive && prev.endTimeMs !== null) {
      remaining = clampRemainingSeconds((prev.endTimeMs - now) / 1000, prev.mode);
    }

    const nextSession: TimerSession = {
      ...prev,
      isActive: false,
      endTimeMs: null,
      remainingSeconds: remaining,
    };
    sessionRef.current = nextSession;
    updateSession(() => nextSession);
  }, [updateSession]);

  const toggleTimer = useCallback(() => {
    if (sessionRef.current.isActive) {
      pauseTimer();
    } else {
      startTimer();
    }
  }, [pauseTimer, startTimer]);

  const resetTimer = useCallback(
    (autoStart = false) => {
      const now = Date.now();
      const nextSession: TimerSession = {
        mode: 'work',
        isActive: autoStart,
        endTimeMs: autoStart ? now + POMODORO_TIME * 1000 : null,
        remainingSeconds: POMODORO_TIME,
        workCredited: false,
        cycleComplete: false,
        lastLoggedMinutes: WORK_CREDIT_MINUTES,
      };
      sessionRef.current = nextSession;
      updateSession(() => nextSession);
      if (autoStart) {
        setSessionKey((k) => k + 1);
      }
    },
    [updateSession]
  );

  useEffect(() => {
    if (!currentSession.isActive) return;

    reconcileNow();
    const intervalId = window.setInterval(reconcileNow, 1000);
    const handleVisibilityChange = () => {
      reconcileNow();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentSession.isActive, reconcileNow, sessionKey]);

  return {
    timeLeft: currentSession.remainingSeconds,
    isActive: currentSession.isActive,
    mode: currentSession.mode,
    cycleComplete: currentSession.cycleComplete,
    lastLoggedMinutes: currentSession.lastLoggedMinutes,
    toggleTimer,
    resetTimer,
    totalDuration,
    startTimer,
    pauseTimer,
  };
};
