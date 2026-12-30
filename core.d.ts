export type Curve = 'rose' | 'lemniscate' | 'spirograph' | 'knot' | 'superellipse' | 'ripple' |
  'circle' | 'moon' | 'three' | 'precession' | 'lorenz' | 'harmonograph' |
  'heart' | 'butterfly' | 'spiral' | 'star' | 'lissajous' | 'hexagon' |
  'pulse' | 'orbit' | 'bloom' | 'wave' | 'dna' | 'eclipse';
export type LoaderState = 'thinking' | 'working' | 'waiting' | 'done' | 'error';
export interface LoaderGradient {
  from: string;
  to: string;
  /** CSS degrees. 0 points up, 90 points right. Default 135. */
  angle?: number;
}
export interface LoaderOptions {
  curve?: Curve;
  state?: LoaderState;
  /** CSS pixels, 8–512. Default 32. */
  size?: number;
  /** A #rgb or #rrggbb color. */
  color?: string;
  /** Overrides color. Pass null to restore the solid color. */
  gradient?: LoaderGradient | null;
  /** Animation multiplier, 0.1–4. */
  speed?: number;
  paused?: boolean;
  /** Accessible name. Empty labels make the canvas decorative. */
  label?: string;
}
export interface LoaderHandle {
  update(options: LoaderOptions): void;
  replay(): void;
  /** A static vector snapshot of the displayed frame. */
  toSVG(): string;
  destroy(): void;
}
export const curves: readonly Curve[];
export const states: readonly LoaderState[];
export function createLoader(canvas: HTMLCanvasElement, options?: LoaderOptions): LoaderHandle;
/** Render a settled, static SVG, including on the server. */
export function renderSVG(options?: LoaderOptions): string;
