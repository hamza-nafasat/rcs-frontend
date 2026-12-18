import { MIN_ZOOM, latToPixel, lngToPixel, pixelToLat, pixelToLng } from "./mapHelpers";

// how deep the flight curves
const CURVE = 1.42;
const CURVE_SQUARED = CURVE * CURVE;
const MS_PER_CURVE_UNIT = 650;
const MIN_FLIGHT_MS = 700;
const MAX_FLIGHT_MS = 2800;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// calls onFrame with progress 0-1
export const animate = (durationMs, onFrame) => {
  const total = prefersReducedMotion() ? 0 : durationMs;
  let startedAt = null;
  let frameId = null;

  const step = (now) => {
    startedAt ??= now;
    const progress = total ? Math.min((now - startedAt) / total, 1) : 1;
    if (progress < 1) frameId = requestAnimationFrame(step);
    onFrame(progress);
  };

  frameId = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frameId);
};

export const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// van wijk smooth zoom and pan
export const buildFlight = (from, to, viewSize) => {
  const startX = lngToPixel(from.lng, from.zoom);
  const startY = latToPixel(from.lat, from.zoom);
  const deltaX = lngToPixel(to.lng, from.zoom) - startX;
  const deltaY = latToPixel(to.lat, from.zoom) - startY;

  // zero distance would divide by zero
  const distance = Math.max(Math.hypot(deltaX, deltaY), 1);
  const endSize = viewSize * 2 ** (from.zoom - to.zoom);

  const curveAt = (size, sign) =>
    -Math.asinh(
      (endSize ** 2 - viewSize ** 2 + sign * CURVE_SQUARED ** 2 * distance ** 2) / (2 * size * CURVE_SQUARED * distance),
    );
  const startCurve = curveAt(viewSize, 1);
  const length = (curveAt(endSize, -1) - startCurve) / CURVE;

  const viewAt = (progress) => {
    if (progress >= 1) return to;

    const curve = startCurve + CURVE * length * progress;
    const size = (viewSize * Math.cosh(startCurve)) / Math.cosh(curve);
    const travelled =
      (viewSize * (Math.cosh(startCurve) * Math.tanh(curve) - Math.sinh(startCurve))) / CURVE_SQUARED / distance;

    return {
      lat: pixelToLat(startY + deltaY * travelled, from.zoom),
      lng: pixelToLng(startX + deltaX * travelled, from.zoom),
      zoom: Math.max(from.zoom + Math.log2(viewSize / size), MIN_ZOOM),
    };
  };

  const durationMs = Math.min(Math.max(length * MS_PER_CURVE_UNIT, MIN_FLIGHT_MS), MAX_FLIGHT_MS);
  return { durationMs, viewAt };
};
