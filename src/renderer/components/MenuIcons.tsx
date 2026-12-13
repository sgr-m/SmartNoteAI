/**
 * MenuIcons.tsx — Modern Duotone Vector SVG Icons for Start Menu (MenuFlyout)
 * Replaces legacy OS emoji glyphs with crisp, resolution-independent vector graphics.
 */
import React from 'react';

export type StartMenuIconName =
  | 'burger'
  | 'chevron'
  | 'file'
  | 'teaching'
  | 'import'
  | 'export'
  | 'print'
  | 'settings'
  | 'help'
  | 'updates'
  | 'power'
  | 'newLesson'
  | 'openFolder'
  | 'save'
  | 'saveAs'
  | 'recent'
  | 'background'
  | 'layers'
  | 'paste'
  | 'browser'
  | 'platform'
  | 'vectorDiagrams'
  | 'fullscreen'
  | 'spotlight'
  | 'veil'
  | 'magnifier'
  | 'annotate'
  | 'timer'
  | 'screenshot'
  | 'desktop'
  | 'importPdf'
  | 'importPpt'
  | 'importImage'
  | 'importVideo'
  | 'exportPdf'
  | 'exportImage'
  | 'sparkIdea'
  | 'checkSuccess'
  | 'rocketUpdate'
  | 'downloadUpdate'
  | 'partyReady'
  | 'warning';

interface MenuIconProps {
  name: StartMenuIconName;
  size?: number;
  className?: string;
}

