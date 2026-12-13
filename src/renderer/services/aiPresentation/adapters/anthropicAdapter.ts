/**
 * anthropicAdapter.ts — Anthropic Claude Messages API Adapter
 */

import { AIModelInfo, AIProviderType } from '../../../../shared/aiPresentationTypes';
import {
  AIConnectionTestOptions,
  AIConnectionTestResult,
  AIListModelsOptions,
  AIProviderAdapter,
  AIStructuredGenerationRequest,
  AIStructuredGenerationResponse,
  AITextGenerationRequest,
  AITextGenerationResponse,
  extractJsonFromResponse,
  fetchWithTimeout,
  sanitizeErrorMessage,
} from './providerAdapter';

export const ANTHROPIC_DEFAULT_ENDPOINT = 'https://api.anthropic.com/v1';
export const ANTHROPIC_DEFAULT_MODEL = 'claude-sonnet-4-20250514';

export class AnthropicAdapter implements AIProviderAdapter {
  readonly provider: AIProviderType = 'anthropic';
  readonly defaultEndpoint: string = ANTHROPIC_DEFAULT_ENDPOINT;
  readonly defaultModel: string = ANTHROPIC_DEFAULT_MODEL;

  private resolveEndpoint(endpoint?: string): string {
    return (endpoint?.trim() || this.defaultEndpoint).replace(/\/+$/, '');
  }

  async testConnection(options?: AIConnectionTestOptions): Promise<AIConnectionTestResult> {
    const apiKey = options?.apiKey?.trim();
    if (!apiKey) {
      return {
        success: false,
        provider: this.provider,
        error: 'Anthropic API key is missing. Please configure your API key in Settings.',
      };
    }

    const endpoint = this.resolveEndpoint(options?.endpoint);
    const startTime = Date.now();
    try {
      const response = await fetchWithTimeout(
        `${endpoint}/models?limit=100`,
        {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
        },
        options?.timeoutMs || 15000,
        options?.signal
      );

      const latencyMs = Date.now() - startTime;
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Anthropic API returned status ${response.status}: ${body || response.statusText}`);
      }

      const json = await response.json();
      const models: string[] = Array.isArray(json?.data)
        ? json.data.map((m: { id?: string }) => m?.id || '').filter(Boolean).slice(0, 40)
        : [];

      return {
        success: true,
        provider: this.provider,
        latencyMs,
        models,
      };
    } catch (err) {
      return {
        success: false,
        provider: this.provider,
        error: sanitizeErrorMessage(err, apiKey),
      };
    }
  }

  async listModels(options?: AIListModelsOptions): Promise<AIModelInfo[]> {
    const apiKey = options?.apiKey?.trim();
    if (!apiKey) return [];

    const endpoint = this.resolveEndpoint(options?.endpoint);
    try {
      const response = await fetchWithTimeout(
        `${endpoint}/models?limit=100`,
        {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
        },
        options?.timeoutMs || 15000,
        options?.signal
      );

      if (!response.ok) return [];
      const json = await response.json();
      const raw = Array.isArray(json?.data) ? json.data : [];
      return raw
        .filter((item: any) => item && typeof item.id === 'string')
        .map((item: any) => ({
          id: item.id,
          name: item.display_name ? `${item.display_name} (${item.id})` : item.id,
          provider: 'anthropic' as AIProviderType,
          isLocal: false,
        }));
    } catch {
      return [];
    }
  }

  async generateText(request: AITextGenerationRequest): Promise<AITextGenerationResponse> {
    const apiKey = request.apiKey?.trim();
    const model = request.model?.trim() || this.defaultModel;
    if (!apiKey) {
      return {
        success: false,
        text: '',
        model,
        provider: this.provider,
        error: 'Anthropic API key is missing.',
      };
    }

    const endpoint = this.resolveEndpoint(request.endpoint);
    const bodyPayload: Record<string, unknown> = {
      model,
      max_tokens: request.maxTokens || 4096,
      temperature: typeof request.temperature === 'number' ? request.temperature : 0.7,
      messages: [{ role: 'user', content: request.prompt }],
    };
    if (request.systemPrompt?.trim()) {
      bodyPayload.system = request.systemPrompt.trim();
    }

    try {
      const response = await fetchWithTimeout(
        `${endpoint}/messages`,
        {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bodyPayload),
        },
        request.timeoutMs || 45000,
        request.signal
      );

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Anthropic API returned status ${response.status}: ${body || response.statusText}`);
      }

      const json = await response.json();
      const parts = Array.isArray(json?.content)
        ? json.content.filter((b: any) => b?.type === 'text' && typeof b.text === 'string').map((b: any) => b.text)
        : [];
      return {
        success: true,
        text: parts.join('\n'),
        model: json?.model || model,
        provider: this.provider,
      };
    } catch (err) {
      return {
        success: false,
        text: '',
        model,
        provider: this.provider,
        error: sanitizeErrorMessage(err, apiKey),
      };
    }
  }

  async generateStructuredJson<T = unknown>(
    request: AIStructuredGenerationRequest
  ): Promise<AIStructuredGenerationResponse<T>> {
    const baseSystem = request.systemPrompt ? `${request.systemPrompt}\n\n` : '';
    const sys = `${baseSystem}IMPORTANT: Return strictly valid JSON matching the requested schema. Do not wrap in markdown code fences.`;
    const res = await this.generateText({
      ...request,
      systemPrompt: sys,
      temperature: typeof request.temperature === 'number' ? request.temperature : 0.4,
    });
    if (!res.success) {
      return {
        success: false,
        data: null,
        rawText: res.text,
        model: res.model,
        provider: this.provider,
        error: res.error,
      };
    }
    const extracted = extractJsonFromResponse<T>(res.text);
    if (extracted.error || extracted.data === null) {
      return {
        success: false,
        data: null,
        rawText: res.text,
        model: res.model,
        provider: this.provider,
        error: extracted.error || 'Failed to parse JSON from Anthropic response.',
      };
    }
    return {
      success: true,
      data: extracted.data,
      rawText: res.text,
      model: res.model,
      provider: this.provider,
    };
  }
}
