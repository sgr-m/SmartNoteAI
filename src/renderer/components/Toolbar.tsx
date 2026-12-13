/**
 * Toolbar — Bottom smartboard teaching dock (Reference Image 1)
 * Left island (System/Menu), Center island (Glossy Teaching Dock), Right island (Page Navigation)
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { PenFlyout } from './PenFlyout';
import { ShapeFlyout } from './ShapeFlyout';
import { EraserFlyout } from './EraserFlyout';
import { MenuFlyout } from './MenuFlyout';
import { isTypingOrInputFocused } from '../utils/keyboardUtils';
import { getAnimationCatalogItem, getPageAnimationSteps } from '../utils/elementAnimationEngine';
import type { PresentationTool } from './PresentationFloatingToolbar';
import { CanvasObject, PenType, TextObject } from '../../shared/types';
import { ShapeStyle } from '../engine/DrawingEngine';
import './Toolbar.css';

interface ToolbarProps {
  onTogglePagePanel?: () => void;
  onOpenSlideGridView?: () => void;
  onOpenSubjectTools?: () => void;
  onOpenVectorDiagram?: () => void;
  onOpenResourceLibrary?: () => void;
  onOpenActivities?: () => void;
  onTogglePresentationMode?: () => void;
  onOpenSettings?: () => void;
  onOpenRecentLessons?: () => void;
  onOpenAIAssistant?: () => void;
  onOpenRecordingStudio?: () => void;
  onOpenBackgroundModal?: () => void;
  onOpenLayersModal?: () => void;
  onOpenDocumentImport?: () => void;
  onOpenExport?: () => void;
  onActivatePresentationTool?: (tool: PresentationTool) => void;
  activePresentationTool?: PresentationTool | null;
  onToggleTimer?: () => void;
  onScreenshot?: () => void;
  onDesktop?: () => void;
  onReturnToBoard?: () => void;
  isPresentationMode?: boolean;
  onToggleBrowser?: () => void;
  isBrowserOpen?: boolean;
  onToggleAIChat?: () => void;
  isAIChatOpen?: boolean;
  onEnhanceSlide?: () => void;
}

const PEN_NAMES: Record<string, string> = {
  normal: 'Pen / Hard Pen',
  pencil: 'Pen / Hard Pen',
  fine: 'Fine Pen',
  calligraphy: 'Calligraphy Brush',
  highlighter: 'Highlighter',
  marker: 'Highlighter',
  brush: 'Art Brush / Watercolor Brush',
  flatBrush: 'Art Brush / Watercolor Brush',
  laser: 'Laser Pen',
  magic: 'Magic Pen / Smart Pen',
  pattern: 'Texture Pen / Pattern Pen',
};

const SHAPE_NAMES: Record<string, string> = {
  recognition: 'Intelligent Identification',
  circle: 'Circle',
  ellipse: 'Ellipse',
  rect: 'Rectangle',
  roundedRect: 'Rounded Rectangle',
  triangle: 'Triangle',
  rightTriangle: 'Right Triangle',
  parallelogram: 'Parallelogram',
  trapezoid: 'Trapezoid',
  line: 'Straight Line',
  arrow: 'Arrow',
  polyline: 'Polyline',
  arc: 'Curved Line',
  polygon: 'Polygon',
};

function renderPenDockIcon(penType: PenType, color: string) {
  switch (penType) {
    case 'magic':
      return (
        <div className="pen-dock-icon-graphic magic-dock-graphic" data-pen-type="magic">
          <div className="dock-magic-star">★</div>
          <div className="dock-magic-wand" />
        </div>
      );
    case 'brush':
    case 'flatBrush':
      return (
        <div className="pen-dock-icon-graphic flatbrush-dock-graphic" data-pen-type="brush">
          <div className="dock-flatbrush-tip" style={{ backgroundColor: color }} />
          <div className="dock-flatbrush-ferrule" />
          <div className="dock-flatbrush-handle" />
        </div>
      );
    case 'calligraphy':
      return (
        <div className="pen-dock-icon-graphic calligraphy-dock-graphic" data-pen-type="calligraphy">
          <div className="dock-calligraphy-tip" style={{ backgroundColor: color }} />
          <div className="dock-calligraphy-ferrule" />
          <div className="dock-calligraphy-handle" />
        </div>
      );
    case 'highlighter':
    case 'marker':
      return (
        <div className="pen-dock-icon-graphic highlighter-dock-graphic" data-pen-type="highlighter">
          <div className="dock-highlighter-tip" style={{ backgroundColor: color }} />
          <div className="dock-highlighter-body" />
        </div>
      );
    case 'laser':
      return (
        <div className="pen-dock-icon-graphic laser-dock-graphic" data-pen-type="laser">
          <div
            className="dock-laser-beam"
            style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
          />
          <div className="dock-laser-barrel" />
        </div>
      );
    case 'pattern':
      return (
        <div className="pen-dock-icon-graphic pattern-dock-graphic" data-pen-type="pattern">
          <div className="dock-pattern-tip" style={{ backgroundColor: color }} />
          <div className="dock-pattern-body" />
        </div>
      );
    case 'normal':
    case 'pencil':
    case 'fine':
    default:
      return (
        <div className="pen-dock-icon-graphic pencil-dock-graphic" data-pen-type="normal">
          <div className="dock-pencil-tip" style={{ borderBottomColor: color }} />
          <div className="dock-pencil-body" />
        </div>
      );
  }
}

function renderShapeDockIcon(shapeStyle?: ShapeStyle) {
  const shapeType = shapeStyle?.shapeType || 'recognition';
  const strokeStyle = shapeStyle?.strokeStyle || 'solid';

  switch (shapeType) {
    case 'circle':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="circle">
          <circle cx="12" cy="12" r="8" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'ellipse':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="ellipse">
          <ellipse cx="12" cy="12" rx="9" ry="6" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'rect':
    case 'roundedRect':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="rect">
          <rect x="4" y="4" width="16" height="16" rx="2" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="triangle">
          <polygon points="12,4 20,20 4,20" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'rightTriangle':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="rightTriangle">
          <polygon points="4,4 4,20 20,20" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'parallelogram':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="parallelogram">
          <polygon points="7,5 20,5 17,19 4,19" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'trapezoid':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="trapezoid">
          <polygon points="7,6 17,6 20,18 4,18" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="arrow">
          <line x1="5" y1="19" x2="19" y2="5" stroke="#1565c0" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="13,5 19,5 19,11" fill="#1565c0" />
        </svg>
      );
    case 'line':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="line">
          <line
            x1="4"
            y1="20"
            x2="20"
            y2="4"
            stroke="#1565c0"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={strokeStyle === 'dashed' ? '4,3' : undefined}
          />
        </svg>
      );
    case 'polyline':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="polyline">
          <polyline
            points="4,18 9,6 15,18 20,6"
            fill="none"
            stroke="#1565c0"
            strokeWidth="2"
            strokeDasharray={strokeStyle === 'dotted' ? '2,2' : undefined}
          />
        </svg>
      );
    case 'arc':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="arc">
          <path d="M4 18 Q12 4 20 18" fill="none" stroke="#1565c0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'polygon':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" data-shape-type="polygon">
          <polygon points="12,3 20,9 17,19 7,19 4,9" fill="#90caf9" stroke="#1565c0" strokeWidth="2" />
        </svg>
      );
    case 'recognition':
    default:
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" data-shape-type="recognition">
          <rect x="3.5" y="3.5" width="9.5" height="9.5" rx="2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="15.5" cy="15.5" r="4.8" fill="rgba(56, 189, 248, 0.28)" stroke="#38bdf8" strokeWidth="1.9" />
        </svg>
      );
  }
}

export function Toolbar({
  onTogglePagePanel,
  onOpenSlideGridView,
  onOpenSubjectTools,
  onOpenVectorDiagram,
  onOpenResourceLibrary,
  onOpenActivities,
  onTogglePresentationMode,
  onOpenSettings,
  onOpenRecentLessons,
  onOpenAIAssistant,
  onOpenRecordingStudio,
  onOpenBackgroundModal,
  onOpenLayersModal,
  onOpenDocumentImport,
  onOpenExport,
  onActivatePresentationTool,
  activePresentationTool,
  onToggleTimer,
  onScreenshot,
  onDesktop,
  onReturnToBoard,
  isPresentationMode,
  onToggleBrowser,
  isBrowserOpen,
  onToggleAIChat,
  isAIChatOpen,
  onEnhanceSlide,
}: ToolbarProps): React.ReactElement {
  const {
    toolState,
    shapeStyle,
    setActiveTool,
    undo,
    redo,
    canUndo,
    canRedo,
    docState,
    docDispatch,
    duplicateCurrentPage,
    activeToolbarFlyout,
    setActiveToolbarFlyout,
    closeAllPopups,
    slideAnimationStep,
    totalSlideAnimationSteps,
    stepAnimationForward,
    stepAnimationBackward,
    resetSlideAnimationStep,
    isAnimSequencePaneOpen,
    setIsAnimSequencePaneOpen,
    focusedAnimationTarget,
    previewAnimationStep,
    updateAnimationStepDuration,
    reorderPageAnimationSteps,
    removePageAnimationStep,
    clearCurrentPageAnimations,
    saveCleanLessonCopy,
    setSelectedObject,
  } = useAppContext();

  const [draggedAnimStepKey, setDraggedAnimStepKey] = useState<string | null>(null);
  const [dragOverAnimStepKey, setDragOverAnimStepKey] = useState<string | null>(null);
  const animStepperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isPresentationMode || totalSlideAnimationSteps <= 0) {
      setIsAnimSequencePaneOpen(false);
    }
  }, [isPresentationMode, totalSlideAnimationSteps, setIsAnimSequencePaneOpen]);

  useEffect(() => {
    if (!isAnimSequencePaneOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (animStepperRef.current && !animStepperRef.current.contains(e.target as Node)) {
        setIsAnimSequencePaneOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [isAnimSequencePaneOpen, setIsAnimSequencePaneOpen]);

  const [isDockSwapped, setIsDockSwapped] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smartboard_dock_swapped') === 'true';
    } catch {
      return false;
    }
  });
  const [isMenuExpanded, setIsMenuExpanded] = useState<boolean>(false);

  const handleToggleDockSwap = useCallback(() => {
    setIsDockSwapped((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smartboard_dock_swapped', String(next));
        window.dispatchEvent(new CustomEvent('smartboard:dockSwapped', { detail: next }));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleMenuExpand = useCallback(() => {
    setIsMenuExpanded((prev) => !prev);
  }, []);

  const showPenFlyout = activeToolbarFlyout === 'pen';
  const showShapeFlyout = activeToolbarFlyout === 'shape';
  const showEraserFlyout = activeToolbarFlyout === 'eraser';
  const showMenuFlyout = activeToolbarFlyout === 'menu';

  const activeTool = toolState.activeTool;
  const currentPageIndex = docState.currentPageIndex;
  const totalPages = docState.lesson.pages.length;

  const penLabel = PEN_NAMES[toolState.penStyle.penType] || 'Pen';
  const shapeLabel = SHAPE_NAMES[shapeStyle?.shapeType] || 'Shapes & Recognition';

  const closeAllFlyouts = useCallback(() => {
    closeAllPopups();
  }, [closeAllPopups]);

  const handlePenClick = useCallback(() => {
    if (activeTool === 'pen') {
      setActiveToolbarFlyout(activeToolbarFlyout === 'pen' ? 'none' : 'pen');
    } else {
      setActiveTool('pen');
      setActiveToolbarFlyout('none');
    }
  }, [activeTool, setActiveTool, activeToolbarFlyout, setActiveToolbarFlyout]);

  const handleEraserClick = useCallback(() => {
    if (activeTool === 'eraser') {
      setActiveToolbarFlyout(activeToolbarFlyout === 'eraser' ? 'none' : 'eraser');
    } else {
      setActiveTool('eraser');
      setActiveToolbarFlyout('none');
    }
  }, [activeTool, setActiveTool, activeToolbarFlyout, setActiveToolbarFlyout]);

  const handleShapeClick = useCallback(() => {
    const isShapeActive = activeTool === 'shape' || activeTool === 'line';
    if (isShapeActive) {
      setActiveToolbarFlyout(activeToolbarFlyout === 'shape' ? 'none' : 'shape');
    } else {
      setActiveTool('shape');
      setActiveToolbarFlyout('none');
    }
  }, [activeTool, setActiveTool, activeToolbarFlyout, setActiveToolbarFlyout]);

  const handleMenuClick = useCallback(() => {
    setActiveToolbarFlyout(activeToolbarFlyout === 'menu' ? 'none' : 'menu');
  }, [activeToolbarFlyout, setActiveToolbarFlyout]);

  const handleAddPage = useCallback(() => {
    docDispatch({ type: 'ADD_PAGE', after: currentPageIndex });
  }, [docDispatch, currentPageIndex]);

  const handlePrevPage = useCallback(() => {
    if (currentPageIndex > 0) {
      docDispatch({ type: 'GOTO_PAGE', index: currentPageIndex - 1 });
    }
  }, [docDispatch, currentPageIndex]);

  const handleNextPage = useCallback(() => {
    if (currentPageIndex < totalPages - 1) {
      docDispatch({ type: 'GOTO_PAGE', index: currentPageIndex + 1 });
    }
  }, [docDispatch, currentPageIndex, totalPages]);

  // Click vs Double Click on Slide Sheet Indicator (Requirement 4)
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePageSheetClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    clickTimeoutRef.current = setTimeout(() => {
      onTogglePagePanel?.();
      clickTimeoutRef.current = null;
    }, 240);
  }, [onTogglePagePanel]);

  const handlePageSheetDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    onOpenSlideGridView?.();
  }, [onOpenSlideGridView]);

  // Global keyboard shortcuts (Single-key tool switching removed per user requirement to avoid hijacking typing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingOrInputFocused(e)) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handlePrevPage();
        }
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleNextPage();
        }
      } else if (e.key === 'Escape') {
        closeAllFlyouts();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeAllFlyouts, handlePrevPage, handleNextPage]);

  // ─── Menu Island (Left / Right Swappable) ──────────────────────────────────
  const renderMenuIsland = (isRightSide: boolean) => {
    const cornerArrowSvg = isRightSide ? (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18l6-6-6-6" />
      </svg>
    ) : (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    );

    const cornerSwapBtn = (
      <button
        key="menu-corner-swap"
        className="corner-swap-btn"
        onClick={handleToggleDockSwap}
        title="Switch toolbar position (Left / Right Handed Teacher Mode)"
        aria-label="Switch Bar Position"
      >
        {cornerArrowSvg}
      </button>
    );

    const menuButton = (
      <div key="menu-btn-wrapper" className="dock-button-wrapper" style={{ position: 'relative' }}>
        <button
          className={`dock-icon-btn menu-disc-btn ${showMenuFlyout ? 'active' : ''}`}
          onClick={handleMenuClick}
          title="Application Menu (File, Import, Export, Settings)"
          aria-label="Menu"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h12" />
          </svg>
        </button>
        {showMenuFlyout && (
          <MenuFlyout
            alignRight={isRightSide}
            onClose={closeAllFlyouts}
            onOpenSettings={onOpenSettings}
            onOpenRecentLessons={onOpenRecentLessons}
            onOpenSubjectTools={onOpenSubjectTools}
            onOpenVectorDiagram={onOpenVectorDiagram}
            onTogglePresentationMode={onTogglePresentationMode}
            onOpenAIAssistant={onOpenAIAssistant}
            onOpenRecordingStudio={onOpenRecordingStudio}
            onOpenBackground={onOpenBackgroundModal}
            onOpenLayers={onOpenLayersModal}
            onOpenDocumentImport={onOpenDocumentImport}
            onOpenExport={onOpenExport}
            onActivatePresentationTool={onActivatePresentationTool}
            onToggleTimer={onToggleTimer}
            onScreenshot={onScreenshot}
            onDesktop={onDesktop}
            onOpenBrowser={onToggleBrowser}
          />
        )}
      </div>
    );

    const coreTools = [
      <span key="menu-divider" className="dock-pill-divider" aria-hidden="true" />,
      /* Desktop Mode: Minimize whiteboard to interact with desktop */
      <button
        key="desktop-mode-btn"
        className="dock-icon-btn"
        onClick={() => onDesktop?.()}
        title="Desktop Mode: Minimize whiteboard to interact with desktop (D)"
        aria-label="Show Desktop"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4.5" width="18" height="12" rx="2" />
          <path d="M8.5 20h7M12 16.5V20" />
        </svg>
      </button>,

      /* Full Screen Presentation Mode */
      <button
        key="presentation-mode-btn"
        className={`dock-icon-btn ${isPresentationMode ? 'active' : ''}`}
        onClick={() => onTogglePresentationMode?.()}
        title="Presentation Mode: Full screen teaching view (F11)"
        aria-label="Presentation Mode"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4" />
        </svg>
      </button>,

      /* Subject Teaching Platform */
      <button
        key="subject-tools-btn"
        className="dock-icon-btn"
        onClick={() => onOpenSubjectTools?.()}
        title="Subject Teaching Platform: Math, Physics, Chemistry, Computer Science, Digital Logic & Flowcharts"
        aria-label="Subject Teaching Platform"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.5L2.5 8.5 12 13.5l9.5-5L12 3.5z" fill="currentColor" fillOpacity="0.14" />
          <path d="M6.5 11v4.6c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V11" />
        </svg>
      </button>,

      /* Page Style & Background */
      <button
        key="bg-style-btn"
        className="dock-icon-btn"
        onClick={() => onOpenBackgroundModal?.()}
        title="Page Style: Background color, grids, lines & dimensions"
        aria-label="Background & Dimensions"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
          <path d="M12 3C7.03 3 3 7.03 3 12c0 3.55 2.05 5.25 4.2 5.25 1.1 0 1.85-.65 1.85-1.55 0-.48-.18-.9-.42-1.28-.28-.44-.43-.88-.43-1.42 0-1.32 1.08-2.4 2.4-2.4h2.65c3.3 0 6.1-2.35 6.1-5.5C19.35 4.85 16.05 3 12 3z" />
          <circle cx="7.5" cy="10.5" r="1.25" fill="#38bdf8" stroke="none" />
          <circle cx="11.2" cy="7.3" r="1.25" fill="#fbbf24" stroke="none" />
          <circle cx="15.2" cy="8" r="1.25" fill="#f472b6" stroke="none" />
        </svg>
      </button>,

      /* Layers Manager */
      <button
        key="layers-btn"
        className="dock-icon-btn"
        onClick={() => onOpenLayersModal?.()}
        title="Page Layers: Reorder, lock, and manage canvas elements"
        aria-label="Layers Manager"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4L3.5 8.5 12 13l8.5-4.5L12 4z" fill="currentColor" fillOpacity="0.14" />
          <path d="M3.5 12.5L12 17l8.5-4.5" />
          <path d="M3.5 16.5L12 21l8.5-4.5" />
        </svg>
      </button>,

      /* Resource Library */
      <button
        key="resource-library-btn"
        className="dock-icon-btn"
        onClick={() => onOpenResourceLibrary?.()}
        title="Resource Library: Visual assets & templates"
        aria-label="Resource Library"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7a2 2 0 012-2h4.2l1.8 2H19a2 2 0 012 2v8.5a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" fill="currentColor" fillOpacity="0.14" />
        </svg>
      </button>,
    ];

    return (
      <div className={`dock-left-island ${isRightSide ? 'dock-swapped-right' : ''}`}>
        {!isRightSide && cornerSwapBtn}
        {isRightSide ? coreTools : menuButton}
        {isRightSide ? menuButton : coreTools}
        {isRightSide && cornerSwapBtn}
      </div>
    );
  };

  // ─── Center Island (Liquid Floating Teaching Dock) ─────────────────────────
  const renderCenterTeachingDock = () => (
    <div className="dock-center-island">
      {/* 1. Cursor / Select Tool */}
      <button
        className={`dock-tool-btn ${activeTool === 'select' ? 'active' : ''}`}
        onClick={() => {
          setActiveTool('select');
          closeAllFlyouts();
        }}
        title="Select & Move (S)"
        aria-label="Select Tool"
      >
        <span className="dock-tool-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5.5 3.5l13 8.2-5.4 1.5-2.6 5.3-5-15z" />
          </svg>
        </span>
      </button>

      {/* 2. Pen Tool with Flyout */}
      <div className="dock-button-wrapper" style={{ position: 'relative' }}>
        <button
          className={`dock-tool-btn ${activeTool === 'pen' ? 'active' : ''}`}
          onClick={handlePenClick}
          title={`${penLabel} (P) — Click to select, click again for menu`}
          aria-label="Pen Tool"
        >
          {renderPenDockIcon(toolState.penStyle.penType, toolState.penStyle.color)}
        </button>
        {showPenFlyout && activeTool === 'pen' && (
          <PenFlyout onClose={closeAllFlyouts} />
        )}
      </div>

      {/* 3. Eraser Tool with Flyout */}
      <div className="dock-button-wrapper" style={{ position: 'relative' }}>
        <button
          className={`dock-tool-btn ${activeTool === 'eraser' ? 'active' : ''}`}
          onClick={handleEraserClick}
          title="Eraser (E) — Click to select, click again for menu"
          aria-label="Eraser Tool"
        >
          <span className="dock-tool-icon">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 19H9.5l-5.2-5.2a2 2 0 010-2.83l6.87-6.87a2 2 0 012.83 0l5.66 5.66a2 2 0 010 2.83L13.5 19" fill="currentColor" fillOpacity="0.14" />
              <path d="M7.5 10.5l6 6" />
            </svg>
          </span>
        </button>
        {showEraserFlyout && activeTool === 'eraser' && (
          <EraserFlyout onClose={closeAllFlyouts} />
        )}
      </div>

      {/* 4. Shapes / Intelligent Identification Tool with Flyout */}
      <div className="dock-button-wrapper" style={{ position: 'relative' }}>
        <button
          className={`dock-tool-btn ${activeTool === 'shape' || activeTool === 'line' ? 'active' : ''}`}
          onClick={handleShapeClick}
          title={`${shapeLabel} — Click to select, click again for shapes`}
          aria-label="Shape Tool"
        >
          <div className="shape-dock-icon-graphic">
            {renderShapeDockIcon(shapeStyle)}
          </div>
        </button>
        {showShapeFlyout && (activeTool === 'shape' || activeTool === 'line') && (
          <ShapeFlyout onClose={closeAllFlyouts} />
        )}
      </div>

      {/* 5. Roam / Pan Hand */}
      <button
        className={`dock-tool-btn ${activeTool === 'pan' ? 'active' : ''}`}
        onClick={() => {
          setActiveTool('pan');
          closeAllFlyouts();
        }}
        title="Hand Tool (H) — Pan & Roam Canvas (or hold Space / Middle Mouse)"
        aria-label="Hand Tool"
      >
        <span className="dock-tool-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 11V6a1.5 1.5 0 00-3 0v4M15 10V4.5a1.5 1.5 0 00-3 0V10M12 10V5.5a1.5 1.5 0 00-3 0V12M9 12V8.5a1.5 1.5 0 00-3 0v5.5a6 6 0 0012 0v-3z" />
          </svg>
        </span>
      </button>

      {/* 6. Text Tool */}
      <button
        className={`dock-tool-btn ${activeTool === 'text' ? 'active' : ''}`}
        onClick={() => {
          setActiveTool('text');
          closeAllFlyouts();
        }}
        title="Add Text & Presets (T) — Click canvas to insert"
        aria-label="Text Tool"
      >
        <span className="dock-tool-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M5 6h14M12 6v13M9 19h6" />
          </svg>
        </span>
      </button>

      <span className="dock-pill-divider" aria-hidden="true" />

      {/* 6.5 AI Teaching Assistant Chatbox (Just left of Undo button) */}
      <button
        className={`dock-tool-btn ai-chat-dock-btn ${isAIChatOpen ? 'active' : ''}`}
        onClick={() => {
          closeAllFlyouts();
          onToggleAIChat?.();
        }}
        title="AI Teaching Assistant Chat (Ctrl+Shift+A) — Open side chat to generate lesson explanations, math derivations, and content"
        aria-label="AI Teaching Assistant Chat"
      >
        <span className="dock-tool-icon ai-chat-icon-container">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="aiChatBubbleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
              <linearGradient id="aiSparkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            <path
              d="M20 14c0 1.1-.9 2-2 2H7l-4 4V5c0-1.1.9-2 2-2h13c1.1 0 2 .9 2 2v9z"
              stroke="url(#aiChatBubbleGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="rgba(99, 102, 241, 0.16)"
            />
            <path
              d="M12 6.5c0 1.8-.7 2.5-2.5 2.5 1.8 0 2.5.7 2.5 2.5 0-1.8.7-2.5 2.5-2.5-1.8 0-2.5-.7-2.5-2.5z"
              fill="url(#aiSparkGrad)"
            />
            <circle cx="16.5" cy="7" r="1" fill="#38bdf8" />
          </svg>
        </span>
      </button>

      {/* 6.6 1-Click AI Enhance Button */}
      <button
        className="dock-tool-btn ai-enhance-dock-btn"
        onClick={() => {
          closeAllFlyouts();
          onEnhanceSlide?.();
        }}
        title="1-Click AI Enhance — Auto-format font hierarchy, underlines, theme contrast colors, and place semantic vector icons"
        aria-label="1-Click AI Enhance"
      >
        <span className="dock-tool-icon ai-enhance-icon-container">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2.5L14.39 8.26L21 9.27L16.27 13.97L17.5 20.6L12 17.27L6.5 20.6L7.73 13.97L3 9.27L9.61 8.26L12 2.5Z"
              stroke="#38bdf8"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="rgba(56, 189, 248, 0.22)"
            />
          </svg>
        </span>
      </button>

      <span className="dock-pill-divider" aria-hidden="true" />

      {/* 7. Undo */}
      <button
        className="dock-tool-btn undo-btn"
        onClick={undo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
      >
        <span className="dock-tool-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
          </svg>
        </span>
      </button>

      {/* 8. Redo */}
      <button
        className="dock-tool-btn redo-btn"
        onClick={redo}
        disabled={!canRedo}
        title="Redo (Ctrl+Shift+Z)"
        aria-label="Redo"
      >
        <span className="dock-tool-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14l5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 000 11H13" />
          </svg>
        </span>
      </button>

      {/* Translucent Element Animation Stepper Capsule (< 0/N >) */}
      {totalSlideAnimationSteps > 0 && (
        <div
          ref={animStepperRef}
          className="dock-anim-stepper-capsule"
          role="group"
          aria-label="Element Animation Playback Controls"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {isAnimSequencePaneOpen && !isPresentationMode && (() => {
            const currentPage = docState.lesson?.pages?.[currentPageIndex];
            const orderedSteps = getPageAnimationSteps(currentPage);
            const objById = new Map<string, CanvasObject>((currentPage?.objects || []).map((o) => [o.id, o]));
            const activeTargetStep =
              (focusedAnimationTarget &&
                orderedSteps.find(
                  (s) =>
                    s.objectId === focusedAnimationTarget.objectId &&
                    s.stepId === focusedAnimationTarget.stepId
                )) ||
              orderedSteps.find((s) => s.order === slideAnimationStep) ||
              orderedSteps[0];

            const getObjLabel = (obj?: CanvasObject): string => {
              if (!obj) return 'Element';
              const lockTag = obj.locked ? ' 🔒' : '';
              if (obj.type === 'text') {
                const raw = ((obj as TextObject).content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                const short = raw.length > 22 ? `${raw.slice(0, 22)}…` : raw || 'Text';
                return `${short}${lockTag}`;
              }
              if (obj.type === 'shape') return `${obj.shapeType}${lockTag}`;
              if (obj.type === 'image') return `${obj.isGif ? 'GIF' : 'Image'}${lockTag}`;
              if (obj.type === 'video') return `Video${lockTag}`;
              if (obj.type === 'stroke') return `Drawing${lockTag}`;
              if (obj.type === 'group') return `Group (${obj.objects.length})${lockTag}`;
              return `Element${lockTag}`;
            };

            const moveStepToIndex = (sourceKey: string, targetIdx: number) => {
              const list = orderedSteps.map((s) => ({
                key: `${s.objectId}::${s.stepId}`,
                objectId: s.objectId,
                stepId: s.stepId,
              }));
              const fromIdx = list.findIndex((item) => item.key === sourceKey);
              if (fromIdx === -1 || targetIdx < 0 || targetIdx >= list.length || fromIdx === targetIdx) return;
              const [moved] = list.splice(fromIdx, 1);
              list.splice(targetIdx, 0, moved);
              reorderPageAnimationSteps(list.map(({ objectId, stepId }) => ({ objectId, stepId })));
            };

            return (
              <div
                className="anim-sequence-flyout"
                role="dialog"
                aria-label="Animation Sequence Order"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDraggedAnimStepKey(null);
                  setDragOverAnimStepKey(null);
                }}
              >
                <div className="anim-seq-header">
                  <div className="anim-seq-title">
                    <span>Animation Sequence</span>
                    <span className="anim-seq-count">{orderedSteps.length}</span>
                  </div>
                  <div className="anim-seq-header-actions">
                    <button
                      type="button"
                      className="anim-seq-mini-btn"
                      onClick={() => resetSlideAnimationStep()}
                      title="Reset playback preview to Step 0"
                    >
                      ↺ Step 0
                    </button>
                    <button
                      type="button"
                      className="anim-seq-close-btn"
                      onClick={() => setIsAnimSequencePaneOpen(false)}
                      title="Close Animation Pane"
                      aria-label="Close"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="anim-seq-hint">Click any step to preview with focus • Drag rows to reorder</div>

                <div className="anim-seq-list">
                  {orderedSteps.map((item, idx) => {
                    const key = `${item.objectId}::${item.stepId}`;
                    const meta = getAnimationCatalogItem(item.step.effect);
                    const targetObj = objById.get(item.objectId);
                    const isFocused =
                      focusedAnimationTarget?.objectId === item.objectId &&
                      focusedAnimationTarget?.stepId === item.stepId;
                    const isActiveStep = isFocused || (!focusedAnimationTarget && slideAnimationStep === item.order);
                    const catLabel =
                      item.step.category === 'exit'
                        ? 'Exit'
                        : item.step.category === 'motion'
                        ? 'Motion'
                        : 'Entry';
                    return (
                      <div
                        key={key}
                        draggable
                        onDragStart={(e) => {
                          setDraggedAnimStepKey(key);
                          e.dataTransfer.effectAllowed = 'move';
                          try {
                            e.dataTransfer.setData('application/x-smartboard-anim-step', key);
                          } catch {}
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverAnimStepKey !== key) setDragOverAnimStepKey(key);
                        }}
                        onDragLeave={() => {
                          if (dragOverAnimStepKey === key) setDragOverAnimStepKey(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const srcKey =
                            draggedAnimStepKey || e.dataTransfer.getData('application/x-smartboard-anim-step');
                          if (srcKey) {
                            moveStepToIndex(srcKey, idx);
                          }
                          setDraggedAnimStepKey(null);
                          setDragOverAnimStepKey(null);
                        }}
                        onDragEnd={() => {
                          setDraggedAnimStepKey(null);
                          setDragOverAnimStepKey(null);
                        }}
                        onClick={() => {
                          previewAnimationStep(item.objectId, item.stepId, item.order);
                          if (targetObj && !targetObj.locked) {
                            setSelectedObject(targetObj);
                          }
                        }}
                        className={`anim-seq-row ${isActiveStep ? 'playing' : ''} ${draggedAnimStepKey === key ? 'dragging' : ''} ${dragOverAnimStepKey === key ? 'drag-over' : ''}`}
                      >
                        <span className="anim-seq-grip" title="Drag to reorder">⋮⋮</span>
                        <span className="anim-seq-order-badge">{item.order}</span>
                        <span className="anim-seq-effect-icon">{meta?.icon || '◆'}</span>
                        <div className="anim-seq-info">
                          <div className="anim-seq-effect-name">
                            <span>{meta?.label || item.step.effect}</span>
                            <span className={`anim-seq-cat-tag ${item.step.category}`}>
                              {catLabel}
                            </span>
                          </div>
                          <div className="anim-seq-obj-label">{getObjLabel(targetObj)}</div>
                        </div>
                        <div className="anim-seq-row-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="anim-seq-move-btn"
                            disabled={idx === 0}
                            onClick={() => moveStepToIndex(key, idx - 1)}
                            title="Move Earlier"
                            aria-label="Move Earlier"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="anim-seq-move-btn"
                            disabled={idx === orderedSteps.length - 1}
                            onClick={() => moveStepToIndex(key, idx + 1)}
                            title="Move Later"
                            aria-label="Move Later"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="anim-seq-del-btn"
                            onClick={() => removePageAnimationStep(item.objectId, item.stepId)}
                            title="Remove this animation step"
                            aria-label="Remove animation step"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeTargetStep && (
                  <div className="anim-seq-speed-bar">
                    <div className="anim-seq-speed-top">
                      <span>
                        Step {activeTargetStep.order} Speed: <strong>{((activeTargetStep.step.durationMs || 480) / 1000).toFixed(2)}s</strong>
                      </span>
                      <button
                        type="button"
                        className="anim-seq-replay-btn"
                        onClick={() =>
                          previewAnimationStep(
                            activeTargetStep.objectId,
                            activeTargetStep.stepId,
                            activeTargetStep.order
                          )
                        }
                        title="Replay this step at current speed"
                      >
                        ▶ Replay
                      </button>
                    </div>
                    <div className="anim-seq-speed-slider-row">
                      <span className="anim-speed-end">Fast</span>
                      <input
                        type="range"
                        min={150}
                        max={2500}
                        step={50}
                        value={Math.max(150, Math.min(2500, activeTargetStep.step.durationMs || 480))}
                        onChange={(e) =>
                          updateAnimationStepDuration(
                            activeTargetStep.objectId,
                            activeTargetStep.stepId,
                            Number(e.target.value)
                          )
                        }
                        className="anim-seq-speed-slider"
                        aria-label="Animation step duration in milliseconds"
                      />
                      <span className="anim-speed-end">Slow</span>
                    </div>
                  </div>
                )}

                <div className="anim-seq-footer">
                  <button
                    type="button"
                    className="anim-seq-footer-btn"
                    onClick={() => void saveCleanLessonCopy()}
                  >
                    🛡️ Save Clean Copy
                  </button>
                  <button
                    type="button"
                    className="anim-seq-footer-btn danger"
                    onClick={() => {
                      clearCurrentPageAnimations();
                      setIsAnimSequencePaneOpen(false);
                    }}
                  >
                    Clear All
                  </button>
                </div>
              </div>
            );
          })()}

          <button
            type="button"
            className="dock-anim-step-btn"
            onClick={(e) => {
              e.stopPropagation();
              stepAnimationBackward();
            }}
            disabled={slideAnimationStep <= 0}
            title="Previous Animation Step"
            aria-label="Previous Animation Step"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            className={`dock-anim-step-counter ${isAnimSequencePaneOpen ? 'open' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isPresentationMode) {
                closeAllPopups();
                setIsAnimSequencePaneOpen(!isAnimSequencePaneOpen);
              } else {
                resetSlideAnimationStep();
              }
            }}
            title={
              isPresentationMode
                ? `Animation Step ${slideAnimationStep} of ${totalSlideAnimationSteps} (Click to reset to 0)`
                : `Animation Step ${slideAnimationStep} of ${totalSlideAnimationSteps} — Click to reorder animation sequence`
            }
            aria-label={`Animation Step ${slideAnimationStep} of ${totalSlideAnimationSteps}`}
          >
            {slideAnimationStep}/{totalSlideAnimationSteps}
          </button>

          <button
            type="button"
            className={`dock-anim-step-btn forward ${slideAnimationStep < totalSlideAnimationSteps ? 'has-next' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              stepAnimationForward();
            }}
            disabled={slideAnimationStep >= totalSlideAnimationSteps}
            title="Next Animation Step"
            aria-label="Next Animation Step"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );

  // ─── Right Island (Page Navigation & Slides) ──────────────────────────────
  const renderNavigationIsland = (isLeftSide: boolean) => {
    const cornerArrowSvg = isLeftSide ? (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    ) : (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18l6-6-6-6" />
      </svg>
    );

    const cornerSwapBtn = (
      <button
        key="nav-corner-swap"
        className="corner-swap-btn"
        onClick={handleToggleDockSwap}
        title="Switch toolbar position (Left / Right Handed Teacher Mode)"
        aria-label="Switch Bar Position"
      >
        {cornerArrowSvg}
      </button>
    );

    const navControls = (
      <React.Fragment key="nav-controls">
        {/* Big Add Page Button (+) */}
        <button
          className="dock-add-page-btn"
          onClick={handleAddPage}
          title="Add New Blank Page"
          aria-label="Add Page"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>

        {/* Previous Page Arrow (<) */}
        <button
          className="dock-page-arrow-btn"
          onClick={(e) => {
            e.stopPropagation();
            handlePrevPage();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={currentPageIndex <= 0}
          title="Previous Page (Left Arrow / PageUp)"
          aria-label="Previous Page"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        {/* Page Thumbnail Sheet Pill */}
        <button
          className="dock-page-sheet-card"
          onClick={handlePageSheetClick}
          onDoubleClick={handlePageSheetDoubleClick}
          onPointerDown={(e) => e.stopPropagation()}
          title="Single click: Slide Panel | Double click: Large Slide Grid View"
          aria-label={`Page ${currentPageIndex + 1} of ${totalPages}. Double-click for Grid View`}
        >
          <span className="page-number-display">{currentPageIndex + 1}</span>
          <span className="page-badge-red">{totalPages}</span>
        </button>

        {/* Next Page Arrow (>) */}
        <button
          className="dock-page-arrow-btn"
          onClick={(e) => {
            e.stopPropagation();
            handleNextPage();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={currentPageIndex >= totalPages - 1}
          title="Next Page (Right Arrow / PageDown)"
          aria-label="Next Page"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </React.Fragment>
    );

    return (
      <div className={`dock-right-island ${isLeftSide ? 'dock-swapped-left' : ''}`}>
        {isLeftSide && cornerSwapBtn}
        {navControls}
        {!isLeftSide && cornerSwapBtn}
      </div>
    );
  };

  return (
    <div className="bottom-smartboard-dock-container" role="toolbar" aria-label="Smartboard Tools">
      {isDockSwapped ? renderNavigationIsland(true) : renderMenuIsland(false)}
      {renderCenterTeachingDock()}
      {isDockSwapped ? renderMenuIsland(true) : renderNavigationIsland(false)}
    </div>
  );
}
