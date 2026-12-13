import { describe, it, expect } from 'vitest';
import {
  ENTRY_ANIMATIONS_CATALOG,
  EXIT_ANIMATIONS_CATALOG,
  MOTION_ANIMATIONS_CATALOG,
  computePageRuntimeTransforms,
  evaluateObjectAnimationAtStep,
  getAnimationCatalogItem,
  getNextAnimationOrder,
  getPageAnimationSteps,
  getSlideMaxAnimationStep,
  hasLessonAnimations,
  sampleMotionPathPoint,
  simplifyPathPoints,
  stripLessonAnimations,
} from '../src/renderer/utils/elementAnimationEngine';
import { documentReducer, initialDocumentState } from '../src/renderer/store/documentStore';
import type { LessonDocument, Page, ShapeObject } from '../src/shared/types';

function makeRect(overrides: Partial<ShapeObject> = {}): ShapeObject {
  return {
    id: 'rect-1',
    type: 'shape',
    shapeType: 'rect',
    x: 400,
    y: 300,
    width: 240,
    height: 140,
    fillColor: '#38bdf8',
    fillOpacity: 0.25,
    strokeColor: '#ffffff',
    strokeWidth: 3,
    strokeOpacity: 1,
    strokeStyle: 'solid',
    locked: false,
    layerId: 'shapes',
    ...overrides,
  };
}

function makePage(objects: ShapeObject[]): Page {
  return {
    id: 'page-1',
    title: 'Slide 1',
    width: 1920,
    height: 1080,
    background: { type: 'solid', color: '#1b4332' },
    layers: [
      { id: 'shapes', name: 'Shapes', visible: true, locked: false, opacity: 1, order: 2 },
    ],
    objects,
  };
}

