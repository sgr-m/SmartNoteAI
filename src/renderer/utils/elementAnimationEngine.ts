import type {
  CanvasObject,
  ElementAnimationCategory,
  ElementAnimationEasing,
  ElementAnimationEffect,
  ElementAnimationStep,
  EntryAnimationEffect,
  ExitAnimationEffect,
  GroupObject,
  LessonDocument,
  MotionPathEffect,
  Page,
  Point,
  StrokeObject,
} from '../../shared/types';

export interface AnimationCatalogItem {
  effect: ElementAnimationEffect;
  category: ElementAnimationCategory;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  defaultDurationMs: number;
  defaultEasing: ElementAnimationEasing;
  smoothCurve?: boolean;
}

export type EntryAnimationCatalogItem = AnimationCatalogItem & {
  effect: EntryAnimationEffect;
  category: 'entry';
};

export type MotionAnimationCatalogItem = AnimationCatalogItem & {
  effect: MotionPathEffect;
  category: 'motion';
};

export type ExitAnimationCatalogItem = AnimationCatalogItem & {
  effect: ExitAnimationEffect;
  category: 'exit';
};

export const ENTRY_ANIMATIONS_CATALOG: EntryAnimationCatalogItem[] = [
  {
    effect: 'appear',
    category: 'entry',
    label: 'Appear',
    shortLabel: 'Appear',
    icon: '⚡',
    description: 'Appears immediately on click',
    defaultDurationMs: 60,
    defaultEasing: 'linear',
  },
  {
    effect: 'fade-in',
    category: 'entry',
    label: 'Fade In',
    shortLabel: 'Fade In',
    icon: '◐',
    description: 'Smoothly fades from transparent to visible',
    defaultDurationMs: 420,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'float-up',
    category: 'entry',
    label: 'Float Up',
    shortLabel: 'Float Up',
    icon: '↥',
    description: 'Gently floats upward while fading in',
    defaultDurationMs: 520,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'float-down',
    category: 'entry',
    label: 'Float Down',
    shortLabel: 'Float Down',
    icon: '↧',
    description: 'Gently floats downward while fading in',
    defaultDurationMs: 520,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'wipe-right',
    category: 'entry',
    label: 'Wipe Left → Right',
    shortLabel: 'Left → Right',
    icon: '↦',
    description: 'Reveals smoothly from left to right',
    defaultDurationMs: 560,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'wipe-down',
    category: 'entry',
    label: 'Wipe Top → Bottom',
    shortLabel: 'Top → Down',
    icon: '⇣',
    description: 'Reveals smoothly from top to bottom',
    defaultDurationMs: 520,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'typewriter',
    category: 'entry',
    label: 'Typing Reveal',
    shortLabel: 'Typing',
    icon: '⌨',
    description: 'Types text out progressively left-to-right',
    defaultDurationMs: 900,
    defaultEasing: 'linear',
  },
  {
    effect: 'fly-in-left',
    category: 'entry',
    label: 'Fly In (From Left)',
    shortLabel: 'Fly Left',
    icon: '→',
    description: 'Slides onto the board from the left edge',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'fly-in-right',
    category: 'entry',
    label: 'Fly In (From Right)',
    shortLabel: 'Fly Right',
    icon: '←',
    description: 'Slides onto the board from the right edge',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'fly-in-up',
    category: 'entry',
    label: 'Fly In (From Bottom)',
    shortLabel: 'Fly Up',
    icon: '↑',
    description: 'Rises into position from below',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'fly-in-down',
    category: 'entry',
    label: 'Fly In (From Top)',
    shortLabel: 'Fly Down',
    icon: '↓',
    description: 'Drops into position from above',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'zoom-in',
    category: 'entry',
    label: 'Zoom In',
    shortLabel: 'Zoom In',
    icon: '⊕',
    description: 'Scales smoothly up from its center point',
    defaultDurationMs: 420,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'pop-bounce',
    category: 'entry',
    label: 'Pop Bounce',
    shortLabel: 'Bounce',
    icon: '◎',
    description: 'Pops in with an elastic spring bounce',
    defaultDurationMs: 520,
    defaultEasing: 'spring',
  },
  {
    effect: 'spin-in',
    category: 'entry',
    label: 'Spin In',
    shortLabel: 'Spin In',
    icon: '↻',
    description: 'Spins and scales smoothly into place',
    defaultDurationMs: 520,
    defaultEasing: 'ease-out',
  },
];

