import { describe, it, expect, vi } from 'vitest';
import {
  isUntitledLesson,
  extractCleanHeadingText,
  findTopHeadingOnSlide,
  extractAllSlideHeadings,
  generateOptimizedTopicTitle,
  autoNamePresentationIfUntitled,
} from '../src/renderer/services/autoTitleService';
import {
  enhanceIndividualTextWithAI,
  enhanceSlideContent,
  splitTextAndTables,
} from '../src/renderer/services/boardEnhanceService';
import { normalizeGeneratedHtml } from '../src/renderer/services/htmlRenderService';
import { LessonDocument, Page, TextObject } from '../src/shared/types';

describe('Auto-Naming Subsystem (autoTitleService)', () => {
  describe('isUntitledLesson', () => {
    it('accurately identifies untitled titles', () => {
      expect(isUntitledLesson('')).toBe(true);
      expect(isUntitledLesson('   ')).toBe(true);
      expect(isUntitledLesson(undefined)).toBe(true);
      expect(isUntitledLesson('Untitled')).toBe(true);
      expect(isUntitledLesson('Untitled Lesson')).toBe(true);
      expect(isUntitledLesson('untitled presentation')).toBe(true);
      expect(isUntitledLesson('Untitled Document')).toBe(true);
      expect(isUntitledLesson('UNTITLED TOPIC')).toBe(true);
    });

    it('preserves user custom lesson titles', () => {
      expect(isUntitledLesson('Photosynthesis and Plant Cells')).toBe(false);
      expect(isUntitledLesson('Newtonian Mechanics')).toBe(false);
      expect(isUntitledLesson('Introduction to Python')).toBe(false);
      expect(isUntitledLesson('Survey of India Maps')).toBe(false);
    });
  });

  describe('extractCleanHeadingText', () => {
    it('extracts clean text from complex HTML title banners', () => {
      const htmlBanner = `
        <div style="font-family: 'Inter'; display: flex;">
          <div style="background: teal;">LOGO</div>
          <div style="font-weight: 700;"><h1>Newton's Second Law of Motion</h1></div>
        </div>
      `;
      const clean = extractCleanHeadingText(htmlBanner, true);
      expect(clean).toBe("Newton's Second Law of Motion");
    });

    it('extracts clean text from Markdown headings with bold and icons', () => {
      const mdHeading = '# 📌 **Thermodynamics & Heat Transfer**';
      const clean = extractCleanHeadingText(mdHeading, false, true);
      expect(clean).toBe('Thermodynamics & Heat Transfer');
    });

    it('extracts clean text from LaTeX formulas with labels', () => {
      const latexHeading = '$$E = mc^2$$';
      const clean = extractCleanHeadingText(latexHeading, false, false, true);
      expect(clean).toBe('E = mc^2');
    });
  });

  describe('findTopHeadingOnSlide & extractAllSlideHeadings', () => {
    it('identifies top-most heading on a slide regardless of object order', () => {
      const page: Page = {
        id: 'p1',
        name: 'Slide 1',
        width: 1920,
        height: 1080,
        objects: [
          {
            id: 'body-1',
            type: 'text',
            content: 'This is the explanation body text in the middle of the screen.',
            x: 100,
            y: 400,
            fontSize: 22,
            color: '#fff',
            locked: false,
            visible: true,
            layerId: 'objects',
          } as TextObject,
          {
            id: 'head-1',
            type: 'text',
            preset: 'title',
            content: '# Structure of the Human Heart',
            x: 100,
            y: 60,
            fontSize: 42,
            color: '#fff',
            locked: false,
            visible: true,
            layerId: 'objects',
          } as TextObject,
        ],
        strokes: [],
        backgroundColor: '#1b4332',
      };

      const heading = findTopHeadingOnSlide(page);
      expect(heading).toBe('Structure of the Human Heart');
    });

    it('extracts headings across multiple slides in sequential order', () => {
      const pages: Page[] = [
        {
          id: 'p1',
          name: 'Slide 1',
          width: 1920,
          height: 1080,
          objects: [
            {
              id: 'h1',
              type: 'text',
              preset: 'title',
              content: '<h1>Quadratic Equations</h1>',
              isHtml: true,
              x: 80,
              y: 50,
              fontSize: 40,
              color: '#fff',
              locked: false,
              visible: true,
              layerId: 'objects',
            } as TextObject,
          ],
          strokes: [],
        },
        {
          id: 'p2',
          name: 'Slide 2',
          width: 1920,
          height: 1080,
          objects: [
            {
              id: 'h2',
              type: 'text',
              preset: 'title',
              content: '# The Quadratic Formula & Discriminant',
              isMarkdown: true,
              x: 80,
              y: 50,
              fontSize: 38,
              color: '#fff',
              locked: false,
              visible: true,
              layerId: 'objects',
            } as TextObject,
          ],
          strokes: [],
        },
      ];

      const all = extractAllSlideHeadings(pages);
      expect(all).toHaveLength(2);
      expect(all[0].heading).toBe('Quadratic Equations');
      expect(all[1].heading).toBe('The Quadratic Formula & Discriminant');
    });
  });

  describe('generateOptimizedTopicTitle & autoNamePresentationIfUntitled', () => {
    it('synthesizes an SEO-optimized topic title using connected AI provider', async () => {
      const headings = [
        { slideIndex: 0, heading: 'Cell Membrane and Transport' },
        { slideIndex: 1, heading: 'Diffusion and Osmosis' },
        { slideIndex: 2, heading: 'Active Transport Mechanisms' },
      ];

      const mockProviderManager = {
        getActiveProvider: () => 'gemini',
        getSelectedModel: () => 'gemini-2.5-flash',
        generateText: async () => ({
          success: true,
          text: 'Cellular Transport Mechanisms and Osmosis',
        }),
      } as any;

      const title = await generateOptimizedTopicTitle(headings, 'Biology', mockProviderManager);
      expect(title).toBe('Cellular Transport Mechanisms and Osmosis');
    });

    it('falls back to cleaned first slide heading when offline', async () => {
      const headings = [
        { slideIndex: 0, heading: 'Introduction to Chemical Kinetics: Reaction Rates' },
        { slideIndex: 1, heading: 'Collision Theory' },
      ];

      const title = await generateOptimizedTopicTitle(headings, undefined, {
        getActiveProvider: () => 'none',
        getSelectedModel: () => 'none',
        generateText: async () => ({ success: false, text: '' }),
      } as any);

      expect(title).toBe('Introduction to Chemical Kinetics');
    });

    it('auto-names an untitled presentation and dispatches SET_TITLE', async () => {
      const lesson: LessonDocument = {
        meta: {
          id: 'test-lesson',
          title: 'Untitled Lesson',
          tags: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          version: 1,
        },
        pages: [
          {
            id: 'p1',
            name: 'Slide 1',
            width: 1920,
            height: 1080,
            objects: [
              {
                id: 'h1',
                type: 'text',
                preset: 'title',
                content: '<h1>Python Data Structures</h1>',
                isHtml: true,
                x: 80,
                y: 50,
                fontSize: 40,
                color: '#fff',
                locked: false,
                visible: true,
                layerId: 'objects',
              } as TextObject,
            ],
            strokes: [],
          },
        ],
      };

      const dispatch = vi.fn();
      const toast = vi.fn();

      const newTitle = await autoNamePresentationIfUntitled(lesson, dispatch, {
        setToast: toast,
      });

      expect(newTitle).toBeDefined();
      expect(dispatch).toHaveBeenCalledWith({
        type: 'SET_TITLE',
        title: expect.stringContaining('Python Data Structures'),
      });
      expect(toast).toHaveBeenCalledWith(expect.stringContaining('Auto-named presentation'));
    });

    it('does NOT overwrite a user-defined custom title', async () => {
      const lesson: LessonDocument = {
        meta: {
          id: 'test-lesson',
          title: 'My Custom Lecture Title',
          tags: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          version: 1,
        },
        pages: [
          {
            id: 'p1',
            name: 'Slide 1',
            width: 1920,
            height: 1080,
            objects: [
              {
                id: 'h1',
                type: 'text',
                content: 'Some Heading',
                x: 80,
                y: 50,
                fontSize: 40,
                color: '#fff',
                locked: false,
                visible: true,
                layerId: 'objects',
              } as TextObject,
            ],
            strokes: [],
          },
        ],
      };

      const dispatch = vi.fn();
      const newTitle = await autoNamePresentationIfUntitled(lesson, dispatch);

      expect(newTitle).toBeNull();
      expect(dispatch).not.toHaveBeenCalled();
    });
  });

  describe('Enhanced Text Presentation Styling & Font Size Preservation', () => {
    it('preserves user font size and passes holder background color and display width', async () => {
      const userText: TextObject = {
        id: 'title-custom',
        type: 'text',
        preset: 'title',
        content: 'Vectors and Scalars in Physics',
        x: 100,
        y: 60,
        width: 600,
        height: 60,
        fontSize: 54, // User-selected font size
        color: '#ffffff',
        locked: false,
        visible: true,
        layerId: 'objects',
      };

      const result = await enhanceIndividualTextWithAI({
        textObj: userText,
        canvasWidth: 1920,
        canvasHeight: 1080,
        displayWidth: 1920,
        holderBgColor: '#ffffff', // User has white card container beneath
        backgroundColor: '#1b4332',
        slideTitle: 'Vectors & Forces',
      });

      expect(result.success).toBe(true);
      expect(result.enhancedObject.isHtml).toBe(true);
      // Font size must preserve user font size 54
      expect(result.enhancedObject.fontSize).toBe(54);
      // Must not contain hardcoded font-size: ...px in CSS
      expect(result.enhancedObject.content).not.toMatch(/font-size\s*:\s*\d+px/i);
      // Sizing allows wide presentation banner
      expect(result.enhancedObject.width).toBeGreaterThanOrEqual(1200);
      // Contains high-contrast modern presentation styling with linear-gradient
      expect(result.enhancedObject.content).toContain('linear-gradient');
    });

    it('splitTextAndTables separates combined intro prose and markdown tables into isolated text boxes', () => {
      const combinedObj: TextObject = {
        id: 'box-1',
        type: 'text',
        preset: 'body',
        content: `The three basic logic gates form the building blocks of all digital logic systems:

| Operation | Algebraic Notation | Description |
| :--- | :--- | :--- |
| AND | $L = A \\cdot B$ | Output is 1 only if both inputs are 1. |
| OR | $L = A + B$ | Output is 1 if at least one input is 1. |
| NOT | $L = \\bar{A}$ | Inverts the input (0 becomes 1, 1 becomes 0). |`,
        x: 100,
        y: 120,
        width: 800,
        height: 200,
        fontSize: 26,
        color: '#ffffff',
        locked: false,
        visible: true,
        layerId: 'objects',
      };

      const split = splitTextAndTables(combinedObj);
      expect(split).toHaveLength(2);
      expect(split[0].id).toBe('box-1-intro');
      expect(split[0].content).toContain('The three basic logic gates');
      expect(split[0].content).not.toContain('| Operation |');

      expect(split[1].id).toBe('box-1-tbl');
      expect(split[1].content).toContain('| Operation | Algebraic Notation |');
      expect(split[1].isMarkdown).toBe(true);
      expect(split[1].isHtml).toBe(false);
    });

    it('preserves existing dark slate/navy background and does not force green chalkboard', () => {
      const darkNavyPage: Page = {
        id: 'page-navy',
        title: 'Digital Electronics',
        width: 1920,
        height: 1080,
        background: { type: 'color', color: '#0f172a' },
        layers: [{ id: 'objects', name: 'Objects', visible: true, locked: false, opacity: 1, order: 0 }],
        objects: [
          {
            id: 't1',
            type: 'text',
            preset: 'title',
            content: '# Logic Circuits',
            x: 80,
            y: 60,
            fontSize: 40,
            color: '#fff',
            locked: false,
            visible: true,
            layerId: 'objects',
          } as TextObject,
        ],
        strokes: [],
      };

      const res = enhanceSlideContent(darkNavyPage);
      expect(res.success).toBe(true);
      expect(res.newBackground?.color).toBe('#0f172a');
      expect(res.newBackground?.color).not.toBe('#142d22');
    });

    it('identifies Page 1, Page 2, and Slide 1 as untitled placeholders', () => {
      expect(isUntitledLesson('Page 1')).toBe(true);
      expect(isUntitledLesson('Page 2')).toBe(true);
      expect(isUntitledLesson('Slide 1')).toBe(true);
      expect(isUntitledLesson('Lesson 1')).toBe(true);
      expect(isUntitledLesson('New Lesson')).toBe(true);
      expect(isUntitledLesson('Boolean Algebra Introduction')).toBe(false);
    });

    it('normalizeGeneratedHtml converts raw &not; and &nbsp; entities cleanly', () => {
      const raw = '<div>Expression like L = (A · B) + &not;C.&nbsp;Done.</div>';
      const cleaned = normalizeGeneratedHtml(raw);
      expect(cleaned).not.toContain('&not;');
      expect(cleaned).not.toContain('&nbsp;');
      expect(cleaned).toContain('¬C');
    });
  });
});
