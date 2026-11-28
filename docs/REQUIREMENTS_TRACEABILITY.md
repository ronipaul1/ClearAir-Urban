# ClearAir Urban — Requirements Traceability Matrix (PromptWars Challenge 6)

This document maps every official PromptWars Challenge 6 requirement and engineering quality gate to concrete source files, automated tests, and honest verification statuses.

> **Verification Legend**
> - **Verified**: Confirmed by executed automated unit/API/SSR tests, Playwright browser E2E + axe-core WCAG 2.2 AA runs, static analysis, or live Open-Meteo verification.
> - **Blocked**: Implementation and verification harness exist and pass unit/mocked tests, but live execution requires external credentials (`GEMINI_API_KEY`) or browser engines not installed in the sandbox.

---

## 1. Problem Statement & Core Domain Requirements

| Requirement | Implementation Files | Key Symbols / Components | Automated Verification | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Low-emission daily routines** (morning, midday, evening, prioritized, filterable, checkable) | `src/components/DailyPlanSection.tsx`, `src/components/RecommendationCard.tsx`, `server/services/gemini.ts` | `DailyPlanSection`, `RecommendationCard`, `morning_actions`, `midday_actions`, `evening_actions` | `tests/componentsAndA11y.test.tsx`, `tests/aiResponse.test.ts`, `e2e/app.spec.ts` (priority filters & completion checklist) | **Verified** (UI/API/E2E); live Gemini output **Blocked** (`GEMINI_API_KEY` unset) |
| **Indoor air-quality improvement hacks** (budget-aware, safe ventilation gating when AQI elevated or unknown) | `src/components/IndoorAirSection.tsx`, `shared/validation.ts`, `server/services/gemini.ts` | `IndoorAirSection`, `classifyUsAqi` (`ventilationSafe`), `indoor_air_quality` | `tests/aqiUtils.test.ts`, `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` (ventilation caution banner) | **Verified** (UI/logic/E2E); live Gemini output **Blocked** |
| **Sustainable alternatives tailored to location & lifestyle** (commute, cooking/heating, safety-first principle) | `src/components/SustainabilitySection.tsx`, `src/components/ProfileForm.tsx`, `server/services/gemini.ts` | `SustainabilitySection`, `ProfileForm`, `sustainable_alternatives` | `tests/validation.test.ts`, `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` | **Verified** (UI/API/E2E); live Gemini output **Blocked** |
| **Practical pollution exposure reduction strategies** (mask fit, timing, indoor clean room, sensitive groups) | `src/components/DailyPlanSection.tsx`, `src/components/SafetyGuidanceSection.tsx`, `src/components/CommunityAwarenessSection.tsx` | `SafetyGuidanceSection`, `DailyPlanSection`, `CommunityAwarenessSection` | `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` | **Verified** |
| **Clear explanations of direct environmental impact** (why it matters, emission mechanism, exposure benefit, interactive deterministic CO₂e estimator) | `src/components/EnvironmentalImpactSection.tsx`, `src/components/ImpactCalculator.tsx`, `shared/impactCalculator.ts` | `EnvironmentalImpactSection`, `ImpactCalculator`, `calculateTransportImpact`, `validateCalculatorInput` (DESNZ/DEFRA 2024 factors) | `tests/impactCalculator.test.ts` (5 unit tests), `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` (deterministic calculator + unsafe-AQI caution) | **Verified** |
| **Community & family awareness guidance** (family & neighborhood checklists, copyable/printable summary, privacy-safe local state) | `src/components/CommunityAwarenessSection.tsx`, `src/constants/options.ts`, `src/App.tsx` | `CommunityAwarenessSection`, `FAMILY_CHECKLIST`, `COMMUNITY_CHECKLIST`, `buildShareableSummary` | `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` (checkbox progress + summary generation) | **Verified** |
| **Responsible, safety-conscious guidance** (non-medical disclaimer, red-flag medical escalation, uncertainty & limitations) | `src/components/SafetyGuidanceSection.tsx`, `src/components/AqiStatusPanel.tsx`, `server/services/gemini.ts` | `SafetyGuidanceSection`, `safety_notes`, `data_limitations`, non-medical prompt rules | `tests/aiResponse.test.ts`, `tests/componentsAndA11y.test.tsx`, `e2e/app.spec.ts` | **Verified** |
| **Live air-quality data with honest fallback & scale transparency** (Open-Meteo model-derived disclosure, US EPA vs EU AQI, manual AQI override 0–500) | `server/services/airQuality.ts`, `src/components/AqiStatusPanel.tsx`, `src/components/AirQualitySection.tsx` | `createAirQualityService`, `AqiStatusPanel`, `AirQualitySection`, `regionalScaleNote` | `tests/clientApiAndServices.test.ts`, `tests/aqiUtils.test.ts`, `scripts/verify-live.ts` (`reports/live-verification-report.json`: 5 real cities + 1 nonexistent fallback) | **Verified (Live Open-Meteo)** |

