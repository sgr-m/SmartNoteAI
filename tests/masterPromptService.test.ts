import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import {
  MASTER_PROMPT_TASKS,
  MasterPromptTask,
  getAllPromptProfiles,
  getActivePromptProfile,
  getMasterPrompt,
  setActivePromptProfile,
  duplicatePromptProfile,
  saveCustomPromptProfile,
  deleteCustomPromptProfile,
  resetToDefaultPrompt,
} from '../src/renderer/services/masterPromptService';
import { splitSlideContentIntoSemanticBoxes, enhanceSlideContent } from '../src/renderer/services/boardEnhanceService';
import { TextObject, Page } from '../src/shared/types';

describe('masterPromptService & Master AI Prompts Management', () => {
  const store: Record<string, string> = {};
  const localStorageMock = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      Object.keys(store).forEach((k) => delete store[k]);
    },
  };

  beforeAll(() => {
    (global as any).localStorage = localStorageMock;
    (global as any).window = { localStorage: localStorageMock };
  });

  beforeEach(() => {
    localStorageMock.clear();
  });

  it('provides all 5 core educational AI tasks with built-in protected default profiles', () => {
    expect(MASTER_PROMPT_TASKS).toHaveLength(5);
    const taskKeys: MasterPromptTask[] = ['enhanceSlide', 'enhanceText', 'autoTitle', 'deckGeneration', 'aiChat'];

    taskKeys.forEach((task) => {
      const allForTask = getAllPromptProfiles(task);
      expect(allForTask.length).toBeGreaterThanOrEqual(1);

      const defaultProfile = allForTask.find((p) => p.isDefault);
      expect(defaultProfile).toBeDefined();
      expect(defaultProfile!.id).toBe(`default-${task}`);
      expect(defaultProfile!.isDefault).toBe(true);
      expect(defaultProfile!.name).toContain('[Protected]');
      expect(defaultProfile!.promptText.length).toBeGreaterThan(50);

      // Active by default
      const active = getActivePromptProfile(task);
      expect(active.id).toBe(`default-${task}`);
      expect(getMasterPrompt(task)).toBe(defaultProfile!.promptText);
    });
  });

  it('guarantees built-in default master prompts are untouchable and cannot be deleted', () => {
    const deleted = deleteCustomPromptProfile('default-enhanceSlide');
    expect(deleted).toBe(false);

    const active = getActivePromptProfile('enhanceSlide');
    expect(active.id).toBe('default-enhanceSlide');
    expect(active.isDefault).toBe(true);
  });

  it('implements copy-on-edit architecture: duplicating a default creates an editable custom profile', () => {
    const defaultProfile = getActivePromptProfile('enhanceSlide');
    expect(defaultProfile.isDefault).toBe(true);

    const customCopy = duplicatePromptProfile(defaultProfile.id, 'My Custom Canvas Prompt');
    expect(customCopy.id).not.toBe(defaultProfile.id);
    expect(customCopy.isDefault).toBe(false);
    expect(customCopy.name).toBe('My Custom Canvas Prompt');

    // It automatically becomes the active profile
    const active = getActivePromptProfile('enhanceSlide');
    expect(active.id).toBe(customCopy.id);
    expect(active.isDefault).toBe(false);

    // List of profiles now includes both default and custom
    const all = getAllPromptProfiles('enhanceSlide');
    expect(all).toHaveLength(2);
    expect(all.some((p) => p.id === defaultProfile.id)).toBe(true);
    expect(all.some((p) => p.id === customCopy.id)).toBe(true);
  });

  it('protects default profiles if directly passed to saveCustomPromptProfile by copying on edit', () => {
    const defaultProfile = getActivePromptProfile('enhanceText');
    expect(defaultProfile.isDefault).toBe(true);

    const saved = saveCustomPromptProfile({
      ...defaultProfile,
      promptText: 'Customized prompt instructions...',
    });

    // Returned profile must be a custom copy, NOT the protected default
    expect(saved.isDefault).toBe(false);
    expect(saved.id).not.toBe(defaultProfile.id);

    // Default profile in store remains intact
    const all = getAllPromptProfiles('enhanceText');
    const originalDefault = all.find((p) => p.id === defaultProfile.id);
    expect(originalDefault).toBeDefined();
    expect(originalDefault!.promptText).toBe(defaultProfile.promptText);
  });

  it('allows saving and modifying custom prompt profiles, returning custom prompt in getMasterPrompt', () => {
    const customCopy = duplicatePromptProfile('default-aiChat', 'Advanced LaTeX Tutor');
    customCopy.promptText = 'You are an advanced LaTeX and calculus teaching assistant.';
    saveCustomPromptProfile(customCopy);

    expect(getMasterPrompt('aiChat')).toBe('You are an advanced LaTeX and calculus teaching assistant.');
  });

  it('can reset back to default profile', () => {
    const customCopy = duplicatePromptProfile('default-autoTitle', 'Custom Auto-Title');
    customCopy.promptText = 'Generate custom titles.';
    saveCustomPromptProfile(customCopy);

    expect(getActivePromptProfile('autoTitle').id).toBe(customCopy.id);

    resetToDefaultPrompt('autoTitle');
    expect(getActivePromptProfile('autoTitle').id).toBe('default-autoTitle');
    expect(getMasterPrompt('autoTitle')).not.toBe('Generate custom titles.');
  });

  it('automatically falls back to default profile when active custom profile is deleted', () => {
    const customCopy = duplicatePromptProfile('default-deckGeneration', 'Temporary Deck Prompt');
    expect(getActivePromptProfile('deckGeneration').id).toBe(customCopy.id);

    const deleted = deleteCustomPromptProfile(customCopy.id);
    expect(deleted).toBe(true);

    // Falls back to default
    const active = getActivePromptProfile('deckGeneration');
    expect(active.id).toBe('default-deckGeneration');
  });

  it('splitSlideContentIntoSemanticBoxes separates multi-step question into distinct wide text boxes with zero artificial badges', () => {
    const compositeQuestion: TextObject = {
      id: 'composite-1',
      type: 'text',
      content: `4. Practice Question\n\nQuestion: Evaluate the Boolean expression $L = \\overline{(A + B)} \\cdot C$ given the input values $A = 0, B = 1,$ and $C = 1$.\n\n• Step 1: Calculate $A + B \\to 0 + 1 = 1$.\n• Step 2: Apply NOT operator $\\overline{(A + B)} \\to \\overline{1} = 0$.\n• Step 3: Multiply by $C \\to 0 \\cdot 1 = 0$.\n• Final Answer: $L = 0$ (False).`,
      x: 80,
      y: 60,
      width: 1760,
      height: 300,
      fontFamily: 'Inter',
      fontSize: 32,
      fontWeight: 400,
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign: 'left',
      color: '#ffffff',
      backgroundColor: 'transparent',
      opacity: 1,
      rotation: 0,
      locked: false,
      visible: true,
      layerId: 'objects',
    };

    const boxes = splitSlideContentIntoSemanticBoxes(compositeQuestion);
    // Should split into Title, Question, Steps, Final Answer (4 distinct boxes)
    expect(boxes.length).toBeGreaterThanOrEqual(3);

    // Check title box
    const titleBox = boxes[0];
    expect(titleBox.content).toContain('4. Practice Question');
    expect(titleBox.content).not.toMatch(/\[?TOPIC\]?/i);
    expect(titleBox.content).not.toMatch(/\[?INTERACTIVE\]?/i);

    // Check question box
    const questionBox = boxes.find((b) => b.content.includes('Evaluate the Boolean expression'));
    expect(questionBox).toBeDefined();

    // Check steps box
    const stepsBox = boxes.find((b) => b.content.includes('Step 1') || b.content.includes('Step 2'));
    expect(stepsBox).toBeDefined();

    // Check answer box
    const answerBox = boxes.find((b) => b.content.includes('Final Answer') || b.content.includes('L = 0'));
    expect(answerBox).toBeDefined();

    // All boxes should have wide width for chalkboard presentation
    boxes.forEach((b) => {
      expect(b.width).toBeGreaterThanOrEqual(1400);
    });
  });

  it('enhanceSlideContent reflows multi-step problems with zero badges and wide canvas geometry', () => {
    const testPage: Page = {
      id: 'p1',
      title: 'Practice Question',
      width: 1920,
      height: 1080,
      background: { type: 'color', color: '#142d22' },
      objects: [
        {
          id: 'text-q',
          type: 'text',
          content: `4. Practice Question\n\nQuestion: Evaluate $L = \\overline{(A + B)} \\cdot C$ given $A=0, B=1, C=1$.\n\n• Step 1: $A + B \\to 1$\n• Step 2: NOT $\\to 0$\n• Final Answer: $L = 0$`,
          x: 80,
          y: 60,
          width: 1760,
          height: 250,
          fontFamily: 'Inter',
          fontSize: 32,
          fontWeight: 400,
          fontStyle: 'normal',
          textDecoration: 'none',
          textAlign: 'left',
          color: '#ffffff',
          backgroundColor: 'transparent',
          opacity: 1,
          rotation: 0,
          locked: false,
          visible: true,
          layerId: 'objects',
        } as TextObject,
      ],
    };

    const enhanced = enhanceSlideContent(testPage);
    expect(enhanced.success).toBe(true);
    // Verified multi-box separation
    expect(enhanced.enhancedObjects.length).toBeGreaterThanOrEqual(3);

    // Verify background remains green chalkboard and wasn't altered
    expect(enhanced.newBackground?.color).toBe('#142d22');

    // Verify no badge like [INTERACTIVE] or [TOPIC] in any enhanced object
    enhanced.enhancedObjects.forEach((obj) => {
      if (obj.type === 'text') {
        const txt = (obj as TextObject).content;
        expect(txt).not.toMatch(/\[INTERACTIVE\]/i);
        expect(txt).not.toMatch(/>INTERACTIVE</i);
        expect(txt).not.toMatch(/\[TOPIC\]/i);
        expect(txt).not.toMatch(/>TOPIC</i);
      }
    });
  });
});
