import { describe, it, expect } from 'vitest';
import {
  TABLE_STYLES,
  isTableContent,
  detectTableStyle,
  getTableStyleTheme,
  applyTableStyleToMarkdown,
} from '../src/renderer/services/tableStylesService';
import { markdownToHtml, markdownToSvgDataUrl } from '../src/renderer/services/markdownRenderService';
import { normalizeGeneratedHtml, htmlToSvgDataUrl } from '../src/renderer/services/htmlRenderService';

describe('tableStylesService & 110-inch Full Width Geometry', () => {
  const sampleTable = `| Score ($x_i$) | Frequency ($f_i$) | Product ($f_i \\cdot x_i$) |
|---|---|---|
| 60 | 2 | 120 |
| 70 | 4 | 280 |
| 80 | 3 | 240 |
| **Totals** | $\\sum f_i = 9$ | $\\sum (f_i \\cdot x_i) = 640$ |`;

  it('provides all 7 rich educational table style themes with header and row swatches', () => {
    expect(TABLE_STYLES).toHaveLength(7);
    const expectedIds = [
      'teal-blackboard',
      'cyan-tech',
      'amber-gold',
      'royal-violet',
      'ruby-crimson',
      'chalk-minimal',
      'paper-light',
    ];

    expectedIds.forEach((id) => {
      const theme = getTableStyleTheme(id);
      expect(theme.id).toBe(id);
      expect(theme.name.length).toBeGreaterThan(3);
      expect(theme.headerBg).toBeDefined();
      expect(theme.borderColor).toBeDefined();
      expect(theme.swatchHeader).toBeDefined();
      expect(theme.swatchRow).toBeDefined();
    });
  });

  it('detects Markdown table content accurately', () => {
    expect(isTableContent(sampleTable)).toBe(true);
    expect(isTableContent('Just a regular heading or paragraph\nWith two lines of text')).toBe(false);
    expect(isTableContent('')).toBe(false);
  });

  it('detects and applies table styles to Markdown via comments without altering table data', () => {
    // Default fallback
    expect(detectTableStyle(sampleTable)).toBe('teal-blackboard');

    // Apply cyan-tech
    const cyanTable = applyTableStyleToMarkdown(sampleTable, 'cyan-tech');
    expect(cyanTable).toContain('<!-- table-style: cyan-tech -->');
    expect(detectTableStyle(cyanTable)).toBe('cyan-tech');
    expect(cyanTable).toContain('| Score ($x_i$) |');
    expect(cyanTable).toContain('| **Totals** |');

    // Switch to amber-gold
    const amberTable = applyTableStyleToMarkdown(cyanTable, 'amber-gold');
    expect(amberTable).toContain('<!-- table-style: amber-gold -->');
    expect(amberTable).not.toContain('cyan-tech');
    expect(detectTableStyle(amberTable)).toBe('amber-gold');
  });

  it('renders styled table HTML with distinct header and border colors for each theme', () => {
    const tealHtml = markdownToHtml(applyTableStyleToMarkdown(sampleTable, 'teal-blackboard'));
    expect(tealHtml).toContain('linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)');

    const cyanHtml = markdownToHtml(applyTableStyleToMarkdown(sampleTable, 'cyan-tech'));
    expect(cyanHtml).toContain('#38bdf8');
    expect(cyanHtml).toContain('rgba(56, 189, 248');

    const amberHtml = markdownToHtml(applyTableStyleToMarkdown(sampleTable, 'amber-gold'));
    expect(amberHtml).toContain('#f59e0b');

    const violetHtml = markdownToHtml(applyTableStyleToMarkdown(sampleTable, 'royal-violet'));
    expect(violetHtml).toContain('#a855f7');
  });

  it('removes max-width from generated HTML so components can use 100% width on 110-inch displays', () => {
    const rawWithMaxWidth = `<div style="width: 100%; max-width: 1760px; font-weight: 700;">Title Content</div>`;
    const cleaned = normalizeGeneratedHtml(rawWithMaxWidth);
    expect(cleaned).not.toContain('max-width');
    expect(cleaned).toContain('width: 100%');
  });

  it('applies 0.5% margin/padding from all directions of the textbox holder in SVG renderers', () => {
    const svgData = markdownToSvgDataUrl(sampleTable, '#ffffff', 32, 'Inter', 1600, 600);
    const decoded = decodeURIComponent(svgData);
    expect(decoded).toContain('padding: 0.5% !important');

    const htmlSvg = htmlToSvgDataUrl('<div>Test</div>', '#ffffff', 28, 'Inter', 1200, 300);
    const decodedHtml = decodeURIComponent(htmlSvg);
    expect(decodedHtml).toContain('padding: 0.5% !important');
  });
});
