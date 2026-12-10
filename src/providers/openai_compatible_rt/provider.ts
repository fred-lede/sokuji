import { OpenAICompatibleIcon } from '../../components/Icons/ProviderIcons';
import { wholeUnitOf } from '../../lib/plan/wholeUnit';
import type { Provider } from '../../lib/provider/types';
import { createCompatibleAdapter } from './adapter';
import { checkCompatible } from './check';
import { buildCompatible, describeCompatible, type CompatibleConfig } from './config';
import { CompatibleSettingsView, CompatibleVoiceSummary } from './RealtimeSettings';
import { CompatibleTurnDetectionControls, CompatibleTurnDetectionHelp, CompatibleTurnDetectionSummary } from './RealtimeTurnDetection';
import {
  migrateCompatibleSettings,
  COMPATIBLE_DEFAULTS,
  COMPATIBLE_LEGACY_KEYS,
  compatibleCredentials,
  compatibleLanguages,
  type CompatibleCredentials,
  type CompatibleSettings,
} from './settings';

const adapter = createCompatibleAdapter();

/**
 * The realtime OpenAI Compatible — the fork's provider, restored beside the
 * text one: `openai_compatible` now names the text-translation provider, so
 * this runs under `openai_compatible_rt` while the settings slice stays
 * `openaiCompatible` — the key, the pair and every setting carry over; a
 * stored selection of the old id resolves to the text provider and the user
 * picks this one once. A GPT Realtime-compatible endpoint made a translator
 * by its instructions, one WebSocket per leg; the key rides in the
 * endpoint's query parameter, so it runs on every platform.
 */
export const openaiCompatibleRtProvider: Provider<CompatibleSettings, CompatibleCredentials, CompatibleConfig> & { id: 'openai_compatible_rt' } = {
  id: 'openai_compatible_rt',
  kind: 'own-key',
  platforms: ['electron', 'extension', 'web'],
  icon: OpenAICompatibleIcon,
  guideUrl: 'https://sokuji.kizuna.ai/docs/tutorials/openai-compatible-setup',

  settings: { key: 'openaiCompatible', defaults: COMPATIBLE_DEFAULTS, legacyKeys: COMPATIBLE_LEGACY_KEYS, migrate: migrateCompatibleSettings },
  Settings: CompatibleSettingsView,
  VoiceSummary: CompatibleVoiceSummary,
  TurnDetection: { Summary: CompatibleTurnDetectionSummary, Controls: CompatibleTurnDetectionControls, Help: CompatibleTurnDetectionHelp },

  credentials: compatibleCredentials,
  check: (k, s, ctx) => checkCompatible(k, s, ctx),
  checkReads: ['endpoint', 'asrModel', 'translateModel'],

  languages: compatibleLanguages,

  // The fork's offer, unchanged: speech optional, typed text always, the
  // server's boundaries, both turn modes — one whole session unit.
  units: [wholeUnitOf<CompatibleSettings, CompatibleCredentials, CompatibleConfig>({
    speech: 'optional',
    textInput: () => true,
    boundaries: () => 'provider',
    turns: () => ['auto', 'manual'],

    build: buildCompatible,
    describe: describeCompatible,
    start: adapter.start,
  })],
};