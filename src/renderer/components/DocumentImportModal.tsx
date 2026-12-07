import React, { useState, useRef, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { useAppContext } from '../context/AppContext';
import {
  ImportedDocumentPage,
  convertDocumentPagesToSmartboardPages,
  createImageObject,
  createVideoObject,
  sanitizeSvg,
} from '../services/documentImportService';
import { parsePptxPresentation } from '../services/pptxImportService';
import './DocumentImportModal.css';

import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs';

// Configure PDF.js worker locally (100% offline, zero network or external CDN dependencies)
if (typeof window !== 'undefined') {
  try {
    (window as any).pdfjsWorker = pdfjsWorker;
  } catch {}
}


interface DocumentImportModalProps {
  onClose: () => void;
  initialFile?: File | null;
}

export function DocumentImportModal({ onClose, initialFile }: DocumentImportModalProps): React.ReactElement {
  const { docState, docDispatch, setToastMessage } = useAppContext();

  const [file, setFile] = useState<File | null>(initialFile || null);
  const [fileName, setFileName] = useState<string>(initialFile?.name || '');
  const [fileType, setFileType] = useState<'pdf' | 'pptx' | 'image' | 'unknown'>('unknown');
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [pages, setPages] = useState<ImportedDocumentPage[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [importAsBackground, setImportAsBackground] = useState<boolean>(true);
  const [pptxImportAsImage, setPptxImportAsImage] = useState<boolean>(false);
  const [insertAtEnd, setInsertAtEnd] = useState<boolean>(false);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialFile) {
      processFile(initialFile);
    }
  }, [initialFile]);

  // Process selected file
  const processFile = async (f: File) => {
    setFile(f);
    setFileName(f.name);
    setLoading(true);
    setLoadingProgress(10);
    setWarningMessage(null);
    setPages([]);
    setSelectedPages(new Set());

    const lower = f.name.toLowerCase();

    if (lower.endsWith('.pdf')) {
      setFileType('pdf');
      try {
        const buffer = await f.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const pdfDoc = await loadingTask.promise;
        const total = pdfDoc.numPages;
        const loadedPages: ImportedDocumentPage[] = [];
        const initialSelected = new Set<number>();

        // Detect current display resolution (read screen size first)
        const screenW = typeof window !== 'undefined' && window.screen
          ? Math.round((window.screen.width || 1920) * (window.devicePixelRatio || 1))
          : 1920;
        const screenH = typeof window !== 'undefined' && window.screen
          ? Math.round((window.screen.height || 1080) * (window.devicePixelRatio || 1))
          : 1080;

        // If resolution is 4K, convert to 4K (3840x2160 max). If 1920x1080, convert to 1920x1080 max.
        const is4K = screenW >= 3000 || screenH >= 1700;
        const targetDisplayW = is4K ? 3840 : 1920;
        const targetDisplayH = is4K ? 2160 : 1080;

        for (let i = 1; i <= total; i++) {
          setLoadingProgress(Math.round(10 + (i / total) * 80));
          try {
            const page = await pdfDoc.getPage(i);
            // Calculate scale to match current display resolution so it fits perfectly without pixelation
            const baseViewport = page.getViewport({ scale: 1.0 });
            const scaleX = targetDisplayW / baseViewport.width;
            const scaleY = targetDisplayH / baseViewport.height;
            const fitScale = Math.min(scaleX, scaleY);
            const displayScale = Math.max(1.0, Math.min(is4K ? 4.0 : 2.5, fitScale));
            const viewport = page.getViewport({ scale: displayScale });
            const thumbViewport = page.getViewport({ scale: 0.3 });

            // Render high-res matching current display for slide
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = Math.max(1, Math.round(viewport.width));
            canvas.height = Math.max(1, Math.round(viewport.height));
            if (ctx) {
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              await page.render({ canvasContext: ctx, viewport }).promise;
            }
            const fullDataUrl = canvas.toDataURL('image/png');

            // Render thumbnail
            const thumbCanvas = document.createElement('canvas');
            const thumbCtx = thumbCanvas.getContext('2d');
            thumbCanvas.width = Math.max(1, Math.round(thumbViewport.width));
            thumbCanvas.height = Math.max(1, Math.round(thumbViewport.height));
            if (thumbCtx) {
              await page.render({ canvasContext: thumbCtx, viewport: thumbViewport }).promise;
            }
            const thumbnailDataUrl = thumbCanvas.toDataURL('image/png');

            loadedPages.push({
              pageNumber: i,
              thumbnailDataUrl,
              fullDataUrl,
              width: Math.round(viewport.width),
              height: Math.round(viewport.height),
            });
            initialSelected.add(i);
          } catch (pageErr) {
            console.warn(`Could not render PDF page ${i}:`, pageErr);
          }
        }

        try {
          await pdfDoc.destroy();
        } catch {}

        if (loadedPages.length === 0) {
          throw new Error('No readable pages found in this PDF document.');
        }

        setPages(loadedPages);
        setSelectedPages(initialSelected);
      } catch (err: any) {
        console.error('PDF parsing error:', err);
        setWarningMessage(`Could not render PDF: ${err?.message || 'Malformed document'}`);
      }
    } else if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) {
      setFileType('pptx');
      try {
        if (lower.endsWith('.ppt') && !lower.endsWith('.pptx')) {
          setWarningMessage(
            'Legacy .ppt format detected. For best results with full editable shapes, text boxes, and images, please save your presentation as modern .pptx or export to PDF.'
          );
        }
        const loadedPages = await parsePptxPresentation(f, (pct) => setLoadingProgress(pct));
        if (loadedPages.length === 0) {
          throw new Error('No slides could be extracted from this PowerPoint presentation.');
        }
        setPages(loadedPages);
        const allSet = new Set<number>();
        loadedPages.forEach((p) => allSet.add(p.pageNumber));
        setSelectedPages(allSet);
      } catch (err: any) {
        console.error('PowerPoint parsing error:', err);
        setWarningMessage(`Could not parse PowerPoint presentation: ${err?.message || 'Invalid or encrypted file'}`);
      }
    } else if (
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.webp') ||
      lower.endsWith('.svg') ||
      lower.endsWith('.gif')
    ) {
      setFileType('image');
      if (lower.endsWith('.gif')) {
        setImportAsBackground(false);
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          let dataUrl = reader.result;
          if (lower.endsWith('.svg')) {
            // Sanitize SVG
            const sanitized = sanitizeSvg(decodeURIComponent(dataUrl.split(',')[1] || ''));
            dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(sanitized)}`;
          }

          const img = new Image();
          img.onload = () => {
            const singlePage: ImportedDocumentPage = {
              pageNumber: 1,
              thumbnailDataUrl: dataUrl,
              fullDataUrl: dataUrl,
              width: img.naturalWidth || 1920,
              height: img.naturalHeight || 1080,
            };
            setPages([singlePage]);
            setSelectedPages(new Set([1]));
          };
          img.src = dataUrl;
        }
      };
      reader.readAsDataURL(f);
    } else if (/\.(mp4|webm|ogg|mov|m4v|mkv)$/i.test(lower)) {
      const nativePath = (f as File & { path?: string }).path;
      const srcUrl = nativePath
        ? `smartboard-media://local?path=${encodeURIComponent(nativePath)}`
        : URL.createObjectURL(f);

      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.muted = true;
      tempVideo.playsInline = true;

      let done = false;
      const finishVideo = (vw: number, vh: number, poster?: string) => {
        if (done) return;
        done = true;
        const vidObj = createVideoObject(
          srcUrl,
          nativePath || f.name,
          240,
          160,
          960,
          540,
          vw || 1280,
          vh || 720,
          poster
        );
        docDispatch({
          type: 'ADD_OBJECT',
          pageIndex: docState.currentPageIndex,
          object: vidObj,
        });
        setToastMessage?.(`🎬 Video inserted onto Page ${docState.currentPageIndex + 1}`);
        setLoadingProgress(100);
        setLoading(false);
        onClose();
      };

      tempVideo.onloadeddata = () => {
        try {
          const c = document.createElement('canvas');
          c.width = Math.min(640, tempVideo.videoWidth || 640);
          c.height = Math.round(c.width * ((tempVideo.videoHeight || 360) / (tempVideo.videoWidth || 640)));
          const ctx = c.getContext('2d');
          ctx?.drawImage(tempVideo, 0, 0, c.width, c.height);
          finishVideo(tempVideo.videoWidth, tempVideo.videoHeight, c.toDataURL('image/jpeg', 0.75));
        } catch {
          finishVideo(tempVideo.videoWidth, tempVideo.videoHeight);
        }
      };
      tempVideo.onerror = () => finishVideo(1280, 720);
      setTimeout(() => finishVideo(tempVideo.videoWidth || 1280, tempVideo.videoHeight || 720), 1500);
      tempVideo.src = srcUrl;
      return;
    } else {
      setFileType('unknown');
      setWarningMessage('Unsupported format. Please select a PDF, PowerPoint (.pptx), Image/GIF (PNG, JPG, SVG, WebP, GIF), or Video (MP4, WebM, MOV).');
    }

    setLoadingProgress(100);
    setLoading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) processFile(f);
  };

  const togglePageSelect = (pageNum: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) {
        next.delete(pageNum);
      } else {
        next.add(pageNum);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedPages(new Set(pages.map((p) => p.pageNumber)));
  };

  const deselectAll = () => {
    setSelectedPages(new Set());
  };

  const handleImport = () => {
    const pagesToImport = pages.filter((p) => selectedPages.has(p.pageNumber));
    if (pagesToImport.length === 0) return;

    if (fileType === 'image' && !importAsBackground) {
      // Place image directly onto current page, scaled to fit within presentation view
      const first = pagesToImport[0];
      const maxW = 1280;
      const maxH = 720;
      const imgScale = Math.min(maxW / (first.width || maxW), maxH / (first.height || maxH), 1);
      const placedW = Math.round((first.width || maxW) * imgScale);
      const placedH = Math.round((first.height || maxH) * imgScale);
      const placedX = Math.round((1920 - placedW) / 2);
      const placedY = Math.round((1080 - placedH) / 2);
      const imgObj = createImageObject(
        first.fullDataUrl,
        fileName,
        placedX,
        placedY,
        placedW,
        placedH,
        first.width,
        first.height
      );
      docDispatch({
        type: 'ADD_OBJECT',
        pageIndex: docState.currentPageIndex,
        object: imgObj,
      });
      setToastMessage?.(`Inserted image onto Page ${docState.currentPageIndex + 1}`);
    } else {
      // Convert to SmartBoard pages
      const isPptx = fileType === 'pptx';
      const importAsObjects = isPptx ? !pptxImportAsImage : false;
      const newPages = convertDocumentPagesToSmartboardPages(pagesToImport, {
        asBackground: isPptx ? pptxImportAsImage : importAsBackground,
        asObjects: importAsObjects,
        titlePrefix: fileName.replace(/\.[^.]+$/, ''),
      });

      // Insert pages atomically into lesson
      const insertAt = insertAtEnd
        ? docState.lesson.pages.length - 1
        : docState.currentPageIndex;

      docDispatch({
        type: 'INSERT_PAGES',
        pages: newPages,
        after: insertAt,
      });

      setToastMessage?.(
        `Imported ${pagesToImport.length} ${pagesToImport.length === 1 ? 'page' : 'pages'} from ${fileName}`
      );
    }

    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="doc-import-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Import Document">
        <div className="doc-import-header">
          <div className="doc-import-title-group">
            <span className="doc-import-icon">📥</span>
            <h3>Import PDF, PowerPoint & Media</h3>
          </div>
          <button className="doc-import-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* File Dropzone or File Info */}
        {!file ? (
          <div
            className="doc-import-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="dropzone-icon">📄</span>
            <span className="dropzone-text">Drag & drop PDF, PowerPoint, Image, GIF, or Video here</span>
            <span className="dropzone-subtext">or click to browse files from your computer</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.pptx,.ppt,.png,.jpg,.jpeg,.webp,.svg,.gif,.mp4,.webm,.ogg,.mov,.m4v,.mkv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <div className="doc-import-file-badge">
            <div className="file-info-col">
              <span className="file-badge-name">📄 {fileName}</span>
              <span className="file-badge-meta">
                {pages.length > 0 ? `${pages.length} pages found` : 'Analyzing document...'}
              </span>
            </div>
            <button
              className="change-file-btn"
              onClick={() => {
                setFile(null);
                setPages([]);
              }}
            >
              Choose Another File
            </button>
          </div>
        )}

        {/* Warning or conversion message */}
        {warningMessage && (
          <div className="doc-import-warning">
            <span>ℹ️</span> {warningMessage}
          </div>
        )}

        {/* Loading Bar */}
        {loading && (
          <div className="doc-import-progress-bar">
            <div className="progress-fill" style={{ width: `${loadingProgress}%` }} />
          </div>
        )}

        {/* Thumbnail Selector Grid */}
        {pages.length > 0 && (
          <div className="doc-import-selection-area">
            <div className="selection-toolbar">
              <span className="selection-count">
                Selected: {selectedPages.size} of {pages.length} pages
              </span>
              <div className="selection-actions">
                <button className="sel-btn" onClick={selectAll}>
                  Select All
                </button>
                <button className="sel-btn" onClick={deselectAll}>
                  Deselect All
                </button>
              </div>
            </div>

            <div className="doc-pages-grid">
              {pages.map((p) => {
                const isSelected = selectedPages.has(p.pageNumber);
                return (
                  <div
                    key={p.pageNumber}
                    className={`doc-page-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => togglePageSelect(p.pageNumber)}
                  >
                    <div className="page-card-preview">
                      {p.thumbnailDataUrl ? (
                        <img src={p.thumbnailDataUrl} alt={`Page ${p.pageNumber}`} className="pdf-thumb-img" />
                      ) : (
                        <div className="generic-thumb-box">
                          <span>Page {p.pageNumber}</span>
                        </div>
                      )}
                    </div>
                    <div className="page-card-footer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => togglePageSelect(p.pageNumber)}
                        className="page-checkbox"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span>Page {p.pageNumber}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Import Settings */}
            <div className="import-settings-row">
              {fileType === 'pptx' ? (
                <div className="pptx-import-mode-box">
                  <label className="import-setting-label pptx-checkbox-label">
                    <input
                      type="checkbox"
                      checked={pptxImportAsImage}
                      onChange={(e) => setPptxImportAsImage(e.target.checked)}
                    />
                    <div className="pptx-checkbox-text">
                      <strong>Insert PPT slides as high-resolution images</strong>
                      <span className="pptx-checkbox-desc">
                        {pptxImportAsImage
                          ? 'Slides will be inserted as high-resolution presentation backgrounds (optimized for quick pen annotation).'
                          : 'Slides will be imported as editable SmartBoard objects (text boxes, shapes, and images modifiable during teaching mode).'}
                      </span>
                    </div>
                  </label>
                </div>
              ) : (
                <label className="import-setting-label">
                  <input
                    type="checkbox"
                    checked={importAsBackground}
                    onChange={(e) => setImportAsBackground(e.target.checked)}
                  />
                  <span>Set as Whiteboard Presentation Background (Enables pen annotation over pages)</span>
                </label>
              )}

              <label className="import-setting-label">
                <input
                  type="checkbox"
                  checked={insertAtEnd}
                  onChange={(e) => setInsertAtEnd(e.target.checked)}
                />
                <span>Insert at end of lesson (instead of after current page)</span>
              </label>
            </div>
          </div>
        )}

        <div className="doc-import-footer">
          <button className="doc-cancel-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="doc-submit-btn"
            disabled={selectedPages.size === 0}
            onClick={handleImport}
          >
            Import {selectedPages.size} {selectedPages.size === 1 ? 'Page' : 'Pages'}
          </button>
        </div>
      </div>
    </div>
  );
}
