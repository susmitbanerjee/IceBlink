/** Maps a numeric domain onto a pixel range, and back. */
export interface LinearScale {
  readonly domain: readonly [number, number];
  readonly range: readonly [number, number];
  map(value: number): number;
  invert(position: number): number;
}

/** A linear scale. A domain of zero width maps everything to the middle of the range. */
export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): LinearScale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  return {
    domain,
    range,
    map: (value) => (d1 === d0 ? (r0 + r1) / 2 : r0 + ((value - d0) / (d1 - d0)) * (r1 - r0)),
    invert: (position) => (r1 === r0 ? d0 : d0 + ((position - r0) / (r1 - r0)) * (d1 - d0)),
  };
}

/** Equal bands across a range, such as one bar per time bucket. */
export interface BandScale {
  /** Distance from one band's start to the next. */
  readonly step: number;
  /** Width of each band, without its padding. */
  readonly bandwidth: number;
  /** Where band `index` starts. */
  position(index: number): number;
}

/** `count` bands across `range`, each padded by `padding` (0 to 1) of its step. */
export function bandScale(
  count: number,
  range: readonly [number, number],
  padding = 0.2,
): BandScale {
  const [r0, r1] = range;
  const step = (r1 - r0) / Math.max(count, 1);
  const bandwidth = step * (1 - Math.min(Math.max(padding, 0), 1));
  return { step, bandwidth, position: (index) => r0 + index * step + (step - bandwidth) / 2 };
}

/** The 1, 2 or 5 times a power of ten closest to `span / count`. */
export function niceStep(span: number, count: number): number {
  const raw = span / Math.max(count, 1);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const residual = raw / magnitude;
  const factor = residual > 5 ? 10 : residual > 2 ? 5 : residual > 1 ? 2 : 1;
  return factor * magnitude;
}

/** Round tick values from `min` to `max`, about `count` of them. */
export function ticks(min: number, max: number, count: number): number[] {
  if (!(max > min) || count < 1) {
    return Number.isFinite(min) ? [min] : [];
  }
  const step = niceStep(max - min, count);
  const values: number[] = [];
  for (let value = Math.ceil(min / step) * step; value <= max + step * 1e-9; value += step) {
    values.push(Number(value.toPrecision(12)));
  }
  return values;
}

/** The smallest round number at or above `value`, for an axis maximum. */
export function niceMax(value: number, count = 4): number {
  if (value <= 0) {
    return 1;
  }
  const step = niceStep(value, count);
  return Math.ceil(value / step) * step;
}
