/**
 * Keyboard Utilities — Input Focus & Modal Detection
 * Ensures navigation and fullscreen shortcuts do not interfere
 * when the user is typing in forms, chatboxes, canvas text boxes, or modals.
 */

const EDITABLE_OR_MODAL_SELECTOR = [
  'input',
  'textarea',
  'select',
  'webview',
  '[contenteditable="true"]',
  '[role="textbox"]',
  '[role="dialog"]:not(.smartboard-pen-flyout):not(.smartboard-eraser-flyout):not(.smartboard-shape-flyout)',
  '.add-res-overlay',
  '.res-lib-overlay',
  '.modal-backdrop',
  '.dialog-backdrop',
  '.modal',
  '.inline-text-editor-container',
  '.inline-board-text-wrapper',
  '.inline-board-text-container',
  '.inline-text-editor-box',
  '.inline-typography-sidebar',
  '.board-typography-sidebar',
  '.inline-html-editor-shell',
  '.html-tree-text-input',
  '.smartboard-text-modal',
  '.text-modal-overlay',
  '.vector-diagram-modal-overlay',
  '.web-browser-overlay',
  '.subject-tools-overlay',
  '.win10-panel-overlay',
  '.ai-chat-side-panel',
  '.ai-chat-input-wrapper',
  '.ai-chat-input-card',
  '.ai-chat-bottom-card-container',
  '.model-settings-drawer',
  '.model-settings-drawer-overlay',
  '.ai-chat-history-drawer',
  '[class*="-modal-overlay"]',
].join(', ');

const OPEN_OVERLAY_OR_TEXTBOX_SELECTOR = [
  '.add-res-overlay',
  '.res-lib-overlay',
  '.modal-backdrop',
  '.modal',
  '[role="dialog"]:not(.smartboard-pen-flyout):not(.smartboard-eraser-flyout):not(.smartboard-shape-flyout)',
  '.inline-text-editor-container',
  '.inline-board-text-wrapper',
  '.inline-board-text-container',
  '.inline-text-editor-box',
  '.inline-typography-sidebar',
  '.board-typography-sidebar',
  '.smartboard-text-modal',
  '.text-modal-overlay',
  '.model-settings-drawer-overlay',
  '.vector-diagram-modal-overlay',
  '.web-browser-overlay',
  '.subject-tools-overlay',
  '.win10-panel-overlay',
  '[class*="-modal-overlay"]',
].join(', ');

function isEditableElement(el: HTMLElement | null): boolean {
  if (!el) return false;
  const tagName = el.tagName?.toUpperCase();
  if (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    tagName === 'WEBVIEW' ||
    el.isContentEditable ||
    el.getAttribute?.('contenteditable') === 'true' ||
    el.getAttribute?.('role') === 'textbox'
  ) {
    return true;
  }
  return typeof el.closest === 'function' && Boolean(el.closest(EDITABLE_OR_MODAL_SELECTOR));
}

export function isTypingOrInputFocused(e?: KeyboardEvent | React.KeyboardEvent): boolean {
  const target = (e?.target || null) as HTMLElement | null;
  if (isEditableElement(target)) {
    return true;
  }

  if (typeof document !== 'undefined' && document.activeElement) {
    if (isEditableElement(document.activeElement as HTMLElement)) {
      return true;
    }
  }

  if (typeof document !== 'undefined' && document.querySelector) {
    if (document.querySelector(OPEN_OVERLAY_OR_TEXTBOX_SELECTOR)) {
      return true;
    }
  }

  return false;
}

/**
 * Returns true ONLY when the user is interacting with the canvas workspace
 * (and NOT inside the AI chatbox, a canvas text box editor, sidebars, or modals).
 */
export function isCanvasNavigationContext(e?: KeyboardEvent | React.KeyboardEvent): boolean {
  if (isTypingOrInputFocused(e)) {
    return false;
  }
  if (typeof document === 'undefined') {
    return false;
  }

  const isInsideBlockedPanel = (el: HTMLElement | null): boolean => {
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(
      el.closest(
        '.ai-chat-side-panel, .page-panel-sidebar, .inline-board-text-wrapper, .inline-board-text-container, .inline-text-editor-box, .inline-typography-sidebar, .board-typography-sidebar'
      )
    );
  };

  const target = (e?.target || null) as HTMLElement | null;
  const active = (document.activeElement || null) as HTMLElement | null;

  if (isInsideBlockedPanel(target) || isInsideBlockedPanel(active)) {
    return false;
  }

  const isAllowedCanvasElement = (el: HTMLElement | null): boolean => {
    if (!el || el === document.body || el === document.documentElement) {
      return true;
    }
    if (typeof el.closest !== 'function') {
      return false;
    }
    return Boolean(
      el.closest('.whiteboard-canvas-wrapper, .shell-workspace, .bottom-smartboard-dock-container, .pres-toolbar')
    );
  };

  return isAllowedCanvasElement(target) && isAllowedCanvasElement(active);
}
