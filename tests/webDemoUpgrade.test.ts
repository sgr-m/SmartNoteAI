import { describe, it, expect, afterEach } from 'vitest';
import { isWebDemoMode } from '../src/renderer/utils/webDemoMode';
import {
  documentReducer,
  initialDocumentState,
  serializeLesson,
  deserializeLesson,
} from '../src/renderer/store/documentStore';

describe('Web Demo Mode Detection & Browser Lesson Roundtrip', () => {
  const originalWindow = (globalThis as any).window;

  afterEach(() => {
    (globalThis as any).window = originalWindow;
  });

  it('never enables web demo mode when Electron desktop bridge exists', () => {
    (globalThis as any).window = {
      electronAPI: { invoke: () => Promise.resolve(null) },
      location: { search: '?demo=1', pathname: '/demo/' },
    };
    expect(isWebDemoMode()).toBe(false);
  });

  it('activates web demo mode for ?demo=1 or /demo path without Electron bridge', () => {
    (globalThis as any).window = {
      location: { search: '?demo=1', pathname: '/' },
    };
    expect(isWebDemoMode()).toBe(true);

    (globalThis as any).window = {
      location: { search: '', pathname: '/SmartNoteAI/demo/' },
    };
    expect(isWebDemoMode()).toBe(true);
  });

  it('preserves lesson pages and properties through serializeLesson / deserializeLesson for browser Save/Open .sbl', () => {
    const state = documentReducer(
      { ...initialDocumentState, lesson: { ...initialDocumentState.lesson } },
      { type: 'NEW_LESSON' }
    );
    const lesson = {
      ...state.lesson,
      meta: { ...state.lesson.meta, title: 'Online Web Demo Test' },
    };
    const json = serializeLesson(lesson);
    const parsed = deserializeLesson(json);
    expect(parsed.meta.title).toBe('Online Web Demo Test');
    expect(parsed.pages.length).toBe(lesson.pages.length);
  });
});
