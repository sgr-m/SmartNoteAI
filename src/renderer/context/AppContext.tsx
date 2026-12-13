/**
 * App Context — provides the document store and tool state to all React components.
 * The drawing engine bypasses this context for pointer events (performance).
 */

import React, { createContext, useContext, useReducer, useRef, useCallback, useEffect } from 'react';
import { documentReducer, initialDocumentState, DocumentState, DocumentAction, serializeLesson, deserializeLesson } from '../store/documentStore';
import { CommandSystem } from '../engine/CommandSystem';
import { StrokeStyle, ToolId, CanvasObject, StrokeObject, ShapeObject, TextObject, ImageObject, GroupObject, Point, LessonDocument, LessonMeta, PenType, ElementAnimationStep } from '../../shared/types';
import {
  getPageAnimationSteps,
  getSlideMaxAnimationStep,
  hasLessonAnimations,
  stripLessonAnimations,
} from '../utils/elementAnimationEngine';
import { ShapeStyle } from '../engine/DrawingEngine';
import { createImageObject } from '../services/documentImportService';
import { isTypingOrInputFocused } from '../utils/keyboardUtils';
import { v4 as uuidv4 } from 'uuid';

// ─── Individual Pen Thickness Defaults & Memory ──────────────────────────────
export const DEFAULT_PEN_THICKNESSES: Record<PenType, number> = {
  normal: 2,
  flatBrush: 6,
  calligraphy: 5,
  fine: 1,
  pencil: 1,
  highlighter: 20,
  brush: 4,
  laser: 4,
  magic: 3,
  pattern: 6,
  dashed: 2,
  dotted: 2,
  marker: 8,
};

export function getInitialPenThicknesses(): Record<PenType, number> {
  try {
    const raw = localStorage.getItem('smartboard_pen_thicknesses');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PEN_THICKNESSES, ...parsed };
    }
  } catch {}
  return { ...DEFAULT_PEN_THICKNESSES };
}

// ─── Toolbar Scale Preference ───────────────────────────────────────────────
export type ToolbarScale = 'compact' | 'standard' | 'large';

export function getInitialToolbarScale(): ToolbarScale {
  try {
    const saved = localStorage.getItem('smartboard_toolbar_scale');
    if (saved === 'compact' || saved === 'standard' || saved === 'large') {
      return saved;
    }
  } catch {}
  if (typeof window !== 'undefined' && (window.innerWidth <= 1400 || window.innerHeight <= 800)) {
    return 'compact';
  }
  return 'standard';
}

// ─── Tool State ───────────────────────────────────────────────────────────────

export type EraserMode = 'stroke' | 'object' | 'area';

export interface ToolState {
  activeTool: ToolId;
  penStyle: StrokeStyle;
  eraserMode: EraserMode;
  eraserSize: number;
  zoom: number;
  panX: number;
  panY: number;
}

const initialWidths = getInitialPenThicknesses();

const DEFAULT_TOOL_STATE: ToolState = {
  activeTool: 'pen',
  penStyle: {
    penType: 'normal',
    color: '#ffffff',
    width: initialWidths.normal || 2,
    opacity: 1,
    smoothing: 0.5,
    pressureSensitive: true,
  },
  eraserMode: 'stroke',
  eraserSize: 20,
  zoom: 1,
  panX: 0,
  panY: 0,
};

// ─── Context ──────────────────────────────────────────────────────────────────

interface AppContextValue {
  // Document state
  docState: DocumentState;
  docDispatch: React.Dispatch<DocumentAction>;

  // Tool state
  toolState: ToolState;
  shapeStyle: ShapeStyle;
  setActiveTool: (tool: ToolId) => void;
  setPenStyle: (style: Partial<StrokeStyle>) => void;
  setShapeStyle: (style: Partial<ShapeStyle>) => void;
  setEraserMode: (mode: EraserMode) => void;
  setEraserSize: (size: number) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;

  // Toolbar Flyouts (Pen, Shape, Eraser, Menu, AI)
  activeToolbarFlyout: 'none' | 'pen' | 'eraser' | 'shape' | 'menu' | 'ai';
  setActiveToolbarFlyout: (flyout: 'none' | 'pen' | 'eraser' | 'shape' | 'menu' | 'ai') => void;
  closeAllPopups: () => void;

  // Selection
  selectedObject: CanvasObject | null;
  setSelectedObject: (obj: CanvasObject | null) => void;
  deleteSelectedObject: () => void;

  // Cross-Page Clipboard & Duplication
  clipboardObject: CanvasObject | null;
  copyObject: (obj?: CanvasObject | null) => void;
  pasteObject: (targetPos?: { x: number; y: number }) => Promise<CanvasObject | null> | CanvasObject | null;
  canPaste: boolean;
  cloneMode: boolean;
  setCloneMode: React.Dispatch<React.SetStateAction<boolean>>;

  // Layer Ordering & Object Transforms
  moveObjectLayer: (objectId: string, direction: 'top' | 'bottom' | 'forward' | 'backward') => void;
  flipObject: (objectId: string, direction: 'horizontal' | 'vertical') => void;
  rotateObject: (objectId: string, degrees?: number) => void;
  setObjectColor: (objectId: string, color: string) => void;
  setObjectLineWidth: (objectId: string, width: number) => void;

  // Toast notifications
  toastMessage: string | null;
  setToastMessage: (msg: string | null) => void;

  // Page operations
  clearCurrentPage: () => void;
  duplicateCurrentPage: () => void;

  // Command system
  commandSystem: CommandSystem;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  // Lesson I/O
  saveLesson: () => Promise<boolean>;
  saveLessonAs: () => Promise<boolean>;
  openLesson: () => Promise<void>;
  newLesson: () => void;

  // Responsive Display & Toolbar Scale
  toolbarScale: ToolbarScale;
  setToolbarScale: (scale: ToolbarScale) => void;

  // Crash Recovery & Transitions (Section 10)
  crashRecoveryDraft: { lesson: LessonDocument; timestamp: number; savedPath: string | null; currentPageIndex?: number } | null;
  restoreCrashRecoveryDraft: () => void;
  discardCrashRecoveryDraft: () => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;

