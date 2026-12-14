/**
 * InlineTextEditor.tsx — Direct On-Board Text Typing & Right-Side Typography/LaTeX/HTML Inspector
 * Rebuilt to provide:
 * 1. Streamlined presets: Math Formula, Code Block, Important Note only.
 * 2. Windows Font Library dropdown.
 * 3. 1-Click Font Size Pills (26, 36, 46, 56, 66) + Steppers.
 * 4. Bold, Italic, Underline, and Alignment.
 * 5. Ink Color Swatches + Native Color Picker.
 * 6. Dual Mode Toggles: LaTeX Math Mode and HTML / CSS Web Mode with live on-board previews.
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { TextPreset, TextObject } from '../../shared/types';
import { getAvailableFonts } from '../services/fontService';
import {
  isLatexSyntax,
  isPureLatexFormula,
  renderLatexHtml,
  autoFormatLatexFractions,
  autoFormatMathOperators,
  measureLatexSize,
} from '../services/latexService';
import { measureHtmlSize } from '../services/htmlRenderService';
import {
  formatHtmlCode,
  parseHtmlToTree,
  serializeHtmlTree,
  HtmlTreeNode,
} from '../services/htmlFormatterService';
import {
  isMarkdownSyntax,
  measureMarkdownSize,
  markdownToHtml,
} from '../services/markdownRenderService';
import { detectTextFormatMode } from '../services/formatDetectionService';
import './InlineTextEditor.css';

interface InlineTextEditorProps {
  initialPoint: { x: number; y: number };
  initialText?: TextObject | null;
  zoom: number;
  panX: number;
  panY: number;
  onSave: (textObj: Partial<TextObject>) => void;
  onClose: () => void;
}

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

// Streamlined presets: only Math Formula, Code Block, and Important Note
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

export function InlineTextEditor({
  initialPoint,
  initialText,
  zoom,
  panX,
  panY,
  onSave,
  onClose,
}: InlineTextEditorProps): React.ReactElement {
  const [content, setContent] = useState(initialText?.content ?? '');
  const [activePreset, setActivePreset] = useState<TextPreset>(initialText?.preset ?? 'body');
  const [fontFamily, setFontFamily] = useState(initialText?.fontFamily ?? '"Segoe UI", sans-serif');
  const [fontSize, setFontSize] = useState<number>(initialText?.fontSize ?? 36);
  const [lineHeight, setLineHeight] = useState<number>(initialText?.lineHeight ?? 1.4);
  const [fontWeight, setFontWeight] = useState(initialText?.fontWeight ?? 400);
  const [fontStyle, setFontStyle] = useState<'normal' | 'italic'>(initialText?.fontStyle ?? 'normal');
  const [textDecoration, setTextDecoration] = useState<'none' | 'underline' | 'line-through'>(initialText?.textDecoration ?? 'none');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>(initialText?.textAlign ?? 'left');
  const [color, setColor] = useState(initialText?.color ?? '#ffffff');
  const [backgroundColor, setBackgroundColor] = useState(initialText?.backgroundColor ?? 'transparent');
  const initialMode = useMemo(() => {
    return detectTextFormatMode(initialText?.content || '', {
      isHtml: initialText?.isHtml,
      isLatex: initialText?.isLatex,
      isMarkdown: initialText?.isMarkdown,
    });
  }, [initialText]);

  const [isLatexMode, setIsLatexMode] = useState<boolean>(initialMode.isLatex);
  const [isHtmlMode, setIsHtmlMode] = useState<boolean>(initialMode.isHtml);
  const [isMarkdownMode, setIsMarkdownMode] = useState<boolean>(initialMode.isMarkdown);
  const [htmlEditorView, setHtmlEditorView] = useState<'collapsed' | 'code'>('collapsed');
  const [expandedTagIds, setExpandedTagIds] = useState<Record<string, boolean>>({});

  const [sidebarPos, setSidebarPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem('smartboard_typography_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return {
            x: Math.max(10, Math.min(window.innerWidth - 340, parsed.x)),
            y: Math.max(10, Math.min(window.innerHeight - 120, parsed.y)),
          };
        }
      }
    } catch {}
    return { x: Math.max(20, (typeof window !== 'undefined' ? window.innerWidth : 1920) - 350), y: 74 };
  });

  const [isDetached, setIsDetached] = useState(false);
  const [displays, setDisplays] = useState<Array<{ id: number; bounds: any; isPrimary: boolean }>>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const isDraggingSidebarRef = useRef(false);
  const sidebarDragStartRef = useRef({ pointerX: 0, pointerY: 0, startX: 0, startY: 0 });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const editorBoxRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const colorPickerInputRef = useRef<HTMLInputElement>(null);

  const syncTextareaSelection = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    lastSelectionRef.current = {
      start: el.selectionStart ?? 0,
      end: el.selectionEnd ?? 0,
    };
  }, []);

  /**
   * Applies Bold, Italic, Underline, or Ink Color to ONLY the selected substring
   * in Plain / MD / LaTeX mode. Returns false if no text is selected (or in HTML mode).
   */
  const applySelectionFormatting = useCallback(
    (action: 'bold' | 'italic' | 'underline' | 'color', colorHex?: string): boolean => {
      if (isHtmlMode) return false;
      const el = textareaRef.current;
      let start = el?.selectionStart ?? lastSelectionRef.current.start;
      let end = el?.selectionEnd ?? lastSelectionRef.current.end;
      if (start === end && lastSelectionRef.current.end > lastSelectionRef.current.start) {
        start = lastSelectionRef.current.start;
        end = lastSelectionRef.current.end;
      }
      if (start >= end || end > content.length) return false;

      const selected = content.slice(start, end);
      if (!selected) return false;

      let replacement = selected;
      if (isLatexMode) {
        if (action === 'bold') {
          const m = selected.match(/^\\textbf\{([\s\S]*)\}$/);
          replacement = m ? m[1] : `\\textbf{${selected}}`;
        } else if (action === 'italic') {
          const m = selected.match(/^\\textit\{([\s\S]*)\}$/);
          replacement = m ? m[1] : `\\textit{${selected}}`;
        } else if (action === 'underline') {
          const m = selected.match(/^\\underline\{([\s\S]*)\}$/);
          replacement = m ? m[1] : `\\underline{${selected}}`;
        } else if (action === 'color' && colorHex) {
          const m = selected.match(/^\\textcolor\{[^}]+\}\{([\s\S]*)\}$/);
          replacement = `\\textcolor{${colorHex}}{${m ? m[1] : selected}}`;
        }
      } else {
        if (action === 'bold') {
          replacement =
            selected.startsWith('**') && selected.endsWith('**') && selected.length > 4
              ? selected.slice(2, -2)
              : `**${selected}**`;
        } else if (action === 'italic') {
          const isSingleItalic =
            selected.startsWith('*') &&
            selected.endsWith('*') &&
            !selected.startsWith('**') &&
            selected.length > 2;
          replacement = isSingleItalic ? selected.slice(1, -1) : `*${selected}*`;
        } else if (action === 'underline') {
          replacement =
            selected.startsWith('++') && selected.endsWith('++') && selected.length > 4
              ? selected.slice(2, -2)
              : `++${selected}++`;
        } else if (action === 'color' && colorHex) {
          const m = selected.match(/^\{color:[^}]+\}([\s\S]*)\{\/color\}$/);
          replacement = `{color:${colorHex}}${m ? m[1] : selected}{/color}`;
        }
        if (!isMarkdownMode) {
          setIsMarkdownMode(true);
        }
      }

      const nextContent = content.slice(0, start) + replacement + content.slice(end);
      setContent(nextContent);
      const nextEnd = start + replacement.length;
      lastSelectionRef.current = { start, end: nextEnd };
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(start, nextEnd);
        }
      });
      return true;
    },
    [content, isHtmlMode, isLatexMode, isMarkdownMode]
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      window.electronAPI.invoke('screen:getAllDisplays')
        .then((d: any) => {
          if (Array.isArray(d)) setDisplays(d);
        })
        .catch(() => {});
    }
  }, []);

  const handleSidebarHeaderPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, select, input, label')) return;
    e.preventDefault();
    e.stopPropagation();
    isDraggingSidebarRef.current = true;
    sidebarDragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: sidebarPos.x,
      startY: sidebarPos.y,
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!isDraggingSidebarRef.current) return;
      const dx = ev.clientX - sidebarDragStartRef.current.pointerX;
      const dy = ev.clientY - sidebarDragStartRef.current.pointerY;
      const nx = Math.max(0, Math.min(window.innerWidth - 100, sidebarDragStartRef.current.startX + dx));
      const ny = Math.max(0, Math.min(window.innerHeight - 100, sidebarDragStartRef.current.startY + dy));
      setSidebarPos({ x: nx, y: ny });
    };

    const onPointerUp = () => {
      if (!isDraggingSidebarRef.current) return;
      isDraggingSidebarRef.current = false;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      setSidebarPos((cur) => {
        try {
          localStorage.setItem('smartboard_typography_pos', JSON.stringify(cur));
        } catch {}
        return cur;
      });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleDetachToWindow = async (targetDisplayId?: number) => {
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      try {
        await window.electronAPI.invoke('typography:openWindow', { targetDisplayId });
        setIsDetached(true);
      } catch (err) {
        console.error('Failed to open detached typography window:', err);
      }
    }
  };

  const handleReDock = async () => {
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      await window.electronAPI.invoke('typography:closeWindow').catch(() => {});
    }
    setIsDetached(false);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
        window.electronAPI.invoke('typography:closeWindow').catch(() => {});
      }
    };
  }, []);

  const availableFonts = useMemo(() => getAvailableFonts(), []);

  // Calculate screen position on canvas
  const screenLeft = (initialPoint.x + panX) * zoom;
  const screenTop = (initialPoint.y + panY) * zoom;

  // Auto-focus active text input immediately on mount and after dblclick/drag-drop focus settles
  useEffect(() => {
    const focusActiveInput = () => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const len = textareaRef.current.value.length;
        textareaRef.current.setSelectionRange(len, len);
        return;
      }
      const treeInput = editorBoxRef.current?.querySelector('.html-tree-text-input') as HTMLTextAreaElement | null;
      if (treeInput) {
        treeInput.focus();
        const len = treeInput.value.length;
        treeInput.setSelectionRange(len, len);
      }
    };

    focusActiveInput();
    const rafId = requestAnimationFrame(focusActiveInput);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Auto-resize textarea to fit text (bounded so lines never pop out of canvas)
  const adjustTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      const maxH = isHtmlMode ? 320 : 420;
      el.style.height = `${Math.min(maxH, Math.max(40, el.scrollHeight))}px`;
    }
  }, [isHtmlMode]);

  useEffect(() => {
    adjustTextareaHeight();
  }, [content, fontSize, zoom, adjustTextareaHeight]);

  const maxAvailableWidth = useMemo(() => {
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1920;
    // Ensure the text box has generous width across the board (leaving comfortable margin for right toolbar)
    return Math.max(720, Math.min(1500, screenWidth - screenLeft - 380));
  }, [screenLeft]);

  // Real-time KaTeX formula / Markdown math live preview
  const latexPreview = useMemo(() => {
    if (!isLatexMode || isMarkdownMode || isHtmlMode || !content.trim()) return null;
    const isPure = isPureLatexFormula(content);
    if (!isPure && (content.includes('$') || isMarkdownSyntax(content) || /\b[a-zA-Z]{3,}\b/.test(content))) {
      const html = markdownToHtml(content);
      return { html, success: true, isMixed: true, error: undefined };
    }
    return renderLatexHtml(content || 'E = mc^2', true);
  }, [content, isLatexMode, isMarkdownMode, isHtmlMode]);

  // Commit text to canvas document
  const handleCommit = useCallback(() => {
    if (!content.trim()) {
      onClose();
      return;
    }

    const isLatex = isLatexMode;
    const isHtml = isHtmlMode;
    const isMarkdown = isMarkdownMode;

    const normalizedContent = isLatex ? autoFormatLatexFractions(autoFormatMathOperators(content)) : content;
    let estimatedWidth: number;
    let estimatedHeight: number;

    if (isHtml) {
      const measured = measureHtmlSize(normalizedContent, fontSize, fontFamily, maxAvailableWidth);
      estimatedWidth = Math.min(maxAvailableWidth, measured.width);
      estimatedHeight = measured.height;
    } else if (isLatex) {
      if (!isPureLatexFormula(normalizedContent)) {
        const measured = measureMarkdownSize(
          normalizedContent,
          fontSize,
          fontFamily,
          maxAvailableWidth,
          lineHeight,
          textAlign,
          { fontWeight, fontStyle, textDecoration }
        );
        estimatedWidth = Math.min(maxAvailableWidth, measured.width);
        estimatedHeight = measured.height;
      } else {
        const measured = measureLatexSize(normalizedContent, fontSize);
        estimatedWidth = measured.width;
        estimatedHeight = measured.height;
      }
      if (textAlign !== 'left') {
        estimatedWidth = Math.max(estimatedWidth, Math.min(maxAvailableWidth, 720));
      }
    } else if (isMarkdown) {
      const measured = measureMarkdownSize(
        normalizedContent,
        fontSize,
        fontFamily,
        maxAvailableWidth,
        lineHeight,
        textAlign,
        { fontWeight, fontStyle, textDecoration }
      );
      estimatedWidth = Math.min(maxAvailableWidth, measured.width);
      if (textAlign !== 'left') {
        estimatedWidth = Math.max(estimatedWidth, Math.min(maxAvailableWidth, 720));
      }
      estimatedHeight = measured.height;
    } else {
      const linesCount = normalizedContent.split('\n').length;
      estimatedWidth = maxAvailableWidth;
      estimatedHeight = Math.max(48, fontSize * linesCount * (lineHeight || 1.35) + 24);
    }

    onSave({
      x: initialPoint.x,
      y: initialPoint.y,
      content: normalizedContent,
      preset: isLatex ? 'formula' : activePreset,
      fontFamily: isLatex ? "KaTeX_Main, 'Cambria Math', 'Times New Roman', serif" : fontFamily,
      fontSize,
      fontWeight,
      fontStyle,
      textDecoration,
      textAlign,
      color,
      backgroundColor,
      width: isHtml
        ? initialText?.width || estimatedWidth
        : isLatex
        ? Math.max(initialText?.width || 0, estimatedWidth)
        : textAlign !== 'left'
        ? Math.max(initialText?.width || 0, estimatedWidth)
        : estimatedWidth,
      height: isHtml ? initialText?.height || estimatedHeight : estimatedHeight,
      lineHeight,
      opacity: 1,
      rotation: initialText?.rotation || 0,
      locked: false,
      layerId: initialText?.layerId || 'objects',
      isLatex,
      isHtml,
      isMarkdown,
    });
    if (typeof window !== 'undefined' && window.electronAPI?.invoke) {
      window.electronAPI.invoke('typography:closeWindow').catch(() => {});
    }
    onClose();
  }, [
    content,
    initialPoint,
    initialText,
    activePreset,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textDecoration,
    textAlign,
    color,
    backgroundColor,
    lineHeight,
    isLatexMode,
    isHtmlMode,
    isMarkdownMode,
    maxAvailableWidth,
    onSave,
    onClose,
  ]);

  const mountedAtRef = useRef(Date.now());

  // Click/tap outside to save & close:
  useEffect(() => {
    let cleanupClick: (() => void) | undefined;

    const timer = setTimeout(() => {
      const handleDocumentPointerDown = (e: PointerEvent) => {
        if (Date.now() - mountedAtRef.current < 350) return;
        const target = e.target as Node;
        if (
          (editorBoxRef.current && editorBoxRef.current.contains(target)) ||
          (sidebarRef.current && sidebarRef.current.contains(target))
        ) {
          return;
        }
        handleCommit();
      };

      window.addEventListener('pointerdown', handleDocumentPointerDown, { capture: true });
      cleanupClick = () => window.removeEventListener('pointerdown', handleDocumentPointerDown, { capture: true });
    }, 250);

    return () => {
      clearTimeout(timer);
      cleanupClick?.();
    };
  }, [handleCommit]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleCommit();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      handleCommit();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) {
      e.stopPropagation();
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const updated = content.substring(0, start) + snippet + content.substring(end);
    setContent(updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 10);
  };

  const applyPreset = (p: TextPresetConfig) => {
    setActivePreset(p.preset);
    setFontSize(p.fontSize);
    setFontWeight(p.fontWeight);
    setColor(p.color);
    setBackgroundColor(p.backgroundColor);
    setFontFamily(p.fontFamily);
    setFontStyle(p.fontStyle ?? 'normal');
    if (p.isLatex) {
      setIsLatexMode(true);
      setIsMarkdownMode(false);
      setIsHtmlMode(false);
    } else if (!isHtmlMode) {
      setIsLatexMode(false);
    }
    if (p.preset === 'formula' && !content.trim()) {
      setContent('ax^2 + bx + c = 0');
    }
    textareaRef.current?.focus();
  };

  // BroadcastChannel sync between whiteboard InlineTextEditor and Detached Typography Window
  useEffect(() => {
    try {
      const ch = new BroadcastChannel('smartboard_typography_sync');
      channelRef.current = ch;

      ch.onmessage = (ev) => {
        const d = ev.data;
        if (!d) return;
        if (d.type === 'REQUEST_STATE') {
          ch.postMessage({
            type: 'STATE_SYNC',
            fontSize,
            fontFamily,
            fontWeight,
            fontStyle,
            textDecoration,
            textAlign,
            color,
            lineHeight,
            isMarkdownMode,
            isLatexMode,
            isHtmlMode,
            activePreset,
          });
        } else if (d.type === 'SET_FONT_SIZE') {
          setFontSize(d.value);
        } else if (d.type === 'SET_FONT_FAMILY') {
          setFontFamily(d.value);
        } else if (d.type === 'SET_FONT_WEIGHT') {
          setFontWeight(d.value);
        } else if (d.type === 'SET_FONT_STYLE') {
          setFontStyle(d.value);
        } else if (d.type === 'SET_TEXT_DECORATION') {
          setTextDecoration(d.value);
        } else if (d.type === 'SET_TEXT_ALIGN') {
          setTextAlign(d.value);
        } else if (d.type === 'SET_COLOR') {
          setColor(d.value);
        } else if (d.type === 'SET_LINE_HEIGHT') {
          setLineHeight(d.value);
        } else if (d.type === 'SET_PRESET') {
          applyPreset(d.preset);
        } else if (d.type === 'TOGGLE_MODE') {
          if (d.mode === 'latex') {
            setIsLatexMode(d.value);
            if (d.value) { setIsMarkdownMode(false); setIsHtmlMode(false); }
          } else if (d.mode === 'markdown') {
            setIsMarkdownMode(d.value);
            if (d.value) { setIsLatexMode(false); setIsHtmlMode(false); }
          } else if (d.mode === 'html') {
            setIsHtmlMode(d.value);
            if (d.value) { setIsLatexMode(false); setIsMarkdownMode(false); }
          }
        } else if (d.type === 'INSERT_SNIPPET') {
          insertSnippet(d.snippet);
        } else if (d.type === 'COMMIT') {
          handleCommit();
        }
      };

      return () => {
        ch.close();
      };
    } catch {}
  }, [fontSize, fontFamily, fontWeight, fontStyle, textDecoration, textAlign, color, lineHeight, isMarkdownMode, isLatexMode, isHtmlMode, activePreset, handleCommit]);

  useEffect(() => {
    channelRef.current?.postMessage({
      type: 'STATE_SYNC',
      fontSize,
      fontFamily,
      fontWeight,
      fontStyle,
      textDecoration,
      textAlign,
      color,
      lineHeight,
      isMarkdownMode,
      isLatexMode,
      isHtmlMode,
      activePreset,
    });
  }, [fontSize, fontFamily, fontWeight, fontStyle, textDecoration, textAlign, color, lineHeight, isMarkdownMode, isLatexMode, isHtmlMode, activePreset]);

  // Group fonts by category
  const fontGroups = useMemo(() => {
    const map = new Map<string, typeof availableFonts>();
    for (const f of availableFonts) {
      const cat = f.category;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(f);
    }
    return Array.from(map.entries());
  }, [availableFonts]);

  return (
    <>
      {/* ─── Part 1: Direct On-Board Text Box (rendered exactly at board position) ─── */}
      <div
        ref={editorBoxRef}
        className="inline-board-text-wrapper"
        style={{
          position: 'absolute',
          left: screenLeft,
          top: screenTop,
          width: `${maxAvailableWidth}px`,
          maxWidth: `${maxAvailableWidth}px`,
          zIndex: 200,
          pointerEvents: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) {
            e.stopPropagation();
          }
        }}
      >
        <div
          className="inline-board-text-container"
          style={{
            backgroundColor: backgroundColor !== 'transparent' ? backgroundColor : 'rgba(15, 23, 42, 0.45)',
          }}
          onClick={(e) => {
            const targetEl = e.target as HTMLElement | null;
            if (targetEl?.closest('textarea, input, button, select, .html-tree-arrow-btn, .html-tree-tag-pill')) {
              return;
            }
            if (textareaRef.current) {
              textareaRef.current.focus();
            } else {
              const treeInput = editorBoxRef.current?.querySelector('.html-tree-text-input') as HTMLTextAreaElement | null;
              treeInput?.focus();
            }
          }}
        >
          {isHtmlMode ? (
            <div className="inline-html-editor-shell">
              <div className="inline-html-toolbar">
                <div className="inline-html-tabs">
                  <button
                    type="button"
                    className={`inline-html-tab-btn ${htmlEditorView === 'collapsed' ? 'active' : ''}`}
                    onClick={() => setHtmlEditorView('collapsed')}
                    title="VS Code-style collapsed tags: edit visible text easily, click arrow to expand CSS"
                  >
                    🗂️ Collapsed Tags
                  </button>
                  <button
                    type="button"
                    className={`inline-html-tab-btn ${htmlEditorView === 'code' ? 'active' : ''}`}
                    onClick={() => {
                      setContent((prev) => formatHtmlCode(prev));
                      setHtmlEditorView('code');
                    }}
                    title="View & edit formatted HTML/CSS code"
                  >
                    &lt;/&gt; Formatted Code
                  </button>
                </div>
                {htmlEditorView === 'code' && (
                  <button
                    type="button"
                    className="inline-html-tab-btn"
                    onClick={() => setContent((prev) => formatHtmlCode(prev))}
                    title="Auto-indent & format HTML code"
                  >
                    ✨ Format
                  </button>
                )}
              </div>

              {htmlEditorView === 'code' ? (
                <textarea
                  ref={textareaRef}
                  className="inline-html-code-textarea"
                  placeholder='Type custom HTML & CSS (e.g. <div style="color: yellow">...</div>)...'
                  value={content}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.focus();
                  }}
                  onDragStart={(e) => e.preventDefault()}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={6}
                />
              ) : (
                <div className="inline-html-tree-scroll">
                  {(() => {
                    const tree = parseHtmlToTree(content);
                    if (tree.length === 0) {
                      return (
                        <textarea
                          className="html-tree-text-input"
                          placeholder="Type text or HTML..."
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          onKeyDown={handleKeyDown}
                        />
                      );
                    }

                    const updateTreeAndSync = (nextTree: HtmlTreeNode[]) => {
                      setContent(serializeHtmlTree(nextTree));
                    };

                    const updateNodeById = (
                      nodes: HtmlTreeNode[],
                      targetId: string,
                      updater: (n: HtmlTreeNode) => HtmlTreeNode
                    ): HtmlTreeNode[] =>
                      nodes.map((n) => {
                        if (n.id === targetId) return updater(n);
                        if (n.children && n.children.length > 0) {
                          return { ...n, children: updateNodeById(n.children, targetId, updater) };
                        }
                        return n;
                      });

                    const renderTreeNodes = (nodes: HtmlTreeNode[]): React.ReactNode =>
                      nodes.map((node) => {
                        if (node.type === 'text') {
                          return (
                            <div key={node.id} className="html-tree-node-header">
                              <textarea
                                className="html-tree-text-input"
                                value={node.text || ''}
                                rows={1}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    handleCommit();
                                  }
                                }}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  updateTreeAndSync(
                                    updateNodeById(tree, node.id, (n) => ({ ...n, text: nextVal }))
                                  );
                                }}
                              />
                            </div>
                          );
                        }

                        const isExpanded = Boolean(expandedTagIds[node.id]);
                        const hasAttrs = Boolean(node.attributes && node.attributes.length > 0);
                        const children = node.children || [];
                        const singleTextChild =
                          children.length === 1 && children[0].type === 'text' ? children[0] : null;

                        return (
                          <div key={node.id} className="html-tree-node">
                            <div className="html-tree-node-header">
                              <button
                                type="button"
                                className="html-tree-arrow-btn"
                                onClick={() =>
                                  setExpandedTagIds((prev) => ({
                                    ...prev,
                                    [node.id]: !prev[node.id],
                                  }))
                                }
                                title={isExpanded ? 'Collapse CSS & tag attributes' : 'Expand CSS & tag attributes'}
                              >
                                {isExpanded ? '▼' : '▶'}
                              </button>
                              <span
                                className="html-tree-tag-pill"
                                onClick={() =>
                                  setExpandedTagIds((prev) => ({
                                    ...prev,
                                    [node.id]: !prev[node.id],
                                  }))
                                }
                                title="Click to expand/collapse CSS style & attributes"
                              >
                                &lt;{node.tagName}
                                {hasAttrs && !isExpanded ? ' …' : ''}
                                &gt;
                              </span>

                              {singleTextChild && (
                                <textarea
                                  className="html-tree-text-input"
                                  value={singleTextChild.text || ''}
                                  rows={1}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                      e.stopPropagation();
                                      handleCommit();
                                    }
                                  }}
                                  onChange={(e) => {
                                    const nextVal = e.target.value;
                                    updateTreeAndSync(
                                      updateNodeById(tree, singleTextChild.id, (n) => ({
                                        ...n,
                                        text: nextVal,
                                      }))
                                    );
                                  }}
                                />
                              )}
                            </div>

                            {isExpanded && hasAttrs && (
                              <div className="html-tree-style-drawer">
                                {node.attributes!.map((attr, attrIdx) => (
                                  <div key={`${node.id}-attr-${attrIdx}`} className="html-tree-attr-row">
                                    <span className="html-tree-attr-name">{attr.name}:</span>
                                    <textarea
                                      className="html-tree-attr-input"
                                      value={attr.value}
                                      rows={attr.name === 'style' ? 2 : 1}
                                      onChange={(e) => {
                                        const nextAttrVal = e.target.value;
                                        updateTreeAndSync(
                                          updateNodeById(tree, node.id, (n) => ({
                                            ...n,
                                            attributes: (n.attributes || []).map((a, idx) =>
                                              idx === attrIdx ? { ...a, value: nextAttrVal } : a
                                            ),
                                          }))
                                        );
                                      }}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}

                            {!singleTextChild && children.length > 0 && renderTreeNodes(children)}
                          </div>
                        );
                      });

                    return renderTreeNodes(tree);
                  })()}
                </div>
              )}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              className="inline-board-textarea"
              placeholder={
                isLatexMode
                  ? 'Type LaTeX formula (e.g. \\frac{a}{b}, E=mc^2)...'
                  : 'Type here on board (Markdown supported: # Headings, **bold**, --- horizontal line)...'
              }
              value={content}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.focus();
              }}
              onDragStart={(e) => e.preventDefault()}
              onChange={(e) => {
                const val = e.target.value;
                setContent(val);
              }}
              onSelect={syncTextareaSelection}
              onKeyUp={syncTextareaSelection}
              onMouseUp={syncTextareaSelection}
              onKeyDown={handleKeyDown}
              style={{
                fontFamily,
                fontSize: `${fontSize * zoom}px`,
                fontWeight,
                fontStyle,
                textDecoration,
                textAlign,
                color,
                lineHeight: `${lineHeight}`,
                overflowY: 'auto',
              }}
              rows={1}
            />
          )}

          {/* Real-time On-Board KaTeX Formula Preview */}
          {isLatexMode && latexPreview && (
            <div
              className="inline-latex-live-preview clickable-formula-preview"
              title="Click formula to apply directly to board"
              onClick={(e) => {
                e.stopPropagation();
                handleCommit();
              }}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                <span className="latex-badge">{(latexPreview as any)?.isMixed ? '∑ Markdown & Math' : '∑ LaTeX Formula'}</span>
                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 600 }}>Click to apply to board ↵</span>
              </div>
              <div
                className="latex-rendered-content"
                style={{
                  color,
                  fontSize: `${Math.max(16, fontSize * 1.1 * zoom)}px`,
                  fontWeight,
                  fontStyle,
                  textDecoration,
                  textAlign,
                  lineHeight: `${lineHeight}`,
                }}
                dangerouslySetInnerHTML={{ __html: latexPreview.html }}
              />
              {latexPreview.error && (
                <span className="latex-error-hint" title={latexPreview.error}>
                  (Syntax incomplete...)
                </span>
              )}
            </div>
          )}

          {/* Real-time On-Board HTML / CSS Live Preview */}
          {isHtmlMode && content.trim() && (
            <div
              className="inline-html-live-preview"
              title="Click to apply HTML directly to board"
              onClick={(e) => {
                e.stopPropagation();
                handleCommit();
              }}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                <span className="html-badge">🌐 HTML / CSS Live Preview</span>
                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 600 }}>Click to apply to board ↵</span>
              </div>
              <div
                className="html-rendered-container"
                style={{
                  color,
                  fontFamily,
                  fontSize: `${fontSize * zoom}px`,
                }}
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
          )}

          {/* Real-time On-Board Markdown + KaTeX Live Preview */}
          {isMarkdownMode && content.trim() && (
            <div
              className="inline-markdown-live-preview"
              title="Click to apply Markdown directly to board"
              onClick={(e) => {
                e.stopPropagation();
                handleCommit();
              }}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                <span className="md-badge" style={{ background: 'rgba(56, 189, 248, 0.2)', border: '1px solid #38bdf8', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
                  📝 Markdown + KaTeX Live Preview
                </span>
                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 600 }}>Click to apply to board ↵</span>
              </div>
              <div
                className="markdown-rendered-container"
                style={{
                  color,
                  fontFamily,
                  fontSize: `${fontSize * zoom}px`,
                  fontWeight,
                  fontStyle,
                  textDecoration,
                  textAlign,
                  lineHeight: `${lineHeight}`,
                }}
                dangerouslySetInnerHTML={{ __html: markdownToHtml(content) }}
              />
            </div>
          )}

          {/* Quick inline commit button */}
          <div className="inline-board-actions">
            <button
              type="button"
              className="inline-commit-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleCommit();
              }}
              title="Commit text to board (Esc or Ctrl+Enter)"
            >
              ✓ Done
            </button>
          </div>
        </div>
      </div>

      {/* ─── Part 2: Right-Side Typography & Math Toolbar ─── */}
      <div
        ref={sidebarRef}
        className="board-typography-sidebar"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          left: `${sidebarPos.x}px`,
          top: `${sidebarPos.y}px`,
          right: 'auto',
          cursor: 'default',
        }}
      >
        <div
          className="typo-sidebar-header"
          onPointerDown={handleSidebarHeaderPointerDown}
          style={{ cursor: 'grab', userSelect: 'none' }}
          title="Drag to move panel anywhere on screen (multi-monitor capable)"
        >
          <div className="typo-sidebar-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ cursor: 'grab', opacity: 0.6, fontSize: '13px', letterSpacing: '-1px' }}>⋮⋮</span>
            <span className="typo-icon">Aa</span>
            <span>Typography & Math</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {displays.length > 1 ? (
              <div style={{ display: 'flex', gap: '4px' }}>
                {displays.map((disp, idx) => (
                  <button
                    key={disp.id}
                    type="button"
                    onClick={() => handleDetachToWindow(disp.id)}
                    title={`Move panel to Monitor ${idx + 1}`}
                    style={{
                      padding: '3px 6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      borderRadius: '4px',
                      background: 'rgba(56, 189, 248, 0.2)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      color: '#38bdf8',
                      cursor: 'pointer',
                    }}
                  >
                    🖥️ {idx + 1}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleDetachToWindow()}
                title="Pop out into separate movable window (supports multiple monitors)"
                style={{
                  padding: '3px 7px',
                  fontSize: '11px',
                  fontWeight: 600,
                  borderRadius: '4px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                ⧉ Pop out
              </button>
            )}

            <button
              type="button"
              className="typo-done-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleCommit();
              }}
              title="Finish & Commit (Esc)"
            >
              ✓ Done
            </button>
          </div>
        </div>

        {isDetached ? (
          <div style={{ padding: '16px 8px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
            <div style={{ marginBottom: '8px', fontSize: '20px' }}>🖥️</div>
            <div style={{ fontWeight: 600, color: '#f8fafc', marginBottom: '4px' }}>Inspector Detached</div>
            <div>Active on floating window / external monitor.</div>
            <button
              type="button"
              onClick={handleReDock}
              style={{
                marginTop: '12px',
                padding: '6px 14px',
                background: 'rgba(56, 189, 248, 0.2)',
                border: '1px solid #38bdf8',
                borderRadius: '6px',
                color: '#38bdf8',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ↩ Dock back to Whiteboard
            </button>
          </div>
        ) : (
          <>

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
                  onClick={() => insertSnippet(snip.latex)}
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
                  onClick={() => insertSnippet(snip.code)}
                  title={`Insert ${snip.label}`}
                >
                  {snip.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. Streamlined Presets: Math Formula, Code Block, Important Note ONLY */}
        <div className="typo-section">
          <span className="typo-section-label">SPECIAL PRESETS</span>
          <div className="three-presets-grid">
            {PRESETS.map((p) => (
              <button
                key={p.preset}
                className={`typo-preset-btn ${activePreset === p.preset ? 'active' : ''}`}
                onClick={() => applyPreset(p)}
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
              setFontFamily(e.target.value);
              textareaRef.current?.focus();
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

        {/* 4. Font Size & Quick Size Pills */}
        <div className="typo-section">
          <span className="typo-section-label">FONT SIZE & STYLES</span>
          <div className="typo-controls-row">
            <div className="typo-size-group">
              <button
                className="typo-stepper-btn"
                onClick={() => {
                  setFontSize((prev) => Math.max(12, prev - 2));
                  textareaRef.current?.focus();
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
                onChange={(e) => setFontSize(Number(e.target.value))}
              />
              <button
                className="typo-stepper-btn"
                onClick={() => {
                  setFontSize((prev) => Math.min(160, prev + 2));
                  textareaRef.current?.focus();
                }}
                title="Increase font size"
              >
                +
              </button>
            </div>

            <div className="typo-style-buttons">
              <button
                className={`typo-icon-btn ${fontWeight >= 600 ? 'active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!applySelectionFormatting('bold')) {
                    setFontWeight((prev) => (prev >= 600 ? 400 : 700));
                    textareaRef.current?.focus();
                  }
                }}
                title="Bold (applies to selected text, or whole box if none selected)"
              >
                <b>B</b>
              </button>
              <button
                className={`typo-icon-btn ${fontStyle === 'italic' ? 'active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!applySelectionFormatting('italic')) {
                    setFontStyle((prev) => (prev === 'italic' ? 'normal' : 'italic'));
                    textareaRef.current?.focus();
                  }
                }}
                title="Italic (applies to selected text, or whole box if none selected)"
              >
                <i>I</i>
              </button>
              <button
                className={`typo-icon-btn ${textDecoration === 'underline' ? 'active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!applySelectionFormatting('underline')) {
                    setTextDecoration((prev) => (prev === 'underline' ? 'none' : 'underline'));
                    textareaRef.current?.focus();
                  }
                }}
                title="Underline (applies to selected text, or whole box if none selected)"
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
                  textareaRef.current?.focus();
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
                  textareaRef.current?.focus();
                }}
                title={`Set Line Spacing to ${lh.toFixed(1)}x`}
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
                  transition: 'all 0.15s ease',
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
                textareaRef.current?.focus();
              }}
              title="Align Left"
            >
              ⇤ Left
            </button>
            <button
              className={`typo-align-btn ${textAlign === 'center' ? 'active' : ''}`}
              onClick={() => {
                setTextAlign('center');
                textareaRef.current?.focus();
              }}
              title="Align Center"
            >
              ≡ Center
            </button>
            <button
              className={`typo-align-btn ${textAlign === 'right' ? 'active' : ''}`}
              onClick={() => {
                setTextAlign('right');
                textareaRef.current?.focus();
              }}
              title="Align Right"
            >
              ⇥ Right
            </button>
          </div>
        </div>

        {/* 6. Color Selection & Color Picker */}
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
              { val: '#94a3b8', label: 'Slate' },
              { val: '#0f172a', label: 'Dark' },
            ].map((c) => (
              <button
                key={c.val}
                className={`typo-color-swatch ${color === c.val ? 'active' : ''}`}
                style={{ backgroundColor: c.val }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!applySelectionFormatting('color', c.val)) {
                    setColor(c.val);
                    textareaRef.current?.focus();
                  }
                }}
                title={`${c.label} (applies to selected text, or whole box if none selected)`}
              />
            ))}

            {/* Custom Color Picker Trigger Button */}
            <div className="custom-color-picker-wrapper" title="Open Color Picker">
              <button
                type="button"
                className="custom-color-picker-trigger"
                onMouseDown={(e) => {
                  e.preventDefault();
                  syncTextareaSelection();
                }}
                onClick={() => colorPickerInputRef.current?.click()}
                style={{
                  background: color,
                  boxShadow: `0 0 6px ${color}55`,
                }}
                title="Pick custom color"
              >
                🎨
              </button>
              <input
                ref={colorPickerInputRef}
                type="color"
                className="hidden-color-input"
                value={color.startsWith('#') && color.length === 7 ? color : '#ffffff'}
                onChange={(e) => {
                  const picked = e.target.value;
                  if (!applySelectionFormatting('color', picked)) {
                    setColor(picked);
                    textareaRef.current?.focus();
                  }
                }}
              />
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    </>
  );
}
