/**
 * tableStylesService.ts — Markdown Table Layout & Color Styling Subsystem
 *
 * Provides:
 * - Detection of Markdown tables
 * - Preset table theme templates (Teal, Cyan Tech, Amber Gold, Royal Violet, Ruby Crimson, Chalk Minimalist, Light Paper)
 * - Live preview and application of table style templates to Markdown content
 * - Extraction of active table style from Markdown metadata
 */

export interface TableStyleTheme {
  id: string;
  name: string;
  description: string;
  headerBg: string;
  headerColor: string;
  borderColor: string;
  rowEvenBg: string;
  rowOddBg: string;
  totalsBg: string;
  totalsColor: string;
  totalsBorderTop: string;
  cellPadding: string;
  accentColor: string;
  swatchHeader: string;
  swatchRow: string;
}

export const TABLE_STYLES: TableStyleTheme[] = [
  {
    id: 'teal-blackboard',
    name: 'Teal Blackboard',
    description: 'Modern smartboard emerald & teal with high-contrast chalk text',
    headerBg: 'background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);',
    headerColor: '#ffffff',
    borderColor: 'rgba(45, 212, 191, 0.35)',
    rowEvenBg: 'background: rgba(20, 184, 166, 0.06);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(20, 184, 166, 0.18);',
    totalsColor: '#ffffff',
    totalsBorderTop: '2px solid #2dd4bf',
    cellPadding: '10px 16px',
    accentColor: '#14b8a6',
    swatchHeader: '#14b8a6',
    swatchRow: '#0f766e',
  },
  {
    id: 'cyan-tech',
    name: 'Midnight Cyan Tech',
    description: 'Deep charcoal grid with neon cyan headers and tech accents',
    headerBg: 'background: linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #38bdf8 100%);',
    headerColor: '#ffffff',
    borderColor: 'rgba(56, 189, 248, 0.4)',
    rowEvenBg: 'background: rgba(56, 189, 248, 0.05);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(56, 189, 248, 0.16);',
    totalsColor: '#f0f9ff',
    totalsBorderTop: '2px solid #38bdf8',
    cellPadding: '10px 16px',
    accentColor: '#38bdf8',
    swatchHeader: '#38bdf8',
    swatchRow: '#0369a1',
  },
  {
    id: 'amber-gold',
    name: 'Amber Gold Standard',
    description: 'Warm golden classroom theme with highlighted totals',
    headerBg: 'background: linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%);',
    headerColor: '#ffffff',
    borderColor: 'rgba(245, 158, 11, 0.4)',
    rowEvenBg: 'background: rgba(245, 158, 11, 0.06);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(245, 158, 11, 0.18);',
    totalsColor: '#fffbeb',
    totalsBorderTop: '2px solid #f59e0b',
    cellPadding: '10px 16px',
    accentColor: '#f59e0b',
    swatchHeader: '#f59e0b',
    swatchRow: '#b45309',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet Academic',
    description: 'Vibrant purple gradient with crystal-clear column readability',
    headerBg: 'background: linear-gradient(135deg, #6d28d9 0%, #7c3aed 50%, #a855f7 100%);',
    headerColor: '#ffffff',
    borderColor: 'rgba(168, 85, 247, 0.4)',
    rowEvenBg: 'background: rgba(168, 85, 247, 0.06);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(168, 85, 247, 0.18);',
    totalsColor: '#faf5ff',
    totalsBorderTop: '2px solid #a855f7',
    cellPadding: '10px 16px',
    accentColor: '#a855f7',
    swatchHeader: '#a855f7',
    swatchRow: '#6d28d9',
  },
  {
    id: 'ruby-crimson',
    name: 'Ruby Crimson Focus',
    description: 'Rose crimson header with sharp mathematical highlighting',
    headerBg: 'background: linear-gradient(135deg, #be123c 0%, #e11d48 50%, #f43f5e 100%);',
    headerColor: '#ffffff',
    borderColor: 'rgba(244, 63, 94, 0.4)',
    rowEvenBg: 'background: rgba(244, 63, 94, 0.06);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(244, 63, 94, 0.18);',
    totalsColor: '#fff1f2',
    totalsBorderTop: '2px solid #f43f5e',
    cellPadding: '10px 16px',
    accentColor: '#f43f5e',
    swatchHeader: '#f43f5e',
    swatchRow: '#be123c',
  },
  {
    id: 'chalk-minimal',
    name: 'Chalkboard Minimalist',
    description: 'Pure white chalk lines, transparent glass rows, clean geometry',
    headerBg: 'background: rgba(255, 255, 255, 0.12); border-bottom: 2px solid #ffffff;',
    headerColor: '#ffffff',
    borderColor: 'rgba(255, 255, 255, 0.28)',
    rowEvenBg: 'background: rgba(255, 255, 255, 0.04);',
    rowOddBg: 'background: transparent;',
    totalsBg: 'background: rgba(255, 255, 255, 0.14);',
    totalsColor: '#ffffff',
    totalsBorderTop: '2px solid #ffffff',
    cellPadding: '10px 16px',
    accentColor: '#ffffff',
    swatchHeader: '#ffffff',
    swatchRow: '#475569',
  },
  {
    id: 'paper-light',
    name: 'Classic Light Paper',
    description: 'High-contrast clean white card with dark slate typography',
    headerBg: 'background: #0f172a;',
    headerColor: '#f8fafc',
    borderColor: '#cbd5e1',
    rowEvenBg: 'background: #ffffff; color: #0f172a;',
    rowOddBg: 'background: #f8fafc; color: #0f172a;',
    totalsBg: 'background: #e2e8f0; color: #0f172a;',
    totalsColor: '#0f172a',
    totalsBorderTop: '2px solid #0f172a',
    cellPadding: '10px 16px',
    accentColor: '#0f172a',
    swatchHeader: '#0f172a',
    swatchRow: '#e2e8f0',
  },
];

