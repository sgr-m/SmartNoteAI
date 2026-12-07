import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderPageThumbnailSvg } from '../src/renderer/components/PagePanel';
import { Page, TextObject } from '../src/shared/types';
import { FileService, SaveDialogOptions, OpenDialogOptions } from '../src/main/services/FileService';
import { dialog } from 'electron';

// Mock electron dialog
vi.mock('electron', () => ({
  dialog: {
    showOpenDialog: vi.fn(),
    showSaveDialog: vi.fn(),
  },
  shell: {
    openPath: vi.fn(),
  },
}));

describe('Slide Thumbnails Rendering (Issue 1)', () => {
  it('renders HTML text objects inside <foreignObject> with rich formatting instead of raw code', () => {
    const htmlPage: Page = {
      id: 'p1',
      title: 'Page 1',
      width: 1920,
      height: 1080,
      background: { type: 'blank', color: '#1a1a2e' },
      layers: [{ id: 'l1', name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }],
      objects: [
        {
          id: 'text-html-1',
          type: 'text',
          content: '<div style="background: linear-gradient(135deg, #1e3a8a, #3b82f6); padding: 18px 32px; font-weight: 700; color: #ffffff;">Understanding Memory in C</div>',
          x: 100,
          y: 80,
          width: 1400,
          height: 120,
          fontSize: 32,
          fontFamily: 'Inter',
          fontWeight: 700,
          fontStyle: 'normal',
          textDecoration: 'none',
          textAlign: 'left',
          color: '#ffffff',
          backgroundColor: '#0f172a',
          opacity: 1,
          rotation: 0,
          preset: 'title',
          isHtml: true,
          locked: false,
          layerId: 'l1',
        } as TextObject,
      ],
    };

    const markup = renderToStaticMarkup(renderPageThumbnailSvg(htmlPage));

    // Must use foreignObject so browser renders real HTML visual elements
    expect(markup).toContain('<foreignObject');
    expect(markup).toContain('Understanding Memory in C');
    expect(markup).toContain('linear-gradient(135deg, #1e3a8a, #3b82f6)');
    // Must NOT wrap raw HTML code in SVG <tspan>
    expect(markup).not.toContain('<tspan');
  });

  it('renders Markdown tables and headings inside <foreignObject> instead of raw Markdown', () => {
    const mdPage: Page = {
      id: 'p2',
      title: 'Page 2',
      width: 1920,
      height: 1080,
      background: { type: 'blank', color: '#1a1a2e' },
      layers: [{ id: 'l1', name: 'Layer 1', visible: true, locked: false, opacity: 1, order: 0 }],
      objects: [
        {
          id: 'text-md-1',
          type: 'text',
          content: '# Memory Representation\n| Variable | Address | Value |\n|---|---|---|\n| a | 0x1000 | 10 |',
          x: 80,
          y: 80,
          width: 1200,
          height: 400,
          fontSize: 26,
          fontFamily: 'Inter',
          fontWeight: 400,
          fontStyle: 'normal',
          textDecoration: 'none',
          textAlign: 'left',
          color: '#ffffff',
          backgroundColor: 'transparent',
          opacity: 1,
          rotation: 0,
          preset: 'body',
          isMarkdown: true,
          locked: false,
          layerId: 'l1',
        } as TextObject,
      ],
    };

    const markup = renderToStaticMarkup(renderPageThumbnailSvg(mdPage));

    expect(markup).toContain('<foreignObject');
    // Markdown table tags must be generated
    expect(markup).toContain('<table');
    expect(markup).toContain('Variable');
    expect(markup).toContain('0x1000');
    expect(markup).not.toContain('<tspan');
  });
});

