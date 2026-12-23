import { DrawingToolType, RoutePoint } from '../types/playbook';

/**
 * Suaviza un arreglo de puntos y devuelve el path SVG ("d").
 */
export function generateSvgPath(
  points: RoutePoint[],
  tool: DrawingToolType = 'curve'
): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  if (tool === 'straight') {
    const start = points[0];
    const end = points[points.length - 1];
    return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }

  if (tool === 'zigzag') {
    // Conectar todos los vértices exactos con líneas rectas (escuadras, dentro-fuera, etc.)
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
    }
    return d;
  }

  // Curva o Motion suavizada (Catmull-Rom a Bezier)
  const sampled = samplePoints(points, 20);
  if (sampled.length < 3) {
    return `M ${sampled[0].x.toFixed(1)} ${sampled[0].y.toFixed(1)} L ${sampled[sampled.length - 1].x.toFixed(1)} ${sampled[sampled.length - 1].y.toFixed(1)}`;
  }

  let d = `M ${sampled[0].x.toFixed(1)} ${sampled[0].y.toFixed(1)}`;
  for (let i = 0; i < sampled.length - 1; i++) {
    const p0 = i > 0 ? sampled[i - 1] : sampled[0];
    const p1 = sampled[i];
    const p2 = sampled[i + 1];
    const p3 = i < sampled.length - 2 ? sampled[i + 2] : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

/**
 * Reduce la densidad de puntos por distancia mínima.
 */
export function samplePoints(points: RoutePoint[], minDistance: number): RoutePoint[] {
  if (points.length <= 2) return points;
  const result: RoutePoint[] = [points[0]];
  let last = points[0];

  for (let i = 1; i < points.length - 1; i++) {
    const pt = points[i];
    const dx = pt.x - last.x;
    const dy = pt.y - last.y;
    if (Math.sqrt(dx * dx + dy * dy) >= minDistance) {
      result.push(pt);
      last = pt;
    }
  }

  result.push(points[points.length - 1]);
  return result;
}

/**
 * Calcula la longitud total de un conjunto de puntos.
 */
export function calculatePathLength(points: RoutePoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    len += Math.sqrt(dx * dx + dy * dy);
  }
  return len;
}

/**
 * Obtiene la posición (x, y) a lo largo de los puntos según un progreso t (0 a 1).
 */
export function getPointAtProgress(points: RoutePoint[], t: number): RoutePoint {
  if (!points || points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  const totalLen = calculatePathLength(points);
  if (totalLen === 0) return points[0];

  const targetDist = t * totalLen;
  let accumulated = 0;

  for (let i = 1; i < points.length; i++) {
    const p1 = points[i - 1];
    const p2 = points[i];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const segmentLen = Math.sqrt(dx * dx + dy * dy);

    if (accumulated + segmentLen >= targetDist) {
      const remaining = targetDist - accumulated;
      const segRatio = segmentLen > 0 ? remaining / segmentLen : 0;
      return {
        x: p1.x + dx * segRatio,
        y: p1.y + dy * segRatio,
      };
    }
    accumulated += segmentLen;
  }

  return points[points.length - 1];
}

/**
 * Calcula las líneas transversales para los Stops/Delays basados en su ubicación porcentual.
 */
export function calculateStopTicks(
  points: RoutePoint[],
  stops: number[]
): { x1: number; y1: number; x2: number; y2: number }[] {
  if (!stops || stops.length === 0 || !points || points.length < 2) return [];

  const ticks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const tickLength = 7;

  for (const ratio of stops) {
    const pt = getPointAtProgress(points, ratio);

    const pBefore = getPointAtProgress(points, Math.max(0, ratio - 0.05));
    const pAfter = getPointAtProgress(points, Math.min(1, ratio + 0.05));

    const dx = pAfter.x - pBefore.x;
    const dy = pAfter.y - pBefore.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;

    const nx = (-dy / len) * tickLength;
    const ny = (dx / len) * tickLength;

    ticks.push({
      x1: pt.x - nx,
      y1: pt.y - ny,
      x2: pt.x + nx,
      y2: pt.y + ny,
    });
  }

  return ticks;
}

/**
 * Calcula el ángulo y vértices para la punta de flecha al final de la ruta.
 */
export function calculateArrowHead(
  points: RoutePoint[]
): { tip: RoutePoint; p1: RoutePoint; p2: RoutePoint } | null {
  if (!points || points.length < 2) return null;
  const tip = points[points.length - 1];
  const prev = points[points.length - 2];

  const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x);
  const arrowLen = 9;

  const p1: RoutePoint = {
    x: tip.x - arrowLen * Math.cos(angle - Math.PI / 6),
    y: tip.y - arrowLen * Math.sin(angle - Math.PI / 6),
  };
  const p2: RoutePoint = {
    x: tip.x - arrowLen * Math.cos(angle + Math.PI / 6),
    y: tip.y - arrowLen * Math.sin(angle + Math.PI / 6),
  };

  return { tip, p1, p2 };
}