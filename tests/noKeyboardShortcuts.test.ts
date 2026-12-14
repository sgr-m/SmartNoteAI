import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { isCanvasNavigationContext, isTypingOrInputFocused } from '../src/renderer/utils/keyboardUtils';

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Scoped Keyboard Shortcuts Policy (SmartBoard Touch & Presenter Compliance)', () => {
  it('keeps Electron menu accelerators removed from main process menu template', () => {
    const mainSrc = fs.readFileSync(path.resolve(__dirname, '../src/main/main.ts'), 'utf-8');
    expect(mainSrc).not.toMatch(/accelerator\s*:/);
  });

  it('allows global window keydown listeners ONLY in Toolbar.tsx (Arrows) and Shell.tsx (F5/Esc)', () => {
    const rendererFiles = collectTsFiles(path.resolve(__dirname, '../src/renderer'));
    const allowedBasenames = new Set(['Toolbar.tsx', 'Shell.tsx']);

    for (const file of rendererFiles) {
      const text = fs.readFileSync(file, 'utf-8');
      const base = path.basename(file);
      if (allowedBasenames.has(base)) continue;
      expect(text, `Unexpected window.addEventListener('keydown') in ${file}`).not.toMatch(
        /window\.addEventListener\(\s*['"]keydown['"]/
      );
    }

    const toolbarSrc = fs.readFileSync(path.resolve(__dirname, '../src/renderer/components/Toolbar.tsx'), 'utf-8');
    expect(toolbarSrc).toContain('isCanvasNavigationContext');
    expect(toolbarSrc).toContain("'ArrowLeft'");
    expect(toolbarSrc).toContain("'ArrowRight'");
    expect(toolbarSrc).not.toMatch(/e\.key\s*===\s*['"][pPhHtTeEsS]['"]/);

    const shellSrc = fs.readFileSync(path.resolve(__dirname, '../src/renderer/components/Shell.tsx'), 'utf-8');
    expect(shellSrc).toContain("'F5'");
    expect(shellSrc).toContain("'Escape'");
    expect(shellSrc).toContain('togglePresentationMode');
  });

  describe('isCanvasNavigationContext', () => {
    beforeEach(() => {
      (global as any).document = {
        body: { tagName: 'BODY' },
        documentElement: { tagName: 'HTML' },
        activeElement: null,
        querySelector: () => null,
      };
    });

    it('allows arrow navigation ONLY when focus is inside the canvas workspace', () => {
      const canvasWrapper = {
        tagName: 'DIV',
        closest: (sel: string) => (sel.includes('.whiteboard-canvas-wrapper') ? canvasWrapper : null),
      };
      (global as any).document.activeElement = canvasWrapper;
      expect(isCanvasNavigationContext({ target: canvasWrapper } as any)).toBe(true);
    });

    it('blocks arrow navigation when focus or target is inside the AI chatbox', () => {
      const chatPanel = {
        tagName: 'DIV',
        closest: (sel: string) => (sel.includes('.ai-chat-side-panel') ? chatPanel : null),
      };
      (global as any).document.activeElement = chatPanel;
      expect(isTypingOrInputFocused({ target: chatPanel } as any)).toBe(true);
      expect(isCanvasNavigationContext({ target: chatPanel } as any)).toBe(false);
    });

    it('blocks arrow navigation when an inline canvas text box is open or focused', () => {
      const inlineWrapper = {
        tagName: 'DIV',
        closest: (sel: string) => (sel.includes('.inline-board-text-wrapper') ? inlineWrapper : null),
      };
      (global as any).document.querySelector = (sel: string) =>
        sel.includes('.inline-board-text-wrapper') ? inlineWrapper : null;

      expect(isTypingOrInputFocused()).toBe(true);
      expect(isCanvasNavigationContext({ target: (global as any).document.body } as any)).toBe(false);
    });
  });
});
