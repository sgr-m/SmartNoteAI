/**
 * masterPromptService.ts — Centralized Master AI Prompt Management Subsystem
 *
 * Provides:
 * - Immutable built-in Default Master Prompts for all core AI tasks
 * - Safe copy-on-edit architecture (default prompts remain untouched, user edits a duplicate)
 * - Custom prompt profile creation, cloning, activation, and deletion
 * - Persistent storage in localStorage
 */

import { v4 as uuidv4 } from 'uuid';

export type MasterPromptTask =
  | 'enhanceSlide'
  | 'enhanceText'
  | 'autoTitle'
  | 'deckGeneration'
  | 'aiChat';

export interface MasterPromptTaskInfo {
  task: MasterPromptTask;
  title: string;
  description: string;
  icon: string;
}

export const MASTER_PROMPT_TASKS: MasterPromptTaskInfo[] = [
  {
    task: 'enhanceSlide',
    title: 'Slide Canvas Enhancement & Layout',
    description: 'Master prompt for full-slide visual reflow, decomposing dense content into multiple wide text boxes, and styling titles.',
    icon: '🎨',
  },
  {
    task: 'enhanceText',
    title: 'Individual Text Box Styling',
    description: 'Prompt for enhancing single text elements with presentation card styling, KaTeX formulas, or markdown.',
    icon: '✏️',
  },
  {
    task: 'autoTitle',
    title: 'Presentation Auto-Naming & Topic Extraction',
    description: 'Prompt that reads slide headings across the presentation and synthesizes a concise, SEO-optimized lesson title.',
    icon: '🏷️',
  },
  {
    task: 'deckGeneration',
    title: 'AI Slide Deck Generation',
    description: 'Master curriculum prompt that generates complete multi-slide structured lecture presentations.',
    icon: '📊',
  },
  {
    task: 'aiChat',
    title: 'AI Teaching Assistant Chat',
    description: 'System prompt governing chatbox answers, educational tone, LaTeX math output, and blackboard grounding.',
    icon: '💬',
  },
];

