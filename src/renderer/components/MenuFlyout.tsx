/**
 * MenuFlyout — Hierarchical smartboard menu (Reference Image 5)
 * Opens upwards from the left bottom menu button.
 * Includes File, Import, Export, Print, Teaching/Presentation Mode, Settings, Help, Exit
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import type { PresentationTool } from './PresentationFloatingToolbar';
import { MenuIcon } from './MenuIcons';
import { isWebDemoMode } from '../utils/webDemoMode';
import './MenuFlyout.css';

interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseName?: string;
  releaseNotes?: string;
  releaseDate?: string;
  downloadPercent?: number;
  downloadBytesPerSecond?: number;
  downloadTransferred?: number;
  downloadTotal?: number;
  downloadUrl?: string;
  installerPath?: string;
  error?: string;
}

interface MenuFlyoutProps {
  onClose: () => void;
  onOpenSettings?: () => void;
  onOpenRecentLessons?: () => void;
  onOpenSubjectTools?: () => void;
  onOpenVectorDiagram?: () => void;
  onTogglePresentationMode?: () => void;
  onOpenAIAssistant?: () => void;
  onOpenRecordingStudio?: () => void;
  onOpenBackground?: () => void;
  onOpenLayers?: () => void;
  onOpenDocumentImport?: () => void;
  onOpenExport?: () => void;
  onActivatePresentationTool?: (tool: PresentationTool) => void;
  onToggleTimer?: () => void;
  onScreenshot?: () => void;
  onDesktop?: () => void;
  alignRight?: boolean;
  onOpenBrowser?: () => void;
}

export function MenuFlyout({
  onClose,
  onOpenSettings,
  onOpenRecentLessons,
  onOpenSubjectTools,
  onOpenVectorDiagram,
  onTogglePresentationMode,
  onOpenAIAssistant,
  onOpenRecordingStudio,
  onOpenBackground,
  onOpenLayers,
  onOpenDocumentImport,
  onOpenExport,
  onActivatePresentationTool,
  onToggleTimer,
  onScreenshot,
  onDesktop,
  alignRight = false,
  onOpenBrowser,
}: MenuFlyoutProps): React.ReactElement {
  const { newLesson, openLesson, saveLesson, saveLessonAs, pasteObject, canPaste } = useAppContext();
  const webDemo = isWebDemoMode();
  const triggerDemoUpgrade = (featureName: string, featureDescription?: string) => {
    window.dispatchEvent(
      new CustomEvent('smartboard:web-demo-upgrade', {
        detail: { featureName, featureDescription },
      })
    );
  };
  const [activeTab, setActiveTab] = useState<'file' | 'mode' | 'import' | 'export' | 'settings' | 'help' | 'update'>('file');
  const [updateState, setUpdateState] = useState<UpdateState>({
    status: 'idle',
    currentVersion: '0.2.0',
  });

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    const api = (window as any).electronAPI;
    if (api && typeof api.invoke === 'function') {
      api.invoke('updater:getState').then((res: any) => {
        if (res && res.status) {
          setUpdateState(res);
        }
      }).catch(() => {});

      if (typeof api.on === 'function') {
        unlisten = api.on('updater:status', (state: any) => {
          if (state && state.status) {
            setUpdateState(state);
          }
        });
      }
    }
    return () => {
      unlisten?.();
    };
  }, []);

  const handleCheckForUpdates = async () => {
    const api = (window as any).electronAPI;
    if (api && typeof api.invoke === 'function') {
      setUpdateState((prev) => ({ ...prev, status: 'checking', error: undefined }));
      try {
        const res = await api.invoke('updater:check');
        if (res && res.status) {
          setUpdateState(res);
        }
      } catch (err: any) {
        setUpdateState((prev) => ({
          ...prev,
          status: 'error',
          error: err.message || 'Update check failed',
        }));
      }
    } else {
      // Mock fallback for unit tests and browser environment
      setUpdateState((prev) => ({ ...prev, status: 'checking' }));
      setTimeout(() => {
        setUpdateState((prev) => ({
          ...prev,
          status: 'not-available',
          currentVersion: '0.2.0',
          latestVersion: '0.2.0',
        }));
      }, 500);
    }
  };

  const handleDownloadUpdate = async () => {
    const api = (window as any).electronAPI;
    if (api && typeof api.invoke === 'function') {
      try {
        const res = await api.invoke('updater:download');
        if (res && res.status) {
          setUpdateState(res);
        }
      } catch (err: any) {
        setUpdateState((prev) => ({
          ...prev,
          status: 'error',
          error: err.message || 'Download failed',
        }));
      }
    }
  };

  const handleInstallUpdate = async () => {
    const api = (window as any).electronAPI;
    if (api && typeof api.invoke === 'function') {
      await api.invoke('updater:install');
    }
  };

  const menuRef = useRef<HTMLDivElement>(null);

  // Close Start Menu when clicking outside on the canvas/window
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement;
        if (target && target.closest?.('.menu-disc-btn')) return;
        onClose();
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [onClose]);

  const handleAction = (action: () => void) => {
    action();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className={`smartboard-menu-flyout ${alignRight ? 'align-right' : ''}`}
      role="menu"
      aria-label="Windows 10 Start Menu"
    >
      <div className="win10-start-header">
        <div className="win10-start-brand">
          <span className="win10-start-burger">
            <MenuIcon name="burger" size={16} />
          </span>
          <span className="win10-start-title">START</span>
        </div>
        <span className="win10-start-appname">SmartNote AI</span>
      </div>
      <div className="menu-flyout-content">
        {/* Left Column: Main Category Buttons */}
        <div className="menu-left-column">
          <button
            className={`menu-category-btn ${activeTab === 'file' ? 'active' : ''}`}
            onClick={() => setActiveTab('file')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="file" size={18} /></span>
              <span className="menu-btn-text">File</span>
            </div>
            <span className="menu-arrow"><MenuIcon name="chevron" size={12} /></span>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'mode' ? 'active' : ''}`}
            onClick={() => setActiveTab('mode')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="teaching" size={18} /></span>
              <span className="menu-btn-text">Teaching</span>
            </div>
            <span className="menu-arrow"><MenuIcon name="chevron" size={12} /></span>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'import' ? 'active' : ''}`}
            onClick={() => setActiveTab('import')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="import" size={18} /></span>
              <span className="menu-btn-text">Import</span>
            </div>
            <span className="menu-arrow"><MenuIcon name="chevron" size={12} /></span>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="export" size={18} /></span>
              <span className="menu-btn-text">Export</span>
            </div>
            <span className="menu-arrow"><MenuIcon name="chevron" size={12} /></span>
          </button>

          <button
            className="menu-category-btn"
            onClick={() => {
              if (webDemo) {
                triggerDemoUpgrade(
                  'Print & Classroom Handouts',
                  'Print formatted lessons directly or export multi-slide PDFs in the SmartNoteAI Windows desktop app.'
                );
                onClose();
                return;
              }
              window.print();
              onClose();
            }}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="print" size={18} /></span>
              <span className="menu-btn-text">Print</span>
            </div>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="settings" size={18} /></span>
              <span className="menu-btn-text">Settings</span>
            </div>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'help' ? 'active' : ''}`}
            onClick={() => setActiveTab('help')}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="help" size={18} /></span>
              <span className="menu-btn-text">Help</span>
            </div>
          </button>

          <button
            className={`menu-category-btn ${activeTab === 'update' ? 'active' : ''}`}
            onClick={() => {
              if (webDemo) {
                triggerDemoUpgrade('Auto-Updates & Windows App', 'Automatic GitHub release updates are built into the SmartNoteAI Windows Desktop app.');
                onClose();
                return;
              }
              setActiveTab('update');
              if (updateState.status === 'idle') {
                handleCheckForUpdates();
              }
            }}
          >
            <div className="menu-btn-content">
              <span
                className="menu-btn-icon"
                style={{
                  display: 'inline-flex',
                  animation: updateState.status === 'checking' ? 'spin 1.2s linear infinite' : 'none',
                }}
              >
                <MenuIcon name="updates" size={18} />
              </span>
              <span className="menu-btn-text">Updates</span>
            </div>
            {updateState.status === 'available' && (
              <span className="badge-new" style={{ position: 'static' }}>NEW</span>
            )}
            <span className="menu-arrow"><MenuIcon name="chevron" size={12} /></span>
          </button>

          <button
            className="menu-category-btn exit-btn"
            onClick={() => {
              if (window.confirm('Save and exit SmartNoteAI?')) {
                window.close();
              }
            }}
          >
            <div className="menu-btn-content">
              <span className="menu-btn-icon"><MenuIcon name="power" size={18} /></span>
              <span className="menu-btn-text">Exit</span>
            </div>
          </button>
        </div>

        {/* Right Column: Submenu Options */}
        <div className="menu-right-column">
          {activeTab === 'file' && (
            <div className="submenu-grid">
              <button className="submenu-tile-btn" onClick={() => handleAction(newLesson)}>
                <div className="submenu-icon-box tone-sky"><MenuIcon name="newLesson" size={22} /></div>
                <span className="submenu-label">New Lesson</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() =>
                  handleAction(() =>
                    webDemo
                      ? triggerDemoUpgrade('Open Local Lesson (.sbl)', 'Open, edit, and save native .sbl files on disk in the Windows Desktop app.')
                      : openLesson()
                  )
                }
              >
                <div className="submenu-icon-box tone-amber"><MenuIcon name="openFolder" size={22} /></div>
                <span className="submenu-label">Open...</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() =>
                  handleAction(() =>
                    webDemo
                      ? triggerDemoUpgrade('Save Lesson (.sbl)', 'Save native multi-page lessons locally in the Windows Desktop app.')
                      : saveLesson()
                  )
                }
              >
                <div className="submenu-icon-box tone-indigo"><MenuIcon name="save" size={22} /></div>
                <span className="submenu-label">Save</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() =>
                  handleAction(() =>
                    webDemo
                      ? triggerDemoUpgrade('Save Lesson As (.sbl)', 'Save native multi-page lessons locally in the Windows Desktop app.')
                      : saveLessonAs()
                  )
                }
              >
                <div className="submenu-icon-box tone-cyan"><MenuIcon name="saveAs" size={22} /></div>
                <span className="submenu-label">Save As...</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenRecentLessons?.())}
              >
                <div className="submenu-icon-box tone-teal"><MenuIcon name="recent" size={22} /></div>
                <span className="submenu-label">Recent</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenBackground?.())}
              >
                <div className="submenu-icon-box tone-pink"><MenuIcon name="background" size={22} /></div>
                <span className="submenu-label">Background</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenLayers?.())}
              >
                <div className="submenu-icon-box tone-purple"><MenuIcon name="layers" size={22} /></div>
                <span className="submenu-label">Layers</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(pasteObject)}
                disabled={!canPaste}
                title="Paste copied element to this page (Ctrl+V)"
                style={{ opacity: canPaste ? 1 : 0.45 }}
              >
                <div className="submenu-icon-box tone-emerald"><MenuIcon name="paste" size={22} /></div>
                <span className="submenu-label">Paste</span>
              </button>
            </div>
          )}

          {activeTab === 'mode' && (
            <div className="submenu-grid">
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenBrowser?.())}
                title="Educational Web Browser (Google, Images & Wikipedia) — Ctrl+Shift+B"
              >
                <div className="submenu-icon-box tone-sky"><MenuIcon name="browser" size={22} /></div>
                <span className="submenu-label">Web Browser</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenSubjectTools?.())}
                title="Subject Teaching Platform (Math, Physics, Chemistry, CS, Digital Logic)"
              >
                <div className="submenu-icon-box tone-indigo"><MenuIcon name="platform" size={22} /></div>
                <span className="submenu-label">Teaching Platform</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenVectorDiagram?.())}
                title="Code-to-Vector Diagram Studio (Mermaid, Function Graphs, Geometry, Circuits, Timing, TikZ)"
              >
                <div className="submenu-icon-box tone-purple"><MenuIcon name="vectorDiagrams" size={22} /></div>
                <span className="submenu-label">Vector Diagrams</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onTogglePresentationMode?.())}
                title="Full Screen Teaching Mode (F11)"
              >
                <div className="submenu-icon-box tone-cyan"><MenuIcon name="fullscreen" size={22} /></div>
                <span className="submenu-label">Full Screen</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onActivatePresentationTool?.('spotlight'))}
                title="Spotlight focus tool"
              >
                <div className="submenu-icon-box tone-amber"><MenuIcon name="spotlight" size={22} /></div>
                <span className="submenu-label">Spotlight</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onActivatePresentationTool?.('veil'))}
                title="Screen veil cover & progressive reveal"
              >
                <div className="submenu-icon-box tone-slate"><MenuIcon name="veil" size={22} /></div>
                <span className="submenu-label">Screen Veil</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onActivatePresentationTool?.('magnifier'))}
                title="Magnifier lens"
              >
                <div className="submenu-icon-box tone-cyan"><MenuIcon name="magnifier" size={22} /></div>
                <span className="submenu-label">Magnifier</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onActivatePresentationTool?.('annotation'))}
                title="Desktop annotation overlay"
              >
                <div className="submenu-icon-box tone-orange"><MenuIcon name="annotate" size={22} /></div>
                <span className="submenu-label">Annotate</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onToggleTimer?.())}
                title="Floating timer and stopwatch"
              >
                <div className="submenu-icon-box tone-rose"><MenuIcon name="timer" size={22} /></div>
                <span className="submenu-label">Timer</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onScreenshot?.())}
                title="Screenshot capture & board insert"
              >
                <div className="submenu-icon-box tone-purple"><MenuIcon name="screenshot" size={22} /></div>
                <span className="submenu-label">Screenshot</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onDesktop?.())}
                title="Show Windows desktop (minimize board)"
              >
                <div className="submenu-icon-box tone-sky"><MenuIcon name="desktop" size={22} /></div>
                <span className="submenu-label">Desktop</span>
              </button>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="submenu-grid">
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenDocumentImport?.())}
              >
                <div className="submenu-icon-box tone-rose"><MenuIcon name="importPdf" size={22} /></div>
                <span className="submenu-label">Import PDF</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenDocumentImport?.())}
              >
                <div className="submenu-icon-box tone-orange"><MenuIcon name="importPpt" size={22} /></div>
                <span className="submenu-label">PowerPoint</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenDocumentImport?.())}
              >
                <div className="submenu-icon-box tone-emerald"><MenuIcon name="importImage" size={22} /></div>
                <span className="submenu-label">Image / GIF</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenDocumentImport?.())}
              >
                <div className="submenu-icon-box tone-purple"><MenuIcon name="importVideo" size={22} /></div>
                <span className="submenu-label">Insert Video</span>
              </button>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="submenu-grid">
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenExport?.())}
              >
                <div className="submenu-icon-box tone-emerald"><MenuIcon name="exportPdf" size={22} /></div>
                <span className="submenu-label">Export PDF</span>
              </button>
              <button
                className="submenu-tile-btn"
                onClick={() => handleAction(() => onOpenExport?.())}
              >
                <div className="submenu-icon-box tone-cyan"><MenuIcon name="exportImage" size={22} /></div>
                <span className="submenu-label">Export Image</span>
              </button>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="preferences-panel">
              <div className="preferences-heading">Preferences</div>
              <p className="preferences-desc">
                SmartNoteAI v{updateState.currentVersion}<br />
                Bottom docked classroom interface.<br />
                Hardware acceleration: 120 FPS capable.<br />
                Latency optimized.
              </p>
              <button
                className="preferences-btn primary"
                onClick={() => handleAction(() => onOpenSettings?.())}
              >
                <MenuIcon name="settings" size={16} /> <span>Open Full Settings & Plugins</span>
              </button>
              <button
                className="preferences-btn secondary"
                onClick={() => {
                  setActiveTab('update');
                  handleCheckForUpdates();
                }}
              >
                <MenuIcon name="updates" size={16} /> <span>Check for Updates...</span>
              </button>
            </div>
          )}

          {activeTab === 'help' && (
            <div className="menu-help-panel">
              <div className="menu-help-title">Keyboard Shortcuts</div>
              <ul className="menu-help-list">
                <li><kbd>P</kbd><span>Pen Tool</span></li>
                <li><kbd>E</kbd><span>Eraser Tool</span></li>
                <li><kbd>H</kbd><span>Shapes</span></li>
                <li><kbd>T</kbd><span>Text Tool</span></li>
                <li><kbd>S</kbd><span>Select & Move</span></li>
                <li><kbd>Ctrl+Z</kbd><span>Undo</span></li>
                <li><kbd>Ctrl+Shift+Z</kbd><span>Redo</span></li>
                <li><kbd>Ctrl+S</kbd><span>Save</span></li>
                <li><kbd>F11</kbd><span>Full Screen Teaching</span></li>
                <li><kbd>Esc</kbd><span>Close overlays / Fullscreen</span></li>
              </ul>
            </div>
          )}

          {activeTab === 'update' && (
            <div className="updater-container">
              <div className="updater-header">
                <span className="updater-title">Software Updates</span>
                <span className="updater-ver-tag">Current: v{updateState.currentVersion}</span>
              </div>

              {/* Status: Checking */}
              {updateState.status === 'checking' && (
                <div className="updater-card" style={{ textAlign: 'center', padding: '16px 10px' }}>
                  <div style={{ animation: 'spin 1.2s linear infinite', display: 'inline-flex', justifyContent: 'center' }}>
                    <MenuIcon name="updates" size={26} />
                  </div>
                  <div style={{ fontWeight: 600, color: '#f8fafc', marginTop: 8 }}>
                    Checking for updates...
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    Connecting to GitHub repository
                  </div>
                </div>
              )}

              {/* Status: Idle */}
              {updateState.status === 'idle' && (
                <div className="updater-card">
                  <div className="updater-state-row">
                    <MenuIcon name="sparkIdea" size={20} />
                    <div>
                      <div style={{ fontWeight: 600 }}>Stay up to date</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        Check for new features, bug fixes, and security improvements.
                      </div>
                    </div>
                  </div>
                  <button className="updater-btn action" onClick={handleCheckForUpdates}>
                    <MenuIcon name="updates" size={15} /> <span>Check for Updates Now</span>
                  </button>
                </div>
              )}

              {/* Status: Up to date (not-available) */}
              {updateState.status === 'not-available' && (
                <div className="updater-card">
                  <div className="updater-state-row">
                    <MenuIcon name="checkSuccess" size={22} />
                    <div>
                      <div style={{ fontWeight: 600, color: '#4ade80' }}>You are on the latest version!</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        SmartNoteAI v{updateState.currentVersion} is currently the newest available release.
                      </div>
                    </div>
                  </div>
                  <button className="updater-btn secondary" onClick={handleCheckForUpdates}>
                    <MenuIcon name="updates" size={15} /> <span>Check Again</span>
                  </button>
                </div>
              )}

              {/* Status: Update Available */}
              {updateState.status === 'available' && (
                <div className="updater-card">
                  <div className="updater-state-row">
                    <MenuIcon name="rocketUpdate" size={22} />
                    <div>
                      <div style={{ fontWeight: 700, color: '#38bdf8', fontSize: 13 }}>
                        New Version: v{updateState.latestVersion}
                      </div>
                      {updateState.releaseName && (
                        <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>
                          {updateState.releaseName}
                        </div>
                      )}
                    </div>
                  </div>

                  {updateState.releaseNotes && (
                    <>
                      <div style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>
                        Release Highlights:
                      </div>
                      <div className="updater-notes-box">
                        {updateState.releaseNotes}
                      </div>
                    </>
                  )}

                  <button className="updater-btn primary" onClick={handleDownloadUpdate}>
                    <MenuIcon name="downloadUpdate" size={15} /> <span>Download & Install Update</span>
                  </button>
                </div>
              )}

              {/* Status: Downloading */}
              {updateState.status === 'downloading' && (
                <div className="updater-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: '#38bdf8' }}>
                      Downloading v{updateState.latestVersion}...
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 13, color: '#f8fafc' }}>
                      {Math.round(updateState.downloadPercent || 0)}%
                    </span>
                  </div>

                  <div className="updater-progress-track">
                    <div
                      className="updater-progress-bar"
                      style={{ width: `${Math.min(100, Math.max(0, updateState.downloadPercent || 0))}%` }}
                    />
                  </div>

                  <div className="updater-progress-stats">
                    <span>
                      {updateState.downloadTransferred
                        ? `${(updateState.downloadTransferred / (1024 * 1024)).toFixed(1)} MB`
                        : '0 MB'}
                      {updateState.downloadTotal
                        ? ` / ${(updateState.downloadTotal / (1024 * 1024)).toFixed(1)} MB`
                        : ''}
                    </span>
                    <span>
                      {updateState.downloadBytesPerSecond
                        ? `${(updateState.downloadBytesPerSecond / (1024 * 1024)).toFixed(2)} MB/s`
                        : 'Downloading...'}
                    </span>
                  </div>
                </div>
              )}

              {/* Status: Downloaded */}
              {updateState.status === 'downloaded' && (
                <div className="updater-card" style={{ borderColor: '#2ea44f' }}>
                  <div className="updater-state-row">
                    <MenuIcon name="partyReady" size={22} />
                    <div>
                      <div style={{ fontWeight: 700, color: '#4ade80', fontSize: 13 }}>
                        Update Ready to Install!
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        The update has been downloaded and verified. Restart to apply.
                      </div>
                    </div>
                  </div>
                  <button className="updater-btn primary" onClick={handleInstallUpdate}>
                    <MenuIcon name="updates" size={15} /> <span>Restart & Install Now</span>
                  </button>
                </div>
              )}

              {/* Status: Error */}
              {updateState.status === 'error' && (
                <div className="updater-card">
                  <div className="updater-error-box">
                    <div style={{ fontWeight: 600, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MenuIcon name="warning" size={15} />
                      <span>Update Check Failed</span>
                    </div>
                    <div>{updateState.error || 'Unable to connect to GitHub releases.'}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button className="updater-btn secondary" style={{ flex: 1 }} onClick={handleCheckForUpdates}>
                      Retry
                    </button>
                    <button
                      className="updater-btn secondary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const api = (window as any).electronAPI;
                        if (api && typeof api.openExternal === 'function') {
                          api.openExternal('https://github.com/sgr-m/SmartNoteAI/releases');
                        } else {
                          window.open('https://github.com/sgr-m/SmartNoteAI/releases', '_blank');
                        }
                      }}
                    >
                      Web Releases
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom callout pointer arrow */}
      <div className="menu-flyout-pointer" />
    </div>
  );
}