export const MOTION_ANIMATIONS_CATALOG: MotionAnimationCatalogItem[] = [
  {
    effect: 'move-line-right',
    category: 'motion',
    label: 'Move Right',
    shortLabel: 'Move Right',
    icon: '⟶',
    description: 'Moves element smoothly in a straight line to the right',
    defaultDurationMs: 650,
    defaultEasing: 'ease-in-out',
    smoothCurve: false,
  },
  {
    effect: 'move-line-left',
    category: 'motion',
    label: 'Move Left',
    shortLabel: 'Move Left',
    icon: '⟵',
    description: 'Moves element smoothly in a straight line to the left',
    defaultDurationMs: 650,
    defaultEasing: 'ease-in-out',
    smoothCurve: false,
  },
  {
    effect: 'move-line-up',
    category: 'motion',
    label: 'Move Up',
    shortLabel: 'Move Up',
    icon: '↑',
    description: 'Moves element smoothly upward along a straight path',
    defaultDurationMs: 650,
    defaultEasing: 'ease-in-out',
    smoothCurve: false,
  },
  {
    effect: 'move-line-down',
    category: 'motion',
    label: 'Move Down',
    shortLabel: 'Move Down',
    icon: '↓',
    description: 'Moves element smoothly downward along a straight path',
    defaultDurationMs: 650,
    defaultEasing: 'ease-in-out',
    smoothCurve: false,
  },
  {
    effect: 'move-arc',
    category: 'motion',
    label: 'Arc Path',
    shortLabel: 'Arc Path',
    icon: '⌒',
    description: 'Glides smoothly along an upward curved arc',
    defaultDurationMs: 800,
    defaultEasing: 'ease-in-out',
    smoothCurve: true,
  },
  {
    effect: 'move-wave',
    category: 'motion',
    label: 'Wave Path',
    shortLabel: 'Wave Path',
    icon: '∿',
    description: 'Follows a smooth S-wave trajectory across the board',
    defaultDurationMs: 950,
    defaultEasing: 'ease-in-out',
    smoothCurve: true,
  },
  {
    effect: 'move-loop',
    category: 'motion',
    label: 'Loop Path',
    shortLabel: 'Loop Orbit',
    icon: '⟳',
    description: 'Orbits smoothly in a loop and returns to its position',
    defaultDurationMs: 1100,
    defaultEasing: 'ease-in-out',
    smoothCurve: true,
  },
  {
    effect: 'move-custom-path',
    category: 'motion',
    label: 'Draw Custom Path',
    shortLabel: 'Draw Path',
    icon: '✎',
    description: 'Draw any freehand trajectory directly on the board',
    defaultDurationMs: 900,
    defaultEasing: 'ease-in-out',
    smoothCurve: true,
  },
];

