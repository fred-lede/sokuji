# Restore the fork's realtime OpenAI Compatible provider (coexist under a new id)

Date: 2026-12-10 · Status: proposed · Author: fred + assistant

## Intent and why

The fork added an OpenAI Compatible **realtime** provider (WebSocket speech-to-speech translation:
mic → endpoint ASR → translate → text/audio, with `targetLanguage` in `session.update` and the
endpoint's own transcript events recognized). It was the user's own feature, built to connect to
their self-hosted AetherMesh endpoint (`http://122.116.209.1:8001/v1`).

Upstream v0.54.1 rewrote `openai_compatible` into a **text-translation** provider (chat
completions via `src/lib/textModel/`) and deleted the realtime implementation. The merge
(25eafa3c2) kept upstream's version; the fork's work (commits 21e63c9d9…8ae577bf9, all ancestors
of HEAD) survives only in git history.

The user wants it back (m01187) and chose **coexistence** (m01228): they merge with upstream
often and fear recurring conflicts, so upstream's text provider stays untouched and the realtime
one returns under a **new id**.

## Goals

- The realtime provider works end-to-end against the user's AetherMesh endpoint again.
- The user's previously stored settings (endpoint, models, voices, knobs) and API key carry
  over without manual re-entry or migration code.
- Zero new conflicts with upstream: no file upstream owns is modified except the registry list
  (one added line) and locale files (added blocks).
- Full test suite green (modulo the 3 pre-existing failures tracked separately).

## Non-goals

- Changing or removing upstream's text `openai_compatible` provider.
- Migrating the user's saved lineup selection (they re-pick the provider once in LineUp UI).
- Router-side streaming changes (AetherMesh `window_seconds`/`stream`) — separate track.
- The VAD-defaults question (upstream moved VAD knobs to `src/lib/turn/turnDetectionSettings.ts`;
  the fork's 0.7 s/10 s values were structurally superseded) — separate track.
- The 3 failing tests (SettingsService.test.ts:64, featurePromptsStore.test.ts:301 — Node 22
  native localStorage defeats `vi.spyOn`; appNotes.test.ts:223 — flaky under full run) — tracked
  separately, not caused by this change.

## Constraints

- User rules: no commits unless asked; Traditional Chinese in conversation; Conventional Commits
  when committing; repo test style = vitest with fixtures in each provider's `testing.ts`.
- `Provider` contract of v0.54.1 (registry, `lib/provider/types`, settings slices, i18n name key
  `providers.<id>.name`) is fixed — the restored provider must satisfy it as-is.
- registry.test.ts enforces unique ids and unique settings keys; settings fields, credential keys
  and language pairs share one storage prefix per provider.
- TDD: restore the fork's tests first (they are the spec), watch them fail against the empty new
  folder, then restore implementation until green.

## Approaches considered

- **A. Replace** — restore the realtime files under the original id `openai_compatible`, drop
  upstream's text version. Faithful ids, but breaks ~10+ text-model tests/consumers and every
  future upstream merge of that directory conflicts. Rejected by the user (m01228).
- **B. Coexist (chosen)** — realtime provider under a new id in its own folder; upstream's text
  provider untouched. One registry line + locale blocks are the only shared-file edits, so future
  merges stay clean. Cost: two similar entries in the picker (mitigated by the display name).
- **C. Reimplement on `lib/textModel/`** — rejected: the user's endpoint speaks the Realtime
  WebSocket protocol; the text path cannot drive it (that was the whole point of the fork's work).

## The how, as decided

- **New id**: `openai_compatible_rt`. **Folder**: `src/providers/openai_compatible_rt/`.
- **Source**: restore all 20 files from git tree `8ae577bf9` (the fork's final state, including
  `targetLanguage` in `session.update` and `session.input/output_transcript.delta` handling),
  renaming ids/references internally. Files: adapter, config, wire, settings, check, provider,
  RealtimeSettings(.tsx), RealtimeTurnDetection(.tsx), testing.ts + their tests.
- **Settings slice**: reuse key `'openaiCompatible'` (currently free; upstream's comment says the
  prefix belongs to the retired provider). Because `storageKey()` derives from `settings.key`,
  stored endpoint/models/knobs and the API key (`settings.openaiCompatible.apiKey`) carry over
  automatically — no migration code.
- **Display name**: copy the existing `providers.openai_compatible` block in all 30 locales to
  `providers.openai_compatible_rt`, with the name suffixed " (Realtime)" (localized parenthetical)
  so the picker distinguishes the two.
- **Registry**: add `openaiCompatibleRtProvider` to the RELEASED list right after
  `openaiCompatibleProvider` (picker order); `ProviderId` derives from RELEASED automatically.
- **Platforms**: keep the fork's `['electron', 'extension', 'web']`.
- **Icon/guide**: reuse `OpenAICompatibleIcon` and the fork's guide URL.
- **Lineup**: no migration; the user selects the new provider once in the LineUp UI.

## What's left to the builder

- Fix compile fallout if v0.54.1 changed lib/UI pieces the restored `.tsx` files import
  (they compiled against the pre-merge lib; upstream deleted these files so nothing in-tree
  guards them).
- Localize the " (Realtime)" name suffix across the 30 locale files.
- Run the provider suites, the consistency tests (registry/sessionSide/oldPath/settingsStages)
  and the full suite; report unrelated failures by name.
- Manual verification path: point the provider at the AetherMesh endpoint and run a session.