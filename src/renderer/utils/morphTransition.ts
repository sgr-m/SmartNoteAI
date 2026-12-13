import {
  CanvasObject,
  ImageObject,
  ShapeObject,
  StrokeObject,
  TextObject,
  TransitionType,
} from '../../shared/types';

export interface MorphMatchResult {
  pairs: Array<{ from: CanvasObject; to: CanvasObject }>;
  exiting: CanvasObject[];
  entering: CanvasObject[];
}

export interface TransitionAnimationSpec {
  inKeyframes: Keyframe[];
  outKeyframes?: Keyframe[];
  easing: string;
  needsPerspective?: boolean;
}

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpAngleDeg(a: number, b: number, t: number): number {
  let diff = ((b - a + 180) % 360 + 360) % 360 - 180;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

interface ParsedRgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(raw: string | undefined): ParsedRgba | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (s === 'transparent' || s === 'none') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    return null;
  }
  const match = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (match) {
    return {
      r: Math.min(255, Math.max(0, Number(match[1]))),
      g: Math.min(255, Math.max(0, Number(match[2]))),
      b: Math.min(255, Math.max(0, Number(match[3]))),
      a: match[4] !== undefined ? clamp01(Number(match[4])) : 1,
    };
  }
  return null;
}

export function lerpColor(colorA: string | undefined, colorB: string | undefined, t: number): string {
  const c1 = parseColor(colorA);
  const c2 = parseColor(colorB);
  if (!c1 && !c2) return t < 0.5 ? (colorA || '#000000') : (colorB || '#000000');
  if (!c1) return c2 ? `rgba(${c2.r}, ${c2.g}, ${c2.b}, ${(c2.a * t).toFixed(3)})` : (colorB || 'transparent');
  if (!c2) return `rgba(${c1.r}, ${c1.g}, ${c1.b}, ${(c1.a * (1 - t)).toFixed(3)})`;

  // Preserve target RGB when transitioning from transparent
  const fromR = c1.a === 0 ? c2.r : c1.r;
  const fromG = c1.a === 0 ? c2.g : c1.g;
  const fromB = c1.a === 0 ? c2.b : c1.b;
  const toR = c2.a === 0 ? c1.r : c2.r;
  const toG = c2.a === 0 ? c1.g : c2.g;
  const toB = c2.a === 0 ? c1.b : c2.b;

  const r = Math.round(lerp(fromR, toR, t));
  const g = Math.round(lerp(fromG, toG, t));
  const b = Math.round(lerp(fromB, toB, t));
  const a = clamp01(lerp(c1.a, c2.a, t));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function getObjectCenter(obj: CanvasObject): { cx: number; cy: number } {
  if (obj.type === 'stroke') {
    const b = obj.bbox;
    return { cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
  }
  return {
    cx: (obj.x || 0) + (obj.width || 0) / 2,
    cy: (obj.y || 0) + (obj.height || 0) / 2,
  };
}

function getIdentityKey(obj: CanvasObject): string {
  return obj.morphKey || obj.id;
}

export function matchMorphObjects(
  fromObjects: CanvasObject[] = [],
  toObjects: CanvasObject[] = []
): MorphMatchResult {
  const fromList = fromObjects.filter((o) => o.visible !== false);
  const toList = toObjects.filter((o) => o.visible !== false);

  const usedFrom = new Set<number>();
  const usedTo = new Set<number>();
  const pairs: Array<{ from: CanvasObject; to: CanvasObject }> = [];

  // Pass 1: Match by persistent morphKey / id (duplicated slides & explicit matches)
  for (let i = 0; i < fromList.length; i++) {
    const a = fromList[i];
    const keyA = getIdentityKey(a);
    const matchIdx = toList.findIndex(
      (b, j) =>
        !usedTo.has(j) &&
        a.type === b.type &&
        (b.id === a.id || getIdentityKey(b) === keyA || b.morphKey === a.id || a.morphKey === b.id)
    );
    if (matchIdx !== -1) {
      usedFrom.add(i);
      usedTo.add(matchIdx);
      pairs.push({ from: a, to: toList[matchIdx] });
    }
  }

  // Pass 2: Match by identical content / asset (textboxes, diagrams, images)
  for (let i = 0; i < fromList.length; i++) {
    if (usedFrom.has(i)) continue;
    const a = fromList[i];
    let bestJ = -1;
    let bestDist = Infinity;
    const ca = getObjectCenter(a);

    for (let j = 0; j < toList.length; j++) {
      if (usedTo.has(j)) continue;
      const b = toList[j];
      if (a.type !== b.type) continue;

      let sameAsset = false;
      if (a.type === 'text' && b.type === 'text') {
        const ta = (a as TextObject).content.trim();
        const tb = (b as TextObject).content.trim();
        sameAsset = ta.length > 0 && ta === tb;
      } else if (a.type === 'image' && b.type === 'image') {
        const ia = a as ImageObject;
        const ib = b as ImageObject;
        const srcA = ia.diagramCode || ia.dataUrl || ia.filePath;
        const srcB = ib.diagramCode || ib.dataUrl || ib.filePath;
        sameAsset = Boolean(srcA && srcA === srcB);
      }

      if (sameAsset) {
        const cb = getObjectCenter(b);
        const dist = Math.hypot(cb.cx - ca.cx, cb.cy - ca.cy);
        if (dist < bestDist) {
          bestDist = dist;
          bestJ = j;
        }
      }
    }

    if (bestJ !== -1) {
      usedFrom.add(i);
      usedTo.add(bestJ);
      pairs.push({ from: a, to: toList[bestJ] });
    }
  }

  // Pass 3: Match remaining geometric shapes (same shapeType) & strokes by nearest center.
  // Never force-pair unrelated TextObjects with different text unless linked by morphKey (Pass 1) or identical text (Pass 2),
  // so distinct headings/paragraphs smoothly cross-dissolve instead of popping mid-transition.
  for (let i = 0; i < fromList.length; i++) {
    if (usedFrom.has(i)) continue;
    const a = fromList[i];
    if (a.type !== 'shape' && a.type !== 'stroke') continue;
    const ca = getObjectCenter(a);
    let bestJ = -1;
    let bestDist = Infinity;

    for (let j = 0; j < toList.length; j++) {
      if (usedTo.has(j)) continue;
      const b = toList[j];
      if (a.type !== b.type) continue;
      if (a.type === 'shape' && b.type === 'shape') {
        if ((a as ShapeObject).shapeType !== (b as ShapeObject).shapeType) continue;
      }
      const cb = getObjectCenter(b);
      const dist = Math.hypot(cb.cx - ca.cx, cb.cy - ca.cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestJ = j;
      }
    }

    if (bestJ !== -1) {
      usedFrom.add(i);
      usedTo.add(bestJ);
      pairs.push({ from: a, to: toList[bestJ] });
    }
  }

  const exiting = fromList.filter((_, i) => !usedFrom.has(i));
  const entering = toList.filter((_, j) => !usedTo.has(j));

  return { pairs, exiting, entering };
}

function attachRichMorphRaster(obj: CanvasObject, src: TextObject): TextObject {
  const isRich = Boolean(src.isHtml || src.isMarkdown || src.isLatex);
  if (!isRich) return obj as TextObject;
  return {
    ...(obj as TextObject),
    __morphRaster: {
      id: src.id,
      width: src.width,
      height: src.height,
      fontSize: src.fontSize,
      color: src.color,
    },
  } as TextObject;
}

function interpolatePair(a: CanvasObject, b: CanvasObject, t: number): CanvasObject[] {
  if (a.type === 'shape' && b.type === 'shape') {
    return [{
      ...b,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      width: lerp(a.width, b.width, t),
      height: lerp(a.height, b.height, t),
      rotation: lerpAngleDeg(a.rotation || 0, b.rotation || 0, t),
      fillColor: lerpColor(a.fillColor, b.fillColor, t),
      strokeColor: lerpColor(a.strokeColor, b.strokeColor, t),
      fillOpacity: clamp01(lerp(a.fillOpacity, b.fillOpacity, t)),
      strokeOpacity: clamp01(lerp(a.strokeOpacity, b.strokeOpacity, t)),
      strokeWidth: lerp(a.strokeWidth, b.strokeWidth, t),
    }];
  }

  if (a.type === 'text' && b.type === 'text') {
    const x = lerp(a.x, b.x, t);
    const y = lerp(a.y, b.y, t);
    const width = lerp(a.width, b.width, t);
    const height = lerp(a.height, b.height, t);
    const rotation = lerpAngleDeg(a.rotation || 0, b.rotation || 0, t);
    const bgCol = lerpColor(a.backgroundColor, b.backgroundColor, t);
    const borderRadius = lerp(a.borderRadius ?? 0, b.borderRadius ?? 0, t);

    // If text content changed (e.g. edited duplicated slide), smoothly cross-dissolve along the shared glide path
    // instead of hard-snapping at t = 0.5
    if (a.content.trim() !== b.content.trim()) {
      const outObj = attachRichMorphRaster({
        ...a,
        x,
        y,
        width,
        height,
        rotation,
        backgroundColor: bgCol,
        borderRadius,
        opacity: clamp01((a.opacity ?? 1) * (1 - t)),
      }, a);
      const inObj = attachRichMorphRaster({
        ...b,
        x,
        y,
        width,
        height,
        rotation,
        backgroundColor: bgCol,
        borderRadius,
        opacity: clamp01((b.opacity ?? 1) * t),
      }, b);
      const res: CanvasObject[] = [];
      if ((outObj.opacity ?? 0) > 0.01) res.push(outObj);
      if ((inObj.opacity ?? 0) > 0.01) res.push(inObj);
      return res;
    }

    const isRich = Boolean(a.isHtml || b.isHtml || a.isMarkdown || b.isMarkdown || a.isLatex || b.isLatex);
    return [attachRichMorphRaster({
      ...b,
      x,
      y,
      width,
      height,
      rotation,
      fontSize: isRich ? b.fontSize : lerp(a.fontSize, b.fontSize, t),
      color: isRich ? b.color : lerpColor(a.color, b.color, t),
      backgroundColor: bgCol,
      opacity: clamp01(lerp(a.opacity ?? 1, b.opacity ?? 1, t)),
      borderRadius,
    }, b)];
  }

  if (a.type === 'image' && b.type === 'image') {
    const active = t < 0.5 ? a : b;
    return [{
      ...active,
      id: b.id,
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      width: lerp(a.width, b.width, t),
      height: lerp(a.height, b.height, t),
      rotation: lerpAngleDeg(a.rotation || 0, b.rotation || 0, t),
      opacity: clamp01(lerp(a.opacity ?? 1, b.opacity ?? 1, t)),
    }];
  }

  if (a.type === 'stroke' && b.type === 'stroke') {
    const sa = a as StrokeObject;
    const sb = b as StrokeObject;
    const ba = sa.bbox;
    const bb = sb.bbox;
    const scaleX = Math.abs(ba.width) > 0.5 ? bb.width / ba.width : 1;
    const scaleY = Math.abs(ba.height) > 0.5 ? bb.height / ba.height : 1;
    const curScaleX = lerp(1, scaleX, t);
    const curScaleY = lerp(1, scaleY, t);
    const curX = lerp(ba.x, bb.x, t);
    const curY = lerp(ba.y, bb.y, t);

    const points = sa.points.map((pt) => ({
      ...pt,
      x: curX + (pt.x - ba.x) * curScaleX,
      y: curY + (pt.y - ba.y) * curScaleY,
    }));

    return [{
      ...sa,
      id: sb.id,
      points,
      bbox: {
        x: curX,
        y: curY,
        width: lerp(ba.width, bb.width, t),
        height: lerp(ba.height, bb.height, t),
      },
      style: {
        ...sa.style,
        color: lerpColor(sa.style.color, sb.style.color, t),
        width: lerp(sa.style.width, sb.style.width, t),
        opacity: clamp01(lerp(sa.style.opacity ?? 1, sb.style.opacity ?? 1, t)),
      },
    }];
  }

  return [t < 0.5 ? a : b];
}

function scaleFadedObject(obj: CanvasObject, alphaFactor: number, scaleFactor: number): CanvasObject {
  const alpha = clamp01(alphaFactor);
  if (obj.type === 'shape') {
    const cx = obj.x + obj.width / 2;
    const cy = obj.y + obj.height / 2;
    const w = obj.width * scaleFactor;
    const h = obj.height * scaleFactor;
    return {
      ...obj,
      x: cx - w / 2,
      y: cy - h / 2,
      width: w,
      height: h,
      fillOpacity: clamp01(obj.fillOpacity * alpha),
      strokeOpacity: clamp01(obj.strokeOpacity * alpha),
    };
  }

  if (obj.type === 'stroke') {
    return {
      ...obj,
      style: {
        ...obj.style,
        opacity: clamp01((obj.style.opacity ?? 1) * alpha),
      },
    };
  }

  if (obj.type === 'group') {
    return {
      ...obj,
      objects: obj.objects.map((child) => scaleFadedObject(child, alphaFactor, scaleFactor)),
    };
  }

  const cx = obj.x + obj.width / 2;
  const cy = obj.y + obj.height / 2;
  const w = obj.width * scaleFactor;
  const h = obj.height * scaleFactor;
  const faded: CanvasObject = {
    ...obj,
    x: cx - w / 2,
    y: cy - h / 2,
    width: w,
    height: h,
    opacity: clamp01((obj.opacity ?? 1) * alpha),
  };
  if (obj.type === 'text') {
    return attachRichMorphRaster(faded, obj as TextObject);
  }
  return faded;
}

export function interpolateMorphFrame(match: MorphMatchResult, rawT: number): CanvasObject[] {
  const t = easeInOutCubic(rawT);
  const frameObjects: CanvasObject[] = [];

  for (const outObj of match.exiting) {
    if (1 - t > 0.01) {
      frameObjects.push(scaleFadedObject(outObj, 1 - t, lerp(1, 0.96, t)));
    }
  }

  for (const pair of match.pairs) {
    frameObjects.push(...interpolatePair(pair.from, pair.to, t));
  }

  for (const inObj of match.entering) {
    if (t > 0.01) {
      frameObjects.push(scaleFadedObject(inObj, t, lerp(0.96, 1, t)));
    }
  }

  return frameObjects;
}

export function getTransitionKeyframes(type: TransitionType): TransitionAnimationSpec | null {
  const smoothEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const linearEase = 'cubic-bezier(0.4, 0, 0.2, 1)';

  switch (type) {
    case 'fade':
      // Keep outgoing underlay opaque at 1.0 and fade incoming slide cleanly on top to eliminate mid-fade brightness dip
      return {
        easing: linearEase,
        inKeyframes: [{ opacity: 0 }, { opacity: 1 }],
      };
    case 'push-left':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(-100%, 0, 0)' }],
        inKeyframes: [{ transform: 'translate3d(100%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'push-right':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(100%, 0, 0)' }],
        inKeyframes: [{ transform: 'translate3d(-100%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'push-up':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, -100%, 0)' }],
        inKeyframes: [{ transform: 'translate3d(0, 100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'push-down':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 100%, 0)' }],
        inKeyframes: [{ transform: 'translate3d(0, -100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'slide-left':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
        inKeyframes: [{ transform: 'translate3d(100%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'slide-right':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
        inKeyframes: [{ transform: 'translate3d(-100%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'slide-up':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
        inKeyframes: [{ transform: 'translate3d(0, 100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'slide-down':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
        inKeyframes: [{ transform: 'translate3d(0, -100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
      };
    case 'wipe':
      return {
        easing: linearEase,
        inKeyframes: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      };
    case 'split':
      return {
        easing: smoothEase,
        inKeyframes: [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }],
      };
    case 'zoom-in':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }],
        inKeyframes: [{ opacity: 0, transform: 'scale(0.88)' }, { opacity: 1, transform: 'scale(1)' }],
      };
    case 'zoom-out':
      return {
        easing: smoothEase,
        outKeyframes: [{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }],
        inKeyframes: [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }],
      };
    case 'flip':
      return {
        easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
        needsPerspective: true,
        outKeyframes: [
          { transform: 'perspective(1400px) rotateY(0deg)', opacity: 1, offset: 0 },
          { transform: 'perspective(1400px) rotateY(-90deg)', opacity: 0, offset: 0.5 },
          { transform: 'perspective(1400px) rotateY(-90deg)', opacity: 0, offset: 1 },
        ],
        inKeyframes: [
          { transform: 'perspective(1400px) rotateY(90deg)', opacity: 0, offset: 0 },
          { transform: 'perspective(1400px) rotateY(90deg)', opacity: 0, offset: 0.5 },
          { transform: 'perspective(1400px) rotateY(0deg)', opacity: 1, offset: 1 },
        ],
      };
    default:
      return null;
  }
}
