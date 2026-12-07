/**
 * Document Import Service — PDF, PowerPoint, Image, and Document Import Subsystem
 * Milestone 3, Section 11
 */

import { Page, PageBackground, ImageObject, VideoObject, CanvasObject } from '../../shared/types';
import { v4 as uuidv4 } from 'uuid';

export interface ImportedDocumentPage {
  pageNumber: number;
  thumbnailDataUrl: string;
  fullDataUrl: string;
  width: number;
  height: number;
  objects?: CanvasObject[];
  backgroundColor?: string;
}

export interface DocumentImportResult {
  fileName: string;
  fileType: 'pdf' | 'pptx' | 'image' | 'unknown';
  pageCount: number;
  pages: ImportedDocumentPage[];
  warnings?: string[];
}

/**
 * Basic SVG Sanitizer to treat SVG input as untrusted (Section 11.3)
 * Strips script tags, event handlers, and dangerous URL schemes.
 */
export function sanitizeSvg(svgContent: string): string {
  let clean = svgContent;
  // Remove <script>...</script>
  clean = clean.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // Remove onload, onclick, on* event handlers
  clean = clean.replace(/\son\w+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '');
  // Remove javascript: URLs
  clean = clean.replace(/href\s*=\s*['"]\s*javascript:[^'"]*['"]/gi, 'href="#"');
  clean = clean.replace(/xlink:href\s*=\s*['"]\s*javascript:[^'"]*['"]/gi, 'xlink:href="#"');
  return clean;
}

/**
 * Detects whether an ImageObject or URL/path represents an animated GIF.
 */
export function isAnimatedGifObject(img: { isGif?: boolean; dataUrl?: string; filePath?: string }): boolean {
  if (img.isGif) return true;
  if (img.dataUrl && /^data:image\/gif/i.test(img.dataUrl)) return true;
  if (img.filePath && /\.gif(\?.*)?$/i.test(img.filePath)) return true;
  return false;
}

/**
 * Ensures any GIF data URL has its Netscape2.0 loop count set to 0 (infinite repeat).
 */
export function ensureInfiniteGifLoop(dataUrl: string): string {
  if (!dataUrl || !/^data:image\/gif;base64,/i.test(dataUrl)) return dataUrl;
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return dataUrl;
    const prefix = dataUrl.slice(0, commaIdx + 1);
    const b64 = dataUrl.slice(commaIdx + 1);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    // Look for NETSCAPE2.0 (4E 45 54 53 43 41 50 45 32 2E 30) followed by 03 01 <lo> <hi>
    const sig = [0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30];
    let patched = false;
    for (let i = 0; i <= bytes.length - 15; i++) {
      let match = true;
      for (let j = 0; j < sig.length; j++) {
        if (bytes[i + j] !== sig[j]) {
          match = false;
          break;
        }
      }
      if (match && bytes[i + 11] === 0x03 && bytes[i + 12] === 0x01) {
        if (bytes[i + 13] !== 0x00 || bytes[i + 14] !== 0x00) {
          bytes[i + 13] = 0x00;
          bytes[i + 14] = 0x00;
          patched = true;
        }
        break;
      }
    }
    if (!patched) return dataUrl;
    let outBin = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      outBin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return prefix + btoa(outBin);
  } catch {
    return dataUrl;
  }
}

/**
 * Resolves a playable media source URL for ImageObject/VideoObject.
 */
export function resolveMediaSource(obj: { dataUrl?: string; filePath?: string }): string {
  if (obj.dataUrl) return obj.dataUrl;
  const fp = obj.filePath || '';
  if (!fp) return '';
  if (/^(https?:|data:|blob:|smartboard-media:)/i.test(fp)) return fp;
  return `smartboard-media://local?path=${encodeURIComponent(fp)}`;
}

/**
 * Creates an ImageObject from an imported image file or data URL
 */
export function createImageObject(
  dataUrl: string,
  fileName: string,
  targetX = 100,
  targetY = 100,
  maxWidth = 800,
  maxHeight = 600,
  naturalWidth = 800,
  naturalHeight = 600
): ImageObject {
  // Preserve aspect ratio within maxWidth and maxHeight
  const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight, 1);
  const width = Math.round(naturalWidth * ratio);
  const height = Math.round(naturalHeight * ratio);
  const isGif = isAnimatedGifObject({ dataUrl, filePath: fileName });
  const finalDataUrl = isGif ? ensureInfiniteGifLoop(dataUrl) : dataUrl;

  return {
    id: uuidv4(),
    type: 'image',
    x: targetX,
    y: targetY,
    width,
    height,
    rotation: 0,
    filePath: fileName,
    dataUrl: finalDataUrl,
    opacity: 1,
    locked: false,
    layerId: 'imported-media',
    isGif,
  };
}

/**
 * Creates a VideoObject from an imported video file or URL
 */
