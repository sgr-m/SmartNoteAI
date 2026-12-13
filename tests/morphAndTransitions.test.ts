import { describe, it, expect } from 'vitest';
import { TRANSITIONS_CATALOG, getTransitionMeta } from '../src/shared/transitions';
import { documentReducer, initialDocumentState } from '../src/renderer/store/documentStore';
import {
  easeInOutCubic,
  getTransitionKeyframes,
  interpolateMorphFrame,
  lerpColor,
  matchMorphObjects,
} from '../src/renderer/utils/morphTransition';
import { ShapeObject, StrokeObject, TextObject, TransitionType } from '../src/shared/types';

describe('Slide Transitions Catalog & PowerPoint Morph Engine', () => {
  it('exposes Morph and 15+ transitions in TRANSITIONS_CATALOG', () => {
    const ids = TRANSITIONS_CATALOG.map((t) => t.id);
    expect(ids).toContain('none');
    expect(ids).toContain('morph');
    expect(ids).toContain('fade');
    expect(ids).toContain('push-left');
    expect(ids).toContain('push-right');
    expect(ids).toContain('zoom-in');
    expect(ids).toContain('zoom-out');
    expect(ids).toContain('split');
    expect(ids).toContain('flip');
    expect(TRANSITIONS_CATALOG.length).toBeGreaterThanOrEqual(15);
    expect(getTransitionMeta('morph').name).toBe('Morph');
  });

  it('provides WAAPI keyframes for every visual non-morph transition without throwing', () => {
    const visualTypes: TransitionType[] = [
      'fade',
      'push-left',
      'push-right',
      'push-up',
      'push-down',
      'slide-left',
      'slide-right',
      'slide-up',
      'slide-down',
      'wipe',
      'zoom-in',
      'zoom-out',
      'split',
      'flip',
    ];
    for (const type of visualTypes) {
      const spec = getTransitionKeyframes(type);
      expect(spec).not.toBeNull();
      expect(spec!.inKeyframes.length).toBeGreaterThanOrEqual(2);
    }
    expect(getTransitionKeyframes('none')).toBeNull();
    expect(getTransitionKeyframes('morph')).toBeNull();
  });

  it('preserves morphKey across multi-slide DUPLICATE_PAGE chains and supports SET_ALL_PAGES_TRANSITION', () => {
    const circle: ShapeObject = {
      id: 'shape-1',
      type: 'shape',
      shapeType: 'circle',
      x: 100,
      y: 120,
      width: 100,
      height: 100,
      rotation: 0,
      fillColor: '#38bdf8',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWidth: 2,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: false,
      layerId: 'layer-1',
    };

    let state = documentReducer(initialDocumentState, {
      type: 'ADD_OBJECT',
      pageIndex: 0,
      object: circle,
    });
    state = documentReducer(state, { type: 'DUPLICATE_PAGE', pageIndex: 0 });
    expect(state.lesson.pages.length).toBe(2);
    const copiedObj = state.lesson.pages[1].objects[0];
    expect(copiedObj.id).not.toBe('shape-1');
    expect(copiedObj.morphKey).toBe('shape-1');

    // Duplicate a second time from Slide 2 -> Slide 3
    state = documentReducer(state, { type: 'DUPLICATE_PAGE', pageIndex: 1 });
    expect(state.lesson.pages.length).toBe(3);
    expect(state.lesson.pages[2].objects[0].morphKey).toBe('shape-1');

    state = documentReducer(state, {
      type: 'SET_ALL_PAGES_TRANSITION',
      transition: { type: 'morph', duration: 680 },
    });
    expect(state.lesson.pages.every((p) => p.transition?.type === 'morph')).toBe(true);
  });

  it('matches and smoothly interpolates shapes, text, strokes, and colors during Morph', () => {
    const fromShape: ShapeObject = {
      id: 's1',
      type: 'shape',
      shapeType: 'circle',
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      rotation: 0,
      fillColor: '#0000ff',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWidth: 2,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: false,
      layerId: 'l1',
    };
    const toShape: ShapeObject = {
      ...fromShape,
      id: 's2',
      morphKey: 's1',
      x: 500,
      y: 300,
      width: 200,
      height: 200,
      rotation: 90,
      fillColor: '#ff0000',
    };

    const fromText: TextObject = {
      id: 't1',
      type: 'text',
      x: 50,
      y: 50,
      width: 200,
      height: 40,
      content: 'Lesson Title',
      fontFamily: 'Inter',
      fontSize: 24,
      fontWeight: 700,
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      color: '#ffffff',
      backgroundColor: 'transparent',
      opacity: 1,
      rotation: 0,
      preset: 'title',
      locked: false,
      layerId: 'l1',
    };
    const toText: TextObject = {
      ...fromText,
      id: 't2',
      x: 150,
      y: 150,
      fontSize: 48,
    };

    const extraStroke: StrokeObject = {
      id: 'st-only',
      type: 'stroke',
      points: [{ x: 10, y: 10 }, { x: 20, y: 20 }],
      style: {
        penType: 'normal',
        color: '#22c55e',
        width: 4,
        opacity: 1,
        smoothing: 0.5,
        pressureSensitive: false,
      },
      bbox: { x: 10, y: 10, width: 10, height: 10 },
      locked: false,
      layerId: 'l1',
      createdAt: 1,
    };

    const match = matchMorphObjects([fromShape, fromText, extraStroke], [toShape, toText]);
    expect(match.pairs.length).toBe(2);
    expect(match.exiting.length).toBe(1);
    expect(match.entering.length).toBe(0);

    const midFrame = interpolateMorphFrame(match, 0.5);
    const midShape = midFrame.find((o) => o.type === 'shape') as ShapeObject;
    const midText = midFrame.find((o) => o.type === 'text') as TextObject;
    const midStroke = midFrame.find((o) => o.type === 'stroke') as StrokeObject;

    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(midShape.x).toBeCloseTo(300, 1);
    expect(midShape.y).toBeCloseTo(200, 1);
    expect(midShape.width).toBeCloseTo(150, 1);
    expect(midShape.rotation).toBeCloseTo(45, 1);
    expect(midText.fontSize).toBeCloseTo(36, 1);
    expect(midStroke.style.opacity).toBeCloseTo(0.5, 2);

    const endFrame = interpolateMorphFrame(match, 1);
    expect(endFrame.find((o) => o.type === 'stroke')).toBeUndefined();
    const endShape = endFrame.find((o) => o.type === 'shape') as ShapeObject;
    expect(endShape.x).toBeCloseTo(500, 1);
    expect(endShape.width).toBeCloseTo(200, 1);
  });

  it('smoothly interpolates colors including hex and rgba strings', () => {
    expect(lerpColor('#000000', '#ffffff', 0.5)).toBe('rgba(128, 128, 128, 1.000)');
    expect(lerpColor('transparent', '#38bdf8', 0.5)).toBe('rgba(56, 189, 248, 0.500)');
  });

  it('keeps fade underlay solid (no mid-fade luminance dip) and attaches __morphRaster for HTML/Markdown Morph scaling', () => {
    const fadeSpec = getTransitionKeyframes('fade');
    expect(fadeSpec).not.toBeNull();
    expect(fadeSpec!.outKeyframes).toBeUndefined();

    const htmlFrom: TextObject = {
      id: 'h1',
      type: 'text',
      x: 40,
      y: 40,
      width: 400,
      height: 120,
      content: '<div style="color:#fff">Card A</div>',
      fontFamily: 'Inter',
      fontSize: 28,
      fontWeight: 600,
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      color: '#ffffff',
      backgroundColor: 'transparent',
      opacity: 1,
      rotation: 0,
      preset: 'body',
      locked: false,
      layerId: 'l1',
      isHtml: true,
    };
    const htmlTo: TextObject = {
      ...htmlFrom,
      id: 'h2',
      morphKey: 'h1',
      x: 240,
      y: 160,
      width: 600,
      height: 200,
      fontSize: 36,
    };
    const m = matchMorphObjects([htmlFrom], [htmlTo]);
    const mid = interpolateMorphFrame(m, 0.5)[0] as TextObject & { __morphRaster?: { width: number; fontSize: number } };
    expect(mid.width).toBeCloseTo(500, 1);
    expect(mid.height).toBeCloseTo(160, 1);
    expect(mid.__morphRaster).toBeDefined();
    expect(mid.__morphRaster!.fontSize).toBe(36);
    expect(mid.__morphRaster!.width).toBe(600);

    // Distinct textboxes with unrelated text on different slides must NOT be paired into a pop-at-midpoint jump
    const unrelatedFrom: TextObject = { ...htmlFrom, id: 'u1', content: 'Arrays in C', isHtml: false };
    const unrelatedTo: TextObject = { ...htmlFrom, id: 'u2', content: 'What is an Array?', isHtml: false };
    const unrelatedMatch = matchMorphObjects([unrelatedFrom], [unrelatedTo]);
    expect(unrelatedMatch.pairs.length).toBe(0);
    expect(unrelatedMatch.exiting.length).toBe(1);
    expect(unrelatedMatch.entering.length).toBe(1);
  });
});
