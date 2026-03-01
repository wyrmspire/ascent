# AscentControl — Roadmap

> **Vision:** Transform AscentControl from a developer framework with placeholder buttons into a **demo-ready behavioral finance app** that feels like a real product. A user should be able to open the app, answer a few questions, land in a personalized scenario, and immediately start getting value — all without a real backend, database, or bank link.

> [!IMPORTANT]
> Everything stays **mock/offline**. No real database, no Plaid, no user accounts. But the experience should feel real: AI coach responses (via Genkit/Gemini), an actual interview flow, working buttons, toast feedback, celebration moments, and enough scenarios to demo every life situation.

---

## Where We Are Now

AscentControl has strong foundations but feels like a **framework, not an app**:

| What Exists | What's Missing |
|:---|:---|
| Cushion Days metric + breathing animation | No way to discover your profile — you just land in a scenario |
| 5 seeded scenarios in code | No interview/onboarding to match you to one |
| Spend triage queue | Buttons that do nothing (Allocate, Change Cycle, View Rules, Filter, Search) |
| Reality Check calculator | No toast system — uses raw `alert()` |
| Coach chat with mock responses | Coach is rule-based keyword matching, not AI |
| Budget envelopes with progress bars | No celebration moments, no milestones, no streak rewards |
| Impact parking ("48-hour lot") | Parked items vanish — no visible list |
| Morning Flight Check | Hidden in sandbox settings, no natural trigger |
| Settings page | Is a developer debug panel, not user settings |

### Key UX Issues (from UX.md audit)
- Engineer language throughout ("Behavioral Baseline", "Stabilization Protocol", "Allocation", "Unallocated")
- 10+ dead-end buttons that do nothing when clicked
- No daily hook — no reason to open the app every day
- No progress narrative — user can't see their journey
- Coach is reactive and talks like a system, not a human

---

## Where We're Going

### The End-State Experience (5 minutes, end-to-end)

1. **User opens app** → clean welcome screen, no jargon
2. **3-question interview** → "What's your money situation right now?" with relatable options
3. **Profile assigned** → user lands in a personalized scenario with a coach greeting tuned to them
4. **Home dashboard** → big Cushion Days number, personalized alert, clear actions
5. **User logs a spend** → toast confirms, Cushion Days update animates instantly
6. **User checks Reality Check** → types a purchase, sees days drain, parks the urge → toast confirms, parked items visible
7. **Coach reaches out** → proactive nudge based on profile and recent behavior
8. **User hits a milestone** → subtle celebration, coach acknowledges it
9. **User checks back next day** → Morning check-in shows overnight changes, a daily micro-challenge
10. **Trend visible** → user can see 7-day Cushion Days chart and "you're doing better than last week"

### What Stays Mock
- All financial data (accounts, transactions, obligations) — seeded per profile
- Bank linking — not implemented, clearly labeled as "Coming Soon"
- User authentication — no login, single-user localStorage

### What Becomes Real
- **AI Coach** — powered by Genkit/Gemini, context-aware, speaks human
- **Interview flow** — real multi-step questionnaire that assigns profiles
- **Profile engine** — determines scenario, coach tone, onboarding emphasis, and alerts
- **Toast/feedback system** — every action gets visible in-app feedback
- **Trend tracking** — Cushion Days history over time (stored in localStorage)
- **Parked items** — visible list with countdown timers
- **Working buttons** — every clickable element does something

---

## Profiles & Interview System

### The Interview (3-5 questions, conversational)

The interview replaces the current onboarding. Instead of "Load a scenario", the user answers questions that feel like a check-in with a friend.

**Question 1: "Where are you at right now?"**
- "I'm barely making it to the next paycheck" → Survival profile
- "I'm doing okay but I keep overspending" → Leaking profile
- "I make good money but have nothing saved" → High-Earner-No-Control profile
- "I've been saving and want to stay on track" → Stabilizing profile
- "I'm in a good place — just curious" → Rebuilt profile

**Question 2: "What's the biggest thing keeping you up at night?"**
- "A big purchase I'm considering" → enables Reality Check emphasis
- "Bills piling up" → enables obligation-forward dashboard
- "I just don't know where my money goes" → enables spend triage emphasis
- "Nothing specific, I just want to be better" → neutral

**Question 3: "How do you want me to talk to you?"**
- "Be gentle — I'm stressed" → Gentle tone
- "Be straight with me" → Direct tone
- "Don't sugarcoat anything" → No BS tone

### Profile → Scenario Mapping

