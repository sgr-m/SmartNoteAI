/**
 * SlidingDockToolbar — Secondary sliding dock toolbar for interactive classroom tools
 * Holds: Spotlight, Vector Diagram Studio, Web Browser, Desktop Annotation,
 * Classroom Timer, Screen Capture, and Classroom Activities.
 * Can be docked at Top (default), Left, or Right of the board with smooth sliding collapse/expand.
 */

import React, { useState, useEffect, useCallback } from 'react';
import type { PresentationTool } from './PresentationFloatingToolbar';
import './SlidingDockToolbar.css';

export type DockPosition = 'top' | 'left' | 'right';

export interface SlidingDockToolbarProps {
  onActivatePresentationTool: (tool: PresentationTool) => void;
  activePresentationTool?: PresentationTool | null;
  onOpenVectorDiagram: () => void;
  onToggleBrowser: () => void;
  isBrowserOpen?: boolean;
  onToggleTimer: () => void;
  isTimerOpen?: boolean;
  onScreenshot: () => void;
  onOpenActivities: () => void;
}

export function SlidingDockToolbar({
  onActivatePresentationTool,
  activePresentationTool,
  onOpenVectorDiagram,
  onToggleBrowser,
  isBrowserOpen = false,
  onToggleTimer,
  isTimerOpen = false,
  onScreenshot,
  onOpenActivities,
}: SlidingDockToolbarProps): React.ReactElement {
  // Persisted dock position: 'top' | 'left' | 'right'
  const [dockPosition, setDockPosition] = useState<DockPosition>(() => {
    try {
      const saved = localStorage.getItem('smartboard_sliding_dock_position');
      if (saved === 'top' || saved === 'left' || saved === 'right') {
        return saved;
      }
    } catch {}
    return 'top';
  });

  // Persisted open / closed state (defaults to closed so whiteboard remains clear)
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('smartboard_sliding_dock_open');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleOpen = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smartboard_sliding_dock_open', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleChangePosition = useCallback((newPos: DockPosition) => {
    setDockPosition(newPos);
    try {
      localStorage.setItem('smartboard_sliding_dock_position', newPos);
    } catch {}
  }, []);

  const cyclePosition = useCallback(() => {
    setDockPosition((prev) => {
      let next: DockPosition = 'top';
      if (prev === 'top') next = 'left';
      else if (prev === 'left') next = 'right';
      else next = 'top';

      try {
        localStorage.setItem('smartboard_sliding_dock_position', next);
      } catch {}
      return next;
    });
  }, []);

  // Determine toggle button arrow vector icon according to user specification:
  // Sleek, translucent handle with proper vector SVG arrow chevrons for top/left/right docking
  const renderToggleIcon = () => {
    if (dockPosition === 'top') {
      return (
        <svg
          className="dock-toggle-arrow-svg"
          width="16"
          height="9"
          viewBox="0 0 16 9"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {isOpen ? (
            <path
              d="M2 7.5L8 1.5L14 7.5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M2 1.5L8 7.5L14 1.5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      );
    }
    if (dockPosition === 'left') {
      return (
        <svg
          className="dock-toggle-arrow-svg"
          width="9"
          height="16"
          viewBox="0 0 9 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {isOpen ? (
            <path
              d="M7.5 2L1.5 8L7.5 14"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M1.5 2L7.5 8L1.5 14"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      );
    }
    // right position
    return (
      <svg
        className="dock-toggle-arrow-svg"
        width="9"
        height="16"
        viewBox="0 0 9 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {isOpen ? (
          <path
            d="M1.5 2L7.5 8L1.5 14"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M7.5 2L1.5 8L7.5 14"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  };

  const getToggleTooltip = () => {
    if (dockPosition === 'top') {
      return isOpen ? 'Hide Dock (Slide Up)' : 'Open Tools Dock (Slide Down)';
    }
    if (dockPosition === 'left') {
      return isOpen ? 'Hide Dock (Slide Left)' : 'Open Tools Dock (Slide Right)';
    }
    return isOpen ? 'Hide Dock (Slide Right)' : 'Open Tools Dock (Slide Left)';
  };

  return (
    <div
      className={`sliding-dock-container dock-pos-${dockPosition} ${isOpen ? 'is-open' : 'is-collapsed'}`}
      role="region"
      aria-label="Sliding Classroom Tools Dock"
    >
      {/* Dock Content Panel */}
      <div className="sliding-dock-bar">
        {/* Tool 1: Spotlight */}
        <button
          type="button"
          className={`sliding-dock-btn ${activePresentationTool === 'spotlight' ? 'active' : ''}`}
          onClick={() => onActivatePresentationTool('spotlight')}
          title="Spotlight: Focus audience attention on a specific area"
          aria-label="Spotlight"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" fill="rgba(251, 191, 36, 0.14)" />
              <circle cx="12" cy="12" r="3.5" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
            </svg>
          </span>
          <span className="dock-btn-label">Spotlight</span>
        </button>

        {/* Tool 2: Insert Vector Diagram */}
        <button
          type="button"
          className="sliding-dock-btn"
          onClick={onOpenVectorDiagram}
          title="Insert Vector Diagram (Mermaid, Function Graphs, 2D Geometry, Logic Circuits, Timing, TikZ)"
          aria-label="Insert Vector Diagram"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 19L19 3v16H3z" fill="rgba(168, 85, 247, 0.16)" />
              <path d="M9.5 16H16V9.5" />
            </svg>
          </span>
          <span className="dock-btn-label">Diagrams</span>
        </button>

        {/* Tool 3: Web Browser */}
        <button
          type="button"
          className={`sliding-dock-btn ${isBrowserOpen ? 'active' : ''}`}
          onClick={onToggleBrowser}
          title="Educational Web Browser (Google, Images & Wikipedia) — Search web & paste to board (Ctrl+Shift+B)"
          aria-label="Web Browser"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" fill="rgba(56, 189, 248, 0.14)" />
              <ellipse cx="12" cy="12" rx="4" ry="9" />
              <path d="M3.5 9h17M3.5 15h17" />
            </svg>
          </span>
          <span className="dock-btn-label">Browser</span>
        </button>

        {/* Tool 4: Desktop Annotation */}
        <button
          type="button"
          className={`sliding-dock-btn ${activePresentationTool === 'annotation' ? 'active' : ''}`}
          onClick={() => onActivatePresentationTool('annotation')}
          title="Desktop Annotation: Draw directly over any open application"
          aria-label="Desktop Annotation"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" fill="rgba(249, 115, 22, 0.16)" />
            </svg>
          </span>
          <span className="dock-btn-label">Annotate</span>
        </button>

        {/* Tool 5: Classroom Timer */}
        <button
          type="button"
          className={`sliding-dock-btn ${isTimerOpen ? 'active' : ''}`}
          onClick={onToggleTimer}
          title="Classroom Timer & Stopwatch"
          aria-label="Classroom Timer"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" fill="rgba(244, 63, 94, 0.14)" />
              <path d="M12 9v4l2.8 1.8M9 2h6M12 2v3" />
            </svg>
          </span>
          <span className="dock-btn-label">Timer</span>
        </button>

        {/* Tool 6: Screen Capture */}
        <button
          type="button"
          className="sliding-dock-btn"
          onClick={onScreenshot}
          title="Screen Capture: Snip region or window and insert onto board"
          aria-label="Screen Capture"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="6" width="18" height="13" rx="2.2" fill="rgba(34, 211, 238, 0.14)" />
              <path d="M8.5 6L10 4h4l1.5 2" />
              <circle cx="12" cy="12.5" r="3" />
            </svg>
          </span>
          <span className="dock-btn-label">Capture</span>
        </button>

        {/* Tool 7: Classroom Activities */}
        <button
          type="button"
          className="sliding-dock-btn"
          onClick={onOpenActivities}
          title="Classroom Activities: Student Picker, Timer, Dice & Interactive Games"
          aria-label="Classroom Activities"
        >
          <span className="dock-btn-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="4" width="16" height="16" rx="3" fill="rgba(52, 211, 153, 0.14)" />
              <circle cx="9" cy="9" r="1.2" fill="#34d399" stroke="none" />
              <circle cx="15" cy="9" r="1.2" fill="#34d399" stroke="none" />
              <circle cx="12" cy="12" r="1.2" fill="#34d399" stroke="none" />
              <circle cx="9" cy="15" r="1.2" fill="#34d399" stroke="none" />
              <circle cx="15" cy="15" r="1.2" fill="#34d399" stroke="none" />
            </svg>
          </span>
          <span className="dock-btn-label">Activities</span>
        </button>

        <div className="sliding-dock-divider" />

        {/* Position Switcher (Top / Left / Right) */}
        <button
          type="button"
          className="sliding-dock-btn pos-switcher-btn"
          onClick={cyclePosition}
          title={`Dock Position: ${dockPosition.toUpperCase()} (Click to move to ${
            dockPosition === 'top' ? 'Left' : dockPosition === 'left' ? 'Right' : 'Top'
          })`}
          aria-label="Switch Dock Position"
        >
          <span className="dock-btn-icon">
            {dockPosition === 'top' ? '⤹' : dockPosition === 'left' ? '⤸' : '⤹'}
          </span>
          <span className="dock-btn-label">
            {dockPosition === 'top' ? 'To Left' : dockPosition === 'left' ? 'To Right' : 'To Top'}
          </span>
        </button>
      </div>

      {/* Slide Handle / Toggle Arrow Button */}
      <button
        type="button"
        className="sliding-dock-toggle-handle"
        onClick={handleToggleOpen}
        title={getToggleTooltip()}
        aria-label={getToggleTooltip()}
      >
        <span className="toggle-handle-arrow">{renderToggleIcon()}</span>
      </button>
    </div>
  );
}
