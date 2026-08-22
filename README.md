# RestoOps Core

Production-grade Multi-Outlet Restaurant ERP frontend demonstrating enterprise-level architecture across four core modules: recursive recipe costing, drag-and-drop shift scheduling, optimistic stock transfers with rollback, and self-healing offline sync via IndexedDB.

## Tech Stack

| Library | Why |
|---------|-----|
| Vite + React 18 (JS) | Fast build tooling with JSX, no TypeScript per assessment requirements |
| styled-components | CSS-in-JS colocated with components, themeable via ThemeProvider |
| Zustand | Lightweight global state — small API, no boilerplate, clean derived selectors |
| @dnd-kit/core | Modern drag-and-drop for the shift roster grid |
| idb | Promises-based IndexedDB wrapper for the offline action queue |

## Setup

```bash
git clone <repo-url>
cd RestoOps-Core
npm install
npm run dev
```

## Architecture

```
src/
  components/        Shared UI (AppHeader, ErrorBoundary)
  data/              Mock data (bomData, rosterData, stockData)
  features/
    auth/            LoginScreen (role simulation)
    recipe-bom/      Module 1: recursive BOM calculator
    shift-roster/    Module 2: drag-and-drop roster
    stock-transfer/  Module 3: optimistic transfers
    offline-sync/    Module 4: IndexedDB queue + sync
  lib/               Utilities (theme.js, db.js)
  store/             Zustand slices (useAppStore, rosterStore, stockStore)
```

Each feature owns its components and local logic. Shared state lives in src/store/. No prop-drilling beyond 2 levels.

## Test Credentials

| User | Role | Location | Access |
|------|------|----------|--------|
| Sarah Manager | manager | Central Kitchen | Full access (all 3 modules) |
| Ravi OutletA | staff | Outlet A | Shift Roster + Stock Transfer only |
| Priya OutletB | staff | Outlet B | Shift Roster + Stock Transfer only |

## Module Notes

### Module 1: Multi-Tier Recipe BOM Calculator
Pure recursive function (calculateBOM.js) resolves a menu item's full bill of materials down to raw materials. Sub-recipes are scaled proportionally by parentQuantity / yieldQuantity at each depth. Circular reference detection uses a cloned Set per branch (allows diamond deps, rejects true cycles). Returns both flat line items and a tree structure for the indented UI.

### Module 2: Drag-and-Drop Weekly Shift Roster
Uses @dnd-kit/core with useDraggable / useDroppable on a 7-day x 2-station grid (shifts toggled via tabs). Zustand store manages all assignments via pure selectors. memo() on grid cells prevents re-render churn during drag. Understaffed cells get red borders with count badges.

### Module 3: Optimistic Stock Transfer Ledger
initiateTransfer snapshots current stock, applies the deduction/addition optimistically in a single set() call, then awaits the mock API. On success the ledger entry becomes confirmed; on failure the stock snaps back to the snapshot and the entry is marked failed with the error message. The visual snap-back makes the optimistic/rollback cycle obvious.

### Module 4: Self-Healing Offline Action Queue
When the offline toggle is on, stock transfers and shift moves are written to IndexedDB instead of calling APIs. The optimistic local update still applies instantly. When the user goes back online, SyncStatusIndicator automatically reconciles the queue sequentially (oldest first), updating each item's status (syncing / synced / failed) with toast feedback. Failed items remain visible with error messages.

## Known Limitations

- All backend calls are mocked with simulated latency and random failures
- No real authentication or authorization (UI-level role simulation only)
- No automated tests (would add Vitest + React Testing Library)
- Offline queue has no conflict resolution (last-write-wins on sync)
- No persistent server — data resets on page refresh
- No real-time multi-user collaboration

## Time Note

Built in approximately 3.5 hours as part of a technical assessment. Priority order: BOM logic, roster drag-drop, optimistic transfers, offline sync.