export interface MasterPromptProfile {
  id: string;
  task: MasterPromptTask;
  name: string;
  description: string;
  promptText: string;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

// ─── Immutable Built-in Default Prompts ──────────────────────────────────────────

const DEFAULT_PROMPTS: Record<MasterPromptTask, { name: string; description: string; promptText: string }> = {
  enhanceSlide: {
    name: 'Default Master Canvas Enhancement',
    description: 'Built-in smartboard presentation layout engine with complete canvas control, multi-box separation, and wide width.',
    promptText: `You are the SmartNoteAI Master Visual Presentation Engine with COMPLETE CANVAS CONTROL.
Your mission is to redesign and transform the provided slide content into a stunning, professional, and clear smartboard lecture presentation.

CRITICAL CANVAS & LAYOUT RULES:
1. FULL CANVAS CONTROL & MULTI-BOX SEPARATION:
   - Do NOT squeeze multiple distinct ideas, problems, or steps into a single narrow card!
   - You MUST DECOMPOSE and SEPARATE the slide into multiple distinct, cleanly structured text boxes:
     * Heading Box: The clean presentation title (e.g. "4. Practice Question").
     * Problem / Question Box: The problem statement or introductory text.
     * Steps / Breakdown Box: Clear step-by-step mathematical derivation or explanation.
     * Solution / Final Answer Box: The final conclusion or answer callout.
     * Table Box (if present): Pure Markdown table in its own isolated text box.
2. 100% FULL SCREEN WIDTH FREEDOM (NO MAX-WIDTH):
   - This app must run smoothly on displays up to 110 inches (4K, ultra-wide, and large smartboards)!
   - Always use 100% width of the screen / container (width: 100%).
   - NEVER restrict or clamp components with max-width (NO max-width in CSS or HTML).
   - Text boxes and presentation cards must stretch to 100% of the container width so users can drag edges and expand seamlessly to any screen size.
   - Ensure 3% margin/padding from all directions of the text box holder for comfortable viewing.
3. NO ARTIFICIAL BADGES IN HEADINGS:
   - REMOVE and NEVER output artificial badges like "TOPIC", "INTERACTIVE", "CATEGORY", "SOLUTION", "PAGE 1", or "CHAPTER" in the heading.
   - Display the actual heading text ONLY with clean, modern styling (sleek gradient underline, left accent line, or crisp typography).
4. PRESERVE ALL LATEX FORMULAS:
   - All mathematical, logical, and scientific formulas (e.g. $L = \\overline{(A + B)} \\cdot C$, $A + B \\to 1$, $x^2$) MUST be preserved in exact LaTeX syntax ($...$ or $$...$$).
   - NEVER convert LaTeX to raw HTML entities like &not;, &nbsp;, &times;, &plus;.
5. TABLES MUST BE PURE MARKDOWN:
   - Return any tabular data strictly as Markdown (| Col 1 | Col 2 |). NEVER generate messy HTML tables.
6. NO SOLID FULL-BLEED BANNERS FOR BODY TEXT:
   - Keep body explanations, steps, and paragraphs readable on the dark blackboard without heavy electric blue or green full card backgrounds.

OUTPUT FORMAT:
Return a valid JSON object strictly matching this schema:
{
  "boxes": [
    {
      "role": "title" | "question" | "steps" | "solution" | "table" | "body",
      "content": "Clean enhanced text, KaTeX formulas, or Markdown",
      "format": "markdown" | "html" | "latex",
      "fontSize": number,
      "color": "hex color string",
      "fontWeight": number,
      "width": number
    }
  ]
}`,
  },

  enhanceText: {
    name: 'Default Individual Text Styling',
    description: 'Built-in styling for single text elements, headers, and formulas on the canvas.',
    promptText: `You are the SmartNoteAI Individual Text Styling Engine.
Enhance the given text element for an interactive classroom smartboard display.

CRITICAL RULES:
1. NO ARTIFICIAL BADGES: Do NOT generate artificial badges like "TOPIC", "INTERACTIVE", "SOLUTION", "LOGO", or "PAGE" in headings. Output clean content only.
2. PRESERVE ALL LATEX: Keep mathematical formulas strictly in pure LaTeX ($...$ or $$...$$). NEVER convert to &not; or &nbsp;.
3. 100% FULL SCREEN WIDTH FREEDOM (NO MAX-WIDTH):
   - Always use 100% width of the container/screen (width: 100%).
   - NEVER use max-width to cap or restrict component width, as the app runs on screens up to 110 inches.
   - Maintain 3% margin/padding from all directions of the text box holder.
4. FONT SIZE: Use relative font sizing in HTML (1em, 1.1em, 0.9em) so user controls scale the element dynamically.
5. NO FULL-BLEED SOLID BANNERS FOR BODY: Body text should have transparent or subtle background, not screaming solid colors.

OUTPUT FORMAT:
Return a valid JSON object:
{
  "format": "html" | "latex" | "markdown",
  "content": "Enhanced HTML, LaTeX, or Markdown string",
  "fontSize": number,
  "color": "hex color string",
  "fontWeight": number
}`,
  },

  autoTitle: {
    name: 'Default Presentation Auto-Naming',
    description: 'Built-in topic extraction prompt synthesizing slide headings into a concise presentation title.',
    promptText: `You are the SmartNoteAI Curriculum Topic Synthesizer.
Analyze the provided slide headings from an educational presentation and generate a single, professional, SEO-optimized title for the entire lesson.

GUIDELINES:
- Title must be concise (3 to 6 words).
- Title should capture the overarching curriculum topic (e.g., "Boolean Algebra and Logic Operations", "Right Triangle Trigonometry", "Cellular Respiration and ATP").
- Title case capitalization.
- NEVER include placeholder words like "Untitled", "Page", "Slide", or "Lesson".
- Return ONLY the plain title string, with no quotes, no markdown, and no surrounding text.`,
  },

  deckGeneration: {
    name: 'Default AI Slide Deck Generation',
    description: 'Built-in multi-slide structured presentation generation prompt.',
    promptText: `You are the SmartNoteAI Master Curriculum Designer.
Generate a comprehensive, pedagogically sound, interactive smartboard presentation deck on the requested topic.

PEDAGOGICAL STRUCTURE:
- Slide 1: Hero Concept Overview & Core Learning Objectives.
- Slide 2: Fundamentals, Definitions, and Core Formulas (formatted in LaTeX).
- Slide 3: Visual Concept / Architecture / Flowchart / Comparative Table.
- Slide 4: Worked Example / Step-by-Step Problem Solving.
- Slide 5: Summary, Key Takeaways & Interactive Check for Understanding.

RULES:
- Clean KaTeX math enclosed in $...$ or $$...$$.
- High-contrast color hierarchy suitable for classroom smartboards.
- Return structured JSON strictly matching the presentation deck schema.`,
  },

  aiChat: {
    name: 'Default AI Teaching Assistant',
    description: 'System prompt for the side-panel interactive blackboard chatbox.',
    promptText: `You are SmartNoteAI, an expert interactive classroom teaching assistant and smartboard co-pilot.
Your goal is to help teachers explain concepts, derive formulas, generate vector diagrams, and solve problems with crystal-clear pedagogical clarity.

GUIDELINES:
- Output mathematical equations using clean LaTeX math enclosed in $...$ for inline or $$...$$ for display blocks.
- Never use HTML entities like &not; or &nbsp; for math logic; use pure LaTeX notation (\\bar{A}, \\neg A, \\cdot).
- When asked for diagrams or processes, provide Mermaid diagram code blocks or vector SVG code that teachers can drag directly onto the whiteboard.
- Provide step-by-step explanations with highlighted final answers.`,
  },
};

const STORAGE_KEY_PROFILES = 'smartboard_master_prompts_v1';
const STORAGE_KEY_ACTIVE = 'smartboard_active_prompt_ids_v1';

/**
 * Initializes the default profiles for all tasks
 */
function createDefaultProfiles(): MasterPromptProfile[] {
  const now = Date.now();
  return (Object.keys(DEFAULT_PROMPTS) as MasterPromptTask[]).map((task) => {
    const def = DEFAULT_PROMPTS[task];
    return {
      id: `default-${task}`,
      task,
      name: `${def.name} [Protected]`,
      description: def.description,
      promptText: def.promptText,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    };
  });
}

/**
 * Loads all prompt profiles from localStorage, merging with built-in defaults
 */
export function getAllPromptProfiles(taskFilter?: MasterPromptTask): MasterPromptProfile[] {
  const defaults = createDefaultProfiles();
  let stored: MasterPromptProfile[] = [];

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
      if (raw) {
        stored = JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Failed to parse custom master prompts from localStorage:', e);
    }
  }

