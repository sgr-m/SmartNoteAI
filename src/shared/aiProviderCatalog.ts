/**
 * aiProviderCatalog.ts — Unified AI Service Provider Metadata, Endpoint Mapping & API Key Auto-Detection
 */

import type { AIProviderType } from './aiPresentationTypes';

export interface AIProviderMeta {
  id: AIProviderType;
  name: string;
  selectLabel: string;
  defaultEndpoint: string;
  defaultModel: string;
  requiresKey: boolean;
  isOpenAICompatible: boolean;
  keyPlaceholder: string;
  description: string;
}

export const AI_PROVIDER_CATALOG: AIProviderMeta[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    selectLabel: 'Google Gemini (Flash / Pro)',
    defaultEndpoint: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    requiresKey: true,
    isOpenAICompatible: false,
    keyPlaceholder: 'AIza...',
    description: 'Google AI Studio / Gemini models',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    selectLabel: 'OpenAI (GPT-4o / o-Series)',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'sk-proj-... or sk-...',
    description: 'OpenAI ChatGPT & reasoning models',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    selectLabel: 'Anthropic Claude (Sonnet / Haiku / Opus)',
    defaultEndpoint: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-20250514',
    requiresKey: true,
    isOpenAICompatible: false,
    keyPlaceholder: 'sk-ant-...',
    description: 'Anthropic Claude Messages API',
  },
  {
    id: 'groq',
    name: 'Groq',
    selectLabel: 'Groq (Ultra-Fast LPU Inference)',
    defaultEndpoint: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'gsk_...',
    description: 'High-speed Llama, Mixtral & Qwen inference on Groq',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    selectLabel: 'DeepSeek (Chat / Reasoner)',
    defaultEndpoint: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'sk-...',
    description: 'DeepSeek V3 / R1 API',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    selectLabel: 'OpenRouter (Multi-Provider Gateway)',
    defaultEndpoint: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'sk-or-v1-...',
    description: 'Unified API across 100+ models',
  },
  {
    id: 'xai',
    name: 'xAI Grok',
    selectLabel: 'xAI Grok',
    defaultEndpoint: 'https://api.x.ai/v1',
    defaultModel: 'grok-3-mini',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'xai-...',
    description: 'xAI Grok API',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    selectLabel: 'Mistral AI',
    defaultEndpoint: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-large-latest',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'Enter Mistral API key...',
    description: 'Mistral & Codestral models',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    selectLabel: 'Perplexity (Sonar Search LLMs)',
    defaultEndpoint: 'https://api.perplexity.ai',
    defaultModel: 'sonar',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'pplx-...',
    description: 'Web-grounded Sonar models',
  },
  {
    id: 'ollama',
    name: 'Local Ollama',
    selectLabel: 'Local Ollama (100% Offline — No API Key)',
    defaultEndpoint: 'http://localhost:11434',
    defaultModel: 'llama3.2',
    requiresKey: false,
    isOpenAICompatible: false,
    keyPlaceholder: '',
    description: 'Local offline Ollama daemon',
  },
  {
    id: 'custom-openai',
    name: 'Custom OpenAI-Compatible',
    selectLabel: 'Custom OpenAI-Compatible Endpoint',
    defaultEndpoint: '',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
    isOpenAICompatible: true,
    keyPlaceholder: 'Enter provider API key...',
    description: 'Together, Fireworks, LM Studio, vLLM, or custom base URL',
  },
];

const CATALOG_MAP = new Map<string, AIProviderMeta>(AI_PROVIDER_CATALOG.map((p) => [p.id, p]));

export function getAIProviderMeta(provider: string): AIProviderMeta {
  const norm = (provider || 'openai').trim().toLowerCase();
  return CATALOG_MAP.get(norm) || CATALOG_MAP.get('openai')!;
}

export interface DetectedProviderResult {
  provider: AIProviderType;
  confidence: 'high' | 'medium';
  reason: string;
}

/**
 * Inspects a pasted/typed API key and detects the matching AI service provider.
 */
export function detectProviderFromApiKey(
  rawKey: string,
  currentProvider?: AIProviderType
): DetectedProviderResult | null {
  const key = (rawKey || '').trim();
  if (key.length < 4) return null;

  if (key.startsWith('AIza')) {
    return {
      provider: 'gemini',
      confidence: 'high',
      reason: 'Google Gemini key detected (AIza...)',
    };
  }
  if (key.startsWith('sk-ant-')) {
    return {
      provider: 'anthropic',
      confidence: 'high',
      reason: 'Anthropic Claude key detected (sk-ant-...)',
    };
  }
  if (key.startsWith('gsk_')) {
    return {
      provider: 'groq',
      confidence: 'high',
      reason: 'Groq key detected (gsk_...)',
    };
  }
  if (key.startsWith('sk-or-v1-') || key.startsWith('sk-or-')) {
    return {
      provider: 'openrouter',
      confidence: 'high',
      reason: 'OpenRouter key detected (sk-or-...)',
    };
  }
  if (key.startsWith('xai-')) {
    return {
      provider: 'xai',
      confidence: 'high',
      reason: 'xAI Grok key detected (xai-...)',
    };
  }
  if (key.startsWith('pplx-')) {
    return {
      provider: 'perplexity',
      confidence: 'high',
      reason: 'Perplexity key detected (pplx-...)',
    };
  }
  if (key.startsWith('sk-proj-') || key.startsWith('sk-svcacct-') || key.startsWith('sk-None-')) {
    return {
      provider: 'openai',
      confidence: 'high',
      reason: 'OpenAI project/service key detected (sk-proj-...)',
    };
  }
  if (key.startsWith('sk-') && key.length >= 16) {
    if (currentProvider === 'deepseek' || currentProvider === 'custom-openai') {
      return {
        provider: currentProvider,
        confidence: 'medium',
        reason: `Compatible sk- key for ${getAIProviderMeta(currentProvider).name}`,
      };
    }
    return {
      provider: 'openai',
      confidence: 'medium',
      reason: 'Standard sk- key detected (OpenAI / DeepSeek compatible)',
    };
  }

  return null;
}

const NON_CHAT_MODEL_SUBSTRINGS = [
  'embedding',
  'text-embedding',
  'whisper',
  'tts-',
  'dall-e',
  'moderation',
  'omni-moderation',
  'babbage',
  'davinci-002',
  'sora',
  'realtime',
  'transcribe',
  'gpt-image',
];

export function isLikelyChatModelId(provider: string, modelId: string): boolean {
  const id = (modelId || '').toLowerCase();
  if (!id) return false;
  if (NON_CHAT_MODEL_SUBSTRINGS.some((tok) => id.includes(tok))) {
    return false;
  }
  if (provider === 'openai') {
    if (id.includes('audio') && !id.includes('gpt-4o')) return false;
  }
  return true;
}
