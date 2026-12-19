import { useEffect, useState } from 'react';
import { readCalmMotion, setCalmMotion } from '@/lib/motion';

/** [on, set] for "Færre animationer"; follows changes made elsewhere in the app. */
export const useCalmMotion = (): [boolean, (on: boolean) => void] => {
  const [on, setOn] = useState(readCalmMotion);
  useEffect(() => {
    const handler = (e: Event) => setOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('calm-motion-change', handler);
    return () => window.removeEventListener('calm-motion-change', handler);
  }, []);
  return [on, setCalmMotion];
};