export const EXIT_ANIMATIONS_CATALOG: ExitAnimationCatalogItem[] = [
  {
    effect: 'disappear',
    category: 'exit',
    label: 'Disappear',
    shortLabel: 'Disappear',
    icon: '⊘',
    description: 'Hides immediately on click',
    defaultDurationMs: 60,
    defaultEasing: 'linear',
  },
  {
    effect: 'fade-out',
    category: 'exit',
    label: 'Fade Out',
    shortLabel: 'Fade Out',
    icon: '◑',
    description: 'Smoothly fades away until invisible',
    defaultDurationMs: 420,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'float-out-up',
    category: 'exit',
    label: 'Float Out Up',
    shortLabel: 'Float Up',
    icon: '↥',
    description: 'Gently floats upward while fading away',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'float-out-down',
    category: 'exit',
    label: 'Float Out Down',
    shortLabel: 'Float Down',
    icon: '↧',
    description: 'Gently sinks downward while fading away',
    defaultDurationMs: 480,
    defaultEasing: 'ease-out',
  },
  {
    effect: 'fly-out-left',
    category: 'exit',
    label: 'Fly Out Left',
    shortLabel: 'Fly Left',
    icon: '←',
    description: 'Slides off the board to the left',
    defaultDurationMs: 460,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'fly-out-right',
    category: 'exit',
    label: 'Fly Out Right',
    shortLabel: 'Fly Right',
    icon: '→',
    description: 'Slides off the board to the right',
    defaultDurationMs: 460,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'fly-out-up',
    category: 'exit',
    label: 'Fly Out Up',
    shortLabel: 'Fly Up',
    icon: '↑',
    description: 'Slides off the top of the board',
    defaultDurationMs: 460,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'fly-out-down',
    category: 'exit',
    label: 'Fly Out Down',
    shortLabel: 'Fly Down',
    icon: '↓',
    description: 'Slides off the bottom of the board',
    defaultDurationMs: 460,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'wipe-out-left',
    category: 'exit',
    label: 'Wipe Out',
    shortLabel: 'Wipe Out',
    icon: '⇤',
    description: 'Erases progressively from left to right',
    defaultDurationMs: 500,
    defaultEasing: 'ease-in-out',
  },
  {
    effect: 'zoom-out',
    category: 'exit',
    label: 'Zoom Out',
    shortLabel: 'Zoom Out',
    icon: '⊖',
    description: 'Shrinks smoothly to its center and disappears',
    defaultDurationMs: 400,
    defaultEasing: 'ease-out',
  },
];

export function getAnimationCatalogItem(effect: ElementAnimationEffect): AnimationCatalogItem | undefined {
  return (
    ENTRY_ANIMATIONS_CATALOG.find((item) => item.effect === effect) ||
    MOTION_ANIMATIONS_CATALOG.find((item) => item.effect === effect) ||
    EXIT_ANIMATIONS_CATALOG.find((item) => item.effect === effect)
  );
}

export function getDefaultMotionPathPoints(effect: MotionPathEffect): Point[] {
  switch (effect) {
    case 'move-line-right':
      return [{ x: 0, y: 0 }, { x: 260, y: 0 }];
    case 'move-line-left':
      return [{ x: 0, y: 0 }, { x: -260, y: 0 }];
    case 'move-line-up':
      return [{ x: 0, y: 0 }, { x: 0, y: -200 }];
    case 'move-line-down':
      return [{ x: 0, y: 0 }, { x: 0, y: 200 }];
    case 'move-arc':
      return [{ x: 0, y: 0 }, { x: 140, y: -140 }, { x: 280, y: 0 }];
    case 'move-wave':
      return [{ x: 0, y: 0 }, { x: 95, y: -85 }, { x: 195, y: 85 }, { x: 290, y: 0 }];
    case 'move-loop':
      return [
        { x: 0, y: 0 },
        { x: 110, y: -90 },
        { x: 220, y: 0 },
        { x: 110, y: 90 },
        { x: 0, y: 0 },
      ];
    case 'move-custom-path':
    default:
      return [{ x: 0, y: 0 }, { x: 220, y: -70 }];
  }
}

