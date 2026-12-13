import { TransitionType } from './types';

export interface TransitionDefinition {
  id: TransitionType;
  name: string;
  icon: string;
  defaultDuration: number;
  category: 'none' | 'dynamic' | 'slide' | 'subtle';
  description: string;
}

export const TRANSITIONS_CATALOG: TransitionDefinition[] = [
  {
    id: 'none',
    name: 'None',
    icon: '⏹️',
    defaultDuration: 0,
    category: 'none',
    description: 'Instant slide switch with no animation',
  },
  {
    id: 'morph',
    name: 'Morph',
    icon: '✨',
    defaultDuration: 680,
    category: 'dynamic',
    description: 'Smoothly animate matching shapes, text, images, sizes & colors across slides',
  },
  {
    id: 'fade',
    name: 'Fade',
    icon: '🌫️',
    defaultDuration: 420,
    category: 'subtle',
    description: 'Smooth crossfade between outgoing and incoming slides',
  },
  {
    id: 'push-left',
    name: 'Push Left',
    icon: '⬅️',
    defaultDuration: 480,
    category: 'slide',
    description: 'Incoming slide pushes outgoing slide off to the left',
  },
  {
    id: 'push-right',
    name: 'Push Right',
    icon: '➡️',
    defaultDuration: 480,
    category: 'slide',
    description: 'Incoming slide pushes outgoing slide off to the right',
  },
  {
    id: 'push-up',
    name: 'Push Up',
    icon: '⬆️',
    defaultDuration: 480,
    category: 'slide',
    description: 'Incoming slide pushes outgoing slide upward',
  },
  {
    id: 'push-down',
    name: 'Push Down',
    icon: '⬇️',
    defaultDuration: 480,
    category: 'slide',
    description: 'Incoming slide pushes outgoing slide downward',
  },
  {
    id: 'slide-left',
    name: 'Cover Left',
    icon: '⏪',
    defaultDuration: 450,
    category: 'slide',
    description: 'Incoming slide glides in over the current slide from right',
  },
  {
    id: 'slide-right',
    name: 'Cover Right',
    icon: '⏩',
    defaultDuration: 450,
    category: 'slide',
    description: 'Incoming slide glides in over the current slide from left',
  },
  {
    id: 'slide-up',
    name: 'Cover Up',
    icon: '⏫',
    defaultDuration: 450,
    category: 'slide',
    description: 'Incoming slide glides up over the current slide',
  },
  {
    id: 'slide-down',
    name: 'Cover Down',
    icon: '⏬',
    defaultDuration: 450,
    category: 'slide',
    description: 'Incoming slide glides down over the current slide',
  },
  {
    id: 'wipe',
    name: 'Wipe',
    icon: '🧹',
    defaultDuration: 460,
    category: 'subtle',
    description: 'Reveals the incoming slide horizontally from left to right',
  },
  {
    id: 'zoom-in',
    name: 'Zoom In',
    icon: '🔍',
    defaultDuration: 460,
    category: 'dynamic',
    description: 'Incoming slide expands smoothly into view over outgoing slide',
  },
  {
    id: 'zoom-out',
    name: 'Zoom Out',
    icon: '🔎',
    defaultDuration: 480,
    category: 'dynamic',
    description: 'Incoming slide settles inward while outgoing slide recedes',
  },
  {
    id: 'split',
    name: 'Split',
    icon: '↔️',
    defaultDuration: 480,
    category: 'dynamic',
    description: 'Opens cleanly from the vertical center to reveal the slide',
  },
  {
    id: 'flip',
    name: '3D Flip',
    icon: '🔄',
    defaultDuration: 580,
    category: 'dynamic',
    description: 'Smooth 3D card flip rotation between slides',
  },
];

export function getTransitionMeta(type?: TransitionType | null): TransitionDefinition {
  return TRANSITIONS_CATALOG.find((t) => t.id === type) || TRANSITIONS_CATALOG[0];
}
