import { useEffect, useEffectEvent, useRef } from 'react';

const SEEN_AFTER = 1000;

// Calls onSeen once, when at least half of the element has been on screen for a second.
// Returns the ref for the element. Time in a tab in the background doesn't count.
export function useSeen(onSeen) {
  const ref = useRef(null);
  const handleSeen = useEffectEvent(onSeen);

  useEffect(() => {
    let timer;
    let onScreen = false;

    const update = () => {
      clearTimeout(timer);
      if (!onScreen || document.hidden) return;
      timer = setTimeout(() => {
        stop();
        handleSeen();
      }, SEEN_AFTER);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries.at(-1).intersectionRatio >= 0.5;
        update();
      },
      { threshold: 0.5 },
    );
    const stop = () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };

    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return stop;
  }, []);

  return ref;
}