/**
 * Checks if a string contains Markdown tabular data
 */
export function isTableContent(text: string): boolean {
  if (!text) return false;
  const lines = text.trim().split('\n').filter(Boolean);
  if (lines.length >= 2) {
    const pipeLines = lines.filter((l) => l.trim().startsWith('|') && l.trim().endsWith('|'));
    if (pipeLines.length >= 2) return true;
    if (lines.some((l) => /\b(Score|Frequency|Product|Totals|Count|Value|Name|Item)\b/i.test(l) && (l.includes('\t') || /\s{2,}/.test(l)))) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts the active table style ID from Markdown content (e.g. `<!-- table-style: cyan-tech -->`)
 */
export function detectTableStyle(content: string): string {
  if (!content) return 'teal-blackboard';
  const match = content.match(/<!--\s*table-style\s*:\s*([a-z0-9\-]+)\s*-->/i);
  if (match && match[1]) {
    const found = TABLE_STYLES.find((s) => s.id === match[1].toLowerCase());
    if (found) return found.id;
  }
  return 'teal-blackboard';
}

/**
 * Gets a style definition by ID (falling back to teal-blackboard)
 */
export function getTableStyleTheme(styleId?: string): TableStyleTheme {
  const found = TABLE_STYLES.find((s) => s.id === styleId);
  return found || TABLE_STYLES[0];
}

/**
 * Applies a table style to Markdown content by updating or inserting the `<!-- table-style: ... -->` marker
 */
export function applyTableStyleToMarkdown(content: string, styleId: string): string {
  if (!content) return content;
  const marker = `<!-- table-style: ${styleId} -->`;
  if (/<!--\s*table-style\s*:\s*[a-z0-9\-]+\s*-->/i.test(content)) {
    return content.replace(/<!--\s*table-style\s*:\s*[a-z0-9\-]+\s*-->/i, marker);
  }
  return `${marker}\n${content.trim()}`;
}
