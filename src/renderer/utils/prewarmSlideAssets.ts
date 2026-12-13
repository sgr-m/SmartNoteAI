import { CanvasObject, GroupObject, ImageObject, Page, TextObject } from '../../shared/types';
import { detectTextFormatMode } from '../services/formatDetectionService';
import { getCachedHtmlImage, measureHtmlSize } from '../services/htmlRenderService';
import { getCachedMarkdownImage, measureMarkdownSize } from '../services/markdownRenderService';
import { getCachedLatexImage, measureLatexSize } from '../services/latexService';

const prewarmedImageCache = new Map<string, HTMLImageElement>();

function collectObjects(objects: CanvasObject[]): CanvasObject[] {
  const out: CanvasObject[] = [];
  for (const obj of objects) {
    if (obj.visible === false) continue;
    if (obj.type === 'group') {
      out.push(...collectObjects((obj as GroupObject).objects));
    } else {
      out.push(obj);
    }
  }
  return out;
}

/**
 * Triggers rasterization/decoding of HTML, Markdown, LaTeX, and Image objects on a slide.
 * Returns synchronous readiness + a Promise resolving when assets finish decoding.
 */
export function prewarmPageAssets(page: Page | undefined): {
  allReady: boolean;
  waitReady: (timeoutMs?: number) => Promise<void>;
} {
  if (!page || typeof Image === 'undefined') {
    return { allReady: true, waitReady: async () => {} };
  }

  const objects = collectObjects(page.objects || []);
  const pendingPromises: Promise<void>[] = [];
  let allReady = true;

  for (const obj of objects) {
    if (obj.type === 'text') {
      const text = obj as TextObject;
      const mode = detectTextFormatMode(text.content, {
        isHtml: text.isHtml,
        isLatex: text.isLatex,
        isMarkdown: text.isMarkdown,
      });

      if (mode.isHtml) {
        const fontSize = text.fontSize || 24;
        const fontFamily = text.fontFamily || 'Inter, system-ui, -apple-system, sans-serif';
        const availableMaxW = Math.max(3840, (text.width || 800) * 1.2);
        const measured = measureHtmlSize(text.content, fontSize, fontFamily, availableMaxW);
        const targetW = text.width || Math.max(1200, measured.width);
        const targetH = text.height || Math.max(48, measured.height);

        let resolvePending: (() => void) | null = null;
        const img = getCachedHtmlImage(
          text.id,
          text.content,
          text.color || '#ffffff',
          fontSize,
          fontFamily,
          targetW,
          targetH,
          () => resolvePending?.(),
          text.textAlign || 'left',
          text.lineHeight || 1.4
        );
        if (!img || !img.complete || img.naturalWidth === 0) {
          allReady = false;
          pendingPromises.push(
            new Promise<void>((resolve) => {
              resolvePending = resolve;
            })
          );
        }
      } else if (mode.isLatex) {
        const fontSize = text.fontSize || 36;
        const measured = measureLatexSize(text.content, fontSize);
        const targetW = text.width || Math.round(measured.width);
        const targetH = text.height || Math.round(measured.height);

        let resolvePending: (() => void) | null = null;
        const img = getCachedLatexImage(
          text.id,
          text.content,
          text.color || '#ffffff',
          fontSize,
          targetW,
          targetH,
          () => resolvePending?.()
        );
        if (!img || !img.complete || img.naturalWidth === 0) {
          allReady = false;
          pendingPromises.push(
            new Promise<void>((resolve) => {
              resolvePending = resolve;
            })
          );
        }
      } else if (mode.isMarkdown) {
        const fontSize = text.fontSize || 36;
        const fontFamily = text.fontFamily || 'Inter, -apple-system, sans-serif';
        const availableMaxW = Math.max(3840, (text.width || 800) * 1.2);
        const measured = measureMarkdownSize(
          text.content,
          fontSize,
          fontFamily,
          availableMaxW,
          text.lineHeight || 1.45,
          text.textAlign || 'left'
        );
        const targetW = text.width || measured.width;
        const targetH = text.height || measured.height;

        let resolvePending: (() => void) | null = null;
        const img = getCachedMarkdownImage(
          text.id,
          text.content,
          text.color || '#ffffff',
          fontSize,
          fontFamily,
          targetW,
          targetH,
          () => resolvePending?.(),
          text.textAlign || 'left',
          text.lineHeight || 1.45
        );
        if (!img || !img.complete || img.naturalWidth === 0) {
          allReady = false;
          pendingPromises.push(
            new Promise<void>((resolve) => {
              resolvePending = resolve;
            })
          );
        }
      }
    } else if (obj.type === 'image') {
      const imgObj = obj as ImageObject;
      if (!imgObj.dataUrl || imgObj.isGif) continue;
      let cached = prewarmedImageCache.get(imgObj.dataUrl);
      if (!cached) {
        cached = new Image();
        cached.src = imgObj.dataUrl;
        prewarmedImageCache.set(imgObj.dataUrl, cached);
      }
      if (!cached.complete) {
        allReady = false;
        const target = cached;
        pendingPromises.push(
          new Promise<void>((resolve) => {
            target.addEventListener('load', () => resolve(), { once: true });
            target.addEventListener('error', () => resolve(), { once: true });
          })
        );
      }
    }
  }

  const waitReady = (timeoutMs = 150) => {
    if (allReady || pendingPromises.length === 0) {
      return Promise.resolve();
    }
    return Promise.race([
      Promise.all(pendingPromises).then(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  };

  return { allReady, waitReady };
}
