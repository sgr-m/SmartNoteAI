import { describe, it, expect } from 'vitest';
import {
  formatHtmlCode,
  parseHtmlToTree,
  serializeHtmlTree,
} from '../src/renderer/services/htmlFormatterService';
import { sanitizeHtmlForSvg } from '../src/renderer/services/htmlRenderService';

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
});
