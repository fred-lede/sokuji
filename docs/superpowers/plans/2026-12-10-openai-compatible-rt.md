# Restore the Realtime OpenAI Compatible Provider (coexist) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore the fork's realtime OpenAI Compatible provider (WebSocket speech-to-speech translation for the user's self-hosted AetherMesh endpoint) as `openai_compatible_rt`, coexisting with upstream's text-translation `openai_compatible`.

**Architecture:** Extract the fork's 20 files verbatim from git tree `8ae577bf9` into a new folder `src/providers/openai_compatible_rt/`, renaming only the provider id and export name. Reuse the freed `'openaiCompatible'` settings slice so the user's stored endpoint/models/API key carry over with zero migration code. Register in `RELEASED` (one import + one entry) and add display-name blocks to 30 locale files. No upstream-owned file is touched otherwise, so future upstream merges stay clean.

**Tech Stack:** TypeScript, React, vitest (FakeSocket fixtures + real localhost `ws` WebSocketServer tests), react-i18next.

**Spec:** `docs/superpowers/specs/2026-12-10-openai-compatible-rt-design.md`

## Global Constraints

- **NO commits unless the user explicitly asks.** All work stays in the `main` working tree. The final task ends by offering to commit.
- Source of truth for every restored file: `git show 8ae577bf9:src/providers/openai_compatible/<file>` — the fork's final state, including `targetLanguage` in `session.update` and `session.input/output_transcript.delta` handling. Do not rewrite restored logic; extraction + the pinned renames only.
- New provider id: `openai_compatible_rt`. Settings slice key stays `'openaiCompatible'` (stored-state carryover; upstream's comment reserves the prefix for the retired provider).
- Do not modify `src/providers/openai_compatible/` (upstream's text provider) or any other upstream file, except: `src/providers/registry.ts` (one import line + one RELEASED entry + one comment clause) and `src/locales/*/translation.json` (added blocks).
- TDD: the fork's tests are the spec. In every task, restore the test files first and watch them fail (module resolution), then restore the implementation and watch them pass.
- Repo test style: vitest, fixtures live in the provider's `testing.ts`.
- `ws` (^8.19.0) and `@types/ws` are already dependencies — the adapter tests' local WebSocketServers are hermetic (localhost only, no network).
- Code and comments in English (repo convention); conversation with the user in Traditional Chinese.
- Run tests as `npx vitest run <paths>` from the repo root.

## Review Focus

- **Stored-state carryover:** a slice written by the fork-era app (`settings.openaiCompatible.*`: endpoint `http://122.116.209.1:8001/v1`, `apiKey`, models like `gemma4:e2b`) must pre-fill the new provider's UI without re-entry — pinned by the restored `settings.test.ts` migration cases (Task 1) and the manual check (Task 6 step 4).
- **Text-provider interference:** `LEGACY_SLICE_KEYS.openai_compatible → 'openaiCompatible'` (src/lib/session/storedSettings.ts:41-56) reads `settings.openaiCompatible.turnDetectionMode` for a one-time turn-mode migration; the full suite must keep storedSettings and text-provider tests green (Task 6 step 2).
- **Registry uniqueness:** id `openai_compatible_rt` and settings key `'openaiCompatible'` must pass registry.test.ts's unique-id / unique-settings-key / storage-prefix-apart checks (text provider uses `'compatibleText'`) — pinned by running `src/providers/registry.test.ts` in Task 4.
- **Endpoint quirks:** `api_key` must ride as a URL query param and model names containing `:` (`gemma4:e2b`) must not be double-encoded — pinned by the restored `wire.test.ts` cases (Task 1).
- **Picker legibility:** two OpenAI-Compatible entries must be distinguishable in all 30 locales — pinned by Task 5's parity verification.

---

### Task 1: Logic layer — settings, wire, config

**Files:**
- Create: `src/providers/openai_compatible_rt/settings.test.ts`, `wire.test.ts`, `config.test.ts` (then `settings.ts`, `wire.ts`, `config.ts`) — all extracted from `8ae577bf9`

**Interfaces:**
- Consumes: `../openai/settings` (REALTIME_LANGUAGES, REALTIME_VOICES, REALTIME_THRESHOLD_RANGE, REALTIME_PREFIX_RANGE, REALTIME_SILENCE_RANGE, REALTIME_MAX_TOKENS_RANGE, TURN_DETECTION_MODES, SEMANTIC_EAGERNESSES, NOISE_REDUCTIONS, realtimeLanguages, realtimeSpeakerVoice, realtimeParticipantVoice, realtimeLanguageName, REALTIME_DEFAULT_VOICE, REALTIME_PARTICIPANT_DEFAULT_VOICE, types TurnDetectionMode/NoiseReduction/SemanticEagerness), `../openai/config` (TurnDetection), `../../lib/provider/instructions`, `../../lib/provider/languages`, `../../lib/language/wire`. All exist in v0.54.1.
- Produces (Tasks 2–4 rely on these exact names):
  - from `settings.ts`: `CompatibleSettings`, `COMPATIBLE_DEFAULTS`, `COMPATIBLE_LEGACY_KEYS`, `migrateCompatibleSettings(stored: Readonly<Record<string, unknown>>, inputs: MigrationInputs): CompatibleSettings`, `normalizeEndpoint(raw: string): string`, `CompatibleCredentials { apiKey: string }`, `compatibleCredentials`, `compatibleLanguages`, re-exports listed in its header
  - from `config.ts`: `CompatibleConfig` (includes `targetLanguage?: string`), `buildCompatible(context, settings, shared)`, `describeCompatible(...)`
  - from `wire.ts`: `compatibleUrl(c: CompatibleConfig): string`, `compatibleSessionUpdate(c)`, `requestOf(...)`, `ANCHOR_METADATA`, `anchorResponse(...)`, `isOutOfBand(...)`

- [ ] **Step 1: Extract the three test files**

```bash
mkdir -p src/providers/openai_compatible_rt
for f in settings.test.ts wire.test.ts config.test.ts; do
  git show 8ae577bf9:src/providers/openai_compatible/$f > src/providers/openai_compatible_rt/$f
done
```

No renames: `git grep -l openai_compatible 8ae577bf9 -- src/providers/openai_compatible/` lists only `provider.ts`, `provider.test.ts`, `gatewayContract.test.ts`. The `'openaiCompatible'` slice strings in `settings.test.ts` stay as-is (the slice is reused deliberately).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/providers/openai_compatible_rt/`
Expected: FAIL — all three files fail to resolve imports `./settings`, `./wire`, `./config`.

- [ ] **Step 3: Extract the three implementation files**

```bash
for f in settings.ts wire.ts config.ts; do
  git show 8ae577bf9:src/providers/openai_compatible/$f > src/providers/openai_compatible_rt/$f
done
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/providers/openai_compatible_rt/settings.test.ts src/providers/openai_compatible_rt/wire.test.ts src/providers/openai_compatible_rt/config.test.ts`
Expected: PASS — including `wire.test.ts`'s `targetLanguage → audio.output.language` cases and `config.test.ts`'s target-language config case (both added by 8ae577bf9).

---

### Task 2: UI components — RealtimeSettings, RealtimeTurnDetection

**Files:**
- Create: `src/providers/openai_compatible_rt/RealtimeSettings.test.tsx`, `RealtimeTurnDetection.test.tsx` (then `RealtimeSettings.tsx`, `RealtimeTurnDetection.tsx`) — all from `8ae577bf9`

**Interfaces:**
- Consumes: Task 1's `settings.ts` exports; `../../components/providers/fields/{InstructionsField,ModelConfigurationField,NoiseReductionField,PresetVoiceField,TextField}`; `../../components/Tooltip/Tooltip`; `../openai/preview` (`previewRealtimeVoice`); `lucide-react` (`CircleHelp`); `react-i18next`.
- Produces (Task 4's provider.ts imports these): `CompatibleSettingsView`, `CompatibleVoiceSummary` from `RealtimeSettings.tsx`; `CompatibleTurnDetectionControls`, `CompatibleTurnDetectionHelp`, `CompatibleTurnDetectionSummary` from `RealtimeTurnDetection.tsx`.

- [ ] **Step 1: Extract the two test files, run to verify they fail**

Run: `npx vitest run src/providers/openai_compatible_rt/RealtimeSettings.test.tsx src/providers/openai_compatible_rt/RealtimeTurnDetection.test.tsx`
Expected: FAIL — cannot resolve `./RealtimeSettings`, `./RealtimeTurnDetection`.

- [ ] **Step 2: Extract the two implementation files**

- [ ] **Step 3: Run tests to verify they pass**

Run: same as Step 1. Expected: PASS.
If a shared field/component import drifted in v0.54.1 (these files were deleted upstream, so nothing in-tree guards them), fix the call site against the current component's props — keep the exported component APIs exactly as listed above. Report any such fix in the final summary.

---

### Task 3: Adapter layer — testing.ts, adapter.ts + four test files

**Files:**
- Create: `src/providers/openai_compatible_rt/testing.ts`, `adapter.ts`, `adapter.test.ts`, `autoTurn.test.ts`, `multiturn.test.ts`, `gatewayContract.test.ts` — all from `8ae577bf9`
- Modify: `gatewayContract.test.ts` line 7 comment — path `src/providers/openai_compatible/gatewayContract.test.ts` → `src/providers/openai_compatible_rt/gatewayContract.test.ts` (the only id-string reference in these six files)

**Interfaces:**
- Consumes: Task 1's `config.ts`/`settings.ts`/`wire.ts`; `../openai/items` (`RealtimeItems`); `../../lib/contract/{adapter,events,clock,pcm64}`; `../../lib/contract/testing/{fakeSocket,drive,scenarios,trackedClock}`; `openai/resources/realtime/realtime` types.
- Produces: `createCompatibleAdapter(...)` from `adapter.ts` (Task 4's provider.ts `start`); test kit from `testing.ts`: `SERVER`, `KEY`, `SHARED`, `AUTO_CTX`, `MANUAL_CTX`, `configFor`, `exchange`, `liveCompatible`, `startCompatible` (consumed by the four test files; `SHARED` and `configFor` are also consumed by Task 4's `provider.test.ts`).

- [ ] **Step 1: Extract the four test files + testing.ts, run to verify they fail**

Run: `npx vitest run src/providers/openai_compatible_rt/adapter.test.ts src/providers/openai_compatible_rt/autoTurn.test.ts src/providers/openai_compatible_rt/multiturn.test.ts src/providers/openai_compatible_rt/gatewayContract.test.ts`
Expected: FAIL — cannot resolve `./adapter`. Apply the line-7 comment rename first.

- [ ] **Step 2: Extract `adapter.ts`**

- [ ] **Step 3: Run tests to verify they pass**

Run: same as Step 1. Expected: PASS — adapter.test.ts (~53 cases incl. transcript-delta framing and `response.text.delta` quiet), autoTurn, multiturn, gatewayContract (real localhost WebSocketServers; slower but hermetic).

---

### Task 4: Provider definition + registry

**Files:**
- Create: `src/providers/openai_compatible_rt/check.test.ts`, `check.ts`, `provider.test.ts`, `provider.ts` — from `8ae577bf9`, with the renames below
- Modify: `src/providers/registry.ts` — import after line 24; RELEASED entry after `openaiCompatibleProvider` (line 36); one clause appended to the line-35 comment

**Interfaces:**
- Consumes: Tasks 1–3 exports; `../../components/Icons/ProviderIcons` (`OpenAICompatibleIcon`, exists); `../../lib/provider/types` (`Provider`).
- Produces: `openaiCompatibleRtProvider` (registered; `ProviderId` derives from RELEASED automatically; catalog + presence follow RELEASED).

**Renames (exact — everything else stays verbatim, including the `'openaiCompatible'` slice key and the guide URL):**
- `provider.ts`: export `openaiCompatibleProvider` → `openaiCompatibleRtProvider`; `id: 'openai_compatible'` → `id: 'openai_compatible_rt'` (both the type annotation and the value); doc comment's leading name adjusted to match.
- `provider.test.ts`: the import and every assertion referencing the export name and the id string follow the same rename. The ~32 `settings.openaiCompatible.*` storage-key strings stay unchanged.
- `check.test.ts`, `check.ts`: no id references (verified) — verbatim extraction.

- [ ] **Step 1: Extract `check.test.ts` and `provider.test.ts`, apply renames, run to verify they fail**

Run: `npx vitest run src/providers/openai_compatible_rt/check.test.ts src/providers/openai_compatible_rt/provider.test.ts`
Expected: FAIL — cannot resolve `./check`, `./provider`.

- [ ] **Step 2: Extract `check.ts` and `provider.ts`, apply renames**

- [ ] **Step 3: Register in `src/providers/registry.ts`**

Add `import { openaiCompatibleRtProvider } from './openai_compatible_rt/provider';` after the line-24 import, append `openaiCompatibleRtProvider,` after `openaiCompatibleProvider` at the end of the RELEASED array (line 36), and append one clause to the line-35 comment (e.g. ", and the realtime OpenAI Compatible service of the fork, restored 2026-12-10"). Keep the edit to these three spots — nothing else in the file changes.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/providers/openai_compatible_rt/ src/providers/registry.test.ts src/lib/session/storedSettings.test.ts`
Expected: PASS — registry uniqueness holds (`'openaiCompatible'` is used by no other provider; the text provider uses `'compatibleText'`).

---

### Task 5: Locales — 30 translation.json files

**Files:**
- Modify: `src/locales/{ar,bn,de,en,es,fa,fi,fil,fr,he,hi,id,it,ja,ko,ms,nl,pl,pt_BR,pt_PT,ru,sv,ta,te,th,tr,uk,vi,zh_CN,zh_TW}/translation.json`

**What:** In each file, duplicate the existing `providers.openai_compatible` block as `providers.openai_compatible_rt`, placed directly after it. `description` stays identical; `name` gets the pinned suffix appended (outside the existing string):

| locale | suffix | locale | suffix |
|---|---|---|---|
| en | ` (Realtime)` | ms | ` (Masa nyata)` |
| ar | ` (الفوري)` | nl | ` (Realtime)` |
| bn | ` (রিয়েলটাইম)` | pl | ` (Czas rzeczywisty)` |
| de | ` (Echtzeit)` | pt_BR | ` (Tempo real)` |
| es | ` (Tiempo real)` | pt_PT | ` (Tempo real)` |
| fa | ` (بلادرنگ)` | ru | ` (Реальное время)` |
| fi | ` (Reaaliaika)` | sv | ` (Realtid)` |
| fil | ` (Real-time)` | ta | ` (ரியல்டைம்)` |
| fr | ` (Temps réel)` | te | ` (రియల్‌టైమ్)` |
| he | ` (זמן אמת)` | th | ` (เรียลไทม์)` |
| hi | ` (रीयलटाइम)` | tr | ` (Gerçek zamanlı)` |
| id | ` (Real-time)` | uk | ` (Реальний час)` |
| it | ` (Tempo reale)` | vi | ` (Thời gian thực)` |
| ja | ` (リアルタイム)` | zh_CN | `（实时）` |
| ko | ` (리얼타임)` | zh_TW | `（即時）` |

zh_CN/zh_TW use fullwidth parentheses, no leading space; all others ASCII parens with a leading space. Escape hatch: if a locale's `translation.json` already has an established rendering of "realtime" elsewhere (e.g. in the `openai` provider block), prefer that rendering.

- [ ] **Step 1: Apply the duplication surgically**

Use a throwaway inline script (python3 heredoc or `node -e`) that works on raw text: locate the `"openai_compatible": {` block inside `"providers"`, duplicate it under the new key with the name suffix appended. **Do NOT `json.load`/`json.dump` round-trip** — that would reformat the whole file and create an unreviewable diff. Preserve each file's existing indentation and key order.

- [ ] **Step 2: Verify**

Run:
```bash
python3 - <<'EOF'
import json, glob
missing = []
for p in sorted(glob.glob('src/locales/*/translation.json')):
    d = json.load(open(p))
    blk = d.get('providers', {}).get('openai_compatible_rt')
    if not blk or not blk.get('name'): missing.append(p)
print('missing:', missing or 'none', '| checked:', len(glob.glob('src/locales/*/translation.json')))
EOF
npx vitest run src/locales/
```
Expected: `missing: none`, locale tests PASS. Then `git diff --stat src/locales/` shows exactly 30 files, each a small addition.

---

### Task 6: Full verification + handoff

**Files:** none created; verification only.

- [ ] **Step 1: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -30`
Expected: no errors mentioning `openai_compatible_rt`, `registry`, or locale files. If the repo has pre-existing unrelated errors, report them by name; do not fix them here.

- [ ] **Step 2: Full test suite**

Run: `npx vitest run 2>&1 | tail -25`
Expected: green except the three known pre-existing failures — `src/services/SettingsService.test.ts:64`, `src/stores/featurePromptsStore.test.ts:301` (Node 22 native localStorage defeats `vi.spyOn`), `src/lib/notes/appNotes.test.ts:223` (flaky under full run). Any other failure: report by name; fix only if it touches the new provider.

- [ ] **Step 3: Consistency tests**

Run: `npx vitest run src/providers/oldPath.consistency.test.ts src/providers/sessionSide.consistency.test.ts src/providers/settingsStages.consistency.test.ts`
Expected: PASS (the new folder keeps its adapter in `adapter.ts` and is value-imported only by the registry, same pattern as every other provider).

- [ ] **Step 4: Manual E2E (user performs, assistant prepares)**

Assistant: confirm the app builds (`npm run dev` starts clean). User: open Settings → Providers, verify "OpenAI-Compatible Service" with the Realtime suffix appears; verify the stored endpoint/API key/models pre-fill from the old slice; select the provider in LineUp; run a session against `http://122.116.209.1:8001/v1` with model `gemma4:e2b` and speak — expect sentence-by-sentence translation. If a connection issue appears, the standalone probes (`/private/var/folders/sk/1209n9y51jsdv62pfxnzysn80000gn/T/opencode/realtime-probe.mts` etc.) isolate app vs endpoint.

- [ ] **Step 5: Offer to commit (do NOT commit without an explicit yes)**

Proposed message if the user agrees: `feat(openai_compatible_rt): restore the realtime provider alongside the text version` (Conventional Commits, per user rules).