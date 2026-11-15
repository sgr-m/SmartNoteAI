import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SlidingDockToolbar } from '../src/renderer/components/SlidingDockToolbar';

describe('SlidingDockToolbar Component', () => {
  it('renders with all 7 requested classroom tools', () => {
    const html = renderToStaticMarkup(
      React.createElement(SlidingDockToolbar, {
        onActivatePresentationTool: vi.fn(),
        activePresentationTool: null,
        onOpenVectorDiagram: vi.fn(),
        onToggleBrowser: vi.fn(),
        isBrowserOpen: false,
        onToggleTimer: vi.fn(),
        isTimerOpen: false,
        onScreenshot: vi.fn(),
        onOpenActivities: vi.fn(),
      })
    );

    // 1. Spotlight
    expect(html).toContain('Spotlight');
    expect(html).toContain('🔦');

    // 2. Insert Vector Diagram
    expect(html).toContain('Diagrams');
    expect(html).toContain('📐');

    // 3. Web Browser
    expect(html).toContain('Browser');
    expect(html).toContain('🌐');

    // 4. Desktop Annotation
    expect(html).toContain('Annotate');
    expect(html).toContain('✏️');

    // 5. Classroom Timer
    expect(html).toContain('Timer');
    expect(html).toContain('⏱️');

    // 6. Screen Capture
    expect(html).toContain('Capture');
    expect(html).toContain('📸');

    // 7. Classroom Activities
    expect(html).toContain('Activities');
    expect(html).toContain('🎲');

    // Position switcher button
    expect(html).toContain('pos-switcher-btn');

    // Toggle handle arrow button
    expect(html).toContain('sliding-dock-toggle-handle');
  });

  it('renders default collapsed state with downarrow vector svg for top dock', () => {
    const html = renderToStaticMarkup(
      React.createElement(SlidingDockToolbar, {
        onActivatePresentationTool: vi.fn(),
        activePresentationTool: null,
        onOpenVectorDiagram: vi.fn(),
        onToggleBrowser: vi.fn(),
        onToggleTimer: vi.fn(),
        onScreenshot: vi.fn(),
        onOpenActivities: vi.fn(),
      })
    );

    expect(html).toContain('dock-pos-top');
    expect(html).toContain('is-collapsed');
    expect(html).toContain('dock-toggle-arrow-svg');
  });
});
