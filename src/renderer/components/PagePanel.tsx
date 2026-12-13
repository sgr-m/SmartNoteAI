/**
 * PagePanel — slide deck drawer showing live page thumbnails, rename, transitions, templates, and reordering
 * Section 10: Lessons, Slides, and Transitions
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Page, StrokeObject, ShapeObject, TextObject, ImageObject, VideoObject, TransitionType } from '../../shared/types';
import { TRANSITIONS_CATALOG, getTransitionMeta } from '../../shared/transitions';
import { detectTextFormatMode } from '../services/formatDetectionService';
import { markdownToHtml } from '../services/markdownRenderService';
import { renderLatexHtml } from '../services/latexService';
import { sanitizeHtmlForSvg } from '../services/htmlRenderService';
import './PagePanel.css';

export function renderPageThumbnailSvg(page: Page): React.ReactElement {
  const w = page.width || 1920;
  const h = page.height || 1080;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: '100%', height: '100%', display: 'block', borderRadius: 4 }}
      aria-hidden="true"
    >
      <rect width={w} height={h} fill={page.background?.color || '#1a1a2e'} />
      {page.objects.map((obj) => {
        if (obj.type === 'stroke') {
          const s = obj as StrokeObject;
          if (s.points.length < 2) return null;
          const d = `M ${s.points[0].x} ${s.points[0].y} ` + s.points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(' ');
          return (
            <path
              key={s.id}
              d={d}
              stroke={s.style.color}
              strokeWidth={Math.max(4, s.style.width * 1.5)}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={s.style.opacity}
            />
          );
        }
        if (obj.type === 'shape') {
          const sh = obj as ShapeObject;
          if (sh.shapeType === 'rect' || sh.shapeType === 'roundedRect') {
            return (
              <rect
                key={sh.id}
                x={sh.x}
                y={sh.y}
                width={sh.width}
                height={sh.height}
                rx={sh.shapeType === 'roundedRect' ? 16 : 0}
                fill={sh.fillColor}
                fillOpacity={sh.fillOpacity}
                stroke={sh.strokeColor}
                strokeWidth={Math.max(2, sh.strokeWidth)}
                opacity={sh.strokeOpacity}
              />
            );
          }
          if (sh.shapeType === 'ellipse') {
            return (
              <ellipse
                key={sh.id}
                cx={sh.x + sh.width / 2}
                cy={sh.y + sh.height / 2}
                rx={Math.abs(sh.width / 2)}
                ry={Math.abs(sh.height / 2)}
                fill={sh.fillColor}
                fillOpacity={sh.fillOpacity}
                stroke={sh.strokeColor}
                strokeWidth={Math.max(2, sh.strokeWidth)}
                opacity={sh.strokeOpacity}
              />
            );
          }
          if (sh.shapeType === 'line' || sh.shapeType === 'arrow') {
            return (
              <line
                key={sh.id}
                x1={sh.x}
                y1={sh.y}
                x2={sh.x + sh.width}
                y2={sh.y + sh.height}
                stroke={sh.strokeColor}
                strokeWidth={Math.max(3, sh.strokeWidth)}
                strokeLinecap="round"
              />
            );
          }
          return (
            <rect
              key={sh.id}
              x={sh.x}
              y={sh.y}
              width={sh.width}
              height={sh.height}
              rx={8}
              fill={sh.fillColor && sh.fillColor !== 'transparent' ? sh.fillColor : 'rgba(56, 189, 248, 0.2)'}
              stroke={sh.strokeColor || '#38bdf8'}
              strokeWidth={Math.max(2, sh.strokeWidth)}
            />
          );
        }
        if (obj.type === 'text') {
          const t = obj as TextObject;
          const mode = detectTextFormatMode(t.content || '', {
            isHtml: t.isHtml,
            isLatex: t.isLatex,
            isMarkdown: t.isMarkdown,
          });

          const targetW = t.width || Math.max(800, w - t.x - 40);
          const targetH = t.height || Math.max(120, h - t.y - 40);
          const hasBg = Boolean(t.backgroundColor && t.backgroundColor !== 'transparent');

          if (mode.isHtml || mode.isMarkdown || mode.isLatex) {
            let renderedHtml = '';
            if (mode.isHtml) {
              renderedHtml = sanitizeHtmlForSvg(t.content || '');
            } else if (mode.isMarkdown) {
              renderedHtml = markdownToHtml(t.content || '');
            } else if (mode.isLatex) {
              const res = renderLatexHtml(t.content || '', true);
              renderedHtml = res.html || t.content;
            }

            return (
              <g key={t.id}>
                {hasBg && (
                  <rect
                    x={t.x}
                    y={t.y}
                    width={targetW}
                    height={targetH}
                    fill={t.backgroundColor}
                    rx={t.borderRadius || 6}
                  />
                )}
                <foreignObject
                  x={t.x}
                  y={t.y}
                  width={targetW}
                  height={targetH}
                  style={{ overflow: 'hidden', pointerEvents: 'none' }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      overflow: 'hidden',
                      color: t.color || '#ffffff',
                      fontFamily: t.fontFamily || 'Inter, -apple-system, sans-serif',
                      fontSize: `${t.fontSize || 22}px`,
                      textAlign: t.textAlign || 'left',
                      boxSizing: 'border-box',
                      padding: '0.5%',
                      lineHeight: t.lineHeight || 1.35,
                      wordBreak: 'break-word',
                    }}
                    dangerouslySetInnerHTML={{ __html: renderedHtml }}
                  />
                </foreignObject>
              </g>
            );
          }

          const fontSize = t.fontSize || 22;
          const isCenter = t.textAlign === 'center';
          const isRight = t.textAlign === 'right';
          const startX = isCenter ? t.x + (t.width || 200) / 2 : isRight ? t.x + (t.width || 200) : t.x;
          const anchor = isCenter ? 'middle' : isRight ? 'end' : 'start';
          const rawLines = (t.content || '').split('\n');
          const lines = rawLines.slice(0, 8);
          const lineHeight = fontSize * 1.35;
          return (
            <g key={t.id}>
              {hasBg && (
                <rect
                  x={t.x}
                  y={t.y}
                  width={targetW}
                  height={targetH}
                  fill={t.backgroundColor}
                  rx={t.borderRadius || 6}
                />
              )}
              <text
                x={startX}
                y={t.y + fontSize * 0.9}
                fill={t.color || '#ffffff'}
                fontSize={fontSize}
                fontFamily={t.fontFamily || 'Inter, sans-serif'}
                fontWeight={t.fontWeight || 400}
                textAnchor={anchor}
              >
                {lines.map((l, i) => (
                  <tspan key={i} x={startX} dy={i === 0 ? 0 : lineHeight}>
                    {l.length > 70 ? `${l.slice(0, 67)}…` : l}
                  </tspan>
                ))}
              </text>
            </g>
          );
        }
        if (obj.type === 'image') {
          const img = obj as ImageObject;
          if (img.dataUrl) {
            return (
              <image
                key={img.id}
                href={img.dataUrl}
                x={img.x}
                y={img.y}
                width={img.width}
                height={img.height}
                opacity={img.opacity ?? 1}
              />
            );
          }
        }
        if (obj.type === 'video') {
          const vid = obj as VideoObject;
          return (
            <g key={vid.id}>
              <rect
                x={vid.x}
                y={vid.y}
                width={vid.width}
                height={vid.height}
                rx={8}
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth={3}
                opacity={vid.opacity ?? 1}
              />
              {vid.posterDataUrl && (
                <image
                  href={vid.posterDataUrl}
                  x={vid.x}
                  y={vid.y}
                  width={vid.width}
                  height={vid.height}
                  opacity={vid.opacity ?? 1}
                />
              )}
              <circle
                cx={vid.x + vid.width / 2}
                cy={vid.y + vid.height / 2}
                r={Math.min(vid.width, vid.height) * 0.14}
                fill="rgba(15, 23, 42, 0.72)"
                stroke="#ffffff"
                strokeWidth={2}
              />
              <polygon
                points={`${vid.x + vid.width / 2 - 12},${vid.y + vid.height / 2 - 18} ${vid.x + vid.width / 2 - 12},${vid.y + vid.height / 2 + 18} ${vid.x + vid.width / 2 + 20},${vid.y + vid.height / 2}`}
                fill="#ffffff"
              />
            </g>
          );
        }
        return null;
      })}
    </svg>
  );
}

interface PagePanelProps {
  onClose?: () => void;
  onOpenTemplates?: () => void;
  onOpenMetadata?: () => void;
  onOpenGridView?: () => void;
}

export function PagePanel({ onClose, onOpenTemplates, onOpenMetadata, onOpenGridView }: PagePanelProps): React.ReactElement {
  const { docState, docDispatch, duplicateCurrentPage, setToastMessage } = useAppContext();
  const { lesson, currentPageIndex } = docState;

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [openTransitionMenuIndex, setOpenTransitionMenuIndex] = useState<number | null>(null);

  // Multi-select and bulk deletion (Requirement 2)
  const [isSelectMode, setIsSelectMode] = useState<boolean>(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

  // Drag and drop slide reordering (Requirement 5)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const activeCardRef = useRef<HTMLDivElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);

  // Smoothly scroll ONLY the slide list container to center the active slide (no outer layout glitch)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const listEl = listContainerRef.current;
      const cardEl = activeCardRef.current;
      if (listEl && cardEl) {
        const targetTop = cardEl.offsetTop - listEl.clientHeight / 2 + cardEl.clientHeight / 2;
        listEl.scrollTop = Math.max(0, targetTop);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [currentPageIndex]);

  const addPage = () => docDispatch({ type: 'ADD_PAGE', after: currentPageIndex });

  const duplicatePage = (index: number) => {
    docDispatch({ type: 'DUPLICATE_PAGE', pageIndex: index });
    setToastMessage?.(`Slide ${index + 1} duplicated`);
  };

  const deletePage = (index: number) => {
    if (lesson.pages.length <= 1) return;
    const page = lesson.pages[index];
    if (page.objects.length > 0) {
      if (!window.confirm(`Delete "${page.title}" (${page.objects.length} objects)?`)) {
        return;
      }
    }
    docDispatch({ type: 'DELETE_PAGE', index });
  };

  const toggleSelectMode = () => {
    if (isSelectMode) {
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } else {
      setIsSelectMode(true);
      setSelectedIndices(new Set([currentPageIndex]));
    }
  };

  const toggleSelectSlide = (index: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIndices.size === lesson.pages.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(lesson.pages.map((_, i) => i)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIndices.size === 0) return;
    const count = selectedIndices.size;
    if (window.confirm(`Delete ${count} selected ${count === 1 ? 'slide' : 'slides'}?`)) {
      docDispatch({ type: 'DELETE_PAGES', indices: Array.from(selectedIndices) });
      setSelectedIndices(new Set());
      setIsSelectMode(false);
      setToastMessage?.(`Deleted ${count} ${count === 1 ? 'slide' : 'slides'}`);
    }
  };

  const movePageUp = (index: number) => {
    if (index > 0) {
      docDispatch({ type: 'MOVE_PAGE', from: index, to: index - 1 });
    }
  };

  const movePageDown = (index: number) => {
    if (index < lesson.pages.length - 1) {
      docDispatch({ type: 'MOVE_PAGE', from: index, to: index + 1 });
    }
  };

  const startRename = (index: number, currentTitle: string) => {
    setEditingIndex(index);
    setEditTitle(currentTitle);
  };

  const submitRename = (index: number) => {
    if (editTitle.trim().length > 0) {
      docDispatch({
        type: 'RENAME_PAGE',
        pageIndex: index,
        title: editTitle.trim(),
      });
    }
    setEditingIndex(null);
  };

  const setPageTransition = (index: number, transitionType: TransitionType) => {
    const meta = getTransitionMeta(transitionType);
    docDispatch({
      type: 'SET_PAGE_TRANSITION',
      pageIndex: index,
      transition: {
        type: transitionType,
        duration: meta.defaultDuration || 450,
      },
    });
    setOpenTransitionMenuIndex(null);
    setToastMessage?.(`Transition set to ${meta.name}`);
  };

  const applyTransitionToAllSlides = (transitionType: TransitionType) => {
    const meta = getTransitionMeta(transitionType);
    docDispatch({
      type: 'SET_ALL_PAGES_TRANSITION',
      transition: {
        type: transitionType,
        duration: meta.defaultDuration || 450,
      },
    });
    setOpenTransitionMenuIndex(null);
    setToastMessage?.(`Applied "${meta.name}" transition to all ${lesson.pages.length} slides`);
  };

  return (
    <div className="page-panel" role="navigation" aria-label="Slides & Lesson Pages">
      {/* ─── Header ─── */}
      <div className="page-panel-header">
        <div className="panel-title-group" onClick={onOpenMetadata} style={{ cursor: 'pointer' }} title="Click to view/edit Lesson details">
          <span className="panel-title">Pages ({lesson.pages.length})</span>
          <span className="panel-lesson-name">{lesson.meta.title}</span>
        </div>

        <div className="panel-header-actions">
          {onOpenGridView && (
            <button
              className="panel-tool-btn"
              onClick={onOpenGridView}
              title="Open Large Slide Grid View (Double-click slide button on dock)"
              aria-label="Grid view"
            >
              ⊞
            </button>
          )}
          <button
            className={`panel-tool-btn ${isSelectMode ? 'active-select-mode' : ''}`}
            onClick={toggleSelectMode}
            title={isSelectMode ? 'Exit Selection Mode' : 'Select Multiple Slides (Bulk Delete)'}
            aria-label="Bulk select slides"
          >
            ☑️
          </button>
          <button
            className="panel-tool-btn"
            onClick={onOpenTemplates}
            title="Add Page from Template (Cornell, Ruled, Grid, Lab, Storyboard)"
            aria-label="Add from template"
          >
            📚
          </button>
          <button
            className="panel-tool-btn"
            onClick={duplicateCurrentPage}
            title="Duplicate Current Page"
            aria-label="Duplicate current page"
          >
            📋
          </button>
          <button
            className="panel-tool-btn add-btn-highlight"
            onClick={addPage}
            title="Add Blank Page"
            aria-label="Add page"
            id="add-page-btn"
          >
            +
          </button>
          {onClose && (
            <button
              className="panel-tool-btn"
              onClick={onClose}
              title="Close Page Panel"
              aria-label="Close page panel"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ─── Bulk Action Banner (Requirement 2) ─── */}
      {isSelectMode && (
        <div className="page-panel-bulk-bar">
          <button className="bulk-bar-btn" onClick={handleSelectAll}>
            {selectedIndices.size === lesson.pages.length ? 'Deselect All' : 'Select All'}
          </button>
          <span className="bulk-bar-count">{selectedIndices.size} selected</span>
          <button
            className="bulk-bar-delete-btn"
            onClick={handleDeleteSelected}
            disabled={selectedIndices.size === 0}
            title="Delete selected slides"
          >
            🗑️ Delete ({selectedIndices.size})
          </button>
          <button className="bulk-bar-done-btn" onClick={toggleSelectMode} title="Cancel selection mode">
            Done
          </button>
        </div>
      )}

      {/* ─── Page Thumbnail List ─── */}
      <div className="page-panel-list" ref={listContainerRef}>
        {lesson.pages.map((page, index) => {
          const isCurrent = index === currentPageIndex;
          const isSelected = selectedIndices.has(index);
          const currentTransition = page.transition?.type || 'none';
          const transitionInfo = getTransitionMeta(currentTransition);

          return (
            <div
              key={page.id}
              ref={isCurrent ? activeCardRef : undefined}
              className={`page-thumb-card compact-slide-card ${isCurrent ? 'active' : ''} ${isSelectMode && isSelected ? 'selected' : ''} ${draggedIndex === index ? 'dragging' : ''} ${dragOverIndex === index ? 'drag-over' : ''}`}
              onClick={() => {
                if (isSelectMode) {
                  toggleSelectSlide(index);
                } else {
                  docDispatch({ type: 'GOTO_PAGE', index });
                }
              }}
              draggable={!isSelectMode && editingIndex === null}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', String(index));
                e.dataTransfer.effectAllowed = 'move';
                setDraggedIndex(index);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverIndex !== index) {
                  setDragOverIndex(index);
                }
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                if (dragOverIndex === index) {
                  setDragOverIndex(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const fromStr = e.dataTransfer.getData('text/plain');
                const fromIndex = fromStr !== '' ? parseInt(fromStr, 10) : draggedIndex;
                if (fromIndex !== null && !isNaN(fromIndex) && fromIndex !== index) {
                  docDispatch({ type: 'MOVE_PAGE', from: fromIndex, to: index });
                  setToastMessage?.(`Moved slide ${fromIndex + 1} to position ${index + 1}`);
                }
                setDraggedIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDraggedIndex(null);
                setDragOverIndex(null);
              }}
              role="button"
              tabIndex={0}
              aria-label={`Slide ${index + 1}`}
              aria-current={isCurrent}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  if (isSelectMode) {
                    toggleSelectSlide(index);
                  } else {
                    docDispatch({ type: 'GOTO_PAGE', index });
                  }
                }
              }}
            >
              <div className="compact-slide-row">
                {/* Left Indicator: Active triangle or Multi-select checkbox */}
                <div className="compact-slide-left">
                  {isSelectMode ? (
                    <input
                      type="checkbox"
                      className="page-card-checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleSelectSlide(index);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      title="Select slide"
                    />
                  ) : (
                    <span className={`compact-active-triangle ${isCurrent ? 'visible' : ''}`} aria-hidden="true">
                      ▶
                    </span>
                  )}
                </div>

                {/* Center: 16:9 Thumbnail with Bottom-Right Corner Action Icons (+, Copy, Delete) */}
                <div className={`page-thumbnail-viewport ${isCurrent ? 'active' : ''}`}>
                  {renderPageThumbnailSvg(page)}

                  <div className="thumb-corner-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="thumb-corner-btn"
                      onClick={() => docDispatch({ type: 'ADD_PAGE', after: index })}
                      title="Insert new slide after"
                      aria-label={`Insert slide after ${index + 1}`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      className="thumb-corner-btn"
                      onClick={() => duplicatePage(index)}
                      title="Copy / Duplicate slide"
                      aria-label={`Duplicate slide ${index + 1}`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>

                    {lesson.pages.length > 1 && (
                      <button
                        type="button"
                        className="thumb-corner-btn danger"
                        onClick={() => deletePage(index)}
                        title="Delete slide"
                        aria-label={`Delete slide ${index + 1}`}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Clean Slide Number Only */}
                <div className="compact-slide-number">
                  {index + 1}
                </div>
              </div>

              {/* Compact Footer on Active/Hover: Transition & Move Up/Down */}
              <div className="page-card-bottom compact-footer" onClick={(e) => e.stopPropagation()}>
                <div className="transition-selector-wrapper">
                  <button
                    className="transition-pill-btn"
                    onClick={() =>
                      setOpenTransitionMenuIndex(openTransitionMenuIndex === index ? null : index)
                    }
                    title={`Slide Transition: ${transitionInfo.name}`}
                  >
                    <span>{transitionInfo.icon}</span>
                    <span className="trans-name">{transitionInfo.name}</span>
                  </button>

                  {openTransitionMenuIndex === index && (
                    <div className="transition-popup-dropdown">
                      <div className="trans-dropdown-header">
                        <span>Page Transition</span>
                        <button
                          type="button"
                          className="trans-apply-all-btn"
                          onClick={() => applyTransitionToAllSlides(currentTransition)}
                          title="Apply this transition to every slide in the lesson"
                        >
                          Apply All
                        </button>
                      </div>
                      <div className="trans-options-grid">
                        {TRANSITIONS_CATALOG.map((t) => (
                          <button
                            key={t.id}
                            className={`trans-option-row ${currentTransition === t.id ? 'active' : ''} ${t.id === 'morph' ? 'is-morph' : ''}`}
                            onClick={() => setPageTransition(index, t.id)}
                            title={t.description}
                          >
                            <span>{t.icon}</span>
                            <span>{t.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="page-card-actions">
                  <button
                    className="page-arrow-btn"
                    disabled={index === 0}
                    onClick={() => movePageUp(index)}
                    title="Move slide up"
                  >
                    ▲
                  </button>
                  <button
                    className="page-arrow-btn"
                    disabled={index === lesson.pages.length - 1}
                    onClick={() => movePageDown(index)}
                    title="Move slide down"
                  >
                    ▼
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ─── Bottom Navigation ─── */}
      <div className="page-panel-nav">
        <button
          className="panel-nav-btn"
          onClick={() => docDispatch({ type: 'GOTO_PAGE', index: currentPageIndex - 1 })}
          disabled={currentPageIndex <= 0}
          title="Previous page"
          id="prev-page-btn"
          aria-label="Previous page"
        >
          ‹ Prev
        </button>
        <span className="panel-nav-counter">
          {currentPageIndex + 1} / {lesson.pages.length}
        </span>
        <button
          className="panel-nav-btn"
          onClick={() => docDispatch({ type: 'GOTO_PAGE', index: currentPageIndex + 1 })}
          disabled={currentPageIndex >= lesson.pages.length - 1}
          title="Next page"
          id="next-page-btn"
          aria-label="Next page"
        >
          Next ›
        </button>
      </div>
    </div>
  );
}