| Profile | Scenario Loaded | Cushion Days | Coach Emphasis | Dashboard Priority |
|:---|:---|:---:|:---|:---|
| **Survival** | tight-margin | 3-6 | Crisis prevention, small wins | Upcoming bills, alerts |
| **Leaking** | high-income | 9-12 | Spending awareness, triage | Spend tab badge, overspent categories |
| **High-Earner** | high-income-v2 (new) | 15-20 | Long-term vision, big purchase planning | Reality Check, trend chart |
| **Stabilizing** | stabilizing | 16-24 | Momentum, streak maintenance | Clean streak, milestones |
| **Rebuilt** | rebuilt | 60+ | Wealth building, next goals | Victory state, next goal |
| **Big Purchase** | car-temptation | 16-24 | Pre-filled Reality Check | Impact tab auto-opened |
| **New Grad** (new) | new-grad | 5-10 | Building first safety net | Simple actions, small wins |
| **Freelancer** (new) | freelancer | 8-15 | Variable income management | Income smoothing, longer target |

### New Scenarios to Create

1. **`new-grad`** — Just started working. Low income, no savings, student loans. Cushion ~5 days. Coach emphasizes building first safety net.
2. **`freelancer`** — Variable income. Some months great, some lean. Cushion swings 8-25 days. Coach emphasizes income smoothing and longer stability target (30 days).
3. **`high-income-v2`** — Makes $120k+ but lifestyle inflation means they still live paycheck-to-paycheck. Big subscriptions, dining out. Cushion ~15 days but fragile. Coach focuses on the gap between income and control.
4. **`debt-recovery`** — Significant debt being paid down. Cushion rebuilding from 0. Coach celebrates every day added. Debt snowball toggle becomes relevant.
5. **`single-parent`** — Tight budget with kids. Irregular expenses (school, medical). Coach emphasizes buffer for unexpected costs.

---

## Lane Structure for agents.md

Organized so multiple agents can work in parallel. Each lane is self-contained.

### LANE 1 — UX Language Overhaul
Apply the translation table from `UX.md` across all user-facing strings. No dead labels.

### LANE 2 — Toast & Feedback System
Build a reusable toast component. Replace all `alert()` calls. Add feedback to every action.

### LANE 3 — Profile Interview & Onboarding Rewrite
Build the 3-question interview flow. Create the profile engine. Replace the current onboarding.

### LANE 4 — Expanded Scenarios
Create 5 new scenario data sets. Update the profile→scenario mapping.

### LANE 5 — Wire Dead Buttons
Make every button in the app do something: Allocate, Change Cycle, View Rules, Review, Later, Search, Filter.

### LANE 6 — AI Coach (Genkit)
Replace the keyword-matching coach with a real Gemini-powered AI coach via Genkit flows. Context-aware, profile-aware, human-sounding.

### LANE 7 — Celebrations & Milestones
Add streak milestones, target-reached celebrations, triage-cleared moments, weekly summaries.

### LANE 8 — Daily Hook & Morning Check-In
Make the Morning Flight Check the default experience. Add daily micro-challenges. Auto-trigger on fresh session.

### LANE 9 — Trend History & Progress Narrative
Track Cushion Days over time in localStorage. Add a 7/30-day trend chart. Show "you've grown X days this week."

### LANE 10 — Parked Items & Impulse Tracker
Make parked items visible with countdown timers. Show history of parked-then-abandoned items. Coach references them.

### LANE 11 — Settings Redesign
Split settings into user settings (goal, tone, notifications) and a hidden sandbox panel gated by gesture/URL param.

---

## Lane Details

### LANE 1 — UX Language Overhaul
**Goal:** Every user-facing string follows the `UX.md` codex. No engineer-speak remains.

**Tasks:**
1. **1.1** — Onboarding copy rewrite (welcome, time-bleed, stability target, finish screen)
2. **1.2** — Home page copy rewrite (cushion description, phase progress labels, alert text)
3. **1.3** — Spend tab copy rewrite (needs review, inbox zero, form labels, save button)
4. **1.4** — Budget tab copy rewrite (unallocated, allocate, change cycle)
5. **1.5** — Impact tab copy rewrite (cushion impact, APR, term, parking button)
6. **1.6** — Coach copy rewrite (greeting, tone labels, quick prompts, response templates)
7. **1.7** — Tutorial popup copy rewrite (all 4 tutorial popups)

**Files touched:** Every `page.tsx` in `app/`, `TutorialPopup.tsx`, `store.ts` (labels), `types.ts` (comments)

---

### LANE 2 — Toast & Feedback System
**Goal:** A reusable toast component replaces all browser `alert()` calls. Every user action gets visible feedback.

