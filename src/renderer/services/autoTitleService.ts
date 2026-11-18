/**
 * autoTitleService.ts
 * Intelligent Presentation Auto-Naming & Topic Extraction Subsystem
 *
 * Automatically inspects slide headings across the presentation, extracts clean
 * plain text from HTML/Markdown/LaTeX headings, and asks AI (or offline NLP fallback)
 * to synthesize a single, concise, SEO-optimized topic title for untitled lessons.
 */

import { LessonDocument, Page, TextObject } from '../../shared/types';
import { aiProviderManager } from './aiPresentation/aiProviderManager';
import { getMasterPrompt } from './masterPromptService';
import { DocumentAction } from '../store/documentStore';

/**
 * Checks whether a presentation title is consider "untitled" / default.
 */
export function isUntitledLesson(title?: string): boolean {
  if (!title) return true;
  const trimmed = title.trim();
  if (trimmed.length === 0) return true;
  return /^(untitled(\s+(lesson|presentation|document|topic|slides?|board))?|new\s+(lesson|presentation|document)|page\s+\d+|slide\s+\d+|lesson\s+\d+)$/i.test(
    trimmed
  );
}

/**
 * Extracts plain-text heading from diverse formats:
 * - HTML: strips tags, removes badge keywords like LOGO/CHAPTER, extracts primary header text
 * - Markdown: strips #, *, _, and bullet points
 * - LaTeX: extracts formula/concept text
 */
