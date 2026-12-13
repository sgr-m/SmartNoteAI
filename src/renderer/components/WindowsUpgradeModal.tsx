import React, { useEffect, useState } from 'react';
import {
  downloadLatestWindowsSetup,
  fetchLatestWindowsInstaller,
  formatInstallerSize,
  LatestInstallerInfo,
  LATEST_RELEASE_PAGE_URL,
} from '../../shared/githubReleaseDownload';
import './WindowsUpgradeModal.css';

interface WindowsUpgradeModalProps {
  featureName?: string;
  featureDescription?: string;
  onClose: () => void;
}

export function WindowsUpgradeModal({
  featureName = 'Full Desktop Features',
  featureDescription,
  onClose,
}: WindowsUpgradeModalProps): React.ReactElement {
  const [installer, setInstaller] = useState<LatestInstallerInfo | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchLatestWindowsInstaller().then((info) => {
      if (mounted) setInstaller(info);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const info = await downloadLatestWindowsSetup();
      setInstaller(info);
      setDownloadStarted(true);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="win-upgrade-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-upgrade-title"
    >
      <div className="win-upgrade-modal" onClick={(e) => e.stopPropagation()}>
        <div className="win-upgrade-glow-bar" aria-hidden="true" />

        <button
          type="button"
          className="win-upgrade-close"
          onClick={onClose}
          aria-label="Close popup"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="win-upgrade-badge">
          <span className="win-upgrade-spark">✦</span>
          <span>{featureName} • Windows Desktop Edition</span>
        </div>

        <h2 id="win-upgrade-title" className="win-upgrade-title">
          Download SmartNoteAI for Windows
        </h2>

        <p className="win-upgrade-subtitle">
          {featureDescription ||
            `${featureName} is powered by native hardware acceleration and full AI integrations in the Windows Desktop app so your browser stays fast and responsive.`}
        </p>

        <div className="win-upgrade-features">
          <div className="win-upgrade-feat-card">
            <div className="win-feat-icon sky">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 14a2 2 0 01-2 2H8l-4 4V5a2 2 0 012-2h12a2 2 0 012 2v9z" />
              </svg>
            </div>
            <div>
              <div className="win-feat-title">AI Chatbox &amp; 1-Click Enhance</div>
              <div className="win-feat-sub">Gemini, OpenAI &amp; local Ollama with drag-to-board cards</div>
            </div>
          </div>

          <div className="win-upgrade-feat-card">
            <div className="win-feat-icon purple">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3.5L2.5 8.5 12 13.5l9.5-5L12 3.5z" />
                <path d="M6.5 11v4.6c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V11" />
              </svg>
            </div>
            <div>
              <div className="win-feat-title">Subject Labs &amp; Geo Maps</div>
              <div className="win-feat-sub">3D Globe, Survey of India maps, circuits &amp; physics sims</div>
            </div>
          </div>

          <div className="win-upgrade-feat-card">
            <div className="win-feat-icon emerald">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div>
              <div className="win-feat-title">120 FPS Stylus &amp; Ink Engine</div>
              <div className="win-feat-sub">Zero-lag pen tablets, PDF/PPTX import &amp; 4K export</div>
            </div>
          </div>

          <div className="win-upgrade-feat-card">
            <div className="win-feat-icon amber">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4.5" width="18" height="12" rx="2" />
                <path d="M8.5 20h7M12 16.5V20" />
              </svg>
            </div>
            <div>
              <div className="win-feat-title">Desktop Overlay &amp; Offline</div>
              <div className="win-feat-sub">Annotate over any Windows app + auto-updates</div>
            </div>
          </div>
        </div>

        <div className="win-upgrade-actions">
          <button
            type="button"
            className="win-upgrade-download-btn"
            onClick={handleDownload}
            disabled={isDownloading}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
              <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.401H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.951-1.751" />
            </svg>
            <span>
              {downloadStarted
                ? 'Downloading Latest Setup...'
                : isDownloading
                ? 'Preparing Download...'
                : `Download for Windows (${installer?.versionTag || 'Latest'})`}
            </span>
          </button>

          <button type="button" className="win-upgrade-continue-btn" onClick={onClose}>
            Continue Browser Demo
          </button>
        </div>

        <div className="win-upgrade-meta">
          <span>
            {installer
              ? `${installer.fileName} (${formatInstallerSize(installer.sizeBytes)}) • Windows 10/11 64-bit`
              : 'Windows 10 & 11 (64-bit) • Free & Open Source (GPLv3)'}
          </span>
          <a
            href={installer?.releaseUrl || LATEST_RELEASE_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            View Release on GitHub ↗
          </a>
        </div>
      </div>
    </div>
  );
}