function catmullRomValue(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Generates a dense polyline for smooth rendering and arc-length sampling of a motion path.
 */
export function getMotionPathPolyline(
  rawPoints: Point[],
  smoothCurve = false,
  samplesPerSegment = 14
): Point[] {
  const pts = rawPoints.length >= 2 ? rawPoints : [{ x: 0, y: 0 }, { x: 200, y: 0 }];
  if (!smoothCurve || pts.length < 3) {
    return pts;
  }

  const result: Point[] = [];
  const segCount = pts.length - 1;
  for (let i = 0; i < segCount; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const steps = i === segCount - 1 ? samplesPerSegment : samplesPerSegment;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      result.push({
        x: catmullRomValue(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRomValue(p0.y, p1.y, p2.y, p3.y, t),
      });
    }
  }
  result.push(pts[pts.length - 1]);
  return result;
}

/**
 * Samples a point along a motion path at normalized progress `t in [0, 1]` using arc-length parameterization.
 */
export function sampleMotionPathPoint(
  rawPoints: Point[],
  progress: number,
  smoothCurve = false
): Point {
  const p = clamp01(progress);
  const poly = getMotionPathPolyline(rawPoints, smoothCurve, 16);
  if (poly.length === 0) return { x: 0, y: 0 };
  if (poly.length === 1 || p <= 0) return { ...poly[0] };
  if (p >= 1) return { ...poly[poly.length - 1] };

  const cumLen: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < poly.length; i++) {
    const dx = poly[i].x - poly[i - 1].x;
    const dy = poly[i].y - poly[i - 1].y;
    totalLen += Math.hypot(dx, dy);
    cumLen.push(totalLen);
  }
  if (totalLen < 1e-3) return { ...poly[poly.length - 1] };

  const targetDist = p * totalLen;
  for (let i = 1; i < cumLen.length; i++) {
    if (cumLen[i] >= targetDist) {
      const segStart = cumLen[i - 1];
      const segLen = Math.max(1e-6, cumLen[i] - segStart);
      const localT = (targetDist - segStart) / segLen;
      return {
        x: poly[i - 1].x + (poly[i].x - poly[i - 1].x) * localT,
        y: poly[i - 1].y + (poly[i].y - poly[i - 1].y) * localT,
      };
    }
  }
  return { ...poly[poly.length - 1] };
}

function perpDist(pt: Point, lineStart: Point, lineEnd: Point): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(pt.x - lineStart.x, pt.y - lineStart.y);
  const t = Math.max(0, Math.min(1, ((pt.x - lineStart.x) * dx + (pt.y - lineStart.y) * dy) / lenSq));
  return Math.hypot(pt.x - (lineStart.x + t * dx), pt.y - (lineStart.y + t * dy));
}

export function simplifyPathPoints(points: Point[], tolerance = 8): Point[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let idx = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpDist(points[i], points[0], points[end]);
    if (d > maxDist) {
      maxDist = d;
      idx = i;
    }
  }
  if (maxDist > tolerance) {
    const left = simplifyPathPoints(points.slice(0, idx + 1), tolerance);
    const right = simplifyPathPoints(points.slice(idx), tolerance);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[end]];
}

export interface ElementRuntimeTransform {
  dx: number;
  dy: number;
  scale: number;
  rotationDeg: number;
  opacity: number;
  visible: boolean;
  isAuthoringGhost: boolean;
  stepNumbers: number[];
  clipLeft?: number;
  clipRight?: number;
  clipBottom?: number;
  typewriterProgress?: number;
}

export interface OrderedSlideAnimationStep {
  stepId: string;
  objectId: string;
  order: number;
  step: ElementAnimationStep;
  locked: boolean;
}

export interface SlidePageBounds {
  width: number;
  height: number;
}

function clamp01(t: number): number {
  if (!Number.isFinite(t)) return 1;
  return Math.max(0, Math.min(1, t));
}

export function applyAnimationEasing(t: number, easing: ElementAnimationEasing = 'ease-out'): number {
  const p = clamp01(t);
  switch (easing) {
    case 'linear':
      return p;
    case 'ease-in-out':
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    case 'spring': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    }
    case 'ease-out':
    default:
      return 1 - Math.pow(1 - p, 3);
  }
}

export function getObjectCenterAndSize(obj: CanvasObject): { cx: number; cy: number; width: number; height: number } {
  if (obj.type === 'stroke') {
    const b = (obj as StrokeObject).bbox;
    return {
      cx: b.x + b.width / 2,
      cy: b.y + b.height / 2,
      width: b.width,
      height: b.height,
    };
  }
  if (obj.type === 'group') {
    const b = (obj as GroupObject).bbox;
    return {
      cx: b.x + b.width / 2,
      cy: b.y + b.height / 2,
      width: b.width,
      height: b.height,
    };
  }
  const w = Math.max(1, obj.width || 1);
  const h = Math.max(1, obj.height || 1);
  return {
    cx: obj.x + w / 2,
    cy: obj.y + h / 2,
    width: w,
    height: h,
  };
}

