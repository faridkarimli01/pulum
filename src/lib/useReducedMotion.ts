import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Sistem "hərəkəti azalt" ayarı aktivdirsə true. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}
