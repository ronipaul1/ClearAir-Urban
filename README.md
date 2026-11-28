# ClearAir Urban — Urban Air Quality & Winter Smog Assistant

[![CI Verification](https://github.com/promptwars/clearair-urban/actions/workflows/ci.yml/badge.svg)](https://github.com/promptwars/clearair-urban/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![TypeScript: Strict](https://img.shields.io/badge/TypeScript-Strict-blue.svg)](tsconfig.json)
[![WCAG 2.2 AA Compliant](https://img.shields.io/badge/WCAG-2.2%20AA-success.svg)](e2e/app.spec.ts)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green.svg)](package.json)

**ClearAir Urban** is a high-performance, evidence-grounded urban air-quality and winter smog mitigation assistant tailored for families, commuters, and urban communities navigating severe seasonal pollution, thermal temperature inversions, and high particulate exposure.

Powered by Google Gemini 2.5/Flash and live global atmospheric modeling from Open-Meteo, ClearAir Urban transforms complex atmospheric chemistry data into actionable, hour-by-hour routines, indoor clean-air tactics, and verified commute emissions estimations — strictly enforcing safety-first environmental guidance without fabricating measurements or exceeding medical boundaries.

---

## Table of Contents

1. [Problem Statement & Urban Context](#problem-statement--urban-context)
2. [Core Capabilities & Architectural Innovations](#core-capabilities--architectural-innovations)
3. [Technology Stack](#technology-stack)
4. [System Architecture & Trust Boundaries](#system-architecture--trust-boundaries)
5. [Environmental Science & Impact Methodology](#environmental-science--impact-methodology)
6. [Security Model & Threat Mitigation](#security-model--threat-mitigation)
7. [Accessibility Engineering (WCAG 2.2 AA)](#accessibility-engineering-wcag-22-aa)
8. [Local Development Setup](#local-development-setup)
9. [Available CLI & Testing Commands](#available-cli--testing-commands)
10. [End-to-End & Coverage Verification](#end-to-end--coverage-verification)
11. [Data Sources & Limitations](#data-sources--limitations)

---

## Problem Statement & Urban Context

During winter months across densely populated metropolitan areas (such as the Indo-Gangetic Plain, Northern Italy's Po Valley, Salt Lake Basin, and Central Asian valleys), atmospheric temperature inversions trap surface-level combustion emissions, vehicular exhaust, and fine particulate matter ($PM_{2.5}$ and $PM_{10}$) within stagnant cold air boundaries. 

Urban residents encounter three critical challenges:
1. **Misguided Ventilation & Exposure**: Standard weather apps report static numbers without explaining that opening windows during early morning inversions floods residences with dangerous concentrations of toxic fine dust.
2. **Conflicting Sustainability vs. Health Advice**: Generic eco-calculators frequently encourage walking or cycling without factoring in that vigorous outdoor aerobic respiration during high AQI (>150) dramatically escalates inhaled lung dose.
3. **Data Confusion & Exaggeration**: Disparate index scales (US EPA AQI vs. European AQI vs. India NAQI) confuse the public, while automated tools often hallucinate non-existent sensor precision.

**ClearAir Urban solves this** by coupling real-time geocoded dispersion modeling with structured AI guidance, an interactive local commute emissions estimator with exposure warnings, and a safety-first recommendation pipeline.

---

## Core Capabilities & Architectural Innovations

### 1. Safety-First AI Guidance (Google Gemini)
- **Time-Partitioned Routines**: Structured morning, midday, and evening actions dynamically adjusted to winter temperature inversion cycles (e.g., delaying ventilation until ground-level air warms and vertical mixing occurs).
- **Indoor Source Reduction & Clean-Air Rooms**: Practical strategies tailored to available household hardware (HEPA filtration, wet-wiping, exhaust hoods, window draft sealing, or low-cost alternatives).
- **Strict Medical Boundaries**: Clear separation between general environmental guidance and diagnostic medical advice. Prominently identifies clinical symptoms requiring prompt medical attention.

### 2. Dual-Source Atmospheric Intelligence (Open-Meteo & Manual)
- Resolves location names to coordinates via allowlisted geocoding APIs.
- Queries CAMS (Copernicus Atmosphere Monitoring Service) global atmospheric models for $PM_{2.5}$, $PM_{10}$, $NO_2$, $O_3$, US EPA AQI, and European AQI.
- Transparently distinguishes model estimates from direct reference monitoring stations.
- Provides seamless manual AQI input (0–500 US EPA scale) for users with handheld sensors or local monitors.

### 3. Interactive Commute Emission Estimator
- Local, deterministic calculations derived from **UK Government DESNZ / DEFRA 2024 Greenhouse Gas Reporting Conversion Factors**.
- Compares weekly and 4-week illustrative greenhouse gas emissions ($CO_2e$) across 7 transit modes (petrol, hybrid, electric vehicles, bus, metro rail, walking/cycling, and remote work).
- Supports vehicle occupancy division for carpools.
- **Dynamic Health Exposure Safeguard**: Automatically alerts users if a selected low-emission mode (walking/cycling) poses elevated inhalation risk under current high smog conditions.

### 4. Family & Community Preparedness
- Actionable winter smog checklists for households, schools, and neighborhood carpools.
- One-click copyable plain-text community announcements formatted for messaging apps, school boards, and residential associations.

---

## Technology Stack

| Layer | Technologies | Rationale |
|---|---|---|
| **Frontend Framework** | React 19, TypeScript 5.8 | Strict typing, concurrent rendering, predictable state immutability. |
| **Styling & Design** | Tailwind CSS v4, Lucide Icons | Zero-runtime CSS extraction, WCAG-compliant color contrast tokens. |
| **Backend & Routing** | Express.js, Node.js 20+ / 25+ | Lightweight, robust trust-boundary enforcement, zero bloated middleware. |
| **AI Integration** | Google Gen AI SDK (`@google/genai`) | Structured JSON schema output, thinking level optimization, server-side execution. |
| **External Environmental Data** | Open-Meteo Air Quality & Geocoding API | Free, keyless, global coverage, comprehensive pollutant breakdowns. |
| **Testing & Quality** | Node.js Test Runner, tsx, c8, Playwright, axe-core | Native assertion speed, 95%+ branch/line coverage, automated WCAG 2.2 AA auditing. |
| **Linter & Static Analysis** | oxlint, tsc strict mode | High-speed Rust-based static linting with zero configuration decay. |

---

## System Architecture & Trust Boundaries

```
[ Browser Client (React 19 SPA) ]
       │
       │  Strict Same-Origin POSTs
       │  Content Security Policy (CSP)
       ▼
[ Express Server Trust Boundary ]
   ├── Content-Security-Policy & Security Headers
   ├── Rate Limiter (IP sliding window bucket with auto-eviction)
   ├── Strict JSON Payload Limiter (16 KB max)
   ├── Origin & Host Verification (CORS bypass prevention)
   │
   ├──▶ /api/air-quality  ──▶ [ Open-Meteo API ] (Cached 10 min, 4s timeout)
   │
   └──▶ /api/recommendations
            ├── Runtime Input Validator (sanitizePlainText, regex, boundary checks)
            ├── TTL Request Cache (SHA-256 hash keying)
            ├── Upstream Error Sanitizer (secrets stripped from stack traces)
            └──▶ [ Google Gemini 2.5 / Flash ] (Structured Schema, low thinking)
```

### Trust Boundary Principles
1. **Zero Secret Exposure**: The frontend client bundle contains zero references to `GEMINI_API_KEY` or `@google/genai`. All AI calls originate exclusively from backend services.
2. **Strict Input Sanitization**: All incoming text fields are stripped of control characters, HTML tags, and non-printable sequences before reaching processing or prompts.
3. **Structured AI Schema Enforcement**: Gemini responses are constrained to strict JSON schemas; incoming AI payloads are re-validated by internal schemas before delivery to the UI.
4. **Resilient Degradation**: If external APIs fail or time out, the system falls back gracefully to manual input and general smog guidance without breaking the user experience.

---

## Environmental Science & Impact Methodology

### US EPA Air Quality Index (AQI) Breakpoints
The application categorizes $PM_{2.5}$-driven US AQI according to EPA standards:

| AQI Range | Category | Outdoor Ventilation | Physical Activity |
|---|---|---|---|
| **0 – 50** | Good | Suitable for normal cross-ventilation | Normal outdoor exertion |
| **51 – 100** | Moderate | Suitable for brief ventilation | Unusually sensitive groups should observe symptoms |
| **101 – 150** | Unhealthy for Sensitive Groups | Keep windows closed during rush hour | Reduce prolonged outdoor exertion |
| **151 – 200** | Unhealthy | Keep windows sealed; run indoor filtration | Move strenuous exercise indoors |
| **201 – 300** | Very Unhealthy | Windows tightly shut; seal door drafts | Avoid all outdoor exertion; use N95 respirators |
| **301 – 500** | Hazardous | Emergency clean-air room required | Remain strictly indoors; consult clinicians for symptoms |

### Commute Emission Calculation Formula
$$\text{Weekly } CO_2e \text{ (kg)} = \frac{\text{Distance (km)} \times \text{Trips/Week} \times \text{Emission Factor (g/km)}}{1000 \times \text{Occupancy}}$$

- **Petrol Car**: $170\text{ g } CO_2e/\text{vehicle-km}$ (divided by passenger occupancy)
- **Hybrid Car**: $120\text{ g } CO_2e/\text{vehicle-km}$ (divided by passenger occupancy)
- **Battery Electric Car**: $50\text{ g } CO_2e/\text{vehicle-km}$ (grid average factor)
- **Local Urban Bus**: $102\text{ g } CO_2e/\text{passenger-km}$
- **Metro Rail / Tram**: $35\text{ g } CO_2e/\text{passenger-km}$
- **Walking / Cycling / Remote**: $0\text{ g } CO_2e/\text{passenger-km}$

---

## Security Model & Threat Mitigation

- **Content Security Policy**:
  ```http
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com;
  ```
- **Injection Resilience**: System instructions explicitly isolate untrusted user data in `<user_profile_data>` envelopes and reject attempts to alter system directives.
- **Cross-Site Request Forgery (CSRF)**: Strict Origin/Host comparison blocks unauthorized cross-origin POST operations.
- **No Unsafe HTML Sinks**: Frontend codebase contains zero instances of `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, or `eval`.

---

## Accessibility Engineering (WCAG 2.2 AA)

- **Semantic HTML5**: Native `<main>`, `<header>`, `<aside>`, `<nav>`, `<fieldset>`, and `<table>` elements with explicit ARIA landmarks.
- **Keyboard Navigation**: Complete tab-order logical flow, keyboard-accessible modals with focus trapping, and focus restoration to trigger buttons on dismiss.
- **Skip Navigation**: Accessible `#main-content` skip link for screen-reader and keyboard-only users.
- **Screen Reader Announcements**: Polite `aria-live` region announces dynamic background actions (AQI checks, plan generation, resets).
- **Contrast & Reflow**: Strict adherence to 4.5:1 text contrast ratios; responsive reflow verified down to 320px viewports without horizontal scrolling.

---

## Local Development Setup

### Prerequisites
- **Node.js**: v20.12.0 or higher (v22 / v25 fully supported)
- **npm**: v10+ (or compatible package manager)

### Installation
```bash
# Clone the repository
git clone https://github.com/promptwars/clearair-urban.git
cd clearair-urban

# Install dependencies cleanly
npm install

# Configure environment variables
cp .env.example .env
```

Configure `GEMINI_API_KEY` in `.env`:
```env
GEMINI_API_KEY="your-google-gemini-api-key"
```

---

## Available CLI & Testing Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start development server with live Vite middleware on port 3000. |
| `npm run build` | Compile optimized production client assets into `dist/`. |
| `npm start` | Launch standalone production server serving compiled static assets. |
| `npm run clean` | Cross-platform cleanup of build outputs, reports, and coverage files. |
| `npm run typecheck` | Run strict TypeScript checks (`tsc --noEmit`). |
| `npm run lint:static` | Run oxlint on all project files denying all warnings. |
| `npm run lint` | Combined strict TypeScript compilation and oxlint checks. |
| `npm test` | Run complete unit and integration test suite via Node.js native test runner. |
| `npm run test:coverage` | Run comprehensive test coverage reporting via c8. |
| `npm run test:e2e` | Run Playwright multi-viewport browser and axe-core accessibility tests. |
| `npm run test:live` | Opt-in live integration verification against Open-Meteo and Gemini APIs. |
| `npm run verify` | Full quality verification gate (`lint` + `test:coverage` + `build` + `test:e2e`). |

---

## End-to-End & Coverage Verification

### Running Automated Checks
```bash
# 1. Typecheck and linting
npm run lint

# 2. Comprehensive unit and integration coverage
npm run test:coverage

# 3. Production build
npm run build

# 4. Playwright E2E and Axe accessibility audit
npm run test:e2e
```

---

## Data Sources & Limitations

1. **Model Dispersion vs. Direct Monitoring**: Open-Meteo atmospheric readings utilize CAMS global reanalysis and forecast models at ~11 km resolution. Local microclimates (street canyons, construction sites, hyper-local biomass burning) may exhibit higher concentrations than regional model grids.
2. **Non-Medical Boundary**: ClearAir Urban provides environmental risk mitigation strategies. It does not diagnose medical conditions, prescribe pharmaceutical treatments, or supersede orders from licensed medical practitioners.
3. **Vehicle Emissions Bounds**: Commute calculations represent illustrative passenger mobility averages from UK Government DESNZ/DEFRA 2024 factors. Real-world fuel combustion varies by vehicle age, driving behavior, terrain, and regional electrical grid carbon intensity.

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