describe('File Save & Open Dialog Coordination in Fullscreen (Issue 4)', () => {
  it('unpins always-on-top, attaches dialog to parent window, and restores fullscreen always-on-top', async () => {
    const mockSettings: any = {
      getAutosavePath: () => '/mock/autosave',
      getLessonsPath: () => '/mock/lessons',
      getResourceLibraryPath: () => '/mock/resources',
    };
    const fileService = new FileService(mockSettings);

    let alwaysOnTop = true;
    const mockWindow: any = {
      isDestroyed: () => false,
      isAlwaysOnTop: () => alwaysOnTop,
      isFullScreen: () => true,
      setAlwaysOnTop: vi.fn((val: boolean, level?: string) => {
        alwaysOnTop = val;
      }),
    };

    (dialog.showSaveDialog as any).mockImplementation(async (win: any, _opts: any) => {
      // While dialog is open, the parent window must have always-on-top disabled so the dialog is never hidden behind
      expect(win).toBe(mockWindow);
      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);
      return { canceled: false, filePath: 'C:/test/lesson.snb' };
    });

    const res = await fileService.showSaveDialog({ title: 'Save Lesson' }, mockWindow);

    expect(res).toBe('C:/test/lesson.snb');
    // After dialog closes, fullscreen alwaysOnTop with 'screen-saver' level is restored
    expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(true, 'screen-saver');
  });

  it('unpins always-on-top and attaches open dialog to parent window', async () => {
    const mockSettings: any = {
      getAutosavePath: () => '/mock/autosave',
      getLessonsPath: () => '/mock/lessons',
      getResourceLibraryPath: () => '/mock/resources',
    };
    const fileService = new FileService(mockSettings);

    let alwaysOnTop = true;
    const mockWindow: any = {
      isDestroyed: () => false,
      isAlwaysOnTop: () => alwaysOnTop,
      isFullScreen: () => true,
      setAlwaysOnTop: vi.fn((val: boolean, level?: string) => {
        alwaysOnTop = val;
      }),
    };

    (dialog.showOpenDialog as any).mockImplementation(async (win: any, _opts: any) => {
      expect(win).toBe(mockWindow);
      expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(false);
      return { canceled: false, filePaths: ['C:/test/open.snb'] };
    });

    const res = await fileService.showOpenDialog({ title: 'Open Lesson' }, mockWindow);

    expect(res).toEqual(['C:/test/open.snb']);
    expect(mockWindow.setAlwaysOnTop).toHaveBeenCalledWith(true, 'screen-saver');
  });
});

describe('Default Pointer Cursor (Issue 3)', () => {
  it('sets windows default pointer cursor instead of crosshair or cell on drawing canvas', async () => {
    if (typeof (global as any).requestAnimationFrame === 'undefined') {
      (global as any).requestAnimationFrame = (cb: any) => setTimeout(cb, 0);
      (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
    }
    const { DrawingEngine } = await import('../src/renderer/engine/DrawingEngine');
    const mockCanvas = {
      width: 1920,
      height: 1080,
      getContext: () => ({
        scale: () => {},
        save: () => {},
        restore: () => {},
        clearRect: () => {},
      }),
      addEventListener: () => {},
      removeEventListener: () => {},
      style: { cursor: '' },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    } as unknown as HTMLCanvasElement;

    const engine = new DrawingEngine({
      committedCanvas: mockCanvas,
      activeCanvas: mockCanvas,
      callbacks: {},
    });

    // Test all tools that previously used crosshair or cell
    engine.setActiveTool('pen');
    expect(mockCanvas.style.cursor).toContain('default');
    expect(mockCanvas.style.cursor).not.toContain('crosshair');

    engine.setActiveTool('highlighter');
    expect(mockCanvas.style.cursor).toContain('default');

    engine.setActiveTool('shape');
    expect(mockCanvas.style.cursor).toContain('default');

    engine.setActiveTool('line');
    expect(mockCanvas.style.cursor).toContain('default');

    engine.setActiveTool('eraser');
    expect(mockCanvas.style.cursor).toContain('default');
    expect(mockCanvas.style.cursor).not.toBe('cell');

    // Pan still uses grab, text still uses text
    engine.setActiveTool('pan');
    expect(mockCanvas.style.cursor).toBe('grab');

    engine.setActiveTool('text');
    expect(mockCanvas.style.cursor).toBe('text');
  });
});