  // Element Animations & Step Playback
  slideAnimationStep: number;
  totalSlideAnimationSteps: number;
  activeAnimationTransition: { step: number; progress: number } | null;
  setSlideAnimationStep: React.Dispatch<React.SetStateAction<number>>;
  stepAnimationForward: () => void;
  stepAnimationBackward: () => void;
  resetSlideAnimationStep: () => void;
  isPresentationMode: boolean;
  setIsPresentationMode: (val: boolean) => void;
  isAnimSequencePaneOpen: boolean;
  setIsAnimSequencePaneOpen: (val: boolean) => void;
  focusedAnimationTarget: { objectId: string; stepId: string; order: number } | null;
  previewAnimationStep: (objectId: string, stepId: string, order: number) => void;
  updateAnimationStepDuration: (objectId: string, stepId: string, durationMs: number) => void;
  setObjectAnimations: (objectId: string, animations: ElementAnimationStep[]) => void;
  reorderPageAnimationSteps: (orderedStepKeys: Array<{ objectId: string; stepId: string }>) => void;
  removePageAnimationStep: (objectId: string, stepId: string) => void;
  clearCurrentPageAnimations: () => void;
  saveCleanLessonCopy: () => Promise<boolean>;
  hasCleanBackupSnapshot: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [docState, docDispatch] = useReducer(documentReducer, initialDocumentState);
  const [toolState, setToolStateRaw] = React.useState<ToolState>(DEFAULT_TOOL_STATE);
  const [activeToolbarFlyout, setActiveToolbarFlyout] = React.useState<'none' | 'pen' | 'eraser' | 'shape' | 'menu' | 'ai'>('none');
  const [shapeStyle, setShapeStyleRaw] = React.useState<ShapeStyle>({
    shapeType: 'recognition',
    fillColor: '#4facfe',
    fillOpacity: 0, // 100% transparent by default
    strokeColor: '#00f2fe',
    strokeWidth: 3,
    strokeOpacity: 1,
    strokeStyle: 'solid',
  });
  const [selectedObject, setSelectedObject] = React.useState<CanvasObject | null>(null);
  const [clipboardObject, setClipboardObject] = React.useState<CanvasObject | null>(null);
  const [cloneMode, setCloneMode] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);

  const closeAllPopups = useCallback(() => {
    setActiveToolbarFlyout('none');
  }, []);

  // Auto-dismiss toast notifications after 2.5 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const commandSystem = useRef(new CommandSystem()).current;

  // Subscribe to command system changes
  useEffect(() => {
    return commandSystem.onChange((u, r) => {
      setCanUndo(u);
      setCanRedo(r);
    });
  }, [commandSystem]);

  const [reducedMotion, setReducedMotion] = React.useState<boolean>(false);
  const [isPresentationMode, setIsPresentationMode] = React.useState<boolean>(false);
  const [slideAnimationStep, setSlideAnimationStep] = React.useState<number>(0);
  const [activeAnimationTransition, setActiveAnimationTransition] = React.useState<{ step: number; progress: number } | null>(null);
  const [isAnimSequencePaneOpen, setIsAnimSequencePaneOpenRaw] = React.useState<boolean>(false);
  const [focusedAnimationTarget, setFocusedAnimationTarget] = React.useState<{ objectId: string; stepId: string; order: number } | null>(null);
  const [hasCleanBackupSnapshot, setHasCleanBackupSnapshot] = React.useState<boolean>(false);
  const animPlaybackRafRef = useRef<number | null>(null);

  const currentPageObj = docState.lesson.pages[docState.currentPageIndex];
  const totalSlideAnimationSteps = React.useMemo(
    () => getSlideMaxAnimationStep(currentPageObj),
    [currentPageObj]
  );

  const cancelAnimationPlaybackRaf = useCallback(() => {
    if (animPlaybackRafRef.current !== null) {
      cancelAnimationFrame(animPlaybackRafRef.current);
      animPlaybackRafRef.current = null;
    }
  }, []);

  // Reset step counter cleanly whenever active slide changes
  useEffect(() => {
    cancelAnimationPlaybackRaf();
    setSlideAnimationStep(0);
    setActiveAnimationTransition(null);
    setFocusedAnimationTarget(null);
    setIsAnimSequencePaneOpenRaw(false);
  }, [docState.currentPageIndex, cancelAnimationPlaybackRaf]);

  const setIsAnimSequencePaneOpen = useCallback((open: boolean) => {
    setIsAnimSequencePaneOpenRaw(open);
    if (!open) {
      setFocusedAnimationTarget(null);
    }
  }, []);

  // Clamp step counter if steps are removed on the current page
  useEffect(() => {
    setSlideAnimationStep((prev) => (prev > totalSlideAnimationSteps ? totalSlideAnimationSteps : prev));
  }, [totalSlideAnimationSteps]);

  // Check if a clean snapshot exists for current lesson
  useEffect(() => {
    try {
      const key = `smartboard_clean_backup_v1_${docState.lesson.meta.id}`;
      setHasCleanBackupSnapshot(Boolean(localStorage.getItem(key)));
    } catch {
      setHasCleanBackupSnapshot(false);
    }
  }, [docState.lesson.meta.id]);

  const persistLocalCleanBackup = useCallback((lesson: LessonDocument, sourcePath: string | null) => {
    try {
      const cleanLesson = stripLessonAnimations(lesson);
      const key = `smartboard_clean_backup_v1_${lesson.meta.id}`;
      localStorage.setItem(
        key,
        JSON.stringify({
          lesson: cleanLesson,
          timestamp: Date.now(),
          sourcePath,
        })
      );
      setHasCleanBackupSnapshot(true);
    } catch {}
  }, []);

  const playStepTransitionRaf = useCallback(
    (targetOrder: number, durationMsOverride?: number) => {
      cancelAnimationPlaybackRaf();
      const page = docState.lesson.pages[docState.currentPageIndex];
      const pageSteps = getPageAnimationSteps(page).filter((s) => s.order === targetOrder);
      const rawDuration =
        durationMsOverride ??
        (pageSteps.length > 0 ? Math.max(...pageSteps.map((s) => s.step.durationMs || 420)) : 420);
      const durationMs = reducedMotion ? Math.min(80, rawDuration) : Math.max(40, rawDuration);
      const startTime = performance.now();

      setActiveAnimationTransition({ step: targetOrder, progress: 0 });
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const p = Math.min(1, elapsed / durationMs);
        if (p < 1) {
          setActiveAnimationTransition({ step: targetOrder, progress: p });
          animPlaybackRafRef.current = requestAnimationFrame(tick);
        } else {
          animPlaybackRafRef.current = null;
          setActiveAnimationTransition(null);
        }
      };
      animPlaybackRafRef.current = requestAnimationFrame(tick);
    },
    [docState.lesson.pages, docState.currentPageIndex, reducedMotion, cancelAnimationPlaybackRaf]
  );

  const stepAnimationForward = useCallback(() => {
    if (totalSlideAnimationSteps <= 0) return;
    setFocusedAnimationTarget(null);
    setSlideAnimationStep((prev) => {
      const nextStep = Math.min(totalSlideAnimationSteps, prev + 1);
      if (nextStep === prev) return prev;
      playStepTransitionRaf(nextStep);
      return nextStep;
    });
  }, [totalSlideAnimationSteps, playStepTransitionRaf]);

  const stepAnimationBackward = useCallback(() => {
    cancelAnimationPlaybackRaf();
    setActiveAnimationTransition(null);
    setFocusedAnimationTarget(null);
    setSlideAnimationStep((prev) => Math.max(0, prev - 1));
  }, [cancelAnimationPlaybackRaf]);

  const resetSlideAnimationStep = useCallback(() => {
    cancelAnimationPlaybackRaf();
    setActiveAnimationTransition(null);
    setFocusedAnimationTarget(null);
    setSlideAnimationStep(0);
  }, [cancelAnimationPlaybackRaf]);

  const previewAnimationStep = useCallback(
    (objectId: string, stepId: string, order: number) => {
      const page = docState.lesson.pages[docState.currentPageIndex];
      const targetStep = getPageAnimationSteps(page).find(
        (s) => s.objectId === objectId && s.stepId === stepId
      );
      const targetOrder = targetStep ? targetStep.order : order;
      setFocusedAnimationTarget({ objectId, stepId, order: targetOrder });
      setSlideAnimationStep(targetOrder);
      playStepTransitionRaf(targetOrder, targetStep?.step.durationMs);
    },
    [docState.lesson.pages, docState.currentPageIndex, playStepTransitionRaf]
  );

  const updateAnimationStepDuration = useCallback(
    (objectId: string, stepId: string, durationMs: number) => {
      const pageIndex = docState.currentPageIndex;
      const obj = docState.lesson.pages[pageIndex]?.objects?.find((o) => o.id === objectId);
      if (!obj || !Array.isArray(obj.animations)) return;
      const clamped = Math.max(120, Math.min(3000, Math.round(durationMs)));
      const nextAnims = obj.animations.map((s) =>
        s.id === stepId ? { ...s, durationMs: clamped } : s
      );
      docDispatch({ type: 'SET_OBJECT_ANIMATIONS', pageIndex, objectId, animations: nextAnims });
      setSelectedObject((sel) =>
        sel && sel.id === objectId ? { ...sel, animations: nextAnims } : sel
      );
    },
    [docState.currentPageIndex, docState.lesson.pages]
  );

  const setObjectAnimations = useCallback(
    (objectId: string, animations: ElementAnimationStep[]) => {
      const pageIndex = docState.currentPageIndex;
      const obj = docState.lesson.pages[pageIndex]?.objects?.find((o) => o.id === objectId);
      if (!obj) return;
      const prevAnims = obj.animations ? JSON.parse(JSON.stringify(obj.animations)) : [];

      // Ensure a clean backup without effects exists before first animation is stored
      if (animations.length > 0) {
        persistLocalCleanBackup(docState.lesson, docState.savedPath);
      }

      commandSystem.execute({
        id: uuidv4(),
        description: 'Update element animation',
        execute() {
          docDispatch({ type: 'SET_OBJECT_ANIMATIONS', pageIndex, objectId, animations });
          setSelectedObject((sel) => (sel && sel.id === objectId ? { ...sel, animations: animations.length > 0 ? animations : undefined } : sel));
        },
        undo() {
          docDispatch({ type: 'SET_OBJECT_ANIMATIONS', pageIndex, objectId, animations: prevAnims });
          setSelectedObject((sel) => (sel && sel.id === objectId ? { ...sel, animations: prevAnims.length > 0 ? prevAnims : undefined } : sel));
        },
      });
    },
    [docState.currentPageIndex, docState.lesson, docState.savedPath, commandSystem, persistLocalCleanBackup]
  );

  const reorderPageAnimationSteps = useCallback(
    (orderedStepKeys: Array<{ objectId: string; stepId: string }>) => {
      const pageIndex = docState.currentPageIndex;
      const page = docState.lesson.pages[pageIndex];
      if (!page) return;
      const prevObjects = JSON.parse(JSON.stringify(page.objects)) as CanvasObject[];

      const orderLookup = new Map<string, number>();
      orderedStepKeys.forEach((item, idx) => {
        orderLookup.set(`${item.objectId}::${item.stepId}`, idx + 1);
      });

      const nextObjects = prevObjects.map((obj) => {
        if (!Array.isArray(obj.animations) || obj.animations.length === 0) return obj;
        const updatedAnims = obj.animations
          .map((st) => {
            const nextOrd = orderLookup.get(`${obj.id}::${st.id}`);
            return nextOrd !== undefined ? { ...st, order: nextOrd } : st;
          })
          .sort((a, b) => a.order - b.order);
        return { ...obj, animations: updatedAnims };
      });

      commandSystem.execute({
        id: uuidv4(),
        description: 'Reorder slide animations',
        execute() {
          docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: nextObjects });
          setSelectedObject((sel) => {
            if (!sel) return null;
            return nextObjects.find((o) => o.id === sel.id) || sel;
          });
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevObjects });
          setSelectedObject((sel) => {
            if (!sel) return null;
            return prevObjects.find((o) => o.id === sel.id) || sel;
          });
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem]
  );

  const removePageAnimationStep = useCallback(
    (objectId: string, stepId: string) => {
      const pageIndex = docState.currentPageIndex;
      const page = docState.lesson.pages[pageIndex];
      if (!page) return;
      const prevObjects = JSON.parse(JSON.stringify(page.objects)) as CanvasObject[];

      // Remove the target step, then compact remaining step orders sequentially (1..N)
      const remainingSteps = getPageAnimationSteps(page).filter(
        (s) => !(s.objectId === objectId && s.stepId === stepId)
      );
      const compactOrder = new Map<string, number>();
      remainingSteps.forEach((s, idx) => {
        compactOrder.set(`${s.objectId}::${s.stepId}`, idx + 1);
      });

      const nextObjects = prevObjects.map((obj) => {
        if (!Array.isArray(obj.animations) || obj.animations.length === 0) return obj;
        const kept = obj.animations
          .filter((st) => !(obj.id === objectId && st.id === stepId))
          .map((st) => ({
            ...st,
            order: compactOrder.get(`${obj.id}::${st.id}`) ?? st.order,
          }))
          .sort((a, b) => a.order - b.order);
        if (kept.length === 0) {
          const copy = { ...obj };
          delete copy.animations;
          return copy;
        }
        return { ...obj, animations: kept };
      });

      commandSystem.execute({
        id: uuidv4(),
        description: 'Remove animation step',
        execute() {
          docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: nextObjects });
          setSelectedObject((sel) => {
            if (!sel) return null;
            return nextObjects.find((o) => o.id === sel.id) || sel;
          });
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevObjects });
          setSelectedObject((sel) => {
            if (!sel) return null;
            return prevObjects.find((o) => o.id === sel.id) || sel;
          });
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem]
  );

  const clearCurrentPageAnimations = useCallback(() => {
    const pageIndex = docState.currentPageIndex;
    const page = docState.lesson.pages[pageIndex];
    if (!page) return;
    const prevObjects = JSON.parse(JSON.stringify(page.objects)) as CanvasObject[];
    commandSystem.execute({
      id: uuidv4(),
      description: 'Reset slide element animations',
      execute() {
        docDispatch({ type: 'CLEAR_PAGE_ANIMATIONS', pageIndex });
        resetSlideAnimationStep();
        setSelectedObject((sel) => {
          if (!sel) return null;
          const copy = { ...sel };
          delete copy.animations;
          return copy;
        });
      },
      undo() {
        docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevObjects });
      },
    });
    setToastMessage('Cleared animations on current slide');
  }, [docState.currentPageIndex, docState.lesson.pages, commandSystem, resetSlideAnimationStep]);

  const saveCleanLessonCopy = useCallback(async (): Promise<boolean> => {
    try {
      const cleanLesson = stripLessonAnimations(docState.lesson);
      const cleanJson = serializeLesson(cleanLesson);
      const baseTitle = (docState.lesson?.meta?.title || 'Untitled Lesson').trim() || 'Untitled Lesson';
      const defaultFile = `${baseTitle} (No Effects).sbl`;

      if (window.electronAPI?.invoke) {
        const targetPath = (await window.electronAPI.invoke('file:saveDialog', {
          title: 'Save Clean Copy Without Effects',
          filters: [{ name: 'SmartNoteAI Lesson', extensions: ['sbl'] }],
          defaultPath: defaultFile,
        })) as string | null;
        if (!targetPath) return false;
        await window.electronAPI.invoke('file:writeText', targetPath, cleanJson);
        setToastMessage('Saved clean copy without animations');
        return true;
      }

      // Browser fallback download
      const blob = new Blob([cleanJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = defaultFile;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setToastMessage('Downloaded clean copy without animations');
      return true;
    } catch (err) {
      console.error('Failed to save clean lesson copy:', err);
      return false;
    }
  }, [docState.lesson]);

  // Responsive Display & Toolbar Scale Preference
  const [toolbarScale, setToolbarScaleState] = React.useState<ToolbarScale>(getInitialToolbarScale);

  const setToolbarScale = useCallback((scale: ToolbarScale) => {
    setToolbarScaleState(scale);
    try {
      localStorage.setItem('smartboard_toolbar_scale', scale);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-toolbar-scale', scale);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-toolbar-scale', toolbarScale);
    }
  }, [toolbarScale]);

  // Sync document dirty state to Electron main process for exit prompt
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.invoke('app:setDirty', docState.isDirty).catch(() => {});
    }
  }, [docState.isDirty]);

  // Crash Recovery draft state (Section 10)
  const [crashRecoveryDraft, setCrashRecoveryDraft] = React.useState<{
    lesson: LessonDocument;
    timestamp: number;
    savedPath: string | null;
    currentPageIndex?: number;
  } | null>(() => {
    try {
      const stored = localStorage.getItem('smartboard_crash_recovery_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.lesson?.pages?.length > 0) {
          const hasContent =
            parsed.lesson.pages.some((p: any) => p.objects?.length > 0) ||
            parsed.lesson.meta?.title !== 'Untitled Lesson';
          if (hasContent) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse crash recovery draft:', e);
    }
    return null;
  });

  const restoreCrashRecoveryDraft = useCallback(() => {
    if (!crashRecoveryDraft) return;
    docDispatch({ type: 'LOAD_LESSON', lesson: crashRecoveryDraft.lesson });
    if (crashRecoveryDraft.currentPageIndex !== undefined) {
      docDispatch({ type: 'GOTO_PAGE', index: crashRecoveryDraft.currentPageIndex });
    }
    if (crashRecoveryDraft.savedPath) {
      docDispatch({ type: 'SET_SAVE_PATH', path: crashRecoveryDraft.savedPath });
    }
    docDispatch({ type: 'SET_DIRTY' });
    setToastMessage(`Restored "${crashRecoveryDraft.lesson.meta.title}" draft`);
    setCrashRecoveryDraft(null);
    try {
      localStorage.removeItem('smartboard_crash_recovery_v1');
    } catch {}
  }, [crashRecoveryDraft]);

  const discardCrashRecoveryDraft = useCallback(() => {
    setCrashRecoveryDraft(null);
    try {
      localStorage.removeItem('smartboard_crash_recovery_v1');
    } catch {}
    setToastMessage('Discarded recovery draft');
  }, []);

  // Auto-save & crash recovery snapshot every 15 seconds when dirty
  useEffect(() => {
    if (!docState.isDirty) return;
    const timer = setTimeout(() => {
      try {
        const draft = {
          lesson: docState.lesson,
          timestamp: Date.now(),
          savedPath: docState.savedPath,
          currentPageIndex: docState.currentPageIndex,
        };
        localStorage.setItem('smartboard_crash_recovery_v1', JSON.stringify(draft));
      } catch (err) {
        console.warn('Failed to save localStorage recovery snapshot:', err);
      }

      if (docState.savedPath) {
        performSave(docState.savedPath).catch(console.error);
      }
    }, 15_000);
    return () => clearTimeout(timer);
  }, [docState.isDirty, docState.savedPath, docState.lesson, docState.currentPageIndex]);

  // Listen to menu events from main process
  useEffect(() => {
    if (!window.electronAPI) return;
    const cleanups = [
      window.electronAPI.on('menu:file:new', () => newLesson()),
      window.electronAPI.on('menu:file:save', () => saveLesson()),
      window.electronAPI.on('menu:file:saveas', () => saveLessonAs()),
      window.electronAPI.on('menu:file:open', () => openLesson()),
      window.electronAPI.on('menu:edit:undo', () => {
        if (!isTypingOrInputFocused()) undo();
      }),
      window.electronAPI.on('menu:edit:redo', () => {
        if (!isTypingOrInputFocused()) redo();
      }),
      window.electronAPI.on('menu:tool:pen', () => setActiveTool('pen')),
      window.electronAPI.on('menu:tool:eraser', () => setActiveTool('eraser')),
      window.electronAPI.on('menu:tool:select', () => setActiveTool('select')),
      window.electronAPI.on('menu:tool:text', () => setActiveTool('text')),
      window.electronAPI.on('menu:tool:shape', () => setActiveTool('shape')),
    ];
    return () => cleanups.forEach(c => c());
  }, [docState]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Tool Operations ───────────────────────────────────────────────────────

  const setActiveTool = useCallback((tool: ToolId) => {
    setToolStateRaw(s => ({ ...s, activeTool: tool }));
    if (tool !== 'select') {
      setSelectedObject(null);
    }
  }, [setSelectedObject]);

  // Individual pen thickness memory
  const penThicknessesRef = useRef<Record<PenType, number>>(getInitialPenThicknesses());

  const setPenStyle = useCallback((style: Partial<StrokeStyle>) => {
    setToolStateRaw(s => {
      const currentType = s.penStyle.penType;
      const targetType = style.penType || currentType;

      const newWidths = { ...penThicknessesRef.current };
      let newWidth = style.width !== undefined ? style.width : s.penStyle.width;

      if (style.width !== undefined) {
        newWidths[currentType] = style.width;
      }

      if (style.penType && style.penType !== currentType && style.width === undefined) {
        newWidth = newWidths[style.penType] ?? DEFAULT_PEN_THICKNESSES[style.penType] ?? 2;
      }

      if (style.penType && style.width !== undefined) {
        newWidths[style.penType] = style.width;
      }

      penThicknessesRef.current = newWidths;
      try {
        localStorage.setItem('smartboard_pen_thicknesses', JSON.stringify(newWidths));
      } catch {}

      return {
        ...s,
        penStyle: {
          ...s.penStyle,
          ...style,
          width: newWidth,
        },
      };
    });
  }, []);

  const setEraserMode = useCallback((mode: EraserMode) => {
    setToolStateRaw(s => ({ ...s, eraserMode: mode }));
  }, []);

  const setEraserSize = useCallback((size: number) => {
    setToolStateRaw(s => ({ ...s, eraserSize: size }));
  }, []);

  const setZoom = useCallback((zoom: number) => {
    setToolStateRaw(s => ({ ...s, zoom: Math.max(0.1, Math.min(10, zoom)) }));
  }, []);

  const setPan = useCallback((x: number, y: number) => {
    setToolStateRaw(s => ({ ...s, panX: x, panY: y }));
  }, []);

  // ─── Command System ────────────────────────────────────────────────────────

  const undo = useCallback(() => commandSystem.undo(), [commandSystem]);
  const redo = useCallback(() => commandSystem.redo(), [commandSystem]);

  // ─── Lesson I/O ───────────────────────────────────────────────────────────

  const recordWebRecentLesson = (lesson: LessonDocument) => {
    try {
      const raw = localStorage.getItem('smartboard_web_recent_lessons');
      const existing: LessonMeta[] = raw ? JSON.parse(raw) : [];
      const entry: LessonMeta = {
        ...lesson.meta,
        updatedAt: Date.now(),
        filePath: lesson.meta.filePath || `${(lesson.meta.title || 'Untitled_Lesson').replace(/[^a-zA-Z0-9_-]/g, '_')}.sbl`,
      };
      const merged = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 12);
      localStorage.setItem('smartboard_web_recent_lessons', JSON.stringify(merged));
    } catch {
      // ignore storage quota errors
    }
  };

  const downloadTextAsBrowserFile = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const performSave = async (filePath: string): Promise<boolean> => {
    try {
      const json = serializeLesson(docState.lesson);
      await window.electronAPI.invoke('file:writeText', filePath, json);
      // Automatically persist clean static sibling backup whenever lesson uses animations
      if (hasLessonAnimations(docState.lesson)) {
        persistLocalCleanBackup(docState.lesson, filePath);
        try {
          const cleanJson = serializeLesson(stripLessonAnimations(docState.lesson));
          const backupPath = filePath.toLowerCase().endsWith('.sbl')
            ? filePath.replace(/\.sbl$/i, '.no-effects.sbl')
            : `${filePath}.no-effects.sbl`;
          await window.electronAPI.invoke('file:writeText', backupPath, cleanJson);
        } catch (backupErr) {
          console.warn('Clean sibling backup save skipped:', backupErr);
        }
      }
      docDispatch({ type: 'SET_CLEAN', savedPath: filePath });
      try {
        localStorage.removeItem('smartboard_crash_recovery_v1');
      } catch {}
      // Update DB record
      await window.electronAPI.invoke('db:upsertLesson', {
        id: docState.lesson.meta.id,
        title: docState.lesson.meta.title,
        file_path: filePath,
        page_count: docState.lesson.pages.length,
      });
      return true;
    } catch (err) {
      console.error('Failed to save lesson:', err);
      return false;
    }
  };

  const saveLessonAs = useCallback(async (): Promise<boolean> => {
    try {
      if (!window.electronAPI?.invoke) {
        const json = serializeLesson(docState.lesson);
        const safeName = (docState.lesson?.meta?.title || 'Untitled Lesson').trim().replace(/[^a-zA-Z0-9 _-]/g, '_') || 'Untitled_Lesson';
        const fileName = `${safeName}.sbl`;
        downloadTextAsBrowserFile(fileName, json);
        if (hasLessonAnimations(docState.lesson)) {
          persistLocalCleanBackup(docState.lesson, fileName);
        }
        recordWebRecentLesson(docState.lesson);
        docDispatch({ type: 'SET_CLEAN', savedPath: fileName });
        setToastMessage(`Downloaded lesson "${fileName}"`);
        return true;
      }
      const result = await window.electronAPI.invoke('file:saveDialog', {
        title: 'Save Lesson',
        filters: [{ name: 'SmartNoteAI Lesson', extensions: ['sbl'] }],
        defaultPath: (docState.lesson?.meta?.title || 'Untitled Lesson') + '.sbl',
      }) as string | null;
      if (!result) return false;
      return await performSave(result);
    } catch {
      return false;
    }
  }, [docState]);

  const saveLesson = useCallback(async (): Promise<boolean> => {
    if (!window.electronAPI?.invoke) {
      return await saveLessonAs();
    }
    if (!docState.savedPath) {
      return await saveLessonAs();
    }
    return await performSave(docState.savedPath);
  }, [docState, saveLessonAs]);

  // Handle application close save request
  useEffect(() => {
    if (!window.electronAPI) return;
    const unsub = window.electronAPI.on('app:request-save-and-close', async () => {
      const saved = await saveLesson();
      if (saved) {
        await window.electronAPI.invoke('app:confirm-close');
      }
    });
    return () => unsub();
  }, [saveLesson]);

  const openLessonFromPath = useCallback(async (filePath: string): Promise<boolean> => {
    if (!filePath || !window.electronAPI) return false;
    try {
      const json = await window.electronAPI.invoke('file:readText', filePath) as string;
      const lesson = deserializeLesson(json);
      setCrashRecoveryDraft(null);
      docDispatch({ type: 'LOAD_LESSON', lesson });
      docDispatch({ type: 'SET_CLEAN', savedPath: filePath });
      commandSystem.clear();
      window.electronAPI
        .invoke('db:upsertLesson', {
          id: lesson.meta.id,
          title: lesson.meta.title,
          file_path: filePath,
          page_count: lesson.pages.length,
        })
        .catch(() => {});
      setToastMessage(`Opened lesson: ${lesson.meta?.title || filePath.split(/[\\/]/).pop() || filePath}`);
      return true;
    } catch (err) {
      console.error('Failed to open .sbl lesson:', err);
      setToastMessage(`Failed to open lesson file: ${err instanceof Error ? err.message : 'Invalid .sbl file'}`);
      return false;
    }
  }, [commandSystem]);

  // Open .sbl file passed via Windows file association, command-line args, or second-instance
  useEffect(() => {
    if (!window.electronAPI) return;
    const unsub = window.electronAPI.on('app:open-file', (filePath) => {
      if (typeof filePath === 'string' && filePath.trim()) {
        openLessonFromPath(filePath);
      }
    });
    window.electronAPI
      .invoke('app:consumePendingOpenFile')
      .then((filePath) => {
        if (typeof filePath === 'string' && filePath.trim()) {
          openLessonFromPath(filePath);
        }
      })
      .catch(() => {});
    return () => unsub();
  }, [openLessonFromPath]);

  const openLesson = useCallback(async () => {
    if (!window.electronAPI?.invoke) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.sbl,.json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const json = await file.text();
          const lesson = deserializeLesson(json);
          setCrashRecoveryDraft(null);
          docDispatch({ type: 'LOAD_LESSON', lesson });
          docDispatch({ type: 'SET_CLEAN', savedPath: file.name });
          commandSystem.clear();
          recordWebRecentLesson(lesson);
          setToastMessage(`Opened lesson: ${lesson.meta?.title || file.name}`);
        } catch (err) {
          console.error('Failed to open .sbl lesson:', err);
          setToastMessage(`Failed to open lesson file: ${err instanceof Error ? err.message : 'Invalid .sbl file'}`);
        }
      };
      input.click();
      return;
    }
    const files = await window.electronAPI.invoke('file:openDialog', {
      title: 'Open Lesson',
      filters: [{ name: 'SmartNoteAI Lesson', extensions: ['sbl'] }],
    }) as string[] | null;
    if (!files || files.length === 0) return;
    await openLessonFromPath(files[0]);
  }, [openLessonFromPath, commandSystem]);

  const newLesson = useCallback(() => {
    // TODO: prompt to save if dirty
    docDispatch({ type: 'NEW_LESSON' });
    commandSystem.clear();
  }, [commandSystem]);

  const setShapeStyle = useCallback((style: Partial<ShapeStyle>) => {
    setShapeStyleRaw(s => ({ ...s, ...style }));
    if (selectedObject && selectedObject.type === 'shape') {
      const pageIndex = docState.currentPageIndex;
      const sh = selectedObject as ShapeObject;
      const updated: ShapeObject = {
        ...sh,
        ...(style.shapeType && style.shapeType !== 'recognition' ? { shapeType: style.shapeType } : {}),
        ...(style.fillColor !== undefined ? { fillColor: style.fillColor } : {}),
        ...(style.fillOpacity !== undefined ? { fillOpacity: style.fillOpacity } : {}),
        ...(style.strokeColor !== undefined ? { strokeColor: style.strokeColor } : {}),
        ...(style.strokeWidth !== undefined ? { strokeWidth: style.strokeWidth } : {}),
        ...(style.strokeOpacity !== undefined ? { strokeOpacity: style.strokeOpacity } : {}),
        ...(style.strokeStyle !== undefined ? { strokeStyle: style.strokeStyle } : {}),
      };
      docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: updated });
      setSelectedObject(updated);
    }
  }, [selectedObject, docState.currentPageIndex]);

  const deleteSelectedObject = useCallback(() => {
    if (!selectedObject || selectedObject.locked) return;
    const pageIndex = docState.currentPageIndex;

    if (selectedObject.type === 'group') {
      const grp = selectedObject as GroupObject;
      const ids = grp.objects.map((o) => o.id);
      const objects = [...grp.objects];
      commandSystem.execute({
        id: uuidv4(),
        description: `Delete ${objects.length} objects`,
        execute() {
          docDispatch({ type: 'REMOVE_OBJECTS', pageIndex, objectIds: ids });
          setSelectedObject(null);
        },
        undo() {
          docDispatch({ type: 'ADD_OBJECTS', pageIndex, objects });
          setSelectedObject(selectedObject);
        },
      });
      setSelectedObject(null);
      return;
    }

    const obj = selectedObject;
    commandSystem.execute({
      id: uuidv4(),
      description: `Delete ${obj.type}`,
      execute() {
        docDispatch({ type: 'REMOVE_OBJECT', pageIndex, objectId: obj.id });
      },
      undo() {
        docDispatch({ type: 'ADD_OBJECT', pageIndex, object: obj });
      },
    });
    setSelectedObject(null);
  }, [selectedObject, docState.currentPageIndex, commandSystem]);

  const clearCurrentPage = useCallback(() => {
    const pageIndex = docState.currentPageIndex;
    const page = docState.lesson.pages[pageIndex];
    if (!page) return;
    const lockedLayerIds = new Set(
      (page.layers || []).filter((l) => l.locked).map((l) => l.id)
    );
    const toRemove = page.objects.filter(
      (o) => !o.locked && (!o.layerId || !lockedLayerIds.has(o.layerId))
    );
    if (toRemove.length === 0) return;
    commandSystem.execute({
      id: uuidv4(),
      description: 'Clear page',
      execute() {
        docDispatch({ type: 'CLEAR_PAGE', pageIndex });
      },
      undo() {
        for (const o of toRemove) {
          docDispatch({ type: 'ADD_OBJECT', pageIndex, object: o });
        }
      },
    });
    setSelectedObject(null);
  }, [docState.currentPageIndex, docState.lesson.pages, commandSystem]);

  const duplicateCurrentPage = useCallback(() => {
    docDispatch({ type: 'DUPLICATE_PAGE', pageIndex: docState.currentPageIndex });
  }, [docState.currentPageIndex]);

  // ─── Clipboard & Duplication ────────────────────────────────────────────────

  const copyObject = useCallback((obj?: CanvasObject | null) => {
    const target = obj || selectedObject;
    if (!target) return;
    const copy = JSON.parse(JSON.stringify(target)) as CanvasObject;
    setClipboardObject(copy);

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(JSON.stringify(copy));
      }
    } catch (err) {
      console.warn('Could not write to system clipboard:', err);
    }

    if (copy.type === 'group') {
      setToastMessage(`Copied ${(copy as GroupObject).objects.length} elements to clipboard. Paste on any page (Ctrl+V)`);
    } else {
      setToastMessage(`Copied ${copy.type} to clipboard. Paste on any page (Ctrl+V)`);
    }
  }, [selectedObject]);

  const pasteObject = useCallback(
    async (targetPos?: { x: number; y: number }): Promise<CanvasObject | null> => {
      const pageIndex = docState.currentPageIndex;

      // 1. Try reading from system clipboard via Electron IPC first
      let clipData: any = null;
      if (window.electronAPI?.invoke) {
        try {
          clipData = await window.electronAPI.invoke('clipboard:read');
        } catch (err) {
          console.warn('IPC clipboard read failed:', err);
        }
      }

      // 2. Web clipboard fallback if in browser or IPC returned null
      if (!clipData && typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          if (navigator.clipboard.read) {
            const items = await navigator.clipboard.read();
            for (const item of items) {
              const imgType = item.types.find((t) => t.startsWith('image/'));
              if (imgType) {
                const blob = await item.getType(imgType);
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(reader.result as string);
                  reader.readAsDataURL(blob);
                });
                clipData = { type: 'image', dataUrl, width: 800, height: 600 };
                break;
              }
            }
          }
          if (!clipData && navigator.clipboard.readText) {
            const text = await navigator.clipboard.readText();
            if (text && text.trim().length > 0) {
              try {
                const parsed = JSON.parse(text);
                if (
                  (parsed && typeof parsed === 'object' && parsed.type) ||
                  (Array.isArray(parsed) && parsed.length > 0 && parsed[0].type)
                ) {
                  clipData = { type: 'drawing', data: parsed };
                } else {
                  clipData = { type: 'text', text: text.trim() };
                }
              } catch {
                clipData = { type: 'text', text: text.trim() };
              }
            }
          }
        } catch (err) {
          console.warn('Web clipboard read failed:', err);
        }
      }

      // 3. Process system clipboard data if found
      if (clipData) {
        if (clipData.type === 'image' && clipData.dataUrl) {
          const posX = targetPos ? targetPos.x : 160;
          const posY = targetPos ? targetPos.y : 160;
          const imgObj = createImageObject(
            clipData.dataUrl,
            `Clipboard_Image_${Date.now()}.png`,
            posX,
            posY,
            800,
            600,
            clipData.width || 800,
            clipData.height || 600
          );

          commandSystem.execute({
            id: uuidv4(),
            description: 'Paste image from clipboard',
            execute() {
              docDispatch({ type: 'ADD_OBJECT', pageIndex, object: imgObj });
              setSelectedObject(imgObj);
              setActiveTool('select');
            },
            undo() {
              docDispatch({ type: 'REMOVE_OBJECT', pageIndex, objectId: imgObj.id });
              setSelectedObject(null);
            },
          });

          setToastMessage(`Pasted image from clipboard on Page ${pageIndex + 1}`);
          return imgObj;
        }

        if (clipData.type === 'drawing' && clipData.data) {
          const rawData = clipData.data;
          if (Array.isArray(rawData)) {
            const first = rawData[0];
            const origX = first?.x ?? first?.bbox?.x ?? 100;
            const origY = first?.y ?? first?.bbox?.y ?? 100;
            const offset = targetPos ? { x: targetPos.x - origX, y: targetPos.y - origY } : { x: 30, y: 30 };
            const newObjs: CanvasObject[] = rawData.map((child: any) => {
              const c = JSON.parse(JSON.stringify(child));
              c.id = uuidv4();
              delete c.animations;
              if (c.type === 'stroke') {
                const str = c as StrokeObject;
                str.points = str.points.map((p) => ({ ...p, x: p.x + offset.x, y: p.y + offset.y }));
                str.bbox = { ...str.bbox, x: str.bbox.x + offset.x, y: str.bbox.y + offset.y };
              } else {
                c.x = (c.x || 0) + offset.x;
                c.y = (c.y || 0) + offset.y;
              }
              return c;
            });
            const ids = newObjs.map((o) => o.id);
            commandSystem.execute({
              id: uuidv4(),
              description: `Paste ${newObjs.length} drawing elements`,
              execute() {
                docDispatch({ type: 'ADD_OBJECTS', pageIndex, objects: newObjs });
                setSelectedObject(newObjs[0] || null);
                setActiveTool('select');
              },
              undo() {
                docDispatch({ type: 'REMOVE_OBJECTS', pageIndex, objectIds: ids });
                setSelectedObject(null);
              },
            });
            setToastMessage(`Pasted ${newObjs.length} drawing elements from clipboard`);
            return newObjs[0] || null;
          } else if (rawData.type === 'group') {
            const srcGroup = rawData as GroupObject;
            const offset = targetPos ? { x: targetPos.x - srcGroup.x, y: targetPos.y - srcGroup.y } : { x: 30, y: 30 };
            const newObjects: CanvasObject[] = srcGroup.objects.map((child) => {
              const c = JSON.parse(JSON.stringify(child)) as CanvasObject;
              c.id = uuidv4();
              delete c.animations;
              if (c.type === 'stroke') {
                const str = c as StrokeObject;
                str.points = str.points.map((p) => ({ ...p, x: p.x + offset.x, y: p.y + offset.y }));
                str.bbox = { ...str.bbox, x: str.bbox.x + offset.x, y: str.bbox.y + offset.y };
              } else {
                (c as ShapeObject | TextObject).x += offset.x;
                (c as ShapeObject | TextObject).y += offset.y;
              }
              return c;
            });

            const newGroup: GroupObject = {
              ...srcGroup,
              id: `group_${uuidv4()}`,
              x: srcGroup.x + offset.x,
              y: srcGroup.y + offset.y,
              bbox: {
                x: srcGroup.bbox.x + offset.x,
                y: srcGroup.bbox.y + offset.y,
                width: srcGroup.bbox.width,
                height: srcGroup.bbox.height,
              },
              objects: newObjects,
            };

            const ids = newObjects.map((o) => o.id);
            commandSystem.execute({
              id: uuidv4(),
              description: `Paste ${newObjects.length} objects`,
              execute() {
                docDispatch({ type: 'ADD_OBJECTS', pageIndex, objects: newObjects });
                setSelectedObject(newGroup);
                setActiveTool('select');
              },
              undo() {
                docDispatch({ type: 'REMOVE_OBJECTS', pageIndex, objectIds: ids });
                setSelectedObject(null);
              },
            });

            setToastMessage(`Pasted ${newObjects.length} objects from clipboard`);
            return newGroup;
          } else {
            const copy = JSON.parse(JSON.stringify(rawData)) as CanvasObject;
            copy.id = uuidv4();
            delete copy.animations;
            const origX = (copy as any).x ?? (copy as any).bbox?.x ?? 100;
            const origY = (copy as any).y ?? (copy as any).bbox?.y ?? 100;
            const offset = targetPos ? { x: targetPos.x - origX, y: targetPos.y - origY } : { x: 30, y: 30 };

            if (copy.type === 'stroke') {
              const str = copy as StrokeObject;
              str.points = str.points.map((p) => ({ ...p, x: p.x + offset.x, y: p.y + offset.y }));
              str.bbox = { ...str.bbox, x: str.bbox.x + offset.x, y: str.bbox.y + offset.y };
            } else {
              (copy as any).x = (copy as any).x !== undefined ? (copy as any).x + offset.x : offset.x;
              (copy as any).y = (copy as any).y !== undefined ? (copy as any).y + offset.y : offset.y;
            }

            commandSystem.execute({
              id: uuidv4(),
              description: `Paste ${copy.type} from clipboard`,
              execute() {
                docDispatch({ type: 'ADD_OBJECT', pageIndex, object: copy });
                setSelectedObject(copy);
                setActiveTool('select');
              },
              undo() {
                docDispatch({ type: 'REMOVE_OBJECT', pageIndex, objectId: copy.id });
                setSelectedObject(null);
              },
            });

            setToastMessage(`Pasted ${copy.type} from clipboard`);
            return copy;
          }
        }

        if (clipData.type === 'text' && clipData.text) {
          const posX = targetPos ? targetPos.x : 200;
          const posY = targetPos ? targetPos.y : 200;
          const text = clipData.text;
          const textObj: TextObject = {
            id: uuidv4(),
            type: 'text',
            x: posX,
            y: posY,
            width: Math.min(800, Math.max(220, text.length * 14)),
            height: 48,
            content: text,
            fontFamily: 'Inter, sans-serif',
            fontSize: 24,
            fontWeight: 400,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            color: '#ffffff',
            backgroundColor: 'transparent',
            opacity: 1,
            rotation: 0,
            preset: 'body',
            locked: false,
            layerId: 'objects',
          };

          commandSystem.execute({
            id: uuidv4(),
            description: 'Paste text from clipboard',
            execute() {
              docDispatch({ type: 'ADD_OBJECT', pageIndex, object: textObj });
              setSelectedObject(textObj);
              setActiveTool('select');
            },
            undo() {
              docDispatch({ type: 'REMOVE_OBJECT', pageIndex, objectId: textObj.id });
              setSelectedObject(null);
            },
          });

          setToastMessage(`Pasted text from clipboard`);
          return textObj;
        }
      }

      // 4. Fallback to in-memory clipboardObject
      if (clipboardObject) {
        if (clipboardObject.type === 'group') {
          const srcGroup = clipboardObject as GroupObject;
          const offset = targetPos ? { x: targetPos.x - srcGroup.x, y: targetPos.y - srcGroup.y } : { x: 30, y: 30 };
          const newObjects: CanvasObject[] = srcGroup.objects.map((child) => {
            const c = JSON.parse(JSON.stringify(child)) as CanvasObject;
            c.id = uuidv4();
            if (c.type === 'stroke') {
              const str = c as StrokeObject;
              str.points = str.points.map((p) => ({ ...p, x: p.x + offset.x, y: p.y + offset.y }));
              str.bbox = { ...str.bbox, x: str.bbox.x + offset.x, y: str.bbox.y + offset.y };
            } else {
              (c as ShapeObject | TextObject).x += offset.x;
              (c as ShapeObject | TextObject).y += offset.y;
            }
            return c;
          });

          const newGroup: GroupObject = {
            ...srcGroup,
            id: `group_${uuidv4()}`,
            x: srcGroup.x + offset.x,
            y: srcGroup.y + offset.y,
            bbox: {
              x: srcGroup.bbox.x + offset.x,
              y: srcGroup.bbox.y + offset.y,
              width: srcGroup.bbox.width,
              height: srcGroup.bbox.height,
            },
            objects: newObjects,
          };

          const ids = newObjects.map((o) => o.id);
          commandSystem.execute({
            id: uuidv4(),
            description: `Paste ${newObjects.length} objects`,
            execute() {
              docDispatch({ type: 'ADD_OBJECTS', pageIndex, objects: newObjects });
              setSelectedObject(newGroup);
              setActiveTool('select');
            },
            undo() {
              docDispatch({ type: 'REMOVE_OBJECTS', pageIndex, objectIds: ids });
              setSelectedObject(null);
            },
          });

          setToastMessage(`Pasted ${newObjects.length} objects on Page ${pageIndex + 1}`);
          return newGroup;
        }

        const copy = JSON.parse(JSON.stringify(clipboardObject)) as CanvasObject;
        copy.id = uuidv4();
        delete copy.animations;

        if (targetPos) {
          if (copy.type === 'stroke') {
            const str = copy as StrokeObject;
            const dx = targetPos.x - str.bbox.x;
            const dy = targetPos.y - str.bbox.y;
            str.points = str.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
            str.bbox = { ...str.bbox, x: str.bbox.x + dx, y: str.bbox.y + dy };
          } else {
            (copy as ShapeObject | TextObject).x = targetPos.x;
            (copy as ShapeObject | TextObject).y = targetPos.y;
          }
        } else {
          const offset = { x: 30, y: 30 };
          if (copy.type === 'stroke') {
            const str = copy as StrokeObject;
            str.points = str.points.map((p) => ({ ...p, x: p.x + offset.x, y: p.y + offset.y }));
            str.bbox = { ...str.bbox, x: str.bbox.x + offset.x, y: str.bbox.y + offset.y };
          } else {
            (copy as ShapeObject | TextObject).x += offset.x;
            (copy as ShapeObject | TextObject).y += offset.y;
          }
        }

        commandSystem.execute({
          id: uuidv4(),
          description: `Paste ${copy.type}`,
          execute() {
            docDispatch({ type: 'ADD_OBJECT', pageIndex, object: copy });
            setSelectedObject(copy);
            setActiveTool('select');
          },
          undo() {
            docDispatch({ type: 'REMOVE_OBJECT', pageIndex, objectId: copy.id });
            setSelectedObject(null);
          },
        });

        setToastMessage(`Pasted ${copy.type} on Page ${pageIndex + 1}`);
        return copy;
      }

      setToastMessage('Clipboard is empty');
      return null;
    },
    [clipboardObject, docState.currentPageIndex, commandSystem, setActiveTool]
  );

  // ─── Layer Ordering ─────────────────────────────────────────────────────────

  const moveObjectLayer = useCallback(
    (objectId: string, direction: 'top' | 'bottom' | 'forward' | 'backward') => {
      const pageIndex = docState.currentPageIndex;
      const currentObjects = docState.lesson.pages[pageIndex]?.objects;
      if (!currentObjects) return;
      const prevObjects = [...currentObjects];

      if (selectedObject && selectedObject.id === objectId && selectedObject.type === 'group') {
        const grp = selectedObject as GroupObject;
        const groupIds = new Set(grp.objects.map((o) => o.id));
        const targetObjects = prevObjects.filter((o) => groupIds.has(o.id));
        const otherObjects = prevObjects.filter((o) => !groupIds.has(o.id));
        let newObjects: CanvasObject[];

        if (direction === 'top') {
          newObjects = [...otherObjects, ...targetObjects];
        } else if (direction === 'bottom') {
          newObjects = [...targetObjects, ...otherObjects];
        } else if (direction === 'forward') {
          const maxIdx = Math.max(...prevObjects.map((o, idx) => (groupIds.has(o.id) ? idx : -1)));
          newObjects = [...prevObjects];
          if (maxIdx < newObjects.length - 1) {
            const nextItem = newObjects[maxIdx + 1];
            newObjects.splice(maxIdx + 1, 1);
            const firstIdx = Math.min(...newObjects.map((o, idx) => (groupIds.has(o.id) ? idx : Infinity)));
            newObjects.splice(firstIdx, 0, nextItem);
          }
        } else {
          const minIdx = Math.min(...prevObjects.map((o, idx) => (groupIds.has(o.id) ? idx : Infinity)));
          newObjects = [...prevObjects];
          if (minIdx > 0) {
            const prevItem = newObjects[minIdx - 1];
            newObjects.splice(minIdx - 1, 1);
            const maxIdxAfter = Math.max(...newObjects.map((o, idx) => (groupIds.has(o.id) ? idx : -1)));
            newObjects.splice(maxIdxAfter + 1, 0, prevItem);
          }
        }

        commandSystem.execute({
          id: uuidv4(),
          description: `Move group layer ${direction}`,
          execute() {
            docDispatch({ type: 'REORDER_OBJECTS', pageIndex, objects: newObjects });
          },
          undo() {
            docDispatch({ type: 'REORDER_OBJECTS', pageIndex, objects: prevObjects });
          },
        });
        return;
      }

      const idx = prevObjects.findIndex((o) => o.id === objectId);
      if (idx === -1) return;

      const newObjects = [...prevObjects];
      const [target] = newObjects.splice(idx, 1);
      if (direction === 'top') {
        newObjects.push(target);
      } else if (direction === 'bottom') {
        newObjects.unshift(target);
      } else if (direction === 'forward') {
        newObjects.splice(Math.min(newObjects.length, idx + 1), 0, target);
      } else if (direction === 'backward') {
        newObjects.splice(Math.max(0, idx - 1), 0, target);
      }

      commandSystem.execute({
        id: uuidv4(),
        description: `Move layer ${direction}`,
        execute() {
          docDispatch({ type: 'REORDER_OBJECTS', pageIndex, objects: newObjects });
        },
        undo() {
          docDispatch({ type: 'REORDER_OBJECTS', pageIndex, objects: prevObjects });
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem, selectedObject]
  );

  // ─── Object Transforms (Flip, Color, Width) ────────────────────────────────

  const flipObject = useCallback(
    (objectId: string, direction: 'horizontal' | 'vertical') => {
      const pageIndex = docState.currentPageIndex;
      const currentObjects = docState.lesson.pages[pageIndex]?.objects;
      if (!currentObjects) return;

      if (selectedObject && selectedObject.id === objectId && selectedObject.type === 'group') {
        const grp = selectedObject as GroupObject;
        const prevGroup = JSON.parse(JSON.stringify(grp)) as GroupObject;
        const prevChildren = JSON.parse(JSON.stringify(grp.objects)) as CanvasObject[];
        const cx = grp.bbox.x + grp.bbox.width / 2;
        const cy = grp.bbox.y + grp.bbox.height / 2;

        const updatedChildren: CanvasObject[] = grp.objects.map((obj) => {
          if (obj.type === 'stroke') {
            const str = obj as StrokeObject;
            const points = str.points.map((p) => ({
              ...p,
              x: direction === 'horizontal' ? 2 * cx - p.x : p.x,
              y: direction === 'vertical' ? 2 * cy - p.y : p.y,
            }));
            const pad = str.style.width / 2;
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const p of points) {
              if (p.x < minX) minX = p.x;
              if (p.x > maxX) maxX = p.x;
              if (p.y < minY) minY = p.y;
              if (p.y > maxY) maxY = p.y;
            }
            return {
              ...str,
              points,
              bbox: {
                x: minX - pad,
                y: minY - pad,
                width: Math.max(1, maxX - minX + str.style.width),
                height: Math.max(1, maxY - minY + str.style.width),
              },
            };
          }
          if (obj.type === 'shape') {
            const sh = obj as ShapeObject;
            const newX = direction === 'horizontal' ? 2 * cx - (sh.x + sh.width) : sh.x;
            const newY = direction === 'vertical' ? 2 * cy - (sh.y + sh.height) : sh.y;
            return {
              ...sh,
              x: newX,
              y: newY,
              rotation: direction === 'horizontal' ? (360 - (sh.rotation || 0)) % 360 : (180 - (sh.rotation || 0) + 360) % 360,
            };
          }
          if (obj.type === 'text') {
            const t = obj as TextObject;
            const newX = direction === 'horizontal' ? 2 * cx - (t.x + (t.width || 100)) : t.x;
            const newY = direction === 'vertical' ? 2 * cy - (t.y + (t.height || 40)) : t.y;
            return { ...t, x: newX, y: newY };
          }
          if (obj.type === 'image') {
            const img = obj as ImageObject;
            const newX = direction === 'horizontal' ? 2 * cx - (img.x + (img.width || 100)) : img.x;
            const newY = direction === 'vertical' ? 2 * cy - (img.y + (img.height || 100)) : img.y;
            return { ...img, x: newX, y: newY };
          }
          return { ...obj };
        });

        const updatedGroup: GroupObject = { ...grp, objects: updatedChildren };
        commandSystem.execute({
          id: uuidv4(),
          description: `Flip group ${direction}`,
          execute() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: updatedChildren });
            setSelectedObject(updatedGroup);
          },
          undo() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevChildren });
            setSelectedObject(prevGroup);
          },
        });
        return;
      }

      const obj = currentObjects?.find((o) => o.id === objectId);
      if (!obj) return;
      const prev = JSON.parse(JSON.stringify(obj)) as CanvasObject;
      let updated: CanvasObject;

      if (obj.type === 'stroke') {
        const str = obj as StrokeObject;
        const cx = str.bbox.x + str.bbox.width / 2;
        const cy = str.bbox.y + str.bbox.height / 2;
        const points = str.points.map((p) => ({
          ...p,
          x: direction === 'horizontal' ? 2 * cx - p.x : p.x,
          y: direction === 'vertical' ? 2 * cy - p.y : p.y,
        }));
        const pad = str.style.width / 2;
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const p of points) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const bbox = {
          x: minX - pad,
          y: minY - pad,
          width: Math.max(1, maxX - minX + str.style.width),
          height: Math.max(1, maxY - minY + str.style.width),
        };
        updated = { ...str, points, bbox };
      } else if (obj.type === 'shape') {
        const sh = obj as ShapeObject;
        updated = {
          ...sh,
          rotation:
            direction === 'horizontal'
              ? (360 - (sh.rotation || 0)) % 360
              : (180 - (sh.rotation || 0) + 360) % 360,
        };
      } else if (obj.type === 'image') {
        const img = obj as ImageObject;
        const cx = img.x + (img.width || 100) / 2;
        const cy = img.y + (img.height || 100) / 2;
        const newX = direction === 'horizontal' ? 2 * cx - (img.x + (img.width || 100)) : img.x;
        const newY = direction === 'vertical' ? 2 * cy - (img.y + (img.height || 100)) : img.y;
        updated = { ...img, x: newX, y: newY };
      } else {
        updated = { ...obj };
      }

      commandSystem.execute({
        id: uuidv4(),
        description: `Flip ${direction}`,
        execute() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: updated });
          setSelectedObject(updated);
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: prev });
          setSelectedObject(prev);
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem, selectedObject]
  );

  const rotateObject = useCallback(
    (objectId: string, degrees: number = 90) => {
      const pageIndex = docState.currentPageIndex;
      const currentObjects = docState.lesson.pages[pageIndex]?.objects;

      const deltaRad = (degrees * Math.PI) / 180;
      const cos = Math.cos(deltaRad);
      const sin = Math.sin(deltaRad);

      const rotatePoint = (p: Point, cx: number, cy: number): Point => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        return {
          ...p,
          x: cx + dx * cos - dy * sin,
          y: cy + dx * sin + dy * cos,
        };
      };

      const rotateSingleObj = (obj: CanvasObject, cx: number, cy: number): CanvasObject => {
        if (obj.type === 'stroke') {
          const str = obj as StrokeObject;
          const points = str.points.map((p) => rotatePoint(p, cx, cy));
          const pad = str.style.width / 2;
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          for (const p of points) {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }
          return {
            ...str,
            points,
            bbox: {
              x: minX - pad,
              y: minY - pad,
              width: Math.max(1, maxX - minX + str.style.width),
              height: Math.max(1, maxY - minY + str.style.width),
            },
          };
        }
        if (obj.type === 'shape') {
          const sh = obj as ShapeObject;
          if (sh.shapeType === 'line' || sh.shapeType === 'arrow' || sh.shapeType === 'arc') {
            const p1 = rotatePoint({ x: sh.x, y: sh.y }, cx, cy);
            const p2 = rotatePoint({ x: sh.x + sh.width, y: sh.y + sh.height }, cx, cy);
            return {
              ...sh,
              x: p1.x,
              y: p1.y,
              width: p2.x - p1.x,
              height: p2.y - p1.y,
            };
          }
          const scx = sh.x + sh.width / 2;
          const scy = sh.y + sh.height / 2;
          const newCenter = rotatePoint({ x: scx, y: scy }, cx, cy);
          return {
            ...sh,
            x: newCenter.x - sh.width / 2,
            y: newCenter.y - sh.height / 2,
            rotation: (((sh.rotation || 0) + degrees) % 360 + 360) % 360,
          };
        }
        if (obj.type === 'text') {
          const t = obj as TextObject;
          const tw = t.width || 200;
          const th = t.height || 40;
          const tcx = t.x + tw / 2;
          const tcy = t.y + th / 2;
          const newCenter = rotatePoint({ x: tcx, y: tcy }, cx, cy);
          return {
            ...t,
            x: newCenter.x - tw / 2,
            y: newCenter.y - th / 2,
            rotation: (((t.rotation || 0) + degrees) % 360 + 360) % 360,
          };
        }
        if (obj.type === 'image') {
          const img = obj as ImageObject;
          const iw = img.width || 200;
          const ih = img.height || 200;
          const icx = img.x + iw / 2;
          const icy = img.y + ih / 2;
          const newCenter = rotatePoint({ x: icx, y: icy }, cx, cy);
          return {
            ...img,
            x: newCenter.x - iw / 2,
            y: newCenter.y - ih / 2,
            rotation: (((img.rotation || 0) + degrees) % 360 + 360) % 360,
          };
        }
        return { ...obj };
      };

      if (selectedObject && selectedObject.type === 'group' && selectedObject.id === objectId) {
        const grp = selectedObject as GroupObject;
        const prevGroup = JSON.parse(JSON.stringify(grp)) as GroupObject;
        const prevChildren = JSON.parse(JSON.stringify(grp.objects)) as CanvasObject[];
        const cx = grp.bbox.x + grp.bbox.width / 2;
        const cy = grp.bbox.y + grp.bbox.height / 2;

        const updatedChildren = grp.objects.map((c) => rotateSingleObj(c, cx, cy));
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const c of updatedChildren) {
          const b = (c as any).bbox || {
            x: (c as any).x || 0,
            y: (c as any).y || 0,
            width: (c as any).width || 0,
            height: (c as any).height || 0,
          };
          if (b.x < minX) minX = b.x;
          if (b.x + b.width > maxX) maxX = b.x + b.width;
          if (b.y < minY) minY = b.y;
          if (b.y + b.height > maxY) maxY = b.y + b.height;
        }
        const updatedGroup: GroupObject = {
          ...grp,
          x: minX,
          y: minY,
          width: Math.max(10, maxX - minX),
          height: Math.max(10, maxY - minY),
          bbox: {
            x: minX,
            y: minY,
            width: Math.max(10, maxX - minX),
            height: Math.max(10, maxY - minY),
          },
          objects: updatedChildren,
          rotation: (((grp.rotation || 0) + degrees) % 360 + 360) % 360,
        };

        commandSystem.execute({
          id: uuidv4(),
          description: `Rotate group ${degrees}°`,
          execute() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: updatedChildren });
            setSelectedObject(updatedGroup);
          },
          undo() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevChildren });
            setSelectedObject(prevGroup);
          },
        });
        return;
      }

      const obj = currentObjects?.find((o) => o.id === objectId);
      if (!obj) return;
      const prev = JSON.parse(JSON.stringify(obj)) as CanvasObject;
      let cx = 0, cy = 0;
      if (obj.type === 'stroke') {
        const s = obj as StrokeObject;
        cx = s.bbox.x + s.bbox.width / 2;
        cy = s.bbox.y + s.bbox.height / 2;
      } else if (obj.type === 'shape') {
        const s = obj as ShapeObject;
        cx = s.x + s.width / 2;
        cy = s.y + s.height / 2;
      } else if (obj.type === 'text') {
        const t = obj as TextObject;
        cx = t.x + (t.width || 200) / 2;
        cy = t.y + (t.height || 40) / 2;
      } else if (obj.type === 'image') {
        const img = obj as ImageObject;
        cx = img.x + (img.width || 200) / 2;
        cy = img.y + (img.height || 200) / 2;
      }

      const updated = rotateSingleObj(obj, cx, cy);

      commandSystem.execute({
        id: uuidv4(),
        description: `Rotate ${degrees}°`,
        execute() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: updated });
          setSelectedObject(updated);
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: prev });
          setSelectedObject(prev);
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem, selectedObject]
  );

  const setObjectColor = useCallback(
    (objectId: string, color: string) => {
      const pageIndex = docState.currentPageIndex;
      const currentObjects = docState.lesson.pages[pageIndex]?.objects;
      if (!currentObjects) return;

      if (selectedObject && selectedObject.id === objectId && selectedObject.type === 'group') {
        const grp = selectedObject as GroupObject;
        const prevGroup = JSON.parse(JSON.stringify(grp)) as GroupObject;
        const prevChildren = JSON.parse(JSON.stringify(grp.objects)) as CanvasObject[];
        const updatedChildren: CanvasObject[] = grp.objects.map((child) => {
          if (child.type === 'stroke') {
            return { ...child, style: { ...(child as StrokeObject).style, color } };
          }
          if (child.type === 'shape') {
            return { ...child, strokeColor: color, fillColor: color };
          }
          if (child.type === 'text') {
            return { ...child, color };
          }
          if (child.type === 'image' && (child as ImageObject).isDiagram && (child as ImageObject).diagramCode) {
            const imgChild = child as ImageObject;
            import('../services/vectorDiagramService').then(({ renderDiagramToSvg, diagramSvgToDataUrl }) => {
              renderDiagramToSvg(imgChild.diagramCode!, imgChild.diagramType as any, color)
                .then((res) => {
                  const dataUrl = diagramSvgToDataUrl(res.svg);
                  docDispatch({
                    type: 'UPDATE_OBJECT',
                    pageIndex,
                    object: { ...imgChild, dataUrl, diagramColor: color },
                  });
                })
                .catch(() => {});
            });
            return { ...imgChild, diagramColor: color };
          }
          return child;
        });
        const updatedGroup: GroupObject = { ...grp, objects: updatedChildren };
        commandSystem.execute({
          id: uuidv4(),
          description: 'Change group color',
          execute() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: updatedChildren });
            setSelectedObject(updatedGroup);
          },
          undo() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevChildren });
            setSelectedObject(prevGroup);
          },
        });
        return;
      }

      const obj = currentObjects?.find((o) => o.id === objectId);
      if (!obj) return;
      const prev = JSON.parse(JSON.stringify(obj)) as CanvasObject;
      let updated: CanvasObject;

      if (obj.type === 'stroke') {
        updated = { ...obj, style: { ...(obj as StrokeObject).style, color } };
      } else if (obj.type === 'shape') {
        updated = { ...obj, strokeColor: color, fillColor: color };
      } else if (obj.type === 'text') {
        updated = { ...obj, color };
      } else if (obj.type === 'image') {
        const img = obj as ImageObject;
        if (img.isDiagram && img.diagramCode) {
          import('../services/vectorDiagramService').then(({ renderDiagramToSvg, diagramSvgToDataUrl }) => {
            renderDiagramToSvg(img.diagramCode!, img.diagramType as any, color)
              .then((res) => {
                const dataUrl = diagramSvgToDataUrl(res.svg);
                const recolored: ImageObject = { ...img, dataUrl, diagramColor: color };
                docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: recolored });
                setSelectedObject(recolored);
              })
              .catch((err) => console.error('Failed to recolor diagram in setObjectColor:', err));
          });
        }
        updated = { ...img, diagramColor: color };
      } else {
        updated = { ...obj };
      }

      commandSystem.execute({
        id: uuidv4(),
        description: 'Change object color',
        execute() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: updated });
          setSelectedObject(updated);
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: prev });
          setSelectedObject(prev);
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem, selectedObject]
  );

  const setObjectLineWidth = useCallback(
    (objectId: string, width: number) => {
      const pageIndex = docState.currentPageIndex;
      const currentObjects = docState.lesson.pages[pageIndex]?.objects;
      if (!currentObjects) return;

      if (selectedObject && selectedObject.id === objectId && selectedObject.type === 'group') {
        const grp = selectedObject as GroupObject;
        const prevGroup = JSON.parse(JSON.stringify(grp)) as GroupObject;
        const prevChildren = JSON.parse(JSON.stringify(grp.objects)) as CanvasObject[];
        const updatedChildren: CanvasObject[] = grp.objects.map((child) => {
          if (child.type === 'stroke') {
            const str = child as StrokeObject;
            const pad = width / 2;
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const p of str.points) {
              if (p.x < minX) minX = p.x;
              if (p.x > maxX) maxX = p.x;
              if (p.y < minY) minY = p.y;
              if (p.y > maxY) maxY = p.y;
            }
            return {
              ...str,
              style: { ...str.style, width },
              bbox: {
                x: minX - pad,
                y: minY - pad,
                width: Math.max(1, maxX - minX + width),
                height: Math.max(1, maxY - minY + width),
              },
            };
          }
          if (child.type === 'shape') {
            return { ...child, strokeWidth: width };
          }
          return child;
        });

        const updatedGroup: GroupObject = { ...grp, objects: updatedChildren };
        commandSystem.execute({
          id: uuidv4(),
          description: 'Change group stroke width',
          execute() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: updatedChildren });
            setSelectedObject(updatedGroup);
          },
          undo() {
            docDispatch({ type: 'UPDATE_OBJECTS', pageIndex, objects: prevChildren });
            setSelectedObject(prevGroup);
          },
        });
        return;
      }

      const obj = currentObjects?.find((o) => o.id === objectId);
      if (!obj) return;
      const prev = JSON.parse(JSON.stringify(obj)) as CanvasObject;
      let updated: CanvasObject;

      if (obj.type === 'stroke') {
        const str = obj as StrokeObject;
        const pad = width / 2;
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const p of str.points) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const bbox = {
          x: minX - pad,
          y: minY - pad,
          width: Math.max(1, maxX - minX + width),
          height: Math.max(1, maxY - minY + width),
        };
        updated = { ...str, style: { ...str.style, width }, bbox };
      } else if (obj.type === 'shape') {
        updated = { ...obj, strokeWidth: width };
      } else {
        updated = { ...obj };
      }

      commandSystem.execute({
        id: uuidv4(),
        description: 'Change line thickness',
        execute() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: updated });
          setSelectedObject(updated);
        },
        undo() {
          docDispatch({ type: 'UPDATE_OBJECT', pageIndex, object: prev });
          setSelectedObject(prev);
        },
      });
    },
    [docState.currentPageIndex, docState.lesson.pages, commandSystem, selectedObject]
  );

  const value: AppContextValue = {
    docState,
    docDispatch,
    toolState,
    shapeStyle,
    setActiveTool,
    setPenStyle,
    setShapeStyle,
    setEraserMode,
    setEraserSize,
    setZoom,
    setPan,
    activeToolbarFlyout,
    setActiveToolbarFlyout,
    closeAllPopups,
    selectedObject,
    setSelectedObject,
    deleteSelectedObject,
    clipboardObject,
    copyObject,
    pasteObject,
    canPaste: true,
    cloneMode,
    setCloneMode,
    moveObjectLayer,
    flipObject,
    rotateObject,
    setObjectColor,
    setObjectLineWidth,
    toastMessage,
    setToastMessage,
    clearCurrentPage,
    duplicateCurrentPage,
    commandSystem,
    undo,
    redo,
    canUndo,
    canRedo,
    saveLesson,
    saveLessonAs,
    openLesson,
    newLesson,
    toolbarScale,
    setToolbarScale,
    crashRecoveryDraft,
    restoreCrashRecoveryDraft,
    discardCrashRecoveryDraft,
    reducedMotion,
    setReducedMotion,
    slideAnimationStep,
    totalSlideAnimationSteps,
    activeAnimationTransition,
    setSlideAnimationStep,
    stepAnimationForward,
    stepAnimationBackward,
    resetSlideAnimationStep,
    isPresentationMode,
    setIsPresentationMode,
    isAnimSequencePaneOpen,
    setIsAnimSequencePaneOpen,
    focusedAnimationTarget,
    previewAnimationStep,
    updateAnimationStepDuration,
    setObjectAnimations,
    reorderPageAnimationSteps,
    removePageAnimationStep,
    clearCurrentPageAnimations,
    saveCleanLessonCopy,
    hasCleanBackupSnapshot,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
