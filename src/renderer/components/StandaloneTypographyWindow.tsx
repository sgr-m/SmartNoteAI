import React, { useState, useEffect, useRef, useMemo } from 'react';
import { TextPreset } from '../../shared/types';
import { getAvailableFonts } from '../services/fontService';
import './InlineTextEditor.css';

interface TextPresetConfig {
  preset: TextPreset;
  label: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  backgroundColor: string;
  fontFamily: string;
  fontStyle?: 'normal' | 'italic';
  icon: string;
  isLatex?: boolean;
}

const PRESETS: TextPresetConfig[] = [
  {
    preset: 'formula',
    label: 'Math Formula',
    fontSize: 36,
    fontWeight: 600,
    color: '#facc15',
    backgroundColor: 'rgba(250, 204, 21, 0.08)',
    fontFamily: '"Cambria Math", serif',
    icon: '∑',
    isLatex: true,
  },
  {
    preset: 'code',
    label: 'Code Block',
    fontSize: 18,
    fontWeight: 400,
    color: '#34d399',
    backgroundColor: '#0f172a',
    fontFamily: '"Cascadia Code", Consolas, monospace',
    icon: '💻',
  },
  {
    preset: 'important',
    label: 'Important Note',
    fontSize: 24,
    fontWeight: 600,
    color: '#fb923c',
    backgroundColor: 'rgba(251, 146, 60, 0.1)',
    fontFamily: '"Segoe UI", sans-serif',
    icon: '⭐',
  },
];

const QUICK_FONT_SIZES = [26, 30, 36, 46, 56, 66];

