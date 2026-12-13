/**
 * TitleBar — custom window chrome with drag area, title, and window controls
 */

import React, { useState, useEffect } from 'react';
import { isWebDemoMode } from '../utils/webDemoMode';
import './TitleBar.css';

interface TitleBarProps {
  title: string;
  isDirty: boolean;
  onRefreshTitle?: () => void;
  isRefreshingTitle?: boolean;
  onOpenDownloadModal?: () => void;
}

export function TitleBar({
  title,
  isDirty,
  onRefreshTitle,
  isRefreshingTitle,
  onOpenDownloadModal,
}: TitleBarProps): React.ReactElement {
  const [isMaximized, setIsMaximized] = useState(false);
  const webDemo = isWebDemoMode();

  useEffect(() => {
    if (!window.electronAPI) return;
    window.electronAPI.invoke('window:isMaximized').then((v) => setIsMaximized(v as boolean));
  }, []);

  const minimize = () => window.electronAPI?.invoke('window:minimize');
  const toggleMaximize = () => {
    window.electronAPI?.invoke('window:maximize').then(() => {
      window.electronAPI.invoke('window:isMaximized').then((v) => setIsMaximized(v as boolean));
    });
  };
  const close = () => window.electronAPI?.invoke('window:close');

  return (
    <div className="titlebar">
      <div className="titlebar-drag-region">
        <div className="titlebar-logo">
          <img src="./assets/icons/icon.png" alt="SmartNoteAI" className="titlebar-logo-img" />
          <span className="titlebar-app-name">SmartNoteAI</span>
        </div>
        <div
          className={`titlebar-doc-title ${onRefreshTitle ? 'clickable' : ''}`}
          onClick={onRefreshTitle}
          title={onRefreshTitle ? 'Click to AI auto-name presentation from slides' : undefined}
          role={onRefreshTitle ? 'button' : undefined}
          tabIndex={onRefreshTitle ? 0 : undefined}
          onKeyDown={(e) => {
            if (onRefreshTitle && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onRefreshTitle();
            }
          }}
        >
          <span className="titlebar-title-text">{title}</span>
          {onRefreshTitle && (
            <span
              className={`titlebar-refresh-icon ${isRefreshingTitle ? 'spinning' : ''}`}
              title="Refresh / auto-generate title from slides"
            >
              ✦
            </span>
          )}
          {isDirty && <span className="titlebar-dirty-dot" title="Unsaved changes" />}
        </div>
      </div>
      {webDemo ? (
        <div
          className="titlebar-demo-actions"
          style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 12, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#7dd3fc',
              background: 'rgba(56, 189, 248, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: 999,
              padding: '3px 10px',
            }}
          >
            Online Web Edition
          </span>
          <button
            type="button"
            onClick={() => onOpenDownloadModal?.()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              border: 'none',
              background: 'linear-gradient(135deg, #0284c7, #6366f1)',
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(59, 130, 246, 0.4)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.401H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.951-1.751" />
            </svg>
            <span>Download Windows App</span>
          </button>
          <a
            href="../"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              fontWeight: 600,
              color: '#cbd5e1',
              textDecoration: 'none',
              padding: '4px 9px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(255,255,255,0.05)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Back to Site</span>
          </a>
        </div>
      ) : (
        <div className="titlebar-controls">
          <button className="win-ctrl win-ctrl-min" onClick={minimize} title="Minimize">
            <svg width="10" height="1" viewBox="0 0 10 1"><rect width="10" height="1" fill="currentColor"/></svg>
          </button>
          <button className="win-ctrl win-ctrl-max" onClick={toggleMaximize} title={isMaximized ? 'Restore' : 'Maximize'}>
            {isMaximized ? (
              <svg width="10" height="10" viewBox="0 0 10 10">
                <rect x="2" y="0" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1"/>
                <rect x="0" y="2" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1"/>
              </svg>
            ) : (
              <svg width="10" height="10" viewBox="0 0 10 10">
                <rect x="0" y="0" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1"/>
              </svg>
            )}
          </button>
          <button className="win-ctrl win-ctrl-close" onClick={close} title="Close">
            <svg width="10" height="10" viewBox="0 0 10 10">
              <line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2"/>
              <line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" strokeWidth="1.2"/>
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
