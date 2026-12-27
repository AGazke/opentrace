"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "before" while the element waits below the screen, "shown" once it is reached.
 * Starts as "shown", so content is never hidden without JavaScript.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        } else if (entry.boundingClientRect.top > 0) {
          setShown(false);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, shown };
}
