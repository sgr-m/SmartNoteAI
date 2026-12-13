/**
 * SettingsModal — Preferences and Plugin Management (Section 4.2 #10)
 * Themes, Toolbar position, Stylus smoothing, Autosave, Plugins
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import { aiProviderManager } from '../services/aiPresentation/aiProviderManager';
import { AIModelInfo, AIProviderType } from '../../shared/aiPresentationTypes';
import {
  AI_PROVIDER_CATALOG,
  detectProviderFromApiKey,
  getAIProviderMeta,
} from '../../shared/aiProviderCatalog';
import { isWebDemoMode } from '../utils/webDemoMode';
import {
  MasterPromptTask,
  MasterPromptProfile,
  MASTER_PROMPT_TASKS,
  getAllPromptProfiles,
  getActivePromptProfile,
  setActivePromptProfile,
  duplicatePromptProfile,
  saveCustomPromptProfile,
  deleteCustomPromptProfile,
  resetToDefaultPrompt,
} from '../services/masterPromptService';
import './SettingsModal.css';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps): React.ReactElement {
  const webDemo = isWebDemoMode();
  const { toolState, setPenStyle, toolbarScale, setToolbarScale } = useAppContext();
  const [activeTab, setActiveTab] = useState<'general' | 'stylus' | 'plugins' | 'ai' | 'prompts'>('general');

  // Local settings state
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toolbarPosition, setToolbarPosition] = useState<'bottom' | 'top' | 'side'>('bottom');
  const [autosaveMinutes, setAutosaveMinutes] = useState(3);
  const [smoothing, setSmoothing] = useState(toolState.penStyle.smoothing || 0.7);
  const [pressureSensitivity, setPressureSensitivity] = useState(toolState.penStyle.pressureSensitive);
  const [palmRejection, setPalmRejection] = useState(true);

  // AI Provider settings state (TASK-105)
  const [aiProvider, setAiProvider] = useState<AIProviderType>(aiProviderManager.getActiveProvider());
  const [aiKeyInput, setAiKeyInput] = useState('');
  const [configuredProviders, setConfiguredProviders] = useState<Set<string>>(new Set());
  const [selectedModel, setSelectedModel] = useState(aiProviderManager.getSelectedModel());
  const [customEndpoint, setCustomEndpoint] = useState(aiProviderManager.getCustomEndpoint());
  const [timeoutSec, setTimeoutSec] = useState(Math.round(aiProviderManager.getTimeoutMs() / 1000));
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<{ success: boolean; message: string } | null>(null);
  const [keyFeedback, setKeyFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [liveModels, setLiveModels] = useState<AIModelInfo[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [autoDetectNotice, setAutoDetectNotice] = useState<string | null>(null);
  const discoveryRequestIdRef = useRef(0);

  // Master AI Prompts Management State
  const [selectedPromptTask, setSelectedPromptTask] = useState<MasterPromptTask>('enhanceSlide');
  const [promptProfiles, setPromptProfiles] = useState<MasterPromptProfile[]>(() => getAllPromptProfiles('enhanceSlide'));
  const [activeProfile, setActiveProfile] = useState<MasterPromptProfile>(() => getActivePromptProfile('enhanceSlide'));
  const [editorName, setEditorName] = useState(activeProfile.name);
  const [editorDescription, setEditorDescription] = useState(activeProfile.description);
  const [editorText, setEditorText] = useState(activeProfile.promptText);
  const [promptFeedback, setPromptFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const handleTaskSwitch = (task: MasterPromptTask) => {
    setSelectedPromptTask(task);
    const profiles = getAllPromptProfiles(task);
    const active = getActivePromptProfile(task);
    setPromptProfiles(profiles);
    setActiveProfile(active);
    setEditorName(active.name);
    setEditorDescription(active.description);
    setEditorText(active.promptText);
    setPromptFeedback(null);
  };

  const handleProfileSelect = (profileId: string) => {
    const prof = promptProfiles.find((p) => p.id === profileId);
    if (prof) {
      setActiveProfile(prof);
      setEditorName(prof.name);
      setEditorDescription(prof.description);
      setEditorText(prof.promptText);
      setActivePromptProfile(selectedPromptTask, prof.id);
      setPromptFeedback({
        type: 'info',
        message: `Activated profile: "${prof.name}".`,
      });
    }
  };

  const handleDuplicateProfile = () => {
    try {
      const cloned = duplicatePromptProfile(activeProfile.id);
      const updatedList = getAllPromptProfiles(selectedPromptTask);
      setPromptProfiles(updatedList);
      setActiveProfile(cloned);
      setEditorName(cloned.name);
      setEditorDescription(cloned.description);
      setEditorText(cloned.promptText);
      setPromptFeedback({
        type: 'success',
        message: `Created working copy "${cloned.name}". You can now customize and save it.`,
      });
    } catch (err: any) {
      setPromptFeedback({
        type: 'error',
        message: err?.message || 'Failed to duplicate profile.',
      });
    }
  };

  const handlePromptTextChange = (newText: string) => {
    if (activeProfile.isDefault) {
      // Protection: if default, create a duplicate working copy on edit
      const cloned = duplicatePromptProfile(activeProfile.id);
      cloned.promptText = newText;
      saveCustomPromptProfile(cloned);
      const updatedList = getAllPromptProfiles(selectedPromptTask);
      setPromptProfiles(updatedList);
      setActiveProfile(cloned);
      setEditorName(cloned.name);
      setEditorDescription(cloned.description);
      setEditorText(newText);
      setPromptFeedback({
        type: 'info',
        message: '🔒 Built-in Master Prompt is protected. Created a custom working copy for you to customize!',
      });
    } else {
      setEditorText(newText);
    }
  };

  const handlePromptNameChange = (newName: string) => {
    if (activeProfile.isDefault) {
      const cloned = duplicatePromptProfile(activeProfile.id, newName);
      saveCustomPromptProfile(cloned);
      const updatedList = getAllPromptProfiles(selectedPromptTask);
      setPromptProfiles(updatedList);
      setActiveProfile(cloned);
      setEditorName(cloned.name);
      setEditorDescription(cloned.description);
      setEditorText(cloned.promptText);
      setPromptFeedback({
        type: 'info',
        message: '🔒 Built-in Master Prompt is protected. Created a custom working copy for you to customize!',
      });
    } else {
      setEditorName(newName);
    }
  };

  const handleSavePrompt = () => {
    if (activeProfile.isDefault) {
      handleDuplicateProfile();
      return;
    }

    const updatedProfile: MasterPromptProfile = {
      ...activeProfile,
      name: editorName.trim() || 'Custom Prompt',
      description: editorDescription.trim(),
      promptText: editorText,
    };

    saveCustomPromptProfile(updatedProfile);
    setActivePromptProfile(selectedPromptTask, updatedProfile.id);
    const updatedList = getAllPromptProfiles(selectedPromptTask);
    setPromptProfiles(updatedList);
    setActiveProfile(updatedProfile);
    setPromptFeedback({
      type: 'success',
      message: `Prompt profile "${updatedProfile.name}" saved & activated!`,
    });
  };

  const handleDeletePrompt = () => {
    if (activeProfile.isDefault) return;
    if (confirm(`Are you sure you want to delete custom profile "${activeProfile.name}"?`)) {
      deleteCustomPromptProfile(activeProfile.id);
      const updatedList = getAllPromptProfiles(selectedPromptTask);
      const active = getActivePromptProfile(selectedPromptTask);
      setPromptProfiles(updatedList);
      setActiveProfile(active);
      setEditorName(active.name);
      setEditorDescription(active.description);
      setEditorText(active.promptText);
      setPromptFeedback({
        type: 'info',
        message: `Deleted custom profile. Reverted to "${active.name}".`,
      });
    }
  };

  const handleResetToDefault = () => {
    resetToDefaultPrompt(selectedPromptTask);
    const updatedList = getAllPromptProfiles(selectedPromptTask);
    const def = getActivePromptProfile(selectedPromptTask);
    setPromptProfiles(updatedList);
    setActiveProfile(def);
    setEditorName(def.name);
    setEditorDescription(def.description);
    setEditorText(def.promptText);
    setPromptFeedback({
      type: 'info',
      message: `Reset active prompt for this task back to default.`,
    });
  };

  const refreshConfiguredProviders = useCallback(async () => {
    try {
      const list = await aiProviderManager.listConfiguredProviders();
      setConfiguredProviders(new Set(list.map((p) => p.toLowerCase())));
    } catch {
      // Ignore if IPC unavailable
    }
  }, []);

  const fetchLiveModelsForProvider = useCallback(
    async (provider: AIProviderType, options?: { apiKey?: string; endpoint?: string; allowAutoProbe?: boolean }) => {
      const reqId = ++discoveryRequestIdRef.current;
      setFetchingModels(true);
      setConnResult(null);

      try {
        if (options?.apiKey && options.allowAutoProbe) {
          const probe = await aiProviderManager.autoDetectProviderAndModels(options.apiKey, provider);
          if (reqId !== discoveryRequestIdRef.current) return;

          if (probe.detectedProvider !== provider) {
            setAiProvider(probe.detectedProvider);
            setCustomEndpoint(aiProviderManager.getCustomEndpoint(probe.detectedProvider));
          }
          if (probe.detectionReason) {
            setAutoDetectNotice(probe.detectionReason);
          }

          if (probe.success) {
            setLiveModels(probe.models);
            const curModel = aiProviderManager.getSelectedModel(probe.detectedProvider);
            const chosen =
              probe.models.some((m) => m.id === curModel)
                ? curModel
                : probe.models[0]?.id || getAIProviderMeta(probe.detectedProvider).defaultModel;
            setSelectedModel(chosen);
            setConnResult({
              success: true,
              message: `Verified key (${probe.latencyMs || 0}ms) — ${probe.models.length} models available.`,
            });
          } else {
            setLiveModels([]);
            setConnResult({
              success: false,
              message: probe.error || 'Could not fetch models with this API key.',
            });
          }
          return;
        }

        const res = await aiProviderManager.discoverLiveModels(provider, {
          apiKey: options?.apiKey,
          customEndpoint: options?.endpoint,
        });
        if (reqId !== discoveryRequestIdRef.current) return;

        if (res.success) {
          setLiveModels(res.models);
          const curModel = aiProviderManager.getSelectedModel(provider);
          const chosen =
            res.models.some((m) => m.id === curModel)
              ? curModel
              : res.models[0]?.id || getAIProviderMeta(provider).defaultModel;
          setSelectedModel(chosen);
          setConnResult({
            success: true,
            message: res.warning || `Connected (${res.latencyMs || 0}ms) — ${res.models.length} models available.`,
          });
        } else {
          setLiveModels([]);
          setConnResult({
            success: false,
            message: res.error || 'Connection check failed.',
          });
        }
      } catch (err: any) {
        if (reqId !== discoveryRequestIdRef.current) return;
        setLiveModels([]);
        setConnResult({
          success: false,
          message: err?.message || 'Failed to fetch available models.',
        });
      } finally {
        if (reqId === discoveryRequestIdRef.current) {
          setFetchingModels(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    refreshConfiguredProviders();
  }, [refreshConfiguredProviders]);

  // Automatically fetch live models when opening the AI tab for an already-configured provider or Ollama
  useEffect(() => {
    if (activeTab !== 'ai') return;
    if (aiKeyInput.trim()) return;

    if (aiProvider === 'ollama') {
      fetchLiveModelsForProvider('ollama', { endpoint: customEndpoint });
      return;
    }

    let cancelled = false;
    aiProviderManager.hasApiKey(aiProvider).then((hasKey) => {
      if (cancelled) return;
      if (hasKey) {
        fetchLiveModelsForProvider(aiProvider, { endpoint: customEndpoint });
      } else {
        setLiveModels([]);
        setConnResult(null);
      }
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeTab, aiProvider]);

  // Auto-detect provider and automatically fetch available models whenever a new API key is entered
  useEffect(() => {
    if (activeTab !== 'ai' || aiProvider === 'ollama') return;
    const trimmed = aiKeyInput.trim();
    if (trimmed.length < 14) return;

    const timer = window.setTimeout(() => {
      fetchLiveModelsForProvider(aiProvider, {
        apiKey: trimmed,
        endpoint: aiProvider === 'custom-openai' ? customEndpoint : undefined,
        allowAutoProbe: aiProvider !== 'custom-openai',
      });
    }, 550);

    return () => window.clearTimeout(timer);
  }, [aiKeyInput, activeTab]);

  const handleProviderChange = (newProvider: AIProviderType) => {
    setAiProvider(newProvider);
    setSelectedModel(aiProviderManager.getSelectedModel(newProvider));
    setCustomEndpoint(aiProviderManager.getCustomEndpoint(newProvider));
    setLiveModels([]);
    setConnResult(null);
    setKeyFeedback(null);
    setAutoDetectNotice(null);
  };

  const handleKeyInputChange = (rawVal: string) => {
    setAiKeyInput(rawVal);
    setKeyFeedback(null);
    const detected = detectProviderFromApiKey(rawVal, aiProvider);
    if (detected) {
      setAutoDetectNotice(detected.reason);
      if (detected.confidence === 'high' && detected.provider !== aiProvider && aiProvider !== 'custom-openai') {
        setAiProvider(detected.provider);
        setCustomEndpoint(aiProviderManager.getCustomEndpoint(detected.provider));
        setSelectedModel(aiProviderManager.getSelectedModel(detected.provider));
        setLiveModels([]);
        setConnResult(null);
      }
    } else {
      setAutoDetectNotice(null);
    }
  };

  const handleSaveApiKey = async (): Promise<boolean> => {
    const trimmed = aiKeyInput.trim();
    if (!trimmed) return false;

    // Ensure key saves under detected provider if high-confidence match exists
    const detected = detectProviderFromApiKey(trimmed, aiProvider);
    const targetProvider =
      detected && detected.confidence === 'high' && aiProvider !== 'custom-openai'
        ? detected.provider
        : aiProvider;

    try {
      const res = await aiProviderManager.saveApiKey(targetProvider, trimmed);
      if (res.success) {
        if (targetProvider !== aiProvider) {
          setAiProvider(targetProvider);
          setCustomEndpoint(aiProviderManager.getCustomEndpoint(targetProvider));
        }
        setAiKeyInput('');
        localStorage.removeItem(`smartboard_discovered_models_${targetProvider}`);
        setKeyFeedback({
          type: 'success',
          message: `API key encrypted and stored for ${getAIProviderMeta(targetProvider).name}. Fetching live models...`,
        });
        await refreshConfiguredProviders();
        await fetchLiveModelsForProvider(targetProvider, {
          endpoint: targetProvider === 'custom-openai' ? customEndpoint : undefined,
        });
        return true;
      } else {
        setKeyFeedback({
          type: 'error',
          message: res.error || 'Failed to securely store API key.',
        });
        return false;
      }
    } catch (err: any) {
      setKeyFeedback({
        type: 'error',
        message: err?.message || 'Error communicating with credential service.',
      });
      return false;
    }
  };

  const handleDeleteApiKey = async () => {
    try {
      await aiProviderManager.deleteApiKey(aiProvider);
      localStorage.removeItem(`smartboard_discovered_models_${aiProvider}`);
      localStorage.removeItem(`smartboard_model_${aiProvider}`);
      await refreshConfiguredProviders();
      setLiveModels([]);
      setAutoDetectNotice(null);
      setKeyFeedback({
        type: 'success',
        message: `API key removed for ${getAIProviderMeta(aiProvider).name}.`,
      });
      setConnResult(null);
    } catch {
      setKeyFeedback({
        type: 'error',
        message: 'Failed to remove API key.',
      });
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnResult(null);
    try {
      if (aiKeyInput.trim() && aiProvider !== 'ollama') {
        await fetchLiveModelsForProvider(aiProvider, {
          apiKey: aiKeyInput.trim(),
          endpoint: aiProvider === 'custom-openai' ? customEndpoint : undefined,
          allowAutoProbe: aiProvider !== 'custom-openai',
        });
      } else {
        await fetchLiveModelsForProvider(aiProvider, {
          endpoint: customEndpoint,
        });
      }
    } finally {
      setTestingConn(false);
    }
  };

  const handleSave = async () => {
    setPenStyle({
      smoothing,
      pressureSensitive: pressureSensitivity,
    });
    // Apply theme
    document.documentElement.setAttribute('data-theme', theme);

    if (!webDemo) {
      if (aiKeyInput.trim() && aiProvider !== 'ollama') {
        await handleSaveApiKey();
      }

      // Save AI non-secret preferences & synchronize smartboard localStorage keys
      aiProviderManager.setActiveProvider(aiProvider);
      aiProviderManager.setSelectedModel(selectedModel, aiProvider);
      aiProviderManager.setCustomEndpoint(customEndpoint, aiProvider);
      aiProviderManager.setTimeoutMs(timeoutSec * 1000);

      if (selectedModel.trim()) {
        localStorage.setItem(`smartboard_model_${aiProvider}`, selectedModel.trim());
        localStorage.setItem('smartboard_active_model_key', `${aiProvider}:${selectedModel.trim()}`);
      }
    }

    onClose();
  };

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-modal-header">
          <div className="settings-title-group">
            <span className="settings-icon">⚙️</span>
            <div>
              <h3>Application Settings & Plugins</h3>
              <p>Configure stylus dynamics, workspace layout, and extensions</p>
            </div>
          </div>
          <button className="settings-close" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="settings-tabs">
          <button
            className={`settings-tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            🎨 Workspace & Display
          </button>
          <button
            className={`settings-tab-btn ${activeTab === 'stylus' ? 'active' : ''}`}
            onClick={() => setActiveTab('stylus')}
          >
            ✏️ Stylus & Drawing Engine
          </button>
          <button
            className={`settings-tab-btn ${activeTab === 'plugins' ? 'active' : ''}`}
            onClick={() => setActiveTab('plugins')}
          >
            🔌 Plugins & Extensions
          </button>
          {!webDemo && (
            <>
              <button
                className={`settings-tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
                onClick={() => setActiveTab('ai')}
              >
                🤖 AI Teaching Assistant
              </button>
              <button
                className={`settings-tab-btn ${activeTab === 'prompts' ? 'active' : ''}`}
                onClick={() => setActiveTab('prompts')}
              >
                ✨ Master AI Prompts
              </button>
            </>
          )}
        </div>

        {/* Content */}
        <div className="settings-body">
          {activeTab === 'general' && (
            <div className="settings-section">
              <div className="setting-row">
                <div>
                  <div className="setting-label">Interface Theme</div>
                  <div className="setting-desc">Switch between modern classroom dark and light themes</div>
                </div>
                <select
                  className="setting-select"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                >
                  <option value="dark">Dark Theme (Eye Comfort)</option>
                  <option value="light">Light Theme (Classic Whiteboard)</option>
                </select>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">Toolbar & Icon Size</div>
                  <div className="setting-desc">Scale toolbars, buttons, and icons to fit your display (recommended compact for 1366×768)</div>
                </div>
                <select
                  className="setting-select"
                  value={toolbarScale}
                  onChange={(e) => setToolbarScale(e.target.value as 'compact' | 'standard' | 'large')}
                >
                  <option value="compact">Compact (Recommended for 1366×768 / Laptops)</option>
                  <option value="standard">Standard (Default / 1080p Full HD)</option>
                  <option value="large">Large (High-DPI / 4K Interactive Smartboards)</option>
                </select>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">Toolbar Docking Location</div>
                  <div className="setting-desc">Place smartboard tools at bottom (recommended), top, or side</div>
                </div>
                <select
                  className="setting-select"
                  value={toolbarPosition}
                  onChange={(e) => setToolbarPosition(e.target.value as 'bottom' | 'top' | 'side')}
                >
                  <option value="bottom">Bottom Dock (Reference Standard)</option>
                  <option value="top">Top Dock</option>
                  <option value="side">Left Side Dock</option>
                </select>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">Automatic Background Lesson Recovery</div>
                  <div className="setting-desc">Save emergency backups periodically to prevent data loss</div>
                </div>
                <select
                  className="setting-select"
                  value={autosaveMinutes}
                  onChange={(e) => setAutosaveMinutes(Number(e.target.value))}
                >
                  <option value={1}>Every 1 minute</option>
                  <option value={3}>Every 3 minutes (Default)</option>
                  <option value={5}>Every 5 minutes</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'stylus' && (
            <div className="settings-section">
              <div className="setting-row">
                <div>
                  <div className="setting-label">Stroke Smoothing & Interpolation</div>
                  <div className="setting-desc">Catmull-Rom spline curve smoothing level (0 to 1)</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={smoothing}
                    onChange={(e) => setSmoothing(Number(e.target.value))}
                  />
                  <span style={{ fontSize: 13, color: '#38bdf8', minWidth: 32 }}>
                    {Math.round(smoothing * 100)}%
                  </span>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">Stylus Hardware Pressure Sensitivity</div>
                  <div className="setting-desc">Map pen tip pressure to dynamic stroke width</div>
                </div>
                <input
                  type="checkbox"
                  checked={pressureSensitivity}
                  onChange={(e) => setPressureSensitivity(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-label">Hardware Palm Rejection</div>
                  <div className="setting-desc">Ignore accidental touch touches while active pen is detected</div>
                </div>
                <input
                  type="checkbox"
                  checked={palmRejection}
                  onChange={(e) => setPalmRejection(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
              </div>
            </div>
          )}

          {activeTab === 'plugins' && (
            <div className="settings-section">
              <div className="plugin-card">
                <div className="plugin-info">
                  <h4>LaTeX Math Engine</h4>
                  <p>Render complex mathematical equations and expressions on canvas</p>
                  <span className="plugin-status enabled">Enabled (Core)</span>
                </div>
              </div>

              <div className="plugin-card" style={{ marginTop: 12 }}>
                <div className="plugin-info">
                  <h4>Cloud Backup Sync</h4>
                  <p>Automatic synchronisation with Google Drive and OneDrive</p>
                  <span className="plugin-status disabled">Available</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (() => {
            const activeMeta = getAIProviderMeta(aiProvider);
            const hasSavedKeyForActive = configuredProviders.has(aiProvider.toLowerCase());
            return (
              <div className="settings-section">
                {/* Provider Selection */}
                <div className="setting-row">
                  <div>
                    <div className="setting-label">AI Service Provider</div>
                    <div className="setting-desc">
                      Choose a provider or paste any API key below to auto-detect and load its models
                    </div>
                  </div>
                  <select
                    className="setting-select"
                    value={aiProvider}
                    onChange={(e) => handleProviderChange(e.target.value as AIProviderType)}
                  >
                    {AI_PROVIDER_CATALOG.map((meta) => (
                      <option key={meta.id} value={meta.id}>
                        {meta.selectLabel}
                        {configuredProviders.has(meta.id) ? ' ✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Provider Connection / API Key Configuration */}
                {aiProvider === 'ollama' ? (
                  <div className="plugin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="setting-label">Local Ollama Connection</div>
                      <span className="ai-status-badge configured">✓ 100% Offline / Private</span>
                    </div>
                    <div className="setting-row" style={{ marginTop: 12, padding: '8px 12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <div style={{ flex: 1, marginRight: 16 }}>
                        <div className="setting-label" style={{ fontSize: 13 }}>Ollama Base Address</div>
                        <div className="setting-desc">Local endpoint (default: http://localhost:11434)</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          type="text"
                          className="ai-text-input"
                          style={{ maxWidth: 240 }}
                          placeholder="http://localhost:11434"
                          value={customEndpoint || 'http://localhost:11434'}
                          onChange={(e) => setCustomEndpoint(e.target.value)}
                        />
                        <button
                          className="ai-btn-sm"
                          onClick={handleTestConnection}
                          disabled={testingConn || fetchingModels}
                        >
                          {testingConn || fetchingModels ? 'Scanning...' : '↻ Refresh'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="plugin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div className="setting-label">{activeMeta.name} API Key</div>
                      <span className={`ai-status-badge ${hasSavedKeyForActive ? 'configured' : 'missing'}`}>
                        {hasSavedKeyForActive ? '✓ Key Encrypted & Saved' : '○ Enter API Key'}
                      </span>
                    </div>
                    <div className="setting-desc" style={{ marginTop: 4 }}>
                      Encrypted at rest via OS DPAPI / Keychain. Pasting any supported key auto-detects the provider and fetches its models.
                    </div>

                    {aiProvider === 'custom-openai' && (
                      <div className="ai-key-input-row" style={{ marginTop: 10 }}>
                        <input
                          type="text"
                          className="ai-text-input"
                          placeholder="Custom OpenAI-Compatible Base URL (e.g. https://api.together.xyz/v1)"
                          value={customEndpoint}
                          onChange={(e) => setCustomEndpoint(e.target.value)}
                        />
                      </div>
                    )}

                    <div className="ai-key-input-row">
                      <input
                        type="password"
                        className="ai-text-input"
                        placeholder={`Paste API key (${activeMeta.keyPlaceholder || 'auto-detect supported'})`}
                        value={aiKeyInput}
                        onChange={(e) => handleKeyInputChange(e.target.value)}
                      />
                      <button
                        className="ai-btn-sm primary"
                        onClick={handleSaveApiKey}
                        disabled={!aiKeyInput.trim()}
                      >
                        Save Key
                      </button>
                      {hasSavedKeyForActive && (
                        <button className="ai-btn-sm danger" onClick={handleDeleteApiKey}>
                          Remove Key
                        </button>
                      )}
                    </div>

                    {autoDetectNotice && (
                      <div className="ai-feedback-banner info">
                        Auto-detect: {autoDetectNotice}
                      </div>
                    )}

                    {keyFeedback && (
                      <div className={`ai-feedback-banner ${keyFeedback.type}`}>
                        {keyFeedback.message}
                      </div>
                    )}
                  </div>
                )}

                {/* Dynamic Available Models — shown once live discovery runs / succeeds */}
                {(fetchingModels || liveModels.length > 0 || connResult) && (
                  <div className="setting-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div>
                        <div className="setting-label">
                          {fetchingModels
                            ? 'Fetching Available Models...'
                            : `Available Models (${liveModels.length} loaded from ${activeMeta.name})`}
                        </div>
                        <div className="setting-desc">
                          {fetchingModels
                            ? `Querying ${activeMeta.name} for models enabled on your key...`
                            : liveModels.length > 0
                              ? 'Select which model to use as the default for content & slide generation'
                              : 'Enter or verify a valid API key above to load its available models'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {liveModels.length > 0 && (
                          <select
                            className="setting-select"
                            value={selectedModel}
                            onChange={(e) => setSelectedModel(e.target.value)}
                          >
                            {liveModels.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name || m.id}
                              </option>
                            ))}
                          </select>
                        )}
                        {(hasSavedKeyForActive || aiKeyInput.trim() || aiProvider === 'ollama') && (
                          <button
                            className="ai-btn-sm"
                            onClick={handleTestConnection}
                            disabled={testingConn || fetchingModels}
                            title="Re-fetch available models from your API key"
                          >
                            {fetchingModels || testingConn ? 'Loading...' : '↻ Fetch Models'}
                          </button>
                        )}
                      </div>
                    </div>

                    {connResult && (
                      <div className={`ai-feedback-banner ${connResult.success ? 'success' : 'error'}`} style={{ marginTop: 2 }}>
                        {connResult.message}
                      </div>
                    )}
                  </div>
                )}

                {/* Request Timeout */}
                <div className="setting-row">
                  <div>
                    <div className="setting-label">API Request Timeout</div>
                    <div className="setting-desc">Maximum wait time for slide deck outline and content generation</div>
                  </div>
                  <select
                    className="setting-select"
                    value={timeoutSec}
                    onChange={(e) => setTimeoutSec(Number(e.target.value))}
                  >
                    <option value={15}>15 seconds</option>
                    <option value={30}>30 seconds (Default)</option>
                    <option value={45}>45 seconds</option>
                    <option value={60}>60 seconds</option>
                    <option value={120}>120 seconds (Large / Local)</option>
                  </select>
                </div>
              </div>
            );
          })()}

          {activeTab === 'prompts' && (
            <div className="settings-section master-prompts-section">
              {/* Task Switcher Pills */}
              <div className="master-prompt-task-pills">
                {MASTER_PROMPT_TASKS.map((t) => (
                  <button
                    key={t.task}
                    className={`master-prompt-task-pill ${selectedPromptTask === t.task ? 'active' : ''}`}
                    onClick={() => handleTaskSwitch(t.task)}
                  >
                    <span className="task-pill-icon">{t.icon}</span>
                    <span className="task-pill-title">{t.title}</span>
                  </button>
                ))}
              </div>

              {/* Task Info & Profile Selection Card */}
              <div className="plugin-card master-prompt-card">
                <div className="master-prompt-header-row">
                  <div>
                    <div className="setting-label">
                      {MASTER_PROMPT_TASKS.find((t) => t.task === selectedPromptTask)?.icon}{' '}
                      {MASTER_PROMPT_TASKS.find((t) => t.task === selectedPromptTask)?.title}
                    </div>
                    <div className="setting-desc" style={{ marginTop: 4 }}>
                      {MASTER_PROMPT_TASKS.find((t) => t.task === selectedPromptTask)?.description}
                    </div>
                  </div>
                  <span
                    className={`master-prompt-badge ${activeProfile.isDefault ? 'protected' : 'custom'}`}
                  >
                    {activeProfile.isDefault ? '🔒 Protected Default' : '✏️ Custom Profile'}
                  </span>
                </div>

                {/* Profile Selector & Quick Actions */}
                <div className="master-prompt-profile-toolbar">
                  <div className="master-prompt-select-group">
                    <label className="setting-desc" style={{ fontWeight: 600, color: '#94a3b8' }}>
                      Active Profile:
                    </label>
                    <select
                      className="setting-select"
                      value={activeProfile.id}
                      onChange={(e) => handleProfileSelect(e.target.value)}
                    >
                      {promptProfiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="master-prompt-actions-group">
                    <button
                      className="ai-btn-sm"
                      onClick={handleDuplicateProfile}
                      title="Duplicate this prompt into an editable custom copy"
                    >
                      📋 Duplicate / Fork
                    </button>
                    {!activeProfile.isDefault && (
                      <button
                        className="ai-btn-sm danger"
                        onClick={handleDeletePrompt}
                        title="Delete this custom prompt profile"
                      >
                        🗑️ Delete
                      </button>
                    )}
                    <button
                      className="ai-btn-sm"
                      onClick={handleResetToDefault}
                      title="Reset active prompt for this task back to default"
                    >
                      ↺ Reset to Default
                    </button>
                  </div>
                </div>

                {/* Protected Warning Notice */}
                {activeProfile.isDefault && (
                  <div className="master-prompt-protected-banner">
                    <span className="banner-icon">ℹ️</span>
                    <div>
                      <strong>Built-in Master Prompt is protected:</strong> Defaults cannot be directly overwritten.
                      When you edit any text or name below, SmartBoard Studio will automatically save your modifications
                      to a custom working copy.
                    </div>
                  </div>
                )}

                {/* Editor Fields */}
                <div className="master-prompt-editor-group">
                  <div className="master-prompt-field">
                    <label className="setting-label" style={{ fontSize: 13 }}>
                      Profile Name
                    </label>
                    <input
                      type="text"
                      className="ai-text-input"
                      value={editorName}
                      onChange={(e) => handlePromptNameChange(e.target.value)}
                      placeholder="e.g. My Custom Presentation Engine"
                    />
                  </div>

                  <div className="master-prompt-field">
                    <label className="setting-label" style={{ fontSize: 13 }}>
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      className="ai-text-input"
                      value={editorDescription}
                      onChange={(e) => setEditorDescription(e.target.value)}
                      placeholder="Brief note about what this prompt customizes"
                    />
                  </div>

                  <div className="master-prompt-field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="setting-label" style={{ fontSize: 13 }}>
                        Master System Prompt & Instructions
                      </label>
                      <span className="master-prompt-char-count">
                        {editorText.split('\n').length} lines · {editorText.length} characters
                      </span>
                    </div>
                    <textarea
                      className="master-prompt-textarea"
                      rows={14}
                      value={editorText}
                      onChange={(e) => handlePromptTextChange(e.target.value)}
                      placeholder="Enter system prompt instructions, rules, and layout constraints..."
                    />
                  </div>

                  <div className="master-prompt-save-row">
                    <button className="ai-btn-sm primary" onClick={handleSavePrompt}>
                      💾 Save & Activate Prompt
                    </button>
                  </div>

                  {promptFeedback && (
                    <div className={`ai-feedback-banner ${promptFeedback.type}`}>
                      {promptFeedback.message}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
