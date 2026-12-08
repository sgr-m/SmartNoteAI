import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  formatHtmlCode,
  parseHtmlToTree,
  serializeHtmlTree,
} from '../src/renderer/services/htmlFormatterService';
import {
  sanitizeHtmlForSvg,
  htmlToSvgDataUrl,
  getCachedHtmlImage,
} from '../src/renderer/services/htmlRenderService';

describe('HTML Formatting & Collapsible Tag Tree (Issues 2 & 3)', () => {
  it('formats minified AI-generated HTML into cleanly indented lines', () => {
    const minified = '<div style="display: flex; gap: 12px;"><div style="width: 8px; background: #38bdf8;"></div><h2>Memory Representation</h2></div>';
    const formatted = formatHtmlCode(minified);

    expect(formatted).toContain('\n  <div style="width: 8px; background: #38bdf8;"></div>');
    expect(formatted).toContain('\n  <h2>Memory Representation</h2>');
    expect(formatted.endsWith('</div>')).toBe(true);
  });

  it('parses HTML into a collapsible tree and preserves CSS styles when editing only text', () => {
    const html = '<div style="padding: 12px; color: #fff;"><h2>Boolean Algebra</h2><p>Logic gates &amp; truth tables</p></div>';
    const tree = parseHtmlToTree(html);

    expect(tree.length).toBe(1);
    expect(tree[0].tagName).toBe('div');
    expect(tree[0].attributes?.[0]).toEqual({ name: 'style', value: 'padding: 12px; color: #fff;' });
    expect(tree[0].children?.length).toBe(2);
    expect(tree[0].children?.[0].tagName).toBe('h2');
    expect(tree[0].children?.[0].children?.[0].text).toBe('Boolean Algebra');

    // Simulate editing only the visible text in <h2> while CSS stays collapsed
    tree[0].children![0].children![0].text = 'Digital Logic Gates';
    const updatedHtml = serializeHtmlTree(tree);

    expect(updatedHtml).toContain('Digital Logic Gates');
    expect(updatedHtml).toContain('style="padding: 12px; color: #fff;"');
    expect(updatedHtml).toContain('Logic gates &amp; truth tables');
  });
});

describe('HTML SVG Sanitization for Enhance Rendering (Issue 1)', () => {
  it('converts HTML entities, bare ampersands, and unclosed tags into valid XML', () => {
    const aiHtml = '<div style="padding: 8px;">A & B <br> A &rarr; B &nbsp; &not;C</div>';
    const sanitized = sanitizeHtmlForSvg(aiHtml);

    expect(sanitized).toContain('&#8594;');
    expect(sanitized).toContain('&#160;');
    expect(sanitized).toContain('&#172;');
    expect(sanitized).toContain('<br />');
    expect(sanitized).toContain('&amp;');
  });

  it('escapes double quotes in fontFamily inside htmlToSvgDataUrl', () => {
    const dataUrl = htmlToSvgDataUrl(
      '<div>Pointers</div>',
      '#ffffff',
      36,
      '"Inter", sans-serif',
      600,
      120
    );
    const decoded = decodeURIComponent(dataUrl.replace('data:image/svg+xml;charset=utf-8,', ''));
    expect(decoded).toContain("font-family: 'Inter', sans-serif;");
    expect(decoded).not.toContain('font-family: "Inter"');
  });
});

describe('getCachedHtmlImage concurrent callback & broken entry recovery', () => {
  const originalImage = globalThis.Image;

  afterEach(() => {
    globalThis.Image = originalImage;
  });

  it('invokes all onLoadCallbacks when pre-warmed and DrawingEngine calls overlap', () => {
    const createdImages: Array<{
      complete: boolean;
      naturalWidth: number;
      naturalHeight: number;
      onload: (() => void) | null;
      onerror: ((e: unknown) => void) | null;
      src: string;
    }> = [];

    class MockImage {
      crossOrigin = '';
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      onload: (() => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      private _src = '';
      get src() {
        return this._src;
      }
      set src(val: string) {
        this._src = val;
      }
      constructor() {
        createdImages.push(this);
      }
    }

    globalThis.Image = MockImage as unknown as typeof Image;

    const prewarmCb = vi.fn();
    const engineCb = vi.fn();

    // 1. Pre-warm call (WhiteboardCanvas)
    const first = getCachedHtmlImage('obj-1', '<div>Hello</div>', '#ffffff', 36, 'Inter, sans-serif', 800, 120, prewarmCb, 'left', 1.45);
    expect(first).toBeNull();
    expect(createdImages.length).toBe(1);

    // 2. DrawingEngine renderText call while image is still loading
    const second = getCachedHtmlImage('obj-1', '<div>Hello</div>', '#ffffff', 36, 'Inter, sans-serif', 800, 120, engineCb, 'left', 1.45);
    expect(second).toBeNull();
    expect(createdImages.length).toBe(1);

    // 3. Simulate async SVG decode completion
    createdImages[0].complete = true;
    createdImages[0].naturalWidth = 1600;
    createdImages[0].naturalHeight = 240;
    createdImages[0].onload?.();

    expect(prewarmCb).toHaveBeenCalledTimes(1);
    expect(engineCb).toHaveBeenCalledTimes(1);

    // 4. Subsequent render returns cached image immediately
    const cached = getCachedHtmlImage('obj-1', '<div>Hello</div>', '#ffffff', 36, 'Inter, sans-serif', 800, 120, engineCb, 'left', 1.45);
    expect(cached).toBe(createdImages[0]);
  });

  it('evicts broken (complete with naturalWidth === 0) cache entry and retries', () => {
    const createdImages: Array<{
      complete: boolean;
      naturalWidth: number;
      naturalHeight: number;
      onload: (() => void) | null;
      onerror: ((e: unknown) => void) | null;
      src: string;
    }> = [];

    class MockImage {
      crossOrigin = '';
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      onload: (() => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      src = '';
      constructor() {
        createdImages.push(this);
      }
    }

    globalThis.Image = MockImage as unknown as typeof Image;

    const cb1 = vi.fn();
    getCachedHtmlImage('obj-broken', '<div>Retry</div>', '#ffffff', 36, 'Inter, sans-serif', 800, 120, cb1);
    expect(createdImages.length).toBe(1);

    // Simulate failed decode without onerror clearing it yet
    createdImages[0].complete = true;
    createdImages[0].naturalWidth = 0;

    // Next call evicts broken entry and creates a fresh Image
    const cb2 = vi.fn();
    const retry = getCachedHtmlImage('obj-broken', '<div>Retry</div>', '#ffffff', 36, 'Inter, sans-serif', 800, 120, cb2);
    expect(retry).toBeNull();
    expect(createdImages.length).toBe(2);

    createdImages[1].complete = true;
    createdImages[1].naturalWidth = 1600;
    createdImages[1].naturalHeight = 240;
    createdImages[1].onload?.();
    expect(cb2).toHaveBeenCalledTimes(1);
  });
});