/**
 * Collects all animation steps configured on objects in a page (including locked elements!).
 */
export function getPageAnimationSteps(page: Page | null | undefined): OrderedSlideAnimationStep[] {
  if (!page || !Array.isArray(page.objects)) return [];
  const raw: Array<OrderedSlideAnimationStep & { objIdx: number; stepIdx: number }> = [];

  page.objects.forEach((obj, objIdx) => {
    const list = obj.animations;
    if (!Array.isArray(list) || list.length === 0) return;
    list.forEach((step, stepIdx) => {
      if (!step) return;
      raw.push({
        stepId: step.id,
        objectId: obj.id,
        order: Number.isFinite(step.order) ? Math.max(1, Math.round(step.order)) : objIdx + 1,
        step,
        locked: Boolean(obj.locked),
        objIdx,
        stepIdx,
      });
    });
  });

  raw.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    if (a.objIdx !== b.objIdx) return a.objIdx - b.objIdx;
    return a.stepIdx - b.stepIdx;
  });

  return raw.map(({ stepId, objectId, order, step, locked }) => ({
    stepId,
    objectId,
    order,
    step,
    locked,
  }));
}

export function getNextAnimationOrder(page: Page | null | undefined): number {
  const steps = getPageAnimationSteps(page);
  if (steps.length === 0) return 1;
  return Math.max(...steps.map((s) => s.order)) + 1;
}

export function getSlideMaxAnimationStep(page: Page | null | undefined): number {
  const steps = getPageAnimationSteps(page);
  if (steps.length === 0) return 0;
  return Math.max(...steps.map((s) => s.order));
}

export function hasPageAnimations(page: Page | null | undefined): boolean {
  return getPageAnimationSteps(page).length > 0;
}

export function hasLessonAnimations(lesson: LessonDocument | null | undefined): boolean {
  if (!lesson || !Array.isArray(lesson.pages)) return false;
  return lesson.pages.some((p) => hasPageAnimations(p));
}

function stripObjectAnimations(obj: CanvasObject): CanvasObject {
  const cloned = JSON.parse(JSON.stringify(obj)) as CanvasObject;
  if ('animations' in cloned) {
    delete cloned.animations;
  }
  if (cloned.type === 'group' && Array.isArray((cloned as GroupObject).objects)) {
    (cloned as GroupObject).objects = (cloned as GroupObject).objects.map(stripObjectAnimations);
  }
  return cloned;
}

export function stripPageAnimations(page: Page): Page {
  return {
    ...JSON.parse(JSON.stringify(page)),
    objects: Array.isArray(page.objects) ? page.objects.map(stripObjectAnimations) : [],
  };
}

/**
 * Produces a deep copy of a LessonDocument with all element animations stripped,
 * guaranteeing exact static element coordinates/placements are preserved intact.
 */
export function stripLessonAnimations(lesson: LessonDocument): LessonDocument {
  const cloned = JSON.parse(JSON.stringify(lesson)) as LessonDocument;
  cloned.pages = Array.isArray(cloned.pages) ? cloned.pages.map(stripPageAnimations) : [];
  return cloned;
}

const IDENTITY_TRANSFORM: ElementRuntimeTransform = {
  dx: 0,
  dy: 0,
  scale: 1,
  rotationDeg: 0,
  opacity: 1,
  visible: true,
  isAuthoringGhost: false,
  stepNumbers: [],
};