**Tasks:**
1. **2.1** — Create `components/Toast.tsx` (auto-dismiss, stacked, animated with Framer Motion)
2. **2.2** — Add toast store (Zustand slice or lightweight React context)
3. **2.3** — Replace all `alert()` calls (Impact parking, Settings debug buttons, error handling)
4. **2.4** — Add post-action toasts: after adding spend, after approving transaction, after parking impulse, after budget allocation
5. **2.5** — Add Cushion Days delta toast: after any spend, show "+/- X.X days" inline feedback

---

### LANE 3 — Profile Interview & Onboarding Rewrite
**Goal:** Replace the current "Start Experience / Load Scenario" screen with a conversational 3-question interview that assigns a profile.

**Tasks:**
1. **3.1** — Define `ProfileType` and `InterviewAnswer` types in `lib/types.ts`
2. **3.2** — Create `lib/profile-engine.ts` — maps interview answers to a profile (profile → scenario, tone, onboarding emphasis, coach context)
3. **3.3** — Rewrite `app/onboarding/page.tsx` — 3-step interview with animated transitions, then Time-Bleed slider, then personalized welcome
4. **3.4** — Profile-specific coach greeting: coach's first message is tuned to the assigned profile
5. **3.5** — Store profile in Zustand + localStorage for persistence across sessions

**Dependencies:** Lane 4 (needs new scenarios to map to)

---

### LANE 4 — Expanded Scenarios
**Goal:** Create 5 new scenario data sets with realistic financial situations.

**Tasks:**
1. **4.1** — Create `new-grad` scenario in `lib/scenarios.ts`
2. **4.2** — Create `freelancer` scenario
3. **4.3** — Create `high-income-v2` scenario (lifestyle inflation variant)
4. **4.4** — Create `debt-recovery` scenario
5. **4.5** — Create `single-parent` scenario
6. **4.6** — Add scenario descriptions and metadata for the profile engine to reference

**No dependencies** — pure data work.

---

### LANE 5 — Wire Dead Buttons
**Goal:** Every clickable element in the app does something.

**Tasks:**
1. **5.1** — Budget "Allocate" → opens drawer/sheet to distribute leftover money
2. **5.2** — Budget "Change Cycle" → dropdown/sheet to toggle monthly/payCycle/rolling30
3. **5.3** — Home "View Rules" (stabilization) → bottom sheet explaining recovery rules
4. **5.4** — Home "Review" → navigates to Spend triage queue; "Later" → dismisses alert with snooze
5. **5.5** — Spend Search → filter transactions by merchant name
6. **5.6** — Spend Filter → filter by category or date range

---

### LANE 6 — AI Coach (Genkit)
**Goal:** Replace the rule-based mock coach with a real Gemini-powered AI coach that is context-aware and speaks human.

**Tasks:**
1. **6.1** — Create `lib/coach/genkit-coach.ts` — Genkit flow that takes user profile, cushion snapshot, recent transactions, overspent categories, and upcoming obligations as context
2. **6.2** — Define system prompt using UX.md voice rules: "You are a money coach. You speak like a smart friend, not a financial advisor..."
3. **6.3** — Wire into `app/(app)/coach/page.tsx` — replace `generateCoachResponse()` with the Genkit flow
4. **6.4** — Add streaming responses (show typing indicator, stream tokens)
5. **6.5** — Add proactive coach nudges (triggered by state changes: overspend, streak milestone, new bill incoming)
6. **6.6** — Persist conversation history in localStorage (coach memory across sessions)
7. **6.7** — Fallback to mock responses when Gemini API key is missing

**Dependencies:** Genkit is already installed per user confirmation. Needs `GEMINI_API_KEY` in `.env.local`.

---

### LANE 7 — Celebrations & Milestones
**Goal:** The app acknowledges progress with subtle, tasteful celebrations.

**Tasks:**
1. **7.1** — Define milestone thresholds: streak (7, 14, 30, 60, 90 days), target reached, triage cleared, first week complete
2. **7.2** — Create `components/MilestoneCard.tsx` — subtle animation (scale + glow, not confetti)
3. **7.3** — Add milestone detection logic in the store or a custom hook
4. **7.4** — Coach auto-generates a milestone message when triggered
5. **7.5** — Weekly summary card on Home: "This week: +2.3 days, 4 transactions cleared, 1 impulse parked"

---

### LANE 8 — Daily Hook & Morning Check-In
**Goal:** Users have a reason to open the app every day.

**Tasks:**
1. **8.1** — Auto-detect fresh session (new day detection via localStorage timestamp)
2. **8.2** — Show Morning Check-In as default on first open: "Your safety net: X days. No bills today."
3. **8.3** — Add daily micro-challenge from coach: "Can you skip dining out today?" (profile-aware)
4. **8.4** — Evening recap card (optional, triggered by evening open): "Today you spent $X. Your safety net moved from A → B days."