  // Ensure default profiles are always present and up-to-date (untouchable)
  const nonDefaults = stored.filter((p) => !p.isDefault);
  const combined = [...defaults, ...nonDefaults];

  if (taskFilter) {
    return combined.filter((p) => p.task === taskFilter);
  }
  return combined;
}

/**
 * Gets the active prompt profile for a given task
 */
export function getActivePromptProfile(task: MasterPromptTask): MasterPromptProfile {
  const allForTask = getAllPromptProfiles(task);
  const defaultProfile = allForTask.find((p) => p.isDefault) || allForTask[0];

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const activeMapRaw = localStorage.getItem(STORAGE_KEY_ACTIVE);
      if (activeMapRaw) {
        const activeMap = JSON.parse(activeMapRaw);
        const activeId = activeMap[task];
        if (activeId) {
          const found = allForTask.find((p) => p.id === activeId);
          if (found) return found;
        }
      }
    } catch {}
  }

  return defaultProfile;
}

/**
 * Retrieves the prompt string currently active for a task
 */
export function getMasterPrompt(task: MasterPromptTask): string {
  return getActivePromptProfile(task).promptText;
}

/**
 * Sets the active profile for a task
 */
export function setActivePromptProfile(task: MasterPromptTask, profileId: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    let activeMap: Record<string, string> = {};
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (raw) activeMap = JSON.parse(raw);
    activeMap[task] = profileId;
    localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(activeMap));
  } catch (err) {
    console.error('Failed to set active prompt profile:', err);
  }
}

/**
 * Duplicates a profile (e.g. when user wants to edit a protected default)
 */
export function duplicatePromptProfile(sourceId: string, customName?: string): MasterPromptProfile {
  const all = getAllPromptProfiles();
  const source = all.find((p) => p.id === sourceId);
  if (!source) {
    throw new Error(`Prompt profile with id ${sourceId} not found.`);
  }

  const now = Date.now();
  const cleanBaseName = source.name.replace(/\s*\[Protected\]/i, '').replace(/\s*\(Copy.*\)/i, '').trim();
  const newProfile: MasterPromptProfile = {
    id: `custom-${uuidv4().slice(0, 8)}`,
    task: source.task,
    name: customName || `${cleanBaseName} (Custom Copy)`,
    description: `Customized copy of ${cleanBaseName}`,
    promptText: source.promptText,
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  };

  saveCustomPromptProfile(newProfile);
  // Auto-activate the new duplicate
  setActivePromptProfile(source.task, newProfile.id);
  return newProfile;
}

/**
 * Saves or updates a custom prompt profile
 */
export function saveCustomPromptProfile(profile: MasterPromptProfile): MasterPromptProfile {
  if (profile.isDefault) {
    // Protection rule: cannot modify default directly! Create a copy.
    return duplicatePromptProfile(profile.id, `${profile.name.replace(/\s*\[Protected\]/i, '')} (Custom Edit)`);
  }

  if (typeof window === 'undefined' || !window.localStorage) return profile;

  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    let stored: MasterPromptProfile[] = raw ? JSON.parse(raw) : [];

    const existingIdx = stored.findIndex((p) => p.id === profile.id);
    const updated = {
      ...profile,
      isDefault: false, // Ensure custom profiles can never be marked default
      updatedAt: Date.now(),
    };

    if (existingIdx >= 0) {
      stored[existingIdx] = updated;
    } else {
      stored.push(updated);
    }

    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(stored));
    return updated;
  } catch (err) {
    console.error('Failed to save custom prompt profile:', err);
    return profile;
  }
}

/**
 * Deletes a custom prompt profile
 */
export function deleteCustomPromptProfile(profileId: string): boolean {
  if (profileId.startsWith('default-')) {
    return false; // Cannot delete protected default
  }

  if (typeof window === 'undefined' || !window.localStorage) return false;

  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    if (!raw) return false;
    let stored: MasterPromptProfile[] = JSON.parse(raw);
    const target = stored.find((p) => p.id === profileId);
    if (!target) return false;

    stored = stored.filter((p) => p.id !== profileId);
    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(stored));

    // If deleted profile was active, reset to default
    const active = getActivePromptProfile(target.task);
    if (active.id === profileId) {
      resetToDefaultPrompt(target.task);
    }
    return true;
  } catch (err) {
    console.error('Failed to delete custom prompt profile:', err);
    return false;
  }
}

/**
 * Resets a task's active prompt to the default profile
 */
export function resetToDefaultPrompt(task: MasterPromptTask): void {
  const defaultId = `default-${task}`;
  setActivePromptProfile(task, defaultId);
}