export function MenuIcon({ name, size = 18, className }: MenuIconProps): React.ReactElement {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'burger':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common} width={12} height={12}>
          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'file':
      return (
        <svg {...common}>
          <path d="M3 6.5A2.5 2.5 0 015.5 4h3.67a2 2 0 011.41.59L12 6h6.5A2.5 2.5 0 0121 8.5v9a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5v-11z" fill="#f59e0b" fillOpacity="0.22" stroke="#fbbf24" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3 9.5h18" stroke="#fbbf24" strokeWidth="1.5" strokeOpacity="0.65" />
        </svg>
      );
    case 'teaching':
      return (
        <svg {...common}>
          <path d="M12 3L2 8.5l10 5.5 10-5.5L12 3z" fill="#38bdf8" fillOpacity="0.25" stroke="#38bdf8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 11.2V16c0 1.66 2.69 3 6 3s6-1.34 6-3v-4.8" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 9.5v5.5" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="21" cy="16.2" r="1.2" fill="#fbbf24" />
        </svg>
      );
    case 'import':
      return (
        <svg {...common}>
          <path d="M4 15.5v2A2.5 2.5 0 006.5 20h11a2.5 2.5 0 002.5-2.5v-2" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 4v11m0 0l-4-4m4 4l4-4" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'export':
      return (
        <svg {...common}>
          <path d="M4 15.5v2A2.5 2.5 0 006.5 20h11a2.5 2.5 0 002.5-2.5v-2" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 15V4m0 0L8 8m4-4l4 4" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'print':
      return (
        <svg {...common}>
          <path d="M7 8V4.5A1.5 1.5 0 018.5 3h7A1.5 1.5 0 0117 4.5V8" stroke="#94a3b8" strokeWidth="1.8" />
          <rect x="3.5" y="8" width="17" height="8" rx="2.5" fill="#94a3b8" fillOpacity="0.18" stroke="#cbd5e1" strokeWidth="1.8" />
          <rect x="7" y="13.5" width="10" height="7" rx="1.2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
          <circle cx="17" cy="11" r="1" fill="#38bdf8" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.2" fill="#818cf8" fillOpacity="0.25" stroke="#a5b4fc" strokeWidth="1.8" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33h.08a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.08a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="#818cf8" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill="#c084fc" fillOpacity="0.2" stroke="#c084fc" strokeWidth="1.8" />
          <path d="M9.5 9.2a2.5 2.5 0 014.85.82c0 1.65-2.35 2.18-2.35 3.48" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1.1" fill="#38bdf8" />
        </svg>
      );
    case 'updates':
      return (
        <svg {...common}>
          <path d="M20 11a8 8 0 00-14.93-3.5M4 4v4h4" stroke="#38bdf8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 13a8 8 0 0014.93 3.5M20 20v-4h-4" stroke="#34d399" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'power':
      return (
        <svg {...common}>
          <path d="M12 3.5v7.5" stroke="#f87171" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M6.8 6.4a7.5 7.5 0 1010.4 0" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'newLesson':
      return (
        <svg {...common}>
          <path d="M6 3.5h8l4.5 4.5v12a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 20V5A1.5 1.5 0 016 3.5z" fill="#38bdf8" fillOpacity="0.18" stroke="#38bdf8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 3.5V8h4.5" stroke="#38bdf8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11.5 11.5v5M9 14h5" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'openFolder':
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 012-2h4.2l1.8 2H19a2 2 0 012 2v1H5.5L3 18V7z" fill="#fbbf24" fillOpacity="0.2" stroke="#fbbf24" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5.2 10.5h15.6l-2.1 7.5H3.2l2-7.5z" fill="#f59e0b" fillOpacity="0.28" stroke="#fbbf24" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'save':
      return (
        <svg {...common}>
          <path d="M5 4h11l3 3v12a1.5 1.5 0 01-1.5 1.5h-12A1.5 1.5 0 014 19V5.5A1.5 1.5 0 015 4z" fill="#6366f1" fillOpacity="0.22" stroke="#818cf8" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8 4v4.5h6.5V4" stroke="#c7d2fe" strokeWidth="1.6" />
          <rect x="7.5" y="13" width="9" height="7.5" rx="1" fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.6" />
        </svg>
      );
    case 'saveAs':
      return (
        <svg {...common}>
          <path d="M5 4h9.5l3 3v4" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 5.5v13A1.5 1.5 0 005.5 20h5" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13.5 18.5l5.5-5.5 2 2-5.5 5.5-2.5.5.5-2.5z" fill="#fbbf24" fillOpacity="0.28" stroke="#fbbf24" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'recent':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#14b8a6" fillOpacity="0.18" stroke="#2dd4bf" strokeWidth="1.8" />
          <path d="M12 7.5V12l3.2 2" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'background':
      return (
        <svg {...common}>
          <path d="M12 3C7.03 3 3 7.03 3 12c0 3.55 2.05 5.25 4.2 5.25 1.1 0 1.85-.65 1.85-1.55 0-.48-.18-.9-.42-1.28-.28-.44-.43-.88-.43-1.42 0-1.32 1.08-2.4 2.4-2.4h2.65c3.3 0 6.1-2.35 6.1-5.5C19.35 4.85 16.05 3 12 3z" fill="#f472b6" fillOpacity="0.22" stroke="#f472b6" strokeWidth="1.8" />
          <circle cx="7.5" cy="10.5" r="1.2" fill="#38bdf8" />
          <circle cx="11" cy="7.2" r="1.2" fill="#fbbf24" />
          <circle cx="15" cy="7.8" r="1.2" fill="#34d399" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <path d="M12 3.5L3 8l9 4.5 9-4.5-9-4.5z" fill="#a855f7" fillOpacity="0.3" stroke="#c084fc" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3 12.2l9 4.5 9-4.5" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 16.4l9 4.5 9-4.5" stroke="#818cf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'paste':
      return (
        <svg {...common}>
          <rect x="6" y="5" width="12" height="15.5" rx="2" fill="#34d399" fillOpacity="0.18" stroke="#34d399" strokeWidth="1.8" />
          <rect x="9" y="3" width="6" height="3.2" rx="1" fill="#0f172a" stroke="#6ee7b7" strokeWidth="1.6" />
          <path d="M9 11h6M9 14.5h4.5" stroke="#f8fafc" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'browser':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="#0ea5e9" fillOpacity="0.2" stroke="#38bdf8" strokeWidth="1.8" />
          <ellipse cx="12" cy="12" rx="3.8" ry="8.5" stroke="#38bdf8" strokeWidth="1.5" />
          <path d="M3.8 9.5h16.4M3.8 14.5h16.4" stroke="#7dd3fc" strokeWidth="1.5" />
        </svg>
      );
    case 'platform':
      return (
        <svg {...common}>
          <path d="M12 3.5L2.5 8.5 12 13.5l9.5-5L12 3.5z" fill="#818cf8" fillOpacity="0.28" stroke="#a5b4fc" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.5 11v4.8c0 1.5 2.5 2.7 5.5 2.7s5.5-1.2 5.5-2.7V11" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'vectorDiagrams':
      return (
        <svg {...common}>
          <rect x="3.5" y="4" width="6.5" height="5" rx="1.2" fill="#38bdf8" fillOpacity="0.25" stroke="#38bdf8" strokeWidth="1.7" />
          <rect x="14" y="15" width="6.5" height="5" rx="1.2" fill="#34d399" fillOpacity="0.25" stroke="#34d399" strokeWidth="1.7" />
          <rect x="14" y="4" width="6.5" height="5" rx="1.2" fill="#c084fc" fillOpacity="0.25" stroke="#c084fc" strokeWidth="1.7" />
          <path d="M10 6.5h4M6.8 9v8.5H14" stroke="#cbd5e1" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'fullscreen':
      return (
        <svg {...common}>
          <path d="M4 9V5a1 1 0 011-1h4M15 4h4a1 1 0 011 1v4M20 15v4a1 1 0 01-1 1h-4M9 20H5a1 1 0 01-1-1v-4" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="8" y="8" width="8" height="8" rx="1.5" fill="#38bdf8" fillOpacity="0.2" stroke="#7dd3fc" strokeWidth="1.4" />
        </svg>
      );
    case 'spotlight':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4.5" fill="#fbbf24" fillOpacity="0.35" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'veil':
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="#64748b" fillOpacity="0.25" stroke="#94a3b8" strokeWidth="1.8" />
          <path d="M3.5 11.5h17" stroke="#38bdf8" strokeWidth="2" />
          <path d="M12 14.5v3m0 0l-2-1.8m2 1.8l2-1.8" stroke="#38bdf8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'magnifier':
      return (
        <svg {...common}>
          <circle cx="10.5" cy="10.5" r="6" fill="#22d3ee" fillOpacity="0.2" stroke="#22d3ee" strokeWidth="1.9" />
          <path d="M15 15l5 5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8.5 10.5h4M10.5 8.5v4" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'annotate':
      return (
        <svg {...common}>
          <path d="M4 19.5l1.2-4.2L15.8 4.7a1.8 1.8 0 012.55 0l.95.95a1.8 1.8 0 010 2.55L8.7 18.8 4 19.5z" fill="#fb923c" fillOpacity="0.25" stroke="#fb923c" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13.5 7l3.5 3.5" stroke="#fdba74" strokeWidth="1.7" />
        </svg>
      );
    case 'timer':
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="7.5" fill="#f43f5e" fillOpacity="0.2" stroke="#fb7185" strokeWidth="1.8" />
          <path d="M9.5 3h5M12 3v2.5M12 13l3-3" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'screenshot':
      return (
        <svg {...common}>
          <path d="M4 8.5A2 2 0 016 6.5h2l1.5-2h5l1.5 2h2a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2v-9z" fill="#a855f7" fillOpacity="0.22" stroke="#c084fc" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="3.2" fill="#38bdf8" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="1.7" />
        </svg>
      );
    case 'desktop':
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="18" height="12" rx="2" fill="#3b82f6" fillOpacity="0.22" stroke="#60a5fa" strokeWidth="1.8" />
          <path d="M8.5 20h7M12 16.5V20" stroke="#93c5fd" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'importPdf':
      return (
        <svg {...common}>
          <path d="M6 3.5h8l4.5 4.5v12a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 20V5A1.5 1.5 0 016 3.5z" fill="#ef4444" fillOpacity="0.22" stroke="#f87171" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 3.5V8h4.5" stroke="#f87171" strokeWidth="1.8" />
          <path d="M8.5 14.5h7M8.5 17.5h4.5" stroke="#fecaca" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'importPpt':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="12.5" rx="2" fill="#f97316" fillOpacity="0.22" stroke="#fb923c" strokeWidth="1.8" />
          <path d="M8 20.5h8M12 17.5v3M8 13v-2m4 2V9.5m4 3.5v-1.5" stroke="#fed7aa" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'importImage':
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="#10b981" fillOpacity="0.2" stroke="#34d399" strokeWidth="1.8" />
          <circle cx="8.5" cy="9.5" r="1.5" fill="#fbbf24" />
          <path d="M20.5 16.5l-4.8-4.5L7.5 19.5" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'importVideo':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="#8b5cf6" fillOpacity="0.22" stroke="#a78bfa" strokeWidth="1.8" />
          <path d="M10 9.5l5.5 2.5-5.5 2.5V9.5z" fill="#f8fafc" stroke="#f8fafc" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'exportPdf':
      return (
        <svg {...common}>
          <path d="M6 3.5h8l4.5 4.5v12a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 20V5A1.5 1.5 0 016 3.5z" fill="#10b981" fillOpacity="0.2" stroke="#34d399" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 16v-5.5m0 0l-2.5 2.5M12 10.5l2.5 2.5" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'exportImage':
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="#06b6d4" fillOpacity="0.2" stroke="#22d3ee" strokeWidth="1.8" />
          <path d="M12 15.5V9m0 0l-2.5 2.5M12 9l2.5 2.5" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sparkIdea':
      return (
        <svg {...common}>
          <path d="M12 3a6 6 0 00-3.5 10.85c.5.42.85 1 .95 1.65h5.1c.1-.65.45-1.23.95-1.65A6 6 0 0012 3z" fill="#fbbf24" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M9.5 18.5h5M10.5 21h3" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'checkSuccess':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill="#10b981" fillOpacity="0.22" stroke="#34d399" strokeWidth="1.8" />
          <path d="M8.5 12.2l2.4 2.5 4.8-5" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'rocketUpdate':
      return (
        <svg {...common}>
          <path d="M14.5 4.5c2.8-.4 5 .8 5 3.6 0 2.5-1.9 5.5-5.2 7.8l-3.6 1.1-2.7-2.7 1.1-3.6C11.4 7.4 12.7 4.8 14.5 4.5z" fill="#38bdf8" fillOpacity="0.25" stroke="#38bdf8" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="14.5" cy="9.5" r="1.3" fill="#f8fafc" />
          <path d="M6.5 17.5l-2 2" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'downloadUpdate':
      return (
        <svg {...common}>
          <path d="M12 4v11m0 0l-4-4m4 4l4-4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 18.5h14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'partyReady':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill="#22c55e" fillOpacity="0.25" stroke="#4ade80" strokeWidth="1.8" />
          <path d="M8.5 12.5l2.5 2.5 5-5.5" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'warning':
      return (
        <svg {...common}>
          <path d="M12 4L3.5 19h17L12 4z" fill="#ef4444" fillOpacity="0.22" stroke="#f87171" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 9.5v4.5" stroke="#fca5a5" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="16.5" r="1" fill="#fca5a5" />
        </svg>
      );
  }
}
