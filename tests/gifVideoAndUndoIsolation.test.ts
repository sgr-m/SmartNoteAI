import { describe, it, expect, vi } from 'vitest';
import {
  isAnimatedGifObject,
  ensureInfiniteGifLoop,
  createImageObject,
  createVideoObject,
  resolveMediaSource,
} from '../src/renderer/services/documentImportService';
import { isTypingOrInputFocused } from '../src/renderer/utils/keyboardUtils';
import { DrawingEngine } from '../src/renderer/engine/DrawingEngine';
import { VideoObject } from '../src/shared/types';

describe('GIF & Video Insertion Support', () => {
  it('detects animated GIFs by isGif flag, dataUrl mime type, or .gif file extension', () => {
    expect(isAnimatedGifObject({ isGif: true })).toBe(true);
    expect(isAnimatedGifObject({ dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==' })).toBe(true);
    expect(isAnimatedGifObject({ filePath: 'C:/media/pendulum.GIF' })).toBe(true);
    expect(isAnimatedGifObject({ dataUrl: 'data:image/png;base64,abc', filePath: 'diagram.png' })).toBe(false);
  });

  it('patches finite Netscape2.0 GIF loop counts to 0 (infinite repeat)', () => {
    // Minimal header + NETSCAPE2.0 extension with loop count = 3 (0x03, 0x00)
    const header = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]; // GIF89a
    const netscape = [
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x03, 0x00, 0x00,
    ];
    const bytes = new Uint8Array([...header, ...netscape]);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    const finiteGifUrl = `data:image/gif;base64,${btoa(bin)}`;

    const patchedUrl = ensureInfiniteGifLoop(finiteGifUrl);
    const outBin = atob(patchedUrl.split(',')[1]);
    const outBytes = Array.from(outBin).map((c) => c.charCodeAt(0));
    // Loop count bytes at offset 6 + 3 + 11 + 2 = 22, 23 must now be 0x00, 0x00
    expect(outBytes[22]).toBe(0x00);
    expect(outBytes[23]).toBe(0x00);

    const imgObj = createImageObject(finiteGifUrl, 'wave.gif', 100, 100, 800, 600, 400, 300);
    expect(imgObj.isGif).toBe(true);
  });

  it('creates VideoObject preserving aspect ratio and resolves local media URLs safely', () => {
    const vid = createVideoObject(
      'smartboard-media://local?path=C%3A%5Clectures%5Cphysics.mp4',
      'C:\\lectures\\physics.mp4',
      200,
      150,
      960,
      540,
      1920,
      1080,
      'data:image/jpeg;base64,poster'
    );

    expect(vid.type).toBe('video');
    expect(vid.width).toBe(960);
    expect(vid.height).toBe(540);
    expect(vid.posterDataUrl).toBe('data:image/jpeg;base64,poster');
    expect(resolveMediaSource(vid)).toBe('smartboard-media://local?path=C%3A%5Clectures%5Cphysics.mp4');
    expect(resolveMediaSource({ filePath: 'C:\\lectures\\demo.mp4' })).toBe(
      'smartboard-media://local?path=C%3A%5Clectures%5Cdemo.mp4'
    );
  });
});

describe('Video Tap-to-Play/Pause, Sensing & Autohide in DrawingEngine', () => {
  it('fires onVideoTap on selection tap, onVideoHoverChange when sensing video, and onPointerActivityOutsideVideo outside video', () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }

    const noopCtx = {
      scale: () => {},
      save: () => {},
      restore: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      rect: () => {},
      ellipse: () => {},
      quadraticCurveTo: () => {},
      stroke: () => {},
      fill: () => {},
      arc: () => {},
      setLineDash: () => {},
      fillRect: () => {},
      strokeRect: () => {},
      translate: () => {},
      rotate: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
    };

    const mockCanvas = {
      width: 1920,
      height: 1080,
      getContext: () => noopCtx,
      addEventListener: () => {},
      removeEventListener: () => {},
      style: { cursor: '' },
      setPointerCapture: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    } as unknown as HTMLCanvasElement;

    const onVideoTap = vi.fn();
    const onVideoHoverChange = vi.fn();
    const onPointerActivityOutsideVideo = vi.fn();

    const engine = new DrawingEngine({
      committedCanvas: mockCanvas,
      activeCanvas: mockCanvas,
      callbacks: {
        onVideoTap,
        onVideoHoverChange,
        onPointerActivityOutsideVideo,
      },
    });

    const videoObj: VideoObject = {
      id: 'vid-1',
      type: 'video',
      x: 100,
      y: 100,
      width: 640,
      height: 360,
      rotation: 0,
      filePath: 'demo.mp4',
      dataUrl: 'blob:demo',
      opacity: 1,
      locked: false,
      layerId: 'imported-media',
    };

    engine.redrawCommitted([videoObj]);
    engine.setActiveTool('select');

    // 1. Hover over video -> senses video automatically
    (engine as any).handlePointerMove({
      isPrimary: true,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 250,
      buttons: 0,
    });
    expect(onVideoHoverChange).toHaveBeenCalledWith('vid-1');

    // 2. Tap video with selection tool -> toggles play/pause via onVideoTap
    (engine as any).handlePointerDown({
      isPrimary: true,
      pointerType: 'mouse',
      button: 0,
      buttons: 1,
      clientX: 300,
      clientY: 250,
    });
    (engine as any).handlePointerUp({
      isPrimary: true,
      pointerType: 'mouse',
      button: 0,
      clientX: 301,
      clientY: 251,
    });
    expect(onVideoTap).toHaveBeenCalledTimes(1);
    expect(onVideoTap.mock.calls[0][0].id).toBe('vid-1');

    // 3. Click outside video canvas -> triggers autohide callback
    (engine as any).handlePointerDown({
      isPrimary: true,
      pointerType: 'mouse',
      button: 0,
      buttons: 1,
      clientX: 1200,
      clientY: 800,
    });
    expect(onPointerActivityOutsideVideo).toHaveBeenCalledTimes(1);
  });
});

describe('Undo Isolation for Vector Editor, Subject Tools & Browser', () => {
  it('detects vector diagram editor, web browser, subject tools, and textarea/webview as non-slide undo contexts', () => {
    expect(isTypingOrInputFocused({ target: { tagName: 'TEXTAREA' } } as any)).toBe(true);
    expect(isTypingOrInputFocused({ target: { tagName: 'WEBVIEW' } } as any)).toBe(true);
    expect(
      isTypingOrInputFocused({
        target: {
          tagName: 'DIV',
          closest: (sel: string) => (sel.includes('.vector-diagram-modal-overlay') ? ({} as Element) : null),
        },
      } as any)
    ).toBe(true);
    expect(
      isTypingOrInputFocused({
        target: {
          tagName: 'DIV',
          closest: (sel: string) => (sel.includes('.web-browser-overlay') ? ({} as Element) : null),
        },
      } as any)
    ).toBe(true);
    expect(
      isTypingOrInputFocused({
        target: {
          tagName: 'DIV',
          closest: (sel: string) => (sel.includes('.subject-tools-overlay') ? ({} as Element) : null),
        },
      } as any)
    ).toBe(true);
    expect(
      isTypingOrInputFocused({
        target: {
          tagName: 'CANVAS',
          closest: () => null,
        },
      } as any)
    ).toBe(false);
  });
});
