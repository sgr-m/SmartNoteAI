import React, { useState } from 'react';
import { aiCapabilities, aiShowcaseImage } from '../data/featuresData';

const aiDemoReels = [
  {
    id: 'ai-enhance',
    label: '1-Click AI Enhance & Diagram Cards',
    badge: 'v3.0 Auto-Loop',
    src: './videos/one-click-ai-enhance.mp4',
    title: 'SmartNoteAI v3.0 — 1-Click AI Slide Enhance & Diagram Cards',
    caption:
      'Watch SmartNoteAI transform rough notes with 1-Click AI Enhance, generate Vector Diagram & structured explanation cards in chat, and drag them directly onto slides.',
  },
  {
    id: 'ai-drag-drop',
    label: 'AI Generation & Drag-Drop Workflow',
    badge: 'AI Studio Loop',
    src: './videos/ai-generation-drag-drop.mp4',
    title: 'SmartNoteAI Video Walkthrough • AI Generation & Drag-and-Drop Insertion',
    caption:
      'Watch the actual desktop workflow: generating structured lesson cards in the AI Teaching Assistant, previewing Mermaid flowcharts, and dragging sections, formulas, and tables straight onto the whiteboard canvas.',
  },
];

export const AIShowcase: React.FC = () => {
  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const activeReel = aiDemoReels[activeReelIdx];

  const providers = [
    'Google Gemini',
    'Ollama (100% Offline)',
    'DeepSeek AI',
    'Groq Cloud',
    'Kimi (Moonshot)',
    'OpenAI',
    'Custom Endpoint',
  ];

  return (
    <section className="section ai-showcase-section" id="ai-studio">
      <div className="container">
        <div className="section-header">
          <div className="section-kicker">Intelligent Teaching Co-Pilot</div>
          <h2 className="section-title">
            AI Teaching Studio. <span className="text-gradient">Drag, Enhance &amp; Solve Live.</span>
          </h2>
          <p className="section-subtitle">
            Generate structured lesson cards, KaTeX equations, practice questions, and vector flowcharts right beside your board—then drag and drop onto any canvas position or enhance entire slides in one click.
          </p>
        </div>

        {/* Live Auto-Looping Video Demo Frame */}
        <div className="video-showcase-wrapper">
          <div className="media-switcher-bar" role="tablist" aria-label="AI Studio Demo Videos">
            {aiDemoReels.map((reel, idx) => (
              <button
                key={reel.id}
                type="button"
                role="tab"
                aria-selected={idx === activeReelIdx}
                className={`media-switcher-pill ${idx === activeReelIdx ? 'active' : ''}`}
                onClick={() => setActiveReelIdx(idx)}
              >
                <span className="reel-live-dot" aria-hidden="true"></span>
                <span>{reel.label}</span>
              </button>
            ))}
          </div>

          <div className="window-frame window-frame-elevated">
            <div className="window-header">
              <div className="window-dots">
                <span className="window-dot dot-red"></span>
                <span className="window-dot dot-yellow"></span>
                <span className="window-dot dot-green"></span>
              </div>
              <div className="window-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>{activeReel.title}</span>
              </div>
              <span className="video-live-pill">{activeReel.badge}</span>
            </div>

            <div className="video-player-container">
              <video
                key={activeReel.src}
                className="demo-video-player"
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                preload="auto"
                poster={aiShowcaseImage}
                aria-label={activeReel.title}
              >
                <source src={activeReel.src} type="video/mp4" />
                Your browser does not support HTML5 video playback.
              </video>
            </div>
          </div>

          <p className="video-caption-note">{activeReel.caption}</p>
        </div>

        {/* AI Teaching Assistant Split Spotlight */}
        <div className="feature-split" style={{ marginTop: '64px' }}>
          <div className="feature-copy">
            <span className="section-kicker" style={{ marginBottom: '12px' }}>
              Docked AI Panel + Canvas Sync
            </span>
            <h3>AI Chat Cards Meet Precision Whiteboard Formatting</h3>
            <p>
              Ask a concept question, toggle <strong>Web</strong> search, or hit a quick prompt. SmartNoteAI breaks the output into draggable modular cards—even rendering complex KaTeX formulas, styled comparison tables, and editable Mermaid vector flowcharts right inside chat before you drop them onto the slide.
            </p>

            <ul className="feature-checklist">
              <li>
                <span className="checklist-bullet" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span><strong>Drag &amp; Drop or + Insert:</strong> Place individual SECTION, EXPLANATION, FORMULA, or TABLE cards anywhere without clutter</span>
              </li>
              <li>
                <span className="checklist-bullet" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span><strong>1-Click ✨ Enhance:</strong> Format individual textboxes or auto-design &amp; align an entire board slide cleanly</span>
              </li>
              <li>
                <span className="checklist-bullet" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span><strong>Contextual ✨ Ask AI:</strong> Click Ask AI on any selected board note to solve, simplify, or elaborate immediately</span>
              </li>
            </ul>

            <div className="ai-provider-pills" aria-label="Supported AI Providers">
              {providers.map((provider) => (
                <span key={provider} className="ai-provider-pill">
                  {provider}
                </span>
              ))}
            </div>
          </div>

          <div className="feature-media">
            <img
              src={aiShowcaseImage}
              alt="SmartNoteAI Teaching Assistant panel displaying Vector Diagram preview, Section, Explanation, Formula, and Practice cards beside KaTeX equations and structured table on the chalkboard"
              width="1024"
              height="579"
              loading="lazy"
            />
          </div>
        </div>

        {/* 6 AI Capability Cards */}
        <div className="feature-grid-cards">
          {aiCapabilities.map((cap) => (
            <div key={cap.id} className="feature-card ai-feature-card">
              <div className="ai-card-badge">{cap.badge}</div>
              <h4>{cap.title}</h4>
              <p style={{ marginBottom: '16px' }}>{cap.description}</p>
              <ul className="ai-card-bullets">
                {cap.highlights.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

