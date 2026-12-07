import { describe, it, expect, vi } from 'vitest';
import { DrawingEngine } from '../src/renderer/engine/DrawingEngine';
import { ShapeObject } from '../src/shared/types';

function createMockCanvas() {
  const ctx: any = {
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    clip: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: () => ({ width: 50 }),
    ellipse: vi.fn(),
    quadraticCurveTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    setLineDash: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
  };

  const canvas = {
    width: 1920,
    height: 1080,
    getContext: () => ctx,
    addEventListener: () => {},
    removeEventListener: () => {},
    style: { cursor: '' },
    setPointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
  } as unknown as HTMLCanvasElement;

  return { canvas, ctx };
}

describe('Cursor, Polygon Eraser, Autofit & Lock Fixes', () => {
  it('uses unified SMARTBOARD_ARROW_CURSOR for mouse and matching drawn arrow during pen writing', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const { canvas, ctx } = createMockCanvas();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: {},
    });

    engine.setActiveTool('pen');
    (engine as any).handlePointerDown({
      isPrimary: true,
      pointerType: 'pen',
      button: 0,
      buttons: 1,
      clientX: 300,
      clientY: 300,
    });
    (engine as any).handlePointerMove({
      isPrimary: true,
      pointerType: 'pen',
      buttons: 1,
      clientX: 340,
      clientY: 320,
    });

    (engine as any).renderActiveLayer();
    // Unified cursor in CSS + matching Windows large white/black arrow rendered on canvas when Windows Ink hides hardware cursor
    expect(canvas.style.cursor).toContain('default');
    expect(ctx.lineTo).toHaveBeenCalledWith(25, 24);
  });

  it('erases unlocked objects inside polygon lasso in object eraser mode while sparing locked objects', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const { canvas } = createMockCanvas();
    const onEraseBatchComplete = vi.fn();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: { onEraseBatchComplete },
    });

    const unlockedRect: ShapeObject = {
      id: 'shape-unlocked',
      type: 'shape',
      shapeType: 'rect',
      x: 200,
      y: 200,
      width: 100,
      height: 100,
      rotation: 0,
      fillColor: '#38bdf8',
      fillOpacity: 0.5,
      strokeColor: '#ffffff',
      strokeWidth: 2,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: false,
      layerId: 'objects',
    };

    const lockedRect: ShapeObject = {
      ...unlockedRect,
      id: 'shape-locked',
      x: 220,
      y: 220,
      locked: true,
      layerId: 'background',
    };

    engine.redrawCommitted([unlockedRect, lockedRect]);
    engine.setActiveTool('eraser');
    engine.setEraserMode('object');

    // Draw polygon enclosing (150,150) -> (350,150) -> (350,350) -> (150,350)
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: 150, clientY: 150 });
    (engine as any).handlePointerMove({ isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: 350, clientY: 150 });
    (engine as any).handlePointerMove({ isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: 350, clientY: 350 });
    (engine as any).handlePointerMove({ isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: 150, clientY: 350 });
    (engine as any).handlePointerUp({ isPrimary: true, pointerType: 'mouse', button: 0, clientX: 150, clientY: 350 });

    expect(onEraseBatchComplete).toHaveBeenCalledTimes(1);
    const [removedIds] = onEraseBatchComplete.mock.calls[0];
    expect(removedIds).toEqual(['shape-unlocked']);
  });

  it('autofits entire slide and content when window shrinks', () => {
    const { canvas } = createMockCanvas();
    const onViewChange = vi.fn();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: { onViewChange },
    });

    // Shrink window to 960 x 540 for a 1920 x 1080 page
    engine.fitAllContentAndPage(960, 540, 1920, 1080);

    expect(onViewChange).toHaveBeenCalled();
    const [zoom] = onViewChange.mock.calls[0];
    // (960 - 16) / 1920 = 0.4916...
    expect(zoom).toBeLessThan(0.51);
    expect(zoom).toBeGreaterThan(0.45);
  });

  it('ignores locked objects on single-click select but finds them on double-click hitTestLocked', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const { canvas } = createMockCanvas();
    const onSelectObject = vi.fn();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: { onSelectObject },
    });

    const lockedShape: ShapeObject = {
      id: 'locked-1',
      type: 'shape',
      shapeType: 'rect',
      x: 100,
      y: 100,
      width: 200,
      height: 120,
      rotation: 0,
      fillColor: '#10b981',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWidth: 2,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: true,
      layerId: 'background',
    };

    engine.redrawCommitted([lockedShape]);
    engine.setActiveTool('select');

    // Single-click must NOT select the locked element
    (engine as any).handlePointerDown({
      isPrimary: true,
      pointerType: 'mouse',
      button: 0,
      buttons: 1,
      clientX: 150,
      clientY: 150,
    });
    expect(onSelectObject).toHaveBeenCalledWith(null);

    // Double-click hitTestLocked MUST find the locked element
    const found = engine.hitTestLocked({ x: 150, y: 150 });
    expect(found?.id).toBe('locked-1');

    // Pen/stylus double-tap in select mode MUST fire onLockedDoubleTap
    const onLockedDoubleTap = vi.fn();
    engine.setCallbacks({ onSelectObject, onLockedDoubleTap });
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'pen', button: 0, buttons: 1, clientX: 150, clientY: 150 });
    (engine as any).handlePointerUp({ isPrimary: true, pointerType: 'pen', button: 0, clientX: 151, clientY: 151 });
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'pen', button: 0, buttons: 1, clientX: 152, clientY: 151 });
    (engine as any).handlePointerUp({ isPrimary: true, pointerType: 'pen', button: 0, clientX: 152, clientY: 152 });
    expect(onLockedDoubleTap).toHaveBeenCalledTimes(1);
    expect(onLockedDoubleTap.mock.calls[0][0].id).toBe('locked-1');
  });

  it('allows interacting with a locked geography map container in interact mode', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const { canvas } = createMockCanvas();
    const onSelectObject = vi.fn();
    const onUpdateObject = vi.fn();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: { onSelectObject, onUpdateObject },
    });

    const lockedGeoMap: ShapeObject = {
      id: 'geo-map-locked',
      type: 'shape',
      shapeType: 'geoMap',
      x: 100,
      y: 100,
      width: 900,
      height: 600,
      rotation: 0,
      fillColor: '#0f172a',
      fillOpacity: 1,
      strokeColor: '#38bdf8',
      strokeWidth: 2,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: true,
      layerId: 'background',
      params: {
        interactionMode: 'interact',
        panOffset: { x: 0, y: 0 },
      },
    };

    engine.redrawCommitted([lockedGeoMap]);
    engine.setActiveTool('select');

    // Drag inside the locked map in interact mode -> pans the map inside its locked container
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: 400, clientY: 350 });
    (engine as any).handlePointerMove({ isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: 460, clientY: 390 });
    (engine as any).handlePointerUp({ isPrimary: true, pointerType: 'mouse', button: 0, clientX: 460, clientY: 390 });

    expect(onSelectObject).toHaveBeenCalledWith(expect.objectContaining({ id: 'geo-map-locked' }));
    expect(onUpdateObject).toHaveBeenCalled();
    const updatedMap = onUpdateObject.mock.calls[0][0] as ShapeObject;
    expect(updatedMap.params?.panOffset).toEqual({ x: 60, y: 40 });
  });

  it('selects the smaller nested shape inside a larger shape regardless of draw order', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const { canvas } = createMockCanvas();
    const onSelectObject = vi.fn();
    const engine = new DrawingEngine({
      committedCanvas: canvas,
      activeCanvas: canvas,
      callbacks: { onSelectObject },
    });

    const largeSquare: ShapeObject = {
      id: 'large-sq',
      type: 'shape',
      shapeType: 'rect',
      x: 100,
      y: 100,
      width: 500,
      height: 500,
      rotation: 0,
      fillColor: 'transparent',
      fillOpacity: 0,
      strokeColor: '#ffffff',
      strokeWidth: 3,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: false,
      layerId: 'objects',
    };

    const smallSquare: ShapeObject = {
      id: 'small-sq',
      type: 'shape',
      shapeType: 'rect',
      x: 250,
      y: 250,
      width: 100,
      height: 100,
      rotation: 0,
      fillColor: 'transparent',
      fillOpacity: 0,
      strokeColor: '#38bdf8',
      strokeWidth: 3,
      strokeOpacity: 1,
      strokeStyle: 'solid',
      locked: false,
      layerId: 'objects',
    };

    // Case 1: small square drawn BEFORE large square (large square on top in array)
    engine.redrawCommitted([smallSquare, largeSquare]);
    engine.setActiveTool('select');

    // Click inside the small square -> must select small-sq, NOT large-sq!
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: 300, clientY: 300 });
    expect(onSelectObject).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'small-sq' }));

    // Click inside large square outside small square -> must select large-sq!
    (engine as any).handlePointerDown({ isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: 140, clientY: 140 });
    expect(onSelectObject).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'large-sq' }));
  });
});
