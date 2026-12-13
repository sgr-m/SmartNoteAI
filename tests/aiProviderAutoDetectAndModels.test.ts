import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AI_PROVIDER_CATALOG,
  detectProviderFromApiKey,
  isLikelyChatModelId,
} from '../src/shared/aiProviderCatalog';
import { AIProviderManager } from '../src/renderer/services/aiPresentation/aiProviderManager';

describe('AI Provider Catalog, Auto-Detection & Live Model Fetching', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
  });

  it('exposes expanded AI service providers in catalog', () => {
    const ids = AI_PROVIDER_CATALOG.map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'gemini',
        'openai',
        'anthropic',
        'groq',
        'deepseek',
        'openrouter',
        'xai',
        'mistral',
        'perplexity',
        'ollama',
        'custom-openai',
      ])
    );
  });

  it('auto-detects AI provider from API key prefixes', () => {
    expect(detectProviderFromApiKey('AIzaSyD-ExampleGeminiKey123456')?.provider).toBe('gemini');
    expect(detectProviderFromApiKey('sk-ant-api03-abcdef123456')?.provider).toBe('anthropic');
    expect(detectProviderFromApiKey('gsk_1234567890abcdefghij')?.provider).toBe('groq');
    expect(detectProviderFromApiKey('sk-or-v1-1234567890abcdef')?.provider).toBe('openrouter');
    expect(detectProviderFromApiKey('xai-1234567890abcdef')?.provider).toBe('xai');
    expect(detectProviderFromApiKey('pplx-1234567890abcdef')?.provider).toBe('perplexity');
    expect(detectProviderFromApiKey('sk-proj-1234567890abcdef')?.provider).toBe('openai');
    expect(detectProviderFromApiKey('sk-generic123456789012345', 'deepseek')?.provider).toBe('deepseek');
  });

  it('filters out non-chat model IDs cleanly while preserving LLM chat models', () => {
    expect(isLikelyChatModelId('openai', 'gpt-4o-mini')).toBe(true);
    expect(isLikelyChatModelId('openai', 'o3-mini')).toBe(true);
    expect(isLikelyChatModelId('openai', 'text-embedding-3-large')).toBe(false);
    expect(isLikelyChatModelId('openai', 'whisper-1')).toBe(false);
    expect(isLikelyChatModelId('openai', 'dall-e-3')).toBe(false);
    expect(isLikelyChatModelId('groq', 'llama-3.3-70b-versatile')).toBe(true);
    expect(isLikelyChatModelId('anthropic', 'claude-sonnet-4-20250514')).toBe(true);
  });

  it('fetches live models from an entered Groq API key via autoDetectProviderAndModels', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { id: 'llama-3.3-70b-versatile' },
          { id: 'mixtral-8x7b-32768' },
          { id: 'whisper-large-v3' },
        ],
      }),
    });

    const manager = new AIProviderManager();
    const res = await manager.autoDetectProviderAndModels('gsk_testGroqKey1234567890', 'openai');

    expect(res.success).toBe(true);
    expect(res.detectedProvider).toBe('groq');
    expect(res.models.map((m) => m.id)).toEqual([
      'llama-3.3-70b-versatile',
      'mixtral-8x7b-32768',
    ]);
  });

  it('probes DeepSeek fallback when a generic sk- key is rejected by OpenAI', async () => {
    global.fetch = vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('api.openai.com')) {
        return {
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          text: async () => 'Incorrect API key provided',
        };
      }
      if (String(url).includes('api.deepseek.com')) {
        return {
          ok: true,
          json: async () => ({
            data: [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }],
          }),
        };
      }
      return { ok: false, status: 404, statusText: 'Not Found', text: async () => '' };
    });

    const manager = new AIProviderManager();
    const res = await manager.autoDetectProviderAndModels('sk-deepseekkey1234567890abcdef', 'openai');

    expect(res.success).toBe(true);
    expect(res.detectedProvider).toBe('deepseek');
    expect(res.models.map((m) => m.id)).toEqual(['deepseek-chat', 'deepseek-reasoner']);
  });
});
