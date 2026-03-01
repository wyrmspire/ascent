# AscentControl — The Evolution Plan

Now that the core infrastructure is built—the `cushionDays` simulation engine, the robust Zustand store, the profile-engine, and the Gemini AI coach integration—**the app can do almost anything.**

We have built a "flight simulator" for personal finance. To make it indispensable, we need to move from *tracking reality* to *bending reality*.

Here is a proposed roadmap for the next major evolution of the AscentControl UX.

---

## 1. The "What-If" Playground

Right now, the "Reality Check" tab handles single purchases. We should expand this into a full "What-If" mode that lets users simulate major life changes against their *true* safety net.

- **"What if I lose my job tomorrow?"** → The app instantly red-lines non-essentials and shows exactly how long the safety net lasts on "Survival Mode" burn rate.
- **"What if I take this new job?"** (Income +$1k, Commute +$200/mo) → See the new trajectory mapped over 6 months.
- **"What if I buy this car?"** → Not just the payment, but the insurance, gas, and how it reduces the safety net over a 5-year term.

*The UX Hook:* Users love playing with sliders. Give them sliders for their entire life.

## 2. Predictive Behavioral AI (Proactive Coach)

Currently, the coach is *reactive* (you have to ask it or wait for a daily challenge). Since the app runs locally and has the full transaction history, the AI can become *predictive*.

- **Pattern Matching:** "I noticed you usually go $40 over budget on Thursday nights. If you skip delivery tonight, your safety net hits 15 days by Sunday."
- **The "Thin Ice" Warning:** A push notification *before* a weekend: "You have $120 left in lifestyle spending this weekend. Play it safe."
- **Positive Reinforcement:** "You just passed on that $50 Reality Check item. I added 0.4 days to your safety net. That's a real win."

*The UX Hook:* The app feels alive. It knows your habits better than you do, but never judges you—only coaches you.

## 3. The Gamified "Skill Tree"

Don't just track metrics; track *competencies*. Turn financial discipline into a skill tree.

- **Level 1: Awareness.** (Logged everything for 7 days, cleared the triage queue daily).
- **Level 2: Discipline.** (Parked 3 urges for 48 hours, kept 2 categories under budget).
- **Level 3: Strategic.** (Built a 30-day safety net, navigated a surprise $500 bill without dipping below 14 days).

*The UX Hook:* When users unlock a new level, the UI evolves. New colors, a sleeker dashboard layout. They are literally "leveling up" their app by managing their money better.

## 4. The "Velocity" Metric

Cushion Days ($ in the bank) is a static snapshot. We need a *momentum* metric.

- **Margin Velocity:** Are you building your safety net, or draining it?
- Show a ghost line on the trend chart: "At your current spending rate this month, you will end up here."
- The goal isn't just to be above 14 days; the goal is to have a positive velocity.

## 5. Frictionless Entry

The biggest reason finance apps fail is the friction of data entry.
Since we want to remain **local-first and private** (no Plaid bank connections), entering data must be effortless.

- **Receipt Scanner:** Use the device camera + Gemini to instantly parse a receipt into amount, merchant, and category.
- **Natural Language Logging:** "I just spent $12 on lunch at Chipotle." The AI parses it, categorizes it, and updates the safety net instantly. (Could be voice-activated).

---

### Execution Strategy

Which of these sounds most exciting to you? 

1. **Focus on the "What-If" Playground** (Makes the app an indispensable planning tool).
2. **Focus on the Predictive AI Coach** (Makes the app feel like a real human partner).
3. **Focus on Frictionless Data Entry** (Makes using the app daily completely effortless).
4. **Implement the "Make it Real" Onboarding Plan** (from `implementation_plan.md`) first, so all of these features run on real user numbers instead of mock scenarios.