const LATEX_SNIPPETS = [
  { label: 'Fraction (a/b)', latex: '\\frac{a}{b}' },
  { label: '1/2 Half', latex: '\\frac{1}{2}' },
  { label: 'Square Root', latex: '\\sqrt{x}' },
  { label: 'Power', latex: 'x^{2}' },
  { label: 'Subscript', latex: 'x_{1}' },
  { label: 'Integral', latex: '\\int_{a}^{b} f(x) dx' },
  { label: 'Summation', latex: '\\sum_{i=1}^{n} i' },
  { label: 'Limit', latex: '\\lim_{x \\to 0}' },
  { label: '± Plus/Minus', latex: '\\pm' },
  { label: '∞ Infinity', latex: '\\infty' },
  { label: 'π Pi', latex: '\\pi' },
  { label: 'θ Theta', latex: '\\theta' },
  { label: 'α Alpha', latex: '\\alpha' },
  { label: 'β Beta', latex: '\\beta' },
  { label: 'λ Lambda', latex: '\\lambda' },
  { label: '≤ Less/Equal', latex: '\\le' },
  { label: '≥ Greater/Equal', latex: '\\ge' },
  { label: '≠ Not Equal', latex: '\\neq' },
  { label: 'Matrix', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Quadratic', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
];

const HTML_SNIPPETS = [
  { label: 'Card Box', code: '<div style="background: rgba(30, 41, 59, 0.8); border: 2px solid #38bdf8; border-radius: 8px; padding: 12px; color: #ffffff;">\n  <h3>Important Concept</h3>\n  <p>Write custom note here.</p>\n</div>' },
  { label: 'Highlight Tag', code: '<span style="background: #facc15; color: #000000; padding: 2px 6px; border-radius: 4px; font-weight: bold;">Highlight</span>' },
  { label: 'Color Banner', code: '<div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 10px 16px; border-radius: 8px; color: #ffffff; font-weight: bold;">\n  Classroom Header Banner\n</div>' },
  { label: 'Simple Table', code: '<table style="width: 100%; border-collapse: collapse; color: #ffffff;">\n  <tr style="border-bottom: 2px solid #38bdf8;">\n    <th style="padding: 6px; text-align: left;">Term</th>\n    <th style="padding: 6px; text-align: left;">Definition</th>\n  </tr>\n  <tr>\n    <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.2);">Example A</td>\n    <td style="padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.2);">Description text</td>\n  </tr>\n</table>' },
];

export function StandaloneTypographyWindow(): React.ReactElement {
  const [activePreset, setActivePreset] = useState<TextPreset>('body');
  const [fontFamily, setFontFamily] = useState('Inter, sans-serif');
  const [fontSize, setFontSize] = useState(26);
  const [fontWeight, setFontWeight] = useState(400);
  const [fontStyle, setFontStyle] = useState<'normal' | 'italic'>('normal');
  const [textDecoration, setTextDecoration] = useState<'none' | 'underline' | 'line-through'>('none');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [color, setColor] = useState('#ffffff');
  const [lineHeight, setLineHeight] = useState(1.4);
  const [isMarkdownMode, setIsMarkdownMode] = useState(false);
  const [isLatexMode, setIsLatexMode] = useState(false);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [displays, setDisplays] = useState<Array<{ id: number; bounds: any; isPrimary: boolean }>>([]);

  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      const ch = new BroadcastChannel('smartboard_typography_sync');
      channelRef.current = ch;

      ch.onmessage = (ev) => {
        const d = ev.data;
        if (!d) return;
        if (d.type === 'STATE_SYNC') {
          if (d.fontSize !== undefined) setFontSize(d.fontSize);
          if (d.fontFamily !== undefined) setFontFamily(d.fontFamily);
          if (d.fontWeight !== undefined) setFontWeight(d.fontWeight);
          if (d.fontStyle !== undefined) setFontStyle(d.fontStyle);
          if (d.textDecoration !== undefined) setTextDecoration(d.textDecoration);
          if (d.textAlign !== undefined) setTextAlign(d.textAlign);
          if (d.color !== undefined) setColor(d.color);
          if (d.lineHeight !== undefined) setLineHeight(d.lineHeight);
          if (d.isMarkdownMode !== undefined) setIsMarkdownMode(d.isMarkdownMode);
          if (d.isLatexMode !== undefined) setIsLatexMode(d.isLatexMode);
          if (d.isHtmlMode !== undefined) setIsHtmlMode(d.isHtmlMode);
          if (d.activePreset !== undefined) setActivePreset(d.activePreset);
        }
      };

      // Request initial state from active editor
      ch.postMessage({ type: 'REQUEST_STATE' });

      return () => {
        ch.close();
      };
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      window.electronAPI.invoke('screen:getAllDisplays')
        .then((d: any) => {
          if (Array.isArray(d)) setDisplays(d);
        })
        .catch(() => {});
    }
  }, []);

  const sendUpdate = (payload: any) => {
    try {
      channelRef.current?.postMessage(payload);
    } catch {}
  };

  const handleCommit = () => {
    sendUpdate({ type: 'COMMIT' });
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      window.electronAPI.invoke('typography:closeWindow').catch(() => {});
    }
  };

  const moveWindowToDisplay = (displayId: number) => {
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      window.electronAPI.invoke('typography:moveWindow', { targetDisplayId: displayId }).catch(() => {});
    }
  };

  const availableFonts = useMemo(() => getAvailableFonts(), []);
  const fontGroups = useMemo(() => {
    const map = new Map<string, typeof availableFonts>();
    availableFonts.forEach((f) => {
      const list = map.get(f.category) || [];
      list.push(f);
      map.set(f.category, list);
    });
    return Array.from(map.entries());
  }, [availableFonts]);

  return (
    <div
      className="standalone-typo-window-container"
      style={{
        width: '100vw',
        height: '100vh',
        background: '#0f172a',
        color: '#f8fafc',
        overflowY: 'auto',
        padding: '16px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div className="typo-sidebar-header" style={{ paddingBottom: '12px' }}>
        <div className="typo-sidebar-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="typo-icon" style={{ fontSize: '18px' }}>Aa</span>
          <span style={{ fontWeight: 700, fontSize: '15px' }}>Typography & Math</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {displays.length > 1 && (
            <div style={{ display: 'flex', gap: '4px' }}>
              {displays.map((disp, idx) => (
                <button
                  key={disp.id}
                  type="button"
                  onClick={() => moveWindowToDisplay(disp.id)}
                  title={`Move inspector to Monitor ${idx + 1}`}
                  style={{
                    padding: '3px 7px',
                    fontSize: '11px',
                    fontWeight: 700,
                    borderRadius: '4px',
                    background: 'rgba(56, 189, 248, 0.2)',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                    color: '#38bdf8',
                    cursor: 'pointer',
                  }}
                >
                  🖥️ Mon {idx + 1}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="typo-done-btn"
            onClick={handleCommit}
            title="Finish & Commit (Esc)"
          >
            ✓ Done
          </button>
        </div>
      </div>

      {/* 1. Mode Toggles Row: LaTeX Mode, Markdown Mode & HTML Mode */}
      <div className="typo-section">
        <div className="typo-modes-row">
          <label className="md-toggle-label" title="Enable Markdown Mode with KaTeX formulas and clean formatting">
            <input
              type="checkbox"
              checked={isMarkdownMode}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsMarkdownMode(checked);
                if (checked) {
                  setIsLatexMode(false);
                  setIsHtmlMode(false);
                }
                sendUpdate({ type: 'TOGGLE_MODE', mode: 'markdown', value: checked });
              }}
            />
            <span className="md-toggle-text">📝 MD Mode</span>
          </label>

          <label className="latex-toggle-label" title="Enable LaTeX math rendering for formulas">
            <input
              type="checkbox"
              checked={isLatexMode}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsLatexMode(checked);
                if (checked) {
                  setIsHtmlMode(false);
                  setIsMarkdownMode(false);
                }
                sendUpdate({ type: 'TOGGLE_MODE', mode: 'latex', value: checked });
              }}
            />
            <span className="latex-toggle-text">∑ LaTeX Mode</span>
          </label>

          <label className="html-toggle-label" title="Enable HTML / CSS rendering for custom markup">
            <input
              type="checkbox"
              checked={isHtmlMode}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsHtmlMode(checked);
                if (checked) {
                  setIsLatexMode(false);
                  setIsMarkdownMode(false);
                }
                sendUpdate({ type: 'TOGGLE_MODE', mode: 'html', value: checked });
              }}
            />
            <span className="html-toggle-text">🌐 HTML Mode</span>
          </label>
        </div>

        {/* LaTeX Snippets Grid */}
        {isLatexMode && (
          <div className="latex-snippets-grid">
            {LATEX_SNIPPETS.map((snip) => (
              <button
                key={snip.label}
                className="latex-snippet-chip"
                onClick={() => sendUpdate({ type: 'INSERT_SNIPPET', snippet: snip.latex })}
                title={`Insert ${snip.label} (${snip.latex})`}
              >
                {snip.label}
              </button>
            ))}
          </div>
        )}

        {/* HTML Quick Snippets */}
        {isHtmlMode && (
          <div className="latex-snippets-grid">
            {HTML_SNIPPETS.map((snip) => (
              <button
                key={snip.label}
                className="latex-snippet-chip html-snippet-chip"
                onClick={() => sendUpdate({ type: 'INSERT_SNIPPET', snippet: snip.code })}
                title={`Insert ${snip.label}`}
              >
                {snip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Special Presets */}
      <div className="typo-section">
        <span className="typo-section-label">SPECIAL PRESETS</span>
        <div className="three-presets-grid">
          {PRESETS.map((p) => (
            <button
              key={p.preset}
              className={`typo-preset-btn ${activePreset === p.preset ? 'active' : ''}`}
              onClick={() => {
                setActivePreset(p.preset);
                setFontSize(p.fontSize);
                setFontWeight(p.fontWeight);
                setColor(p.color);
                setFontFamily(p.fontFamily);
                if (p.isLatex) setIsLatexMode(true);
                sendUpdate({ type: 'SET_PRESET', preset: p });
              }}
              title={`Apply ${p.label}`}
            >
              <span>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Windows Font Library */}
      <div className="typo-section">
        <span className="typo-section-label">WINDOWS FONT LIBRARY</span>
        <select
          className="typo-font-select"
          value={fontFamily}
          onChange={(e) => {
            const val = e.target.value;
            setFontFamily(val);
            sendUpdate({ type: 'SET_FONT_FAMILY', value: val });
          }}
        >
          {fontGroups.map(([category, fonts]) => (
            <optgroup key={category} label={category}>
              {fonts.map((f) => (
                <option key={f.family} value={f.family} style={{ fontFamily: f.family }}>
                  {f.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* 4. Font Size & Styles */}
      <div className="typo-section">
        <span className="typo-section-label">FONT SIZE & STYLES</span>
        <div className="typo-controls-row">
          <div className="typo-size-group">
            <button
              className="typo-stepper-btn"
              onClick={() => {
                const val = Math.max(12, fontSize - 2);
                setFontSize(val);
                sendUpdate({ type: 'SET_FONT_SIZE', value: val });
              }}
              title="Decrease font size"
            >
              −
            </button>
            <input
              type="number"
              className="typo-size-input"
              min={12}
              max={160}
              value={fontSize}
              onChange={(e) => {
                const val = Number(e.target.value);
                setFontSize(val);
                sendUpdate({ type: 'SET_FONT_SIZE', value: val });
              }}
            />
            <button
              className="typo-stepper-btn"
              onClick={() => {
                const val = Math.min(160, fontSize + 2);
                setFontSize(val);
                sendUpdate({ type: 'SET_FONT_SIZE', value: val });
              }}
              title="Increase font size"
            >
              +
            </button>
          </div>

          <div className="typo-style-buttons">
            <button
              className={`typo-icon-btn ${fontWeight >= 600 ? 'active' : ''}`}
              onClick={() => {
                const val = fontWeight >= 600 ? 400 : 700;
                setFontWeight(val);
                sendUpdate({ type: 'SET_FONT_WEIGHT', value: val });
              }}
              title="Bold"
            >
              <b>B</b>
            </button>
            <button
              className={`typo-icon-btn ${fontStyle === 'italic' ? 'active' : ''}`}
              onClick={() => {
                const val = fontStyle === 'italic' ? 'normal' : 'italic';
                setFontStyle(val);
                sendUpdate({ type: 'SET_FONT_STYLE', value: val });
              }}
              title="Italic"
            >
              <i>I</i>
            </button>
            <button
              className={`typo-icon-btn ${textDecoration === 'underline' ? 'active' : ''}`}
              onClick={() => {
                const val = textDecoration === 'underline' ? 'none' : 'underline';
                setTextDecoration(val);
                sendUpdate({ type: 'SET_TEXT_DECORATION', value: val });
              }}
              title="Underline"
            >
              <u>U</u>
            </button>
          </div>
        </div>

        {/* 1-Click Font Size Pills */}
        <div className="typo-quick-sizes-row">
          <span className="quick-sizes-title">Quick Sizes:</span>
          {QUICK_FONT_SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              className={`typo-quick-size-btn ${fontSize === sz ? 'active' : ''}`}
              onClick={() => {
                setFontSize(sz);
                sendUpdate({ type: 'SET_FONT_SIZE', value: sz });
              }}
              title={`Set font size to ${sz}px`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Line Spacing Options */}
      <div className="typo-section">
        <span className="typo-section-label">LINE SPACING</span>
        <div className="typo-line-spacing-row" style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          {[1.0, 1.2, 1.4, 1.6, 1.8, 2.0].map((lh) => (
            <button
              key={lh}
              type="button"
              className={`typo-line-spacing-btn ${Math.abs(lineHeight - lh) < 0.05 ? 'active' : ''}`}
              onClick={() => {
                setLineHeight(lh);
                sendUpdate({ type: 'SET_LINE_HEIGHT', value: lh });
              }}
              style={{
                flex: '1 1 auto',
                minWidth: '42px',
                padding: '5px 8px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: Math.abs(lineHeight - lh) < 0.05 ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.12)',
                background: Math.abs(lineHeight - lh) < 0.05 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.55)',
                color: Math.abs(lineHeight - lh) < 0.05 ? '#38bdf8' : '#e2e8f0',
                cursor: 'pointer',
              }}
            >
              {lh.toFixed(1)}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Paragraph Alignment */}
      <div className="typo-section">
        <span className="typo-section-label">ALIGNMENT</span>
        <div className="typo-align-row">
          <button
            className={`typo-align-btn ${textAlign === 'left' ? 'active' : ''}`}
            onClick={() => {
              setTextAlign('left');
              sendUpdate({ type: 'SET_TEXT_ALIGN', value: 'left' });
            }}
            title="Align Left"
          >
            ⇤ Left
          </button>
          <button
            className={`typo-align-btn ${textAlign === 'center' ? 'active' : ''}`}
            onClick={() => {
              setTextAlign('center');
              sendUpdate({ type: 'SET_TEXT_ALIGN', value: 'center' });
            }}
            title="Align Center"
          >
            ≡ Center
          </button>
          <button
            className={`typo-align-btn ${textAlign === 'right' ? 'active' : ''}`}
            onClick={() => {
              setTextAlign('right');
              sendUpdate({ type: 'SET_TEXT_ALIGN', value: 'right' });
            }}
            title="Align Right"
          >
            ⇥ Right
          </button>
        </div>
      </div>

      {/* 7. Color Selection & Color Picker */}
      <div className="typo-section">
        <span className="typo-section-label">INK COLOR & PICKER</span>
        <div className="typo-colors-row">
          {[
            { val: '#ffffff', label: 'White' },
            { val: '#facc15', label: 'Yellow' },
            { val: '#38bdf8', label: 'Cyan' },
            { val: '#4ade80', label: 'Emerald' },
            { val: '#f87171', label: 'Coral' },
            { val: '#c084fc', label: 'Purple' },
            { val: '#fb923c', label: 'Orange' },
          ].map((c) => (
            <button
              key={c.val}
              type="button"
              className={`typo-color-dot ${color.toLowerCase() === c.val.toLowerCase() ? 'active' : ''}`}
              style={{ backgroundColor: c.val }}
              onClick={() => {
                setColor(c.val);
                sendUpdate({ type: 'SET_COLOR', value: c.val });
              }}
              title={c.label}
            />
          ))}
          <label className="typo-color-picker-label" title="Choose Custom Color">
            <input
              type="color"
              className="typo-native-color-picker"
              value={color.startsWith('#') ? color : '#ffffff'}
              onChange={(e) => {
                const val = e.target.value;
                setColor(val);
                sendUpdate({ type: 'SET_COLOR', value: val });
              }}
            />
            <span className="typo-picker-icon">🎨</span>
          </label>
        </div>
      </div>
    </div>
  );
}
