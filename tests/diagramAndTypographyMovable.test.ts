import { describe, it, expect } from 'vitest';
import { markdownToSvgDataUrl } from '../src/renderer/services/markdownRenderService';
import { htmlToSvgDataUrl } from '../src/renderer/services/htmlRenderService';
import { normalizeMermaidSvg, renderDiagramToSvg } from '../src/renderer/services/vectorDiagramService';

describe('Quick Fixes: 0.5% Margins, SVG Auto-fit & Recoloring, Movable Typography', () => {
  it('applies 0.5% padding to Markdown and HTML SVG containers for tight, responsive text boxes', async () => {
    const mdSvg = await markdownToSvgDataUrl('### Hello World\nTesting margins', {
      color: '#ffffff',
      fontSize: 24,
      width: 600,
      height: 200,
    });
    expect(decodeURIComponent(mdSvg)).toContain('padding: 0.5% !important');

    const htmlSvg = await htmlToSvgDataUrl('<div><h3>HTML Title</h3><p>Content</p></div>', {
      color: '#ffffff',
      fontSize: 24,
      width: 600,
      height: 200,
    });
    expect(decodeURIComponent(htmlSvg)).toContain('padding: 0.5% !important');
  });

  it('guarantees preserveAspectRatio="xMidYMid meet" on Mermaid SVGs so stretching auto-fits without distortion', () => {
    const rawMermaid = `<svg id="test-mermaid" width="100%" height="100%" viewBox="0 0 400 300"><g class="node"><rect width="100" height="40" /></g></svg>`;
    const normalized = normalizeMermaidSvg(rawMermaid);
    expect(normalized.svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(normalized.width).toBe(400);
    expect(normalized.height).toBe(300);
  });

  it('comprehensively applies custom color filters and styles to Mermaid diagram nodes, edges, and arrows', () => {
    const rawMermaid = `<svg id="test-mermaid" width="400" height="300" viewBox="0 0 400 300"><g class="node"><rect width="100" height="40" /></g><g class="edgePath"><path class="path" d="M0,0 L10,10" /></g></svg>`;
    const recolored = normalizeMermaidSvg(rawMermaid, '#facc15');
    expect(recolored.svg).toContain('stroke: #facc15 !important');
    expect(recolored.svg).toContain('fill: #facc15 !important');
    expect(recolored.svg).toContain('.node rect');
    expect(recolored.svg).toContain('.edgePath .path');
  });

  it('re-tints flowchart arrows and borders in fallback flowchart renderer with selected accent color', async () => {
    const code = `graph TD\nA[factorial(3)] --> B[3 * factorial(2)]\nB --> C[2 * factorial(1)]`;
    const res = await renderDiagramToSvg(code, 'mermaid', '#4ade80');
    expect(res.svg).toBeDefined();
    expect(res.svg).toContain('#4ade80');
  });
});
