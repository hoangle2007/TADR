import { useEffect, useState, useCallback, useRef } from 'react';

export interface UseCountdownTimerOptions {
  initialSeconds: number;
  running: boolean;
  onExpire?: () => void;
  onTick?: (remainingSeconds: number) => void;
}

export interface UseCountdownTimerReturn {
  remainingSeconds: number;
  elapsedSeconds: number;
  isAmberWarning: boolean;
  isRedUrgent: boolean;
  reset: (newSeconds?: number) => void;
}

export function useCountdownTimer({
  initialSeconds,
  running,
  onExpire,
  onTick,
}: UseCountdownTimerOptions): UseCountdownTimerReturn {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(initialSeconds);
  const initialRef = useRef<number>(initialSeconds);
  const expiredRef = useRef<boolean>(false);
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onExpireRef.current = onExpire;
    onTickRef.current = onTick;
  }, [onExpire, onTick]);

  useEffect(() => {
    initialRef.current = initialSeconds;
    setRemainingSeconds(initialSeconds);
    expiredRef.current = false;
  }, [initialSeconds]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        const next = Math.max(0, prev - 1);
        onTickRef.current?.(next);
        if (next === 0 && !expiredRef.current) {
          expiredRef.current = true;
          onExpireRef.current?.();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  const reset = useCallback((newSeconds?: number) => {
    const target = typeof newSeconds === 'number' ? newSeconds : initialRef.current;
    initialRef.current = target;
    expiredRef.current = false;
    setRemainingSeconds(target);
  }, []);

  return {
    remainingSeconds,
    elapsedSeconds: Math.max(0, initialRef.current - remainingSeconds),
    isAmberWarning: remainingSeconds > 120 && remainingSeconds <= 600,
    isRedUrgent: remainingSeconds <= 120,
    reset,
  };
}
