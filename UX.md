# AscentControl — UX Codex & Experience Audit

> **Purpose:** This document is a living codex that ensures every word, label, interaction, and flow in AscentControl speaks to the *person trying to get their life together* — not the engineer who built the system. AI agents building on this project **must** follow these rules.

---

## Table of Contents

1. [The Core Problem](#the-core-problem)
2. [Full Experience Walkthrough](#full-experience-walkthrough)
3. [The Language Codex](#the-language-codex)
4. [Screen-by-Screen Audit](#screen-by-screen-audit)
5. [Dead Ends & Missing Feedback](#dead-ends--missing-feedback)
6. [Engagement & Addiction Loops](#engagement--addiction-loops)
7. [Rules for AI Agents](#rules-for-ai-agents)

---

## The Core Problem

When AI builds features, it thinks like the system architect:
- It names things after *what they are internally* ("Allocation", "Phase Progress", "Behavioral Baseline")
- It describes things with *how they work technically* ("Liquid cash minus upcoming bills, expressed as time")
- It exposes *debug/dev concepts* directly in the UI ("Sandbox Control Panel", "Fake Latency")

The user doesn't care about any of that. The user is a person who:
- Just got paid and wants to know **"Am I okay this month?"**
- Is eyeing a purchase and wants to know **"Can I swing this?"**
- Overspent at dinner and wants to know **"How bad is it?"**
- Wants to feel **in control**, not like they're operating a flight simulator

> [!IMPORTANT]
> **The golden rule:** If you have to explain what a label means, the label is wrong. The label *is* the explanation.

---

## Full Experience Walkthrough

I ran the app from scratch and used every feature. Here is what a real first-time user experiences:

### Onboarding (4 screens)

**Screen 0 — Welcome**
- Sees: "AscentControl — A behavioral control system."
- Also sees: "Or load a scenario" with options like `tight margin`, `stabilizing`
- **Problem:** "Behavioral control system" sounds like a psychological experiment, not a money app. "Load a scenario" is game-engine language. A user looking to manage money would bounce here.

**Screen 1 — The Time-Bleed Slider**
- Sees: A slider that simulates spending and watches "Cushion Days" drop
- **What works:** The slider is visceral. Watching days drain as you spend is the "aha" moment. This is the best screen in the app.
- **Problem:** The header "The Time-Bleed" sounds like a sci-fi mechanic. "Simulate Purchase" is clinical.

**Screen 2 — Stability Target**

![Stability Target selection screen](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\onboarding_stability.png)

- Sees: "How many days of margin do you want to maintain?" with options 7/14/20 Days
- **Problem:** "Days of margin" is trader-speak. The user is thinking "How much safety net do I want?" Labels like "Tight", "Recommended", "Aspirational" are good but need context — 7 days of *what*?

**Screen 3 — You're Ready**

![Onboarding completion screen](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\onboarding_finish.png)

- Sees: "Welcome to your new behavioral baseline."
- **Problem:** "Behavioral baseline" is a term from a clinical study. Nobody has ever been excited to receive their "behavioral baseline."

### Home Dashboard

![Home dashboard with tutorial popup](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\home_tutorial.png)

- **Hero metric:** 57.6 Days (labeled "CUSHION" with badge "Stable")
- **Description under number:** "Liquid cash minus upcoming bills, expressed as time."
- **Tutorial popup title:** "Your Behavioral Baseline"
- **Tutorial body:** "This is your Cushion. It's not a budget, it's a measure of time..."
- **Phase Progress section:** "Clean Streak: 18 Days", "Allocation check", "Target (14d) check"
- **Buttons:** "Add Spend", "Reality Check"
- **Alert (when tight):** "Stabilization Protocol Active"

**What works:** The big number is bold and clear. The breathing animation when stable feels alive. "Add Spend" is a clear action.

**What does not work:**
- "Liquid cash minus upcoming bills, expressed as time" — this reads like a formula tooltip, not motivation
- "Phase Progress" — users don't think in phases, they think "Am I getting better?"
- "Allocation" — means nothing to a regular person without context
- "Stabilization Protocol Active" — sounds like a nuclear power plant status

### Spend Tab

![Add Spend bottom sheet form](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\spend_form.png)

- **Triage section:** "NEEDS REVIEW" with transactions to approve
- **Empty state:** "Inbox Zero" with a checkmark
- **Add form labels:** AMOUNT, MERCHANT, CATEGORY, ACCOUNT
- **Save button:** "Save Transaction"

**What works:** The triage queue is a genuinely good behavioral mechanic — forcing awareness of every transaction.

**What does not work:**
- "Inbox Zero" is borrowed from email productivity culture. Most people don't know this term.
- "Save Transaction" — you're not saving a database record, you're logging what you spent. "Log It" or "Done" is more human.
- "MERCHANT" — real people say "Where?" or "Store"
- "Needs Review" — functional but cold. "New Spending" or "Just Came In" is warmer.

### Budget Tab

- **Top bar stat:** "Unallocated: $0.00"
- **Button:** "Allocate"
- **Button:** "Change Cycle"
- **Categories grouped by:** Essentials, Bills, Lifestyle

**What works:** Progress bars per category are intuitive. Color-coding (green/amber/red) is universal.

**What does not work:**
- "Unallocated" — accounting jargon. "Left to plan" or "Unassigned money" is human.
- "Allocate" — you're not allocating resources to a department. "Give It a Job" or "Plan This" feels more actionable.
- "Change Cycle" — the user has no idea what cycle means. Monthly? Weekly? What is this toggle doing?

### Impact Tab (Reality Check)

![Reality Check calculator with empty inputs](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\impact_page.png)

- **Page title:** "Reality Check" — this is a great name
- **Input labels:** PURCHASE PRICE, DOWN PAYMENT, TERM (MONTHS), APR (%)
- **Results:** "Cushion Impact: 57.6 to 57.4 Days", "Monthly: $9.90", "Daily Cost: $0.33"
- **Warning banner (when severe):** "This may not be the right time."
- **Parking button:** "Park this urge for 48 Hours"

**What works:** "Reality Check" as a page title is excellent human framing. "Daily Cost" translates abstract amounts into a tangible daily hit. "Park this urge for 48 Hours" is a brilliant behavioral intervention.

**What does not work:**
- "APR (%)" — most users don't know their APR. A simpler "Interest Rate" label with a "What's this?" hint would help.
- "Cushion Impact" — sounds like a crash test metric. "What happens to your safety net" is clearer.
- "TERM (MONTHS)" — "How long are you paying?" is what users actually think.
- The `alert('Parked for 48 hours.')` after parking — this is a raw browser alert. It should be a toast/notification inside the app.

### Coach Tab

![Coach chat showing AI response](C:\Users\wyrms\.gemini\antigravity\brain\b78ecce4-be49-44ba-8125-29a697889afa\coach_page.png)

- **Greeting:** "I'm your behavioral coach. How can I help you stabilize your margin today?"
- **Quick prompts:** "Where did I leak money?", "How to reach 14 days?", "Can I afford a car?", "Upcoming bills?"
- **Response to "Where did I leak money?":** Lists overspent categories, then: "This is directly impacting your Cushion Days. Let's cover these from your buffer."
- **Tone badge:** "CALM" with a gear icon to toggle

**What works:** "Where did I leak money?" is a perfect user-native prompt. The coach giving specific dollar amounts over budget is actionable.

**What does not work:**
- "Stabilize your margin" — nobody talks like this. "Get back on track" is what people say.
- "Cover these from your buffer" — what buffer? Where? This sounds like RAM management.
- "How to reach 14 days?" — this only makes sense if the user already deeply understands the Cushion Days system. "How do I grow my safety net?" is more natural.
- Tone labels "Calm / Strict / Rebellious" — "Strict" and "Rebellious" feel like personality test results, not coaching preferences. "Gentle / Direct / No BS" is more relatable.

### Settings Page (Sandbox Control Panel)

- **Title:** "Sandbox Control Panel"
- **Sections:** SCENARIOS, FAKE LATENCY (0ms, 250ms, 800ms), UX BEHAVIORS, DATA DEBUG
- **Debug buttons:** "Simulate Clipboard Copy ($149)", "Inject Overspend Event", "Simulate Paycheck Deposit"

**The entire settings page is a developer tool exposed as a user-facing screen.** In a production app, this should either be:
1. Hidden behind a secret gesture (10-tap on version number) for sandbox/demo mode
2. Replaced with actual user settings (notification preferences, safety net goal, display name, theme)

---

## The Language Codex

> [!CAUTION]
> **Every label, heading, description, button, alert, and coach message must pass through this codex before shipping.** No exceptions.

### Translation Table

| Engineer Says | User Says | Where It Appears |
|:---|:---|:---|
| Behavioral control system | Money control app | Onboarding welcome |
| Behavioral baseline | Your starting point | Tutorial popup, onboarding |
| Stabilization Protocol | Recovery Mode | Home alert |
| Stabilize your margin | Get back on track | Coach greeting |
| Liquid cash minus upcoming bills, expressed as time | How many days your money covers | Cushion card description |
| Phase Progress | Your Progress | Home section header |
| Allocation | Budget plan | Home progress item |
| Allocation Complete | Budget planned | Home progress check |
| Unallocated | Left to plan | Budget tab |
| Allocate | Plan this money | Budget tab button |
| Change Cycle | Time period | Budget tab |
| Clean Streak | Days on track | Home progress |
| Target (14d) | Goal (14 days) | Home progress |
| Inbox Zero | All clear | Spend tab empty state |
| Needs Review | New spending | Spend tab section |
| Save Transaction | Log It | Add Spend form |
| Merchant | Where / Store | Add Spend form |
| Cushion Impact | Effect on your safety net | Impact results |
| APR (%) | Interest rate | Impact form |
| Term (Months) | How long you are paying | Impact form |
| Cover these from your buffer | Move money from savings to cover this | Coach response |
| Sandbox Control Panel | Developer Tools / Settings | Settings page |
| Fake Latency | *(hide from user)* | Settings page |
| Data Debug | *(hide from user)* | Settings page |
| Inject Overspend Event | *(hide from user — or: "Simulate overspending")* | Settings page |
| Park this urge | Sleep on it | Impact parking button |
| The Time-Bleed | When You Spend, Time Drains | Onboarding |
| Days of margin | Days of safety | Onboarding stability target |
| Simulate Purchase | Try a purchase | Onboarding slider |
| I understand | Got it | Onboarding slider confirm |
| A behavioral control system | Take control of your money | Onboarding subtitle |
| Load a scenario | Try a demo | Onboarding scenario section |
| How to reach 14 days? | How do I grow my safety net? | Coach quick prompt |
| Calm / Strict / Rebellious | Gentle / Direct / No BS | Coach tone labels |
| Daily Burn | Daily spending | Internal and coach language |
| Net Cushion | Available safety net | Internal and coach language |

### Copy Voice Rules

1. **First person plural or second person.** Say "your safety net" not "the cushion metric." Say "you're on track" not "allocation is complete."
2. **Conversational, not clinical.** Write like a smart friend who is good with money, not a behavioral psychologist.
3. **Action-oriented, not descriptive.** Buttons say what happens ("Log It", "Plan This Money") not what the thing is ("Save Transaction", "Allocate").
4. **No jargon without context.** If you must use a term like "APR", add a `(?)` icon that explains it in plain English.
5. **Emotional, not mechanical.** "Recovery Mode" evokes getting back on your feet. "Stabilization Protocol" evokes a submarine.
6. **Short over long.** "All clear" over "Inbox Zero for Spending." "Days on track" over "Clean Streak Days."

---

## Screen-by-Screen Audit

### Summary Scoreboard

| Screen | User-Friendliness | Engagement | Biggest Issue |
|:---|:---:|:---:|:---|
| Onboarding Welcome | 4/10 | 5/10 | "Behavioral control system" will make users close the app |
| Time-Bleed Slider | 7/10 | 9/10 | Best screen in the app. Slider is visceral |
| Stability Target | 6/10 | 5/10 | "Days of margin" needs context |
| You're Ready | 5/10 | 3/10 | "Behavioral baseline" is a missed celebration moment |
| Home Dashboard | 6/10 | 7/10 | Description text is a formula, not motivation |
| Spend Tab | 7/10 | 7/10 | Good mechanic, clinical labels |
| Budget Tab | 5/10 | 4/10 | "Allocate" and "Unallocated" are accounting speak |
| Impact Tab | 8/10 | 8/10 | "Reality Check" naming is great, form labels are stiff |
| Coach Tab | 6/10 | 6/10 | Coach talks like a system, not a person |
| Settings | 1/10 | 0/10 | 100% developer tool exposed to users |

---

## Dead Ends & Missing Feedback

These are moments where the user does something and gets nothing back, or has nowhere to go:

### 1. No Toast System — alert() Used Instead
- **Where:** After parking an item on Impact page — browser `alert('Parked for 48 hours.')`
- **Where:** After simulating clipboard, paycheck, or overspend in Settings — browser `alert()`
- **Fix:** Implement a lightweight toast/snackbar component. Every action should have inline feedback that auto-dismisses.

### 2. "View Rules" Button Does Nothing
- **Where:** Home page stabilization alert — "View Rules" button
- **Fix:** Link to a brief explanation of what Recovery Mode means and what actions the user should take.

### 3. "Review" Button Does Nothing
- **Where:** Home page tight-margin alert — "Review" and "Later" buttons
- **Fix:** "Review" should deep-link to the Spend tab triage queue or Coach tab. "Later" should snooze the alert.

### 4. Budget "Allocate" Does Nothing
- **Where:** Budget page — "Allocate" button
- **Fix:** Should open a flow to distribute unassigned money across categories.

### 5. Budget "Change Cycle" Does Nothing
- **Where:** Budget page header — "Change Cycle" button
- **Fix:** Should let the user switch between monthly, pay-cycle, or rolling views.

### 6. Search and Filter on Spend Tab Do Nothing
- **Where:** Spend tab — Search icon and Filter icon
- **Fix:** Wire up transaction search and category/date filtering.

### 7. No Confirmation After Adding a Spend
- **Where:** Spend tab — after saving a new transaction
- **Fix:** Show a brief toast with "Logged: $45 at Whole Foods" and ideally show the updated Cushion Days immediately.

### 8. Coach Has No Memory Between Sessions
- **Where:** Coach tab — messages reset on page reload
- **Fix:** Persist conversation history (at minimum in localStorage). The coach should remember what advice it gave.

### 9. No Way to See Parked Items
- After parking an urge on the Impact page, there is no list of parked items visible anywhere.
- **Fix:** Add a "Sleeping On It" section on the Impact or Home page showing items with countdown timers.

### 10. Morning Flight Check Has No Entry Point
- The "Simulate Morning Open" toggle in Settings triggers a full-screen takeover — but there is no natural way for a user to discover or understand this feature.
- **Fix:** Either make it the default morning experience (time-based trigger) or add an explanation.

---

## Engagement & Addiction Loops

The app has strong *conceptual* foundations for engagement but does not close the behavioral loops. Here is what is missing and what would make users come back:

### What Already Works Well
- **Time as Currency:** The core "Cushion Days" concept is genuinely novel and visceral
- **Clean Streak:** Gamification of financial discipline — this is the most addictive element
- **Impulse Parking:** "Park this urge for 48 hours" is a brilliant behavioral intervention that no other finance app offers
- **Spending Triage:** Forcing awareness of every transaction is a powerful habit builder

### What is Missing for Addiction

#### 1. No Celebration Moments
The app is *too* surgical. When the user hits their 14-day target? Nothing happens. When clean streak hits 30 days? Nothing. When they clear the triage queue? A gray "Inbox Zero" icon.

**Proposed:**
- Milestone celebration when hitting stability target (subtle animation, not confetti)
- Clean streak milestones: 7, 14, 30, 60, 90 days with coach acknowledgment
- "Queue cleared" moment with a brief positive message from the coach
- Weekly summary: "This week you added 2.3 days to your safety net"

#### 2. No Daily Hook
There is no reason to open the app every day. The "Morning Flight Check" is hidden in sandbox settings.

**Proposed:**
- Default morning check-in: "Your safety net: 14.2 days. No bills today. You're clear." (One tap dismiss)
- Daily micro-challenge from coach: "Can you keep dining under $15 today?"
- Evening 30-second review: "You spent $47 today. Your safety net moved from 14.2 to 13.8 days."

#### 3. No Social/Accountability Mechanism
Financial discipline is lonely. The app does not acknowledge this.

**Proposed:**
- Accountability partner sharing (share just the streak, not dollar amounts)
- Anonymous community benchmarks: "You're doing better than 65% of people at your income level"
- Coach should reference past behavior: "Last week you saved $80 by parking that purchase. Nice."

#### 4. No Progress Narrative
The user cannot look back and see their journey. There is no history, no trend, no "look how far you've come."

**Proposed:**
- Cushion Days trend chart (7d / 30d / 90d)
- Monthly snapshot comparison: "Last month: 9.2 days — This month: 14.1 days"
- Phase transitions celebrated as chapters: "You've moved from Survival to Stability"

#### 5. Coach is Reactive, Not Proactive
The coach waits for questions. A good coach reaches out.

**Proposed:**
- Coach triggers based on behavior: "I noticed you've been under budget for 5 days straight. That's unusual for you — in a good way."
- Pre-bill reminders: "Rent is due in 3 days. Your safety net can handle it."
- Post-overspend check-in: "You went $50 over on dining. Want to talk about what happened?"

#### 6. No "Quick Win" Actions
Users need something they can do in 30 seconds that makes them feel progress.

**Proposed:**
- "Clear one transaction" from the triage queue
- "Quick scan": Show the one category closest to going over budget
- "One thing today": Coach suggests one specific micro-action

---

## Rules for AI Agents

> [!CAUTION]
> **Any AI agent working on this codebase must follow these rules when creating or modifying user-facing text.** Read this section before writing any UI copy, component text, label, button, or coach response.

### Rule 1: User-First Language
Before writing any user-facing string, ask: **"Would a 28-year-old who is bad with money understand this without Googling?"** If not, rewrite it.

### Rule 2: No Technical Internals in the UI
Never expose internal system concepts. The user does not know about:
- Phases (1, 2, 3, 4)
- Allocation states
- Stabilization protocols
- Feature flags
- Scenario IDs
- Burn rates
- Buffer zones

### Rule 3: Actions, Not Nouns
Buttons describe what happens, not what the entity is:
- `Save Transaction` should be `Log It`
- `Allocate` should be `Plan This Money`
- `Run Full Check` should be `See the Full Picture`

### Rule 4: Every Action Gets Feedback
No `alert()`. No silent state changes. Every user action must produce visible, in-app feedback:
- Toast notification for quick actions
- Animated state change for visual updates
- Coach acknowledgment for behavioral milestones

### Rule 5: Coach Speaks Human
The coach is a person, not a system readout. Before writing coach dialogue, ask: **"Would a friend who is good with money say this over coffee?"**
- Do not say: "Your margin is stabilizing. Maintain essentials-only spend for 48 hours."
- Say instead: "You went a little over this week — no big deal. Let's just keep things simple for the next couple days and you'll be right back on track."

### Rule 6: Descriptions Should Motivate, Not Define
Under the Cushion Days number, do not explain the formula. Explain what it means for the user's life.
- Do not say: "Liquid cash minus upcoming bills, expressed as time."
- Say instead: "If your income stopped today, you're covered for this many days."

### Rule 7: Settings Are Not A Developer Panel
Never add developer tools (scenario loading, latency simulation, event injection) to a user-facing settings page. If sandbox controls are needed:
- Gate them behind a hidden gesture (10-tap on version number)
- Or use a `?sandbox=true` URL parameter
- Production settings should contain: notifications, goal, display preferences, data export

### Rule 8: Name Things by Their Emotional Purpose
Every feature has an internal name and an emotional name. Use the emotional name in the UI:
- Internal: `CushionSnapshot` — UI: "Your Safety Net"
- Internal: `PhaseState` — UI: "Your Progress"
- Internal: `StabilizationProtocol` — UI: "Recovery Mode"
- Internal: `ImpactCalculator` — UI: "Reality Check" (this one is already perfect)
- Internal: `CleanStreak` — UI: "Days On Track"

### Rule 9: The 3-Second Test
A user glancing at any screen for 3 seconds should be able to answer: **"What do I do here?"** If they cannot, the screen needs a clearer primary action and less visual noise.

### Rule 10: When In Doubt, Ask the Coach
If you are unsure how to phrase something, write it as if the Coach character is saying it. The Coach's voice is the app's voice.

---

> **Last updated:** 2026-02-28
> **Based on:** Live walkthrough of all screens, code audit of all components, language analysis of all user-facing strings.