function evaluateEntryFrame(
  obj: CanvasObject,
  step: ElementAnimationStep,
  linearProgress: number,
  pageBounds: SlidePageBounds,
  stepNumbers: number[],
  baseDx: number,
  baseDy: number
): ElementRuntimeTransform {
  const eased = applyAnimationEasing(
    linearProgress,
    step.easing || (step.effect === 'pop-bounce' ? 'spring' : 'ease-out')
  );
  const linearP = clamp01(linearProgress);
  const { cx, cy, width, height } = getObjectCenterAndSize(obj);
  const pageW = Math.max(640, pageBounds.width || 1920);
  const pageH = Math.max(480, pageBounds.height || 1080);

  let dx = baseDx;
  let dy = baseDy;
  let scale = 1;
  let rotationDeg = 0;
  let opacity = 1;
  let clipRight: number | undefined;
  let clipBottom: number | undefined;
  let typewriterProgress: number | undefined;

  switch (step.effect) {
    case 'appear':
      opacity = linearP >= 0.05 ? 1 : 0;
      break;
    case 'fade-in':
      opacity = eased;
      break;
    case 'float-up':
      dy = baseDy + 54 * (1 - eased);
      opacity = Math.min(1, linearP * 1.4);
      break;
    case 'float-down':
      dy = baseDy - 54 * (1 - eased);
      opacity = Math.min(1, linearP * 1.4);
      break;
    case 'wipe-right':
      clipRight = Math.max(0, Math.min(1, 1 - eased));
      break;
    case 'wipe-down':
      clipBottom = Math.max(0, Math.min(1, 1 - eased));
      break;
    case 'typewriter':
      typewriterProgress = linearP;
      break;
    case 'fly-in-left': {
      const dist = Math.max(260, Math.min(pageW * 0.75, cx + width * 0.6 + 80));
      dx = baseDx - dist * (1 - eased);
      opacity = Math.min(1, linearP * 2.5);
      break;
    }
    case 'fly-in-right': {
      const dist = Math.max(260, Math.min(pageW * 0.75, pageW - cx + width * 0.6 + 80));
      dx = baseDx + dist * (1 - eased);
      opacity = Math.min(1, linearP * 2.5);
      break;
    }
    case 'fly-in-up': {
      const dist = Math.max(220, Math.min(pageH * 0.75, pageH - cy + height * 0.6 + 80));
      dy = baseDy + dist * (1 - eased);
      opacity = Math.min(1, linearP * 2.5);
      break;
    }
    case 'fly-in-down': {
      const dist = Math.max(220, Math.min(pageH * 0.75, cy + height * 0.6 + 80));
      dy = baseDy - dist * (1 - eased);
      opacity = Math.min(1, linearP * 2.5);
      break;
    }
    case 'zoom-in': {
      scale = 0.2 + 0.8 * eased;
      opacity = Math.min(1, linearP * 2);
      break;
    }
    case 'pop-bounce': {
      scale = Math.max(0.05, 0.25 + 0.75 * eased);
      opacity = Math.min(1, linearP * 2.4);
      break;
    }
    case 'spin-in': {
      scale = 0.25 + 0.75 * eased;
      rotationDeg = -180 * (1 - eased);
      opacity = Math.min(1, linearP * 1.8);
      break;
    }
  }

  return {
    dx,
    dy,
    scale,
    rotationDeg,
    opacity: Math.max(0, Math.min(1, opacity)),
    visible: opacity > 0.005,
    isAuthoringGhost: false,
    stepNumbers,
    clipRight,
    clipBottom,
    typewriterProgress,
  };
}

