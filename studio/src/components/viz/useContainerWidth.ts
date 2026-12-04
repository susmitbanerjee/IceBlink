import { type RefObject, useLayoutEffect, useRef, useState } from "react";

/**
 * The width of the element `ref` points at, kept current with a ResizeObserver, so a chart fits
 * its container from 320px up. `fallback` stands in until the first measurement, and for good
 * where the environment has no layout (tests). The third value says whether the width is final:
 * a costly chart skips drawing at the fallback, since the measured render replaces it before paint.
 */
export function useContainerWidth<T extends HTMLElement>(
  fallback = 640,
): [RefObject<T | null>, number, boolean] {
  const ref = useRef<T>(null);
  const [measured, setMeasured] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) {
      return undefined;
    }
    const measure = (width: number) => {
      if (width > 0) {
        setMeasured(Math.floor(width));
      }
    };
    measure(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [
    ref,
    measured ?? fallback,
    measured !== undefined || typeof ResizeObserver === "undefined",
  ];
}
