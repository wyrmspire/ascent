# Backend Integration Strategy

This document outlines the strategy for transitioning AscentControl from a mock data and state management system (Zustand) to a real backend.

## Current State
- **State Management**: Zustand (`lib/store.ts`) acts as the central source of truth.
- **Data Models**: Defined in `lib/types.ts` (Accounts, Transactions, Categories, Obligations, PhaseState).
- **Mocking**: Scenarios are seeded in `lib/scenarios.ts` and loaded into the Zustand store.

## Proposed Architecture
- **Database**: PostgreSQL (via Supabase or Vercel Postgres) for relational data integrity.
- **ORM**: Prisma for type-safe database access.
- **API Layer**: Next.js App Router API Routes (`app/api/*`) or Server Actions.
- **Authentication**: NextAuth.js or Supabase Auth.
- **State Synchronization**: React Query (or SWR) to fetch data from the API and cache it on the client, replacing the bulk of Zustand's responsibilities. Zustand can still be used for purely client-side UI state (e.g., `isAddingTransaction`, `mockClipboardValue`).

## Transition Steps

### 1. Database Schema Design
Translate the interfaces in `lib/types.ts` into a Prisma schema (`schema.prisma`).
- `Account` -> `model Account`
- `Transaction` -> `model Transaction`
- `Category` -> `model Category`
- `Obligation` -> `model Obligation`
- `User` -> `model User` (to hold `PhaseState` and `CoachMemory` settings)

### 2. API Route Implementation
Create RESTful endpoints or Server Actions for each entity:
- `GET /api/transactions`
- `POST /api/transactions`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`
- (Repeat for Accounts, Categories, Obligations)

### 3. Client-Side Data Fetching
Introduce React Query to handle data fetching, caching, and optimistic updates.
- Replace `useAppStore().transactions` with `useQuery({ queryKey: ['transactions'], queryFn: fetchTransactions })`.
- Replace `useAppStore().addTransaction` with `useMutation({ mutationFn: createTransaction, onMutate: ... })` for optimistic UI updates.

### 4. Cushion Calculation Logic
The `getCushionSnapshot` logic currently resides in the client (Zustand). This should be moved to the server to ensure consistency and allow for background processing (e.g., sending push notifications when Cushion Days drop below the target).
- Create a server-side utility function `calculateCushionSnapshot(userId)`.
- Expose this via an API route `GET /api/cushion-snapshot`.

### 5. AI Coach Integration
The current AI Coach uses a simple rule-based mock.
- Integrate the real Gemini API (`@google/genai`) on the server.
- Pass the user's current `CushionSnapshot`, overspent categories, and upcoming obligations as context to the Gemini model to generate dynamic, personalized coaching advice.

### 6. Real Bank Linking (Plaid)
Replace the mock transactions with real data via Plaid integration.
- Implement Plaid Link on the client.
- Set up webhooks on the server to receive new transactions.
- Implement a transaction categorization engine (potentially using Gemini) to automatically assign categories to new transactions.

## Phased Rollout
1. **Phase 1: Database & API**: Implement the DB schema and API routes. Keep the UI using Zustand but sync it with the API.
2. **Phase 2: React Query**: Replace Zustand data fetching with React Query.
3. **Phase 3: Server-Side Logic**: Move cushion calculations and AI Coach logic to the server.
4. **Phase 4: Plaid Integration**: Introduce real bank linking.