describe('Phase 1 & 2: Per-Element Entry Animations, Locked Containers & Clean Backup', () => {
  it('exposes expanded entrance and exit animation catalogs', () => {
    const entryEffects = ENTRY_ANIMATIONS_CATALOG.map((item) => item.effect);
    expect(entryEffects).toEqual([
      'appear',
      'fade-in',
      'float-up',
      'float-down',
      'wipe-right',
      'wipe-down',
      'typewriter',
      'fly-in-left',
      'fly-in-right',
      'fly-in-up',
      'fly-in-down',
      'zoom-in',
      'pop-bounce',
      'spin-in',
    ]);

    const exitEffects = EXIT_ANIMATIONS_CATALOG.map((item) => item.effect);
    expect(exitEffects).toContain('disappear');
    expect(exitEffects).toContain('fade-out');
    expect(exitEffects).toContain('zoom-out');
    expect(getAnimationCatalogItem('typewriter')?.label).toBe('Typing Reveal');
  });

  it('evaluates float-up, wipe-right, typewriter, and multi-step Entry -> Exit on the same element', () => {
    const multiObj = makeRect({
      id: 'multi-1',
      animations: [
        {
          id: 's1',
          order: 1,
          category: 'entry',
          effect: 'wipe-right',
          durationMs: 560,
          easing: 'linear',
          trigger: 'onClick',
        },
        {
          id: 's2',
          order: 2,
          category: 'exit',
          effect: 'fade-out',
          durationMs: 420,
          easing: 'linear',
          trigger: 'onClick',
        },
      ],
    });

    // Step 0: hidden in presentation mode
    expect(evaluateObjectAnimationAtStep(multiObj, 0, null, 1, { width: 1920, height: 1080 }, false).visible).toBe(false);

    // Step 1 mid-wipe: partially clipped from right
    const wipeMid = evaluateObjectAnimationAtStep(multiObj, 1, 1, 0.5, { width: 1920, height: 1080 }, false);
    expect(wipeMid.visible).toBe(true);
    expect(wipeMid.clipRight).toBeCloseTo(0.5, 2);

    // Step 1 settled: fully visible
    const step1Done = evaluateObjectAnimationAtStep(multiObj, 1, null, 1, { width: 1920, height: 1080 }, false);
    expect(step1Done.visible).toBe(true);
    expect(step1Done.opacity).toBe(1);

    // Step 2 mid-exit: fading out
    const exitMid = evaluateObjectAnimationAtStep(multiObj, 2, 2, 0.5, { width: 1920, height: 1080 }, false);
    expect(exitMid.visible).toBe(true);
    expect(exitMid.opacity).toBeCloseTo(0.5, 2);

    // Step 2 settled: invisible
    const step2Done = evaluateObjectAnimationAtStep(multiObj, 2, null, 1, { width: 1920, height: 1080 }, false);
    expect(step2Done.visible).toBe(false);
    expect(step2Done.opacity).toBe(0);

    // Typewriter progress check
    const typingObj = makeRect({
      id: 'typing-1',
      animations: [
        {
          id: 'tw-1',
          order: 1,
          category: 'entry',
          effect: 'typewriter',
          durationMs: 900,
          easing: 'linear',
          trigger: 'onClick',
        },
      ],
    });
    const twMid = evaluateObjectAnimationAtStep(typingObj, 1, 1, 0.4, { width: 1920, height: 1080 }, false);
    expect(twMid.typewriterProgress).toBeCloseTo(0.4, 2);
  });

  it('hides unrevealed elements in presentation mode and shows soft ghost at step 0 in edit mode without mutating coordinates', () => {
    const rect = makeRect({
      animations: [
        {
          id: 'anim-1',
          order: 1,
          category: 'entry',
          effect: 'fly-in-left',
          durationMs: 480,
          easing: 'ease-out',
          trigger: 'onClick',
        },
      ],
    });

    const editGhost = evaluateObjectAnimationAtStep(rect, 0, null, 1, { width: 1920, height: 1080 }, true);
    expect(editGhost.visible).toBe(true);
    expect(editGhost.isAuthoringGhost).toBe(true);
    expect(editGhost.opacity).toBeCloseTo(0.48, 2);

    const presHidden = evaluateObjectAnimationAtStep(rect, 0, null, 1, { width: 1920, height: 1080 }, false);
    expect(presHidden.visible).toBe(false);
    expect(presHidden.opacity).toBe(0);

    const midAnim = evaluateObjectAnimationAtStep(rect, 1, 1, 0.5, { width: 1920, height: 1080 }, false);
    expect(midAnim.visible).toBe(true);
    expect(midAnim.dx).toBeLessThan(0);
    expect(midAnim.opacity).toBeGreaterThan(0.5);

    const settled = evaluateObjectAnimationAtStep(rect, 1, null, 1, { width: 1920, height: 1080 }, false);
    expect(settled.dx).toBe(0);
    expect(settled.dy).toBe(0);
    expect(settled.scale).toBe(1);
    expect(settled.opacity).toBe(1);
    expect(settled.visible).toBe(true);

    // Stored object geometry remains 100% untouched
    expect(rect.x).toBe(400);
    expect(rect.y).toBe(300);
    expect(rect.width).toBe(240);
    expect(rect.height).toBe(140);
  });

  it('executes animations on locked containers (locked: true)', () => {
    const lockedCard = makeRect({
      id: 'locked-card',
      locked: true,
      animations: [
        {
          id: 'anim-locked',
          order: 2,
          category: 'entry',
          effect: 'pop-bounce',
          durationMs: 520,
          easing: 'spring',
          trigger: 'onClick',
        },
      ],
    });
    const page = makePage([lockedCard]);

    const steps = getPageAnimationSteps(page);
    expect(steps).toHaveLength(1);
    expect(steps[0].locked).toBe(true);
    expect(getSlideMaxAnimationStep(page)).toBe(2);
    expect(getNextAnimationOrder(page)).toBe(3);

    const step1 = computePageRuntimeTransforms(page, 1, null, 1, false).get('locked-card');
    expect(step1?.visible).toBe(false);

    const step2Mid = computePageRuntimeTransforms(page, 2, 2, 0.5, false).get('locked-card');
    expect(step2Mid?.visible).toBe(true);
    expect(step2Mid?.scale).toBeGreaterThan(0.25);

    const step2Done = computePageRuntimeTransforms(page, 2, null, 1, false).get('locked-card');
    expect(step2Done?.visible).toBe(true);
    expect(step2Done?.opacity).toBe(1);
    expect(step2Done?.scale).toBe(1);
  });

  it('produces a clean backup copy with all animations stripped while preserving static placement', () => {
    const animatedObj = makeRect({
      id: 'obj-a',
      x: 512,
      y: 256,
      locked: true,
      animations: [
        {
          id: 'a1',
          order: 1,
          category: 'entry',
          effect: 'zoom-in',
          durationMs: 420,
          easing: 'ease-out',
          trigger: 'onClick',
        },
      ],
    });

    const lesson: LessonDocument = {
      ...initialDocumentState.lesson,
      pages: [makePage([animatedObj])],
    };

    expect(hasLessonAnimations(lesson)).toBe(true);

    const clean = stripLessonAnimations(lesson);
    expect(hasLessonAnimations(clean)).toBe(false);
    expect(clean.pages[0].objects[0].animations).toBeUndefined();
    expect((clean.pages[0].objects[0] as ShapeObject).x).toBe(512);
    expect((clean.pages[0].objects[0] as ShapeObject).y).toBe(256);
    expect(clean.pages[0].objects[0].locked).toBe(true);

    // Original lesson still retains animations
    expect(hasLessonAnimations(lesson)).toBe(true);
  });

  it('updates and clears animations in documentReducer without mutating object geometry', () => {
    const obj = makeRect();
    let state = {
      ...initialDocumentState,
      lesson: {
        ...initialDocumentState.lesson,
        pages: [makePage([obj])],
      },
    };

    state = documentReducer(state, {
      type: 'SET_OBJECT_ANIMATIONS',
      pageIndex: 0,
      objectId: obj.id,
      animations: [
        {
          id: 'step-1',
          order: 1,
          category: 'entry',
          effect: 'fade-in',
          durationMs: 420,
          easing: 'ease-out',
          trigger: 'onClick',
        },
      ],
    });

    expect(state.isDirty).toBe(true);
    expect(state.lesson.pages[0].objects[0].animations).toHaveLength(1);
    expect((state.lesson.pages[0].objects[0] as ShapeObject).x).toBe(400);

    state = documentReducer(state, {
      type: 'CLEAR_PAGE_ANIMATIONS',
      pageIndex: 0,
    });

    expect(state.lesson.pages[0].objects[0].animations).toBeUndefined();
  });

  it('chains Entry + cumulative Motion Paths + Exit without mutating element coordinates', () => {
    const mover = makeRect({
      id: 'mover-1',
      x: 300,
      y: 250,
      animations: [
        {
          id: 'm-1',
          order: 1,
          category: 'entry',
          effect: 'fade-in',
          durationMs: 400,
          easing: 'linear',
          trigger: 'onClick',
        },
        {
          id: 'm-2',
          order: 2,
          category: 'motion',
          effect: 'move-line-right',
          durationMs: 600,
          easing: 'linear',
          trigger: 'onClick',
          pathPoints: [{ x: 0, y: 0 }, { x: 200, y: 0 }],
        },
        {
          id: 'm-3',
          order: 3,
          category: 'motion',
          effect: 'move-custom-path',
          durationMs: 700,
          easing: 'linear',
          trigger: 'onClick',
          smoothCurve: true,
          pathPoints: [{ x: 0, y: 0 }, { x: 80, y: -60 }, { x: 150, y: 100 }],
        },
        {
          id: 'm-4',
          order: 4,
          category: 'exit',
          effect: 'disappear',
          durationMs: 60,
          easing: 'linear',
          trigger: 'onClick',
        },
      ],
    });

    expect(MOTION_ANIMATIONS_CATALOG.some((m) => m.effect === 'move-custom-path')).toBe(true);
    const midArc = sampleMotionPathPoint([{ x: 0, y: 0 }, { x: 100, y: -100 }, { x: 200, y: 0 }], 0.5, true);
    expect(midArc.x).toBeCloseTo(100, 0);
    expect(midArc.y).toBeLessThan(-50);

    const simplified = simplifyPathPoints(
      [{ x: 0, y: 0 }, { x: 50, y: 1 }, { x: 100, y: 0 }, { x: 200, y: 150 }],
      5
    );
    expect(simplified.length).toBeLessThan(4);

    // Step 2 mid: halfway across first path (+100, 0)
    const step2Mid = evaluateObjectAnimationAtStep(mover, 2, 2, 0.5, { width: 1920, height: 1080 }, false);
    expect(step2Mid.dx).toBeCloseTo(100, 1);
    expect(step2Mid.dy).toBeCloseTo(0, 1);

    // Step 3 settled: cumulative displacement (200 + 150 = 350, 0 + 100 = 100)
    const step3Done = evaluateObjectAnimationAtStep(mover, 3, null, 1, { width: 1920, height: 1080 }, false);
    expect(step3Done.dx).toBeCloseTo(350, 1);
    expect(step3Done.dy).toBeCloseTo(100, 1);
    expect(step3Done.visible).toBe(true);

    // Step 4 settled: hidden
    const step4Done = evaluateObjectAnimationAtStep(mover, 4, null, 1, { width: 1920, height: 1080 }, false);
    expect(step4Done.visible).toBe(false);

    // Coordinates untouched
    expect(mover.x).toBe(300);
    expect(mover.y).toBe(250);
  });

  it('dims non-focused elements softly in Edit-mode Sequence Focus Mode while keeping focused transition crisp', () => {
    const objA = makeRect({
      id: 'obj-a',
      animations: [{ id: 'a1', order: 1, category: 'entry', effect: 'fade-in', durationMs: 400, trigger: 'onClick' }],
    });
    const objB = makeRect({
      id: 'obj-b',
      animations: [{ id: 'b1', order: 3, category: 'entry', effect: 'zoom-in', durationMs: 400, trigger: 'onClick' }],
    });
    const page = makePage([objA, objB]);

    // Click Step 3 (obj-b) directly while Sequence Pane is open
    const transforms = computePageRuntimeTransforms(page, 3, 3, 1, true, 'obj-b');
    expect(transforms.get('obj-a')?.visible).toBe(true);
    expect(transforms.get('obj-a')?.opacity).toBeLessThan(0.5);
    expect(transforms.get('obj-b')?.visible).toBe(true);
    expect(transforms.get('obj-b')?.opacity).toBe(1);

    // Click Step 1 (obj-a) directly: obj-b (order 3) stays translucent instead of disappearing
    const transformsFocusA = computePageRuntimeTransforms(page, 1, 1, 1, true, 'obj-a');
    expect(transformsFocusA.get('obj-a')?.opacity).toBe(1);
    expect(transformsFocusA.get('obj-b')?.visible).toBe(true);
    expect(transformsFocusA.get('obj-b')?.isAuthoringGhost).toBe(true);
    expect(transformsFocusA.get('obj-b')?.opacity).toBeCloseTo(0.28, 2);
  });
});