function evaluateExitFrame(
  obj: CanvasObject,
  step: ElementAnimationStep,
  linearProgress: number,
  pageBounds: SlidePageBounds,
  stepNumbers: number[],
  baseDx: number,
  baseDy: number
): ElementRuntimeTransform {
  const eased = applyAnimationEasing(linearProgress, step.easing || 'ease-out');
  const linearP = clamp01(linearProgress);
  const { cx, cy, width, height } = getObjectCenterAndSize(obj);
  const pageW = Math.max(640, pageBounds.width || 1920);
  const pageH = Math.max(480, pageBounds.height || 1080);

  let dx = baseDx;
  let dy = baseDy;
  let scale = 1;
  let opacity = 1;
  let clipLeft: number | undefined;

  switch (step.effect) {
    case 'disappear':
      opacity = linearP >= 0.05 ? 0 : 1;
      break;
    case 'fade-out':
      opacity = 1 - eased;
      break;
    case 'float-out-up':
      dy = baseDy - 54 * eased;
      opacity = Math.max(0, 1 - linearP * 1.15);
      break;
    case 'float-out-down':
      dy = baseDy + 54 * eased;
      opacity = Math.max(0, 1 - linearP * 1.15);
      break;
    case 'fly-out-left': {
      const dist = Math.max(260, Math.min(pageW * 0.75, cx + baseDx + width * 0.6 + 80));
      dx = baseDx - dist * eased;
      opacity = Math.max(0, 1 - Math.max(0, linearP - 0.35) * 1.6);
      break;
    }
    case 'fly-out-right': {
      const dist = Math.max(260, Math.min(pageW * 0.75, pageW - (cx + baseDx) + width * 0.6 + 80));
      dx = baseDx + dist * eased;
      opacity = Math.max(0, 1 - Math.max(0, linearP - 0.35) * 1.6);
      break;
    }
    case 'fly-out-up': {
      const dist = Math.max(220, Math.min(pageH * 0.75, cy + baseDy + height * 0.6 + 80));
      dy = baseDy - dist * eased;
      opacity = Math.max(0, 1 - Math.max(0, linearP - 0.35) * 1.6);
      break;
    }
    case 'fly-out-down': {
      const dist = Math.max(220, Math.min(pageH * 0.75, pageH - (cy + baseDy) + height * 0.6 + 80));
      dy = baseDy + dist * eased;
      opacity = Math.max(0, 1 - Math.max(0, linearP - 0.35) * 1.6);
      break;
    }
    case 'wipe-out-left':
      clipLeft = Math.max(0, Math.min(1, eased));
      break;
    case 'zoom-out':
      scale = Math.max(0.05, 1 - 0.85 * eased);
      opacity = Math.max(0, 1 - linearP * 1.25);
      break;
  }

  return {
    dx,
    dy,
    scale,
    rotationDeg: 0,
    opacity: Math.max(0, Math.min(1, opacity)),
    visible: opacity > 0.005,
    isAuthoringGhost: false,
    stepNumbers,
    clipLeft,
  };
}

/**
 * Evaluates cumulative runtime display transform for a single element at `currentStep`.
 * Supports multi-step chains (Entry -> Motion Path 1 -> Motion Path 2 -> Exit) non-destructively.
 */