---

## 2. Engineering & Competition Evaluation Criteria

| Evaluation Criterion | Controls & Architecture | Evidence & Artifacts | Status |
| :--- | :--- | :--- | :--- |
| **Code Quality** | Strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `allowJs: false`), Oxlint (TypeScript + React Hooks + JSX-a11y, zero warnings/errors), modular shared/server/frontend separation, zero Vite build warnings | `tsconfig.json`, `.oxlintrc.json`, `npm run lint`, `npm run build` | **Verified** |
| **Security** | Server-only `GEMINI_API_KEY`, Content-Security-Policy, `trust proxy` configuration, same-origin POST CSRF defense, `16kb` JSON limit, per-IP rate limiting with `Retry-After`, `<user_profile_data>` prompt-injection isolation, strict input & AI output schema validation, plain-text rendering (zero `dangerouslySetInnerHTML`), clean `dist/` bundle | `server/app.ts`, `server/services/gemini.ts`, `shared/validation.ts`, `tests/apiAndSecurity.test.ts`, `bun audit` (0 production vulnerabilities; 2 moderate dev-only advisories in `c8 > test-exclude > glob/minimatch`) | **Verified** |
| **Efficiency** | Production bundle `NODE_ENV=production vite build` (~326.6 kB / 95.6 kB gzip JS, down ~38.9% from initial 534.19 kB dev-mode leak), server TTL caching (Open-Meteo 10 min, Gemini 15 min), request timeouts + bounded retry, `AbortController` + monotonic sequence counters preventing stale responses & duplicate submissions | `package.json`, `server/services/airQuality.ts`, `server/services/gemini.ts`, `src/hooks/useAirQualityAssistant.ts`, `e2e/app.spec.ts` | **Verified** (bundle/caching/guards); live Gemini latency **Blocked** (`GEMINI_API_KEY` unset) |
| **Testing** | 30 unit/integration/security/component tests via Node test runner + `c8` coverage (87.54% statements/lines, 75.11% branches across `shared/`, `server/`, `src/`), plus 9 Playwright E2E + axe-core browser tests across desktop (1440×900), tablet (768×1024), mobile (375×667), and narrow mobile (320×568, 390×844) | `tests/*.test.{ts,tsx}`, `coverage/index.html`, `coverage/coverage-summary.json`, `e2e/app.spec.ts`, `playwright-report/index.html`, `.github/workflows/ci.yml` | **Verified** (Chromium); Firefox/WebKit **Blocked** (binaries not installed in sandbox) |
| **Accessibility** | WCAG 2.2 Level A & AA verified via `@axe-core/playwright` across desktop, tablet, and mobile states (0 serious/critical violations), ≥28px interactive touch targets (`target-size`), focus management on validation errors, mobile drawer focus trapping & Escape focus restoration, skip link, semantic landmarks, `aria-live="polite"`, WCAG AA/AAA contrast, reduced-motion preference | `e2e/app.spec.ts`, `src/components/SidebarNav.tsx`, `src/components/ProfileForm.tsx`, `src/components/PreferencesSection.tsx`, `src/index.css` | **Verified** (axe-core WCAG 2.2 AA + keyboard/focus tests) |
| **Problem Statement Alignment** | Complete coverage of daily routines, indoor air hacks, sustainable alternatives, exposure reduction, deterministic + narrative environmental impact, community awareness checklists/sharing, live & manual AQI handling, and non-medical safety boundaries | All sections in `src/components/`, `shared/impactCalculator.ts`, `server/services/` | **Verified** |

---

## 3. Reproducible Verification Commands

```bash
npm run lint           # Strict TypeScript typecheck + Oxlint (TS, React Hooks, JSX-a11y)
npm run test:coverage  # 30 unit, integration, security & component tests + c8 HTML/JSON coverage
npm run build          # Clean production Vite bundle (zero warnings)
npm run test:e2e       # Playwright E2E + axe-core WCAG 2.2 AA across desktop, tablet, mobile
npm run test:live      # Live Open-Meteo (6 locations) + live Gemini (requires GEMINI_API_KEY)
npm run verify         # Full reproducible local & CI quality gate
```
