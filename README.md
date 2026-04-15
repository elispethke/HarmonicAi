# HarmoniqAI — Elisângela

## Product

**HarmoniqAI** is a mobile app for AI-powered music analysis — an intelligent and automated version of Ultimate Guitar and Chordify, focused on modern music and practical use (including churches).

The user can:
- Discover the key of a song by singing (voice input)
- Analyze full songs via YouTube link (link input)
- Automatically get chords, chord progression, and song structure
- Generate sheet music, tablature, and PDF for rehearsals/presentations
- Transpose songs automatically

**Positioning:** a complete product from day one — all features exist in v1, what evolves is accuracy and performance, never the presence of a feature.

---

## Stack

- **Framework:** React Native + Expo (Expo Router, file-based routing)
- **App root:** `src/app/` (all screens live here)
- **Styling:** NativeWind v4 + Tailwind CSS (no inline styles, no hardcoded values)
- **Global state:** Zustand (`src/store/`)
- **Data fetching:** TanStack React Query
- **Audio:** expo-av + expo-haptics
- **Animations:** react-native-reanimated + react-native-svg
- **Theme:** dark-only, premium, futuristic with glow effects

---

## Folder Structure

```
backend/                        ← Python analysis server (FastAPI + Basic Pitch)
  main.py                       ← HTTP API (POST /analyze, GET /health)
  analyzer.py                   ← Analysis engine (key, BPM, chords, sections)
  requirements.txt              ← Python dependencies
  Dockerfile                    ← Container for production deploy
  railway.toml                  ← Railway deploy config
  setup.sh                      ← Local setup script
  .venv/                        ← Python virtual environment (not committed)

src/
  app/                          ← Expo Router screens (routes = files)
    (tabs)/                     ← Main tab navigator (post-login)
      _layout.tsx               ← Tabs configuration
      index.tsx                 ← Home Tab / Voice Analysis
      link.tsx                  ← Link Analysis Tab (YouTube)
      history.tsx               ← History Tab
      profile.tsx               ← Profile / Account / Plan Tab
    onboarding.tsx              ← Onboarding (5 slides)
    login.tsx                   ← Login / Auth
    result.tsx                  ← Full analysis result screen
    _layout.tsx                 ← Root layout (navigation, splash, auth guard)

  components/
    ui/                         ← Design system (Button, Card, Container, Input, Typography, SoundWave, etc.)

  features/
    audio/                      ← Voice recording (AudioRecorder, useAudioRecorder, AudioScreen)
    auth/                       ← Login, types, hooks
    onboarding/                 ← Slides, storage hooks
    analysis/                   ← Music analysis (voice + link) — logic and types
    subscription/               ← Plans (Free, Pro, Premium), paywall, guards

  theme/                        ← Design tokens (colors, spacing, typography, radius, shadows)
  store/                        ← Zustand stores (auth, analysis, subscription, history)
  services/                     ← API calls (analysisApi, authApi, exportApi)
  hooks/                        ← Shared utility hooks
  utils/                        ← Utility functions (formatters, validators, etc.)
```


---

## Code Conventions

- **Style:** NativeWind via `className`. Never `StyleSheet.create`, never inline hardcoded values.
- **Colors:** always `colors.X` from theme, or via Tailwind (`text-primary`, `bg-background`, etc.)
- **Components:** always use the design system (`Button`, `Card`, `Container`, `Typography`). Do not create generic components that already exist.
- **Features:** every new feature goes into `src/features/<name>/`. Includes: screen, hooks, types, index.ts.
- **Exports:** each feature exposes via `index.ts`.
- **Animations:** use react-native-reanimated for UI animations. Avoid React Native core `Animated`.
- **Types:** strict TypeScript. No unnecessary `any`.
- **Comments:** only where logic is not self-evident.

---

## Current State (what already exists)

### Complete
- Full design system (tokens + all UI components)
- Onboarding (5 slides: Welcome, DetectKey, Chords, Export, CTA)
- Login screen (structure)
- Audio recording feature (`src/features/audio/`) — AudioScreen with animated waveform, mic button with states (idle/recording/processing/result/error), ResultCard showing detected key
- Root layout with auth guard (redirects to onboarding or login)

### Structure created, not implemented
- `src/features/analysis/` — empty
- `src/features/subscription/` — empty
- `src/store/` — empty
- `src/services/` — empty
- `src/hooks/` — empty
- `src/utils/` — empty
- Tabs `(tabs)/two.tsx` — Expo placeholder (to replace)

### Next priorities
1. Configure tabs properly (Home/Voice, Link, History, Profile)
2. Link analysis screen (YouTube)
3. Full result screen (chords + structure)
4. Zustand store (analysis, history, subscription)
5. API services (analysis, export)
6. History screen
7. Profile/plan screen
8. Subscription/paywall
9. PDF export
10. Transposition

---

## Absolute Rules

1. **Dark-only.** Never add light mode support.
2. **Always use tokens.** No hardcoded colors, spacing, or typography.
3. **Complete product.** Do not create “simplified” versions of features — implement fully, even with moderate accuracy initially.
4. **NativeWind via className.** Do not mix with StyleSheet.create.
5. **Do not create unnecessary files.** Reuse the design system.
6. **No obvious comments.** Clean code speaks for itself.