export function evaluateObjectAnimationAtStep(
  obj: CanvasObject,
  currentStep: number,
  activeTransitionStep: number | null,
  activeTransitionProgress: number,
  pageBounds: SlidePageBounds,
  isAuthoringPreview: boolean,
  focusObjectId: string | null = null
): ElementRuntimeTransform {
  const steps = Array.isArray(obj.animations)
    ? [...obj.animations].sort((a, b) => a.order - b.order)
    : [];

  if (steps.length === 0) {
    return IDENTITY_TRANSFORM;
  }

  const stepNumbers = steps.map((s) => Math.max(1, Math.round(s.order || 1)));
  const firstStep = steps[0];
  const startsHidden = firstStep.category === 'entry';
  const firstOrder = Math.max(1, Math.round(firstStep.order || 1));
  const isSequenceFocusActive = Boolean(isAuthoringPreview && focusObjectId);
  const isFocusedObject = Boolean(isSequenceFocusActive && obj.id === focusObjectId);

  if (startsHidden && currentStep < firstOrder) {
    if (isAuthoringPreview && (currentStep === 0 || isSequenceFocusActive)) {
      return {
        dx: 0,
        dy: 0,
        scale: 1,
        rotationDeg: 0,
        opacity: isSequenceFocusActive ? 0.28 : 0.48,
        visible: true,
        isAuthoringGhost: true,
        stepNumbers,
      };
    }
    return {
      dx: 0,
      dy: 0,
      scale: 1,
      rotationDeg: 0,
      opacity: 0,
      visible: false,
      isAuthoringGhost: false,
      stepNumbers,
    };
  }

  let baseDx = 0;
  let baseDy = 0;
  let state: ElementRuntimeTransform = {
    dx: 0,
    dy: 0,
    scale: 1,
    rotationDeg: 0,
    opacity: startsHidden ? 0 : 1,
    visible: !startsHidden,
    isAuthoringGhost: false,
    stepNumbers,
  };

  for (const step of steps) {
    const stepOrder = Math.max(1, Math.round(step.order || 1));
    if (stepOrder > currentStep) break;

    const isActivelyPlaying =
      activeTransitionStep === stepOrder &&
      currentStep === stepOrder &&
      activeTransitionProgress < 1;

    if (step.category === 'entry') {
      if (isActivelyPlaying) {
        state = evaluateEntryFrame(obj, step, activeTransitionProgress, pageBounds, stepNumbers, baseDx, baseDy);
      } else {
        state = {
          dx: baseDx,
          dy: baseDy,
          scale: 1,
          rotationDeg: 0,
          opacity: 1,
          visible: true,
          isAuthoringGhost: false,
          stepNumbers,
        };
      }
    } else if (step.category === 'motion') {
      const pts =
        step.pathPoints && step.pathPoints.length >= 2
          ? step.pathPoints
          : getDefaultMotionPathPoints(step.effect as MotionPathEffect);
      const smooth = step.smoothCurve ?? getAnimationCatalogItem(step.effect)?.smoothCurve ?? false;

      if (isActivelyPlaying) {
        const eased = applyAnimationEasing(activeTransitionProgress, step.easing || 'ease-in-out');
        const pt = sampleMotionPathPoint(pts, eased, smooth);
        state = {
          dx: baseDx + pt.x,
          dy: baseDy + pt.y,
          scale: 1,
          rotationDeg: 0,
          opacity: 1,
          visible: true,
          isAuthoringGhost: false,
          stepNumbers,
        };
      } else {
        const endPt = pts[pts.length - 1] || { x: 0, y: 0 };
        baseDx += endPt.x;
        baseDy += endPt.y;
        state = {
          dx: baseDx,
          dy: baseDy,
          scale: 1,
          rotationDeg: 0,
          opacity: 1,
          visible: true,
          isAuthoringGhost: false,
          stepNumbers,
        };
      }
    } else if (step.category === 'exit') {
      if (isActivelyPlaying) {
        state = evaluateExitFrame(obj, step, activeTransitionProgress, pageBounds, stepNumbers, baseDx, baseDy);
      } else {
        state = {
          dx: baseDx,
          dy: baseDy,
          scale: 1,
          rotationDeg: 0,
          opacity: 0,
          visible: false,
          isAuthoringGhost: false,
          stepNumbers,
        };
      }
    }
  }

  // When previewing a specific transition in Edit Mode's Animation Sequence pane:
  // dim non-focused animated elements gently instead of hiding them, while keeping the focused one crisp!
  if (isSequenceFocusActive && !isFocusedObject) {
    if (!state.visible || state.opacity <= 0.005) {
      return {
        ...state,
        opacity: 0.28,
        visible: true,
        isAuthoringGhost: true,
      };
    }
    return {
      ...state,
      opacity: Math.min(state.opacity, 0.42),
    };
  }

  return state;
}

export function computePageRuntimeTransforms(
  page: Page | null | undefined,
  currentStep: number,
  activeTransitionStep: number | null,
  activeTransitionProgress: number,
  isAuthoringPreview: boolean,
  focusObjectId: string | null = null
): Map<string, ElementRuntimeTransform> {
  const result = new Map<string, ElementRuntimeTransform>();
  if (!page || !Array.isArray(page.objects)) return result;

  const bounds: SlidePageBounds = {
    width: page.width || 1920,
    height: page.height || 1080,
  };

  for (const obj of page.objects) {
    if (!obj.animations || obj.animations.length === 0) continue;
    result.set(
      obj.id,
      evaluateObjectAnimationAtStep(
        obj,
        currentStep,
        activeTransitionStep,
        activeTransitionProgress,
        bounds,
        isAuthoringPreview,
        focusObjectId
      )
    );
  }
  return result;
}