export function createVideoObject(
  srcUrl: string,
  filePath: string,
  targetX = 240,
  targetY = 160,
  maxWidth = 960,
  maxHeight = 540,
  naturalWidth = 1280,
  naturalHeight = 720,
  posterDataUrl?: string
): VideoObject {
  const safeNatW = naturalWidth > 0 ? naturalWidth : 1280;
  const safeNatH = naturalHeight > 0 ? naturalHeight : 720;
  const ratio = Math.min(maxWidth / safeNatW, maxHeight / safeNatH, 1);
  const width = Math.round(safeNatW * ratio);
  const height = Math.round(safeNatH * ratio);

  return {
    id: uuidv4(),
    type: 'video',
    x: targetX,
    y: targetY,
    width,
    height,
    rotation: 0,
    filePath,
    dataUrl: srcUrl,
    opacity: 1,
    locked: false,
    layerId: 'imported-media',
    loop: false,
    muted: false,
    autoplay: false,
    posterDataUrl,
  };
}

/**
 * Converts imported document pages into SmartBoard Studio Pages with annotation backgrounds
 */
export function convertDocumentPagesToSmartboardPages(
  importedPages: ImportedDocumentPage[],
  options: {
    asBackground: boolean;
    asObjects?: boolean;
    titlePrefix?: string;
  }
): Page[] {
  return importedPages.map((ip) => {
    const pageId = uuidv4();
    const title = `${options.titlePrefix || 'Imported'} (Page ${ip.pageNumber})`;

    // SmartBoard standard presentation canvas is 1920 x 1080
    const canvasW = 1920;
    const canvasH = 1080;

    // Option 1: Import as Editable SmartBoard Objects (Text, Shapes, Images)
    if (options.asObjects && ip.objects && ip.objects.length > 0) {
      const bgColor = ip.backgroundColor || '#ffffff';
      return {
        id: pageId,
        title,
        width: canvasW,
        height: canvasH,
        background: { type: 'color', color: bgColor },
        layers: [
          { id: 'background', name: 'Background', visible: true, locked: true, opacity: 1, order: 0 },
          { id: 'imported-media', name: 'Imported Media', visible: true, locked: false, opacity: 1, order: 1 },
          { id: 'drawing', name: 'Drawings & Ink', visible: true, locked: false, opacity: 1, order: 2 },
          { id: 'objects', name: 'Shapes & Text', visible: true, locked: false, opacity: 1, order: 3 },
          { id: 'interaction', name: 'Interaction Tools', visible: true, locked: false, opacity: 1, order: 4 },
        ],
        objects: ip.objects,
      };
    }

    if (options.asBackground) {
      const background: PageBackground = {
        type: 'image',
        color: '#ffffff',
        imageUrl: ip.fullDataUrl,
      };
      return {
        id: pageId,
        title,
        width: canvasW,
        height: canvasH,
        background,
        layers: [
          { id: 'background', name: 'Background', visible: true, locked: true, opacity: 1, order: 0 },
          { id: 'imported-media', name: 'Imported Media', visible: true, locked: false, opacity: 1, order: 1 },
          { id: 'drawing', name: 'Drawings & Ink', visible: true, locked: false, opacity: 1, order: 2 },
          { id: 'objects', name: 'Shapes & Text', visible: true, locked: false, opacity: 1, order: 3 },
          { id: 'interaction', name: 'Interaction Tools', visible: true, locked: false, opacity: 1, order: 4 },
        ],
        objects: [],
      };
    } else {
      // Import as canvas ImageObject on imported-media layer, fitted and centered inside 1920x1080
      const ipW = ip.width || canvasW;
      const ipH = ip.height || canvasH;
      const fitScale = Math.min(canvasW / ipW, canvasH / ipH, 1);
      const fitW = Math.round(ipW * fitScale);
      const fitH = Math.round(ipH * fitScale);
      const posX = Math.round((canvasW - fitW) / 2);
      const posY = Math.round((canvasH - fitH) / 2);

      const imgObj = createImageObject(
        ip.fullDataUrl,
        title,
        posX,
        posY,
        fitW,
        fitH,
        ipW,
        ipH
      );
      return {
        id: pageId,
        title,
        width: canvasW,
        height: canvasH,
        background: { type: 'blank', color: '#1b4332' },
        layers: [
          { id: 'background', name: 'Background', visible: true, locked: true, opacity: 1, order: 0 },
          { id: 'imported-media', name: 'Imported Media', visible: true, locked: false, opacity: 1, order: 1 },
          { id: 'drawing', name: 'Drawings & Ink', visible: true, locked: false, opacity: 1, order: 2 },
          { id: 'objects', name: 'Shapes & Text', visible: true, locked: false, opacity: 1, order: 3 },
          { id: 'interaction', name: 'Interaction Tools', visible: true, locked: false, opacity: 1, order: 4 },
        ],
        objects: [imgObj],
      };
    }
  });
}