export function extractCleanHeadingText(
  rawContent: string,
  isHtml?: boolean,
  isMarkdown?: boolean,
  isLatex?: boolean
): string {
  if (!rawContent) return '';
  let text = rawContent.trim();

  // 1. HTML Extraction
  if (isHtml || /<\/?[a-z][\s\S]*>/i.test(text)) {
    // Strip script and style blocks
    text = text.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
    text = text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');

    // Extract text inside standard heading tags if present
    const hMatch = text.match(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i);
    if (hMatch && hMatch[1]) {
      text = hMatch[1];
    } else {
      // Look for the main title container div or span
      const divMatch = text.match(/<div[^>]*font-weight:\s*(?:700|800|bold)[^>]*>([\s\S]*?)<\/div>/i);
      if (divMatch && divMatch[1]) {
        text = divMatch[1];
      }
    }

    // Strip all remaining HTML tags
    text = text.replace(/<[^>]+>/g, ' ');

    // Decode basic HTML entities
    text = text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  // 2. Markdown Cleanup
  text = text
    .replace(/^#+\s*/gm, '') // Remove heading hashes
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold **text**
    .replace(/\*([^*]+)\*/g, '$1') // Italic *text*
    .replace(/__([^_]+)__/g, '$1') // Bold __text__
    .replace(/_([^_]+)_/g, '$1') // Italic _text_
    .replace(/`([^`]+)`/g, '$1') // Inline code
    .replace(/^[>\-\*\+]\s+/gm, '') // Blockquotes, list bullets
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'); // Links [text](url)

  // 3. LaTeX / Math delimiters
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, '$1').replace(/\$([^$]+)\$/g, '$1');

  // 4. Remove common presentation badges/emojis (LOGO, TOPIC, CHAPTER, etc.)
  text = text
    .replace(/\b(LOGO|CHAPTER\s*\d*|TOPIC\s*\d*|MODULE\s*\d*|LESSON\s*\d*|UNIT\s*\d*)\b/gi, '')
    .replace(/^[🚩📌💡🎯📐⚡✦★■●◆]+\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();

  return text;
}

/**
 * Discovers and extracts the top-most primary heading from a slide.
 */
export function findTopHeadingOnSlide(page: Page): string | null {
  if (!page || !Array.isArray(page.objects)) return null;

  const textObjects = page.objects.filter((o) => o && o.type === 'text') as TextObject[];
  if (textObjects.length === 0) {
    if (page.title && !/^slide\s*\d+$/i.test(page.title.trim()) && !isUntitledLesson(page.title)) {
      return page.title.trim();
    }
    return null;
  }

  // Sort candidates to find the most prominent title:
  // 1. Role is title / starts with # / has h1
  // 2. High on the slide (smallest y coordinate)
  // 3. Largest font size
  const scored = textObjects.map((t) => {
    let score = 0;
    const y = t.y || 0;
    const fs = t.fontSize || 36;
    const content = t.content || '';

    if (t.preset === 'title') score += 50;
    if (/^#\s+/m.test(content) || /<h[12]\b/i.test(content)) score += 40;
    if (y < 250) score += 30;
    else if (y < 450) score += 15;
    if (fs >= 36) score += 25;
    else if (fs >= 28) score += 15;

    // Penalize very long text paragraphs
    if (content.length > 250) score -= 30;

    return { textObj: t, score, y };
  });

  scored.sort((a, b) => b.score - a.score || a.y - b.y);

  for (const candidate of scored) {
    const cleaned = extractCleanHeadingText(
      candidate.textObj.content,
      candidate.textObj.isHtml,
      candidate.textObj.isMarkdown,
      candidate.textObj.isLatex
    );
    if (cleaned.length >= 3 && !/^(true|false|yes|no|\d+)$/i.test(cleaned)) {
      return cleaned;
    }
  }

  return null;
}

/**
 * Extracts headings from all slides in the presentation.
 */
export function extractAllSlideHeadings(
  pages: Page[]
): { slideIndex: number; heading: string }[] {
  if (!Array.isArray(pages)) return [];
  const results: { slideIndex: number; heading: string }[] = [];

  pages.forEach((page, idx) => {
    const heading = findTopHeadingOnSlide(page);
    if (heading) {
      results.push({ slideIndex: idx, heading });
    }
  });

  return results;
}

/**
 * Synthesizes an SEO-optimized, concise, professional presentation topic title (3-6 words)
 * from the collected slide headings using AI (or offline NLP fallback).
 */
export async function generateOptimizedTopicTitle(
  headings: { slideIndex: number; heading: string }[],
  subject?: string,
  manager = aiProviderManager
): Promise<string | null> {
  if (!headings || headings.length === 0) return null;

  const headingsList = headings
    .slice(0, 10)
    .map((h) => `Slide ${h.slideIndex + 1}: "${h.heading}"`)
    .join('\n');

  // 1. Try Online AI Model
  try {
    const activeProvider = manager.getActiveProvider();
    const activeModel = manager.getSelectedModel(activeProvider);

    const prompt = `You are an expert curriculum coordinator and educational SEO title specialist.
A teacher is preparing an interactive smartboard presentation with the following slide headings:
${headingsList}
${subject ? `Subject Area: ${subject}` : ''}

Task:
Generate a single, concise, professional, and SEO-optimized presentation topic title (3 to 6 words).
It must accurately reflect the overarching core topic being taught in this lecture.

CRITICAL RULES:
- Output ONLY the clean title text string.
- Do NOT include quotation marks, markdown formatting (no #, no **), or trailing punctuation.
- Example outputs:
  "Introduction to Quadratic Equations"
  "Newton's Laws of Motion"
  "Cell Structure and Functions"
  "Python Data Types and Variables"
  "Survey of India Topographical Maps"
  "Chemical Bonding and Molecular Structure"`;

    const masterAutoTitlePrompt = getMasterPrompt('autoTitle');
    const res = await manager.generateText({
      provider: activeProvider,
      model: activeModel,
      prompt,
      systemPrompt: masterAutoTitlePrompt || 'You are SmartNoteAI Curriculum Title Engine. Output only the plain title string.',
      temperature: 0.2,
      maxTokens: 30,
      timeoutMs: 9000,
    });

    if (res && res.success && res.text) {
      const clean = res.text
        .replace(/^["'`\s]+|["'`\s\.]+$/g, '')
        .replace(/^#+\s*/, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .trim();
      if (clean.length >= 3 && clean.length <= 70) {
        return clean;
      }
    }
  } catch (err) {
    console.warn('AI auto-title generation failed, falling back to local heuristic title extraction:', err);
  }

  // 2. Offline Fallback Title Heuristic
  const firstHeading = headings[0]?.heading || '';
  if (!firstHeading) return null;

  // Clean first heading into a concise presentation title
  let fallback = firstHeading
    .replace(/^intro(duction)?\s+to\s+/i, 'Introduction to ')
    .replace(/[:\-–—].*$/, '') // Trim subtitles after colon or dash
    .trim();

  // Limit to 6 words if too long
  const words = fallback.split(/\s+/);
  if (words.length > 7) {
    fallback = words.slice(0, 6).join(' ');
  }

  // Capitalize properly
  fallback = fallback
    .split(' ')
    .map((w, idx) => {
      const lower = w.toLowerCase();
      if (idx > 0 && ['and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'the', 'a', 'an'].includes(lower)) {
        return lower;
      }
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');

  return fallback.length >= 3 ? fallback : null;
}

/**
 * Inspects the lesson document. If the document is currently untitled and contains
 * slide headings, asks AI to determine the optimal topic and sets the document title.
 */
export async function autoNamePresentationIfUntitled(
  lesson: LessonDocument,
  dispatch: React.Dispatch<DocumentAction>,
  options?: {
    setToast?: (msg: string) => void;
    manager?: typeof aiProviderManager;
    force?: boolean;
  }
): Promise<string | null> {
  if (!lesson) return null;

  // Only auto-name if the lesson is currently untitled (or force is specified)
  if (!options?.force && !isUntitledLesson(lesson.meta?.title)) {
    return null;
  }

  const headings = extractAllSlideHeadings(lesson.pages);
  if (headings.length === 0) {
    return null;
  }

  const optimizedTitle = await generateOptimizedTopicTitle(
    headings,
    lesson.meta?.subject,
    options?.manager
  );

  if (optimizedTitle && isUntitledLesson(lesson.meta?.title)) {
    dispatch({ type: 'SET_TITLE', title: optimizedTitle });
    if (typeof document !== 'undefined') {
      document.title = `${optimizedTitle} - SmartNoteAI`;
    }
    options?.setToast?.(`✨ Auto-named presentation: "${optimizedTitle}"`);
    return optimizedTitle;
  }

  return null;
}