---

### LANE 9 — Trend History & Progress Narrative
**Goal:** Users can see their journey over time.

**Tasks:**
1. **9.1** — Track daily Cushion Days snapshots in localStorage (append on each app open, max 90 entries)
2. **9.2** — Create `components/TrendChart.tsx` — minimal sparkline or bar chart (7d / 30d toggle, no heavy chart library — use SVG)
3. **9.3** — Add trend card to Home dashboard below the cushion card
4. **9.4** — Monthly comparison text: "Last month: X days → This month: Y days"
5. **9.5** — Coach references trends: "You've been going up for 5 days straight"

---

### LANE 10 — Parked Items & Impulse Tracker
**Goal:** Parked impulses are visible, trackable, and expire with feedback.

**Tasks:**
1. **10.1** — Create `components/ParkedItemsList.tsx` — shows active parked items with countdown timers
2. **10.2** — Add parked items section to Impact page (or Home page)
3. **10.3** — Auto-expire logic: after 48 hours, item moves to "Expired" state with a coach message: "You parked this 2 days ago. Still want it?"
4. **10.4** — History of parked items: show "3 impulses parked → 2 abandoned → you saved $XXX this month"
5. **10.5** — Coach references parked items in context

---

### LANE 11 — Settings Redesign
**Goal:** Settings is a real user page, not a dev panel.

**Tasks:**
1. **11.1** — Create real user settings: safety net goal, coach tone, morning check-in toggle, data export
2. **11.2** — Move sandbox controls behind `?sandbox=true` URL param or hidden gesture
3. **11.3** — Add "About" section with app version, reset data button (with confirmation)
4. **11.4** — Re-profile option: "Retake the check-in" to go through the interview again

---

## Dependency Map

```
LANE 1 (Language)    LANE 2 (Toasts)     LANE 4 (Scenarios)   LANE 5 (Dead Buttons)
  Independent          Independent         Independent          Independent

LANE 3 (Interview) ←── depends on LANE 4 (needs scenarios to map to)

LANE 6 (AI Coach)    LANE 7 (Milestones)  LANE 8 (Daily Hook)
  Independent          Independent          Independent

LANE 9 (Trends)      LANE 10 (Parked)     LANE 11 (Settings)
  Independent          Independent          Independent
```

**Maximum parallelism:** 10 lanes can run simultaneously (everything except Lane 3, which waits for Lane 4).

**Recommended execution order:**
1. **First wave:** Lanes 1, 2, 4, 5 (foundation fixes)
2. **Second wave:** Lanes 3, 6, 7, 10, 11 (new features)
3. **Third wave:** Lanes 8, 9 (polish and retention)

---

## Verification Plan

Since this is a mock/offline app, verification is primarily **visual + interactive**:

### Automated
- `npx tsc --noEmit` — TypeScript compilation passes after every lane
- `npm run build` — Next.js build succeeds after every lane

### Manual Testing (per lane)
- **Lane 1:** Read every screen — no engineer jargon visible
- **Lane 2:** Trigger every action — toast appears, no `alert()` anywhere
- **Lane 3:** Fresh app → interview → lands in correct scenario with correct coach tone
- **Lane 4:** Load each new scenario via sandbox → verify cushion days, categories, and obligations make sense
- **Lane 5:** Click every button → something happens (sheet opens, navigation occurs, filter activates)
- **Lane 6:** Open coach, ask questions → get AI responses that reference your actual data
- **Lane 7:** Trigger a milestone (e.g., 14-day streak) → celebration card appears
- **Lane 8:** Open app after timestamp trick → morning check-in appears
- **Lane 9:** Open app multiple times → trend chart shows data points
- **Lane 10:** Park an item on Impact → appears in parked list with timer
- **Lane 11:** Settings shows user options, sandbox hidden unless URL param present

---

## Success Criteria

The app is **demo-ready** when a person can:
1. ✅ Open it for the first time and immediately understand what it does
2. ✅ Answer 3 questions and land in a scenario that matches their life
3. ✅ Log a spend and see their safety net update in real time
4. ✅ Check a big purchase in Reality Check and park the impulse
5. ✅ Ask the AI coach a question and get a personalized, human-sounding answer
6. ✅ Hit a milestone and feel acknowledged
7. ✅ Come back the next day and have a reason to open it
8. ✅ Look at their trend and see progress
9. ✅ Never encounter a button that does nothing
10. ✅ Never see a word they have to Google
