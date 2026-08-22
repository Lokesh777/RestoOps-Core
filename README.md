# RestoOps Core

**Live Demo:** https://resto-ops-core.vercel.app/

Production-grade Multi-Outlet Restaurant ERP frontend built with React 18, styled-components, Zustand, dnd-kit, and IndexedDB. Demonstrates enterprise-level frontend architecture across four core modules with recursive recipe costing, drag-and-drop shift scheduling, optimistic stock transfers with rollback, and a self-healing offline action queue.

---

## Live Preview

Visit **https://resto-ops-core.vercel.app/** to try the full application. Click any user card on the login screen to explore role-based access.

---

## Tech Stack

| Library | Purpose |
|---------|---------|
| **Vite** | Fast dev server and production bundler |
| **React 18 (JavaScript)** | UI framework — plain JS without TypeScript per assessment scope |
| **styled-components** | CSS-in-JS with colocated styles and ThemeProvider for consistent enterprise theming |
| **Zustand** | Lightweight global state management with clean selector patterns |
| **@dnd-kit/core** | Modern drag-and-drop library for the shift roster grid |
| **idb** | Promises-based IndexedDB wrapper for offline persistence |
| **oxlint** | Fast Rust-based linter for code quality |

---

## Features

### Authentication & Role-Based Access

- **Mock login screen** with 3 preset user cards — click to log in, no form filling
- **Role-aware rendering:** BOM Calculator tab is hidden for staff users
- **Location-based restrictions:** Outlet staff can only transfer stock from their own outlet; managers can transfer from any location
- **Switch User / Logout** button in the header returns to the login screen
- Three roles: Manager (full access), Staff Outlet A, Staff Outlet B

### Global App Header

- **Sticky navigation bar** with app title, module tabs, offline toggle, and user info
- **Tab-based module switching** between BOM Calculator, Shift Roster, and Stock Transfer
- **Offline mode toggle** — animated switch that puts the entire app into offline queue mode
- **Queue badge** shows count of pending sync actions in real time
- **User display** with name, role, and logout button

### Module 1: Multi-Tier Recipe BOM & Inventory Cost Matrix

- **Recursive cost explosion** — resolves menu items through sub-recipes down to raw materials
- **Proportional scaling** — quantities scale correctly when batch size changes (parentQuantity / yieldQuantity at each depth)
- **Circular reference detection** — cloned Set per recursion branch allows diamond dependencies but rejects true cycles with a clear error message
- **Nested tree view** — indented breakdown showing menu item → sub-recipes → raw materials with quantities and costs at each level
- **Sub/RM badges** on each tree node for quick identification
- **Food cost percentage** summary card with color coding: green (<30%), yellow (30-40%), red (>40%)
- **Live recalculation** — changing batch size or menu item instantly updates the full tree

### Module 2: Drag-and-Drop Weekly Shift Roster

- **Full drag-and-drop** using @dnd-kit — drag staff from the pool into grid cells or between cells
- **Staff pool sidebar** — lists all unassigned staff with name and role (Kitchen/Floor) badges
- **7-day grid** with 2 stations (Kitchen, Floor) — shifts toggled via Morning/Evening/Night tabs
- **Understaffing detection** — cells with fewer staff than required show red borders with assigned/required count badges
- **Overstaffing indicator** — cells exceeding requirements show yellow badges
- **Remove from slot** — click X on any assigned staff card to return them to the pool
- **DragOverlay** — ghost card follows cursor during drag operations
- **Memoized grid cells** — DroppableSlot components are memo'd to prevent re-render churn during drag
- **Real-time summary** — shows understaffed slot count for current shift and week total

### Module 3: Optimistic Multi-Store Stock Transfer Ledger

- **Optimistic updates** — stock numbers change instantly on submit, no loading spinners
- **Automatic rollback** — if the mock API fails, stock snaps back to the pre-transfer snapshot
- **Visual feedback** — flash animations (green for increase, red for decrease) on stock table cells
- **Transfer form** — source/destination dropdowns (destination filtered to exclude source), item selector, quantity input
- **Inline validation** — shows "Max available" error if requested quantity exceeds source stock
- **Live stock table** — all items x all locations, updates in real time
- **Transfer ledger** — most recent first, with status badges: spinner (pending), green check (confirmed), red X with error message (failed)
- **Submit disabled** during in-flight transfers or insufficient stock

### Module 4: Self-Healing Offline Action Queue

- **Offline toggle** — when enabled, all stock transfers and shift moves queue to IndexedDB instead of calling APIs
- **Optimistic local state** — UI updates instantly even in offline mode
- **IndexedDB persistence** — actions survive page refresh via the idb library
- **Auto-sync on reconnect** — when offline toggle flips back to online, queued actions process sequentially (oldest first)
- **Status tracking** — each item progresses: queued → syncing → synced/failed
- **Toast notifications** — "Syncing 3 queued actions..." then "All actions synced" or "2 synced, 1 failed"
- **Failed item retention** — failed syncs stay visible with error messages for debugging
- **Roster integration** — staff cards show an amber "Q" badge when their move is queued offline

---

## Architecture

```
src/
  components/          Shared UI (AppHeader, ErrorBoundary)
  data/                Mock data (bomData, rosterData, stockData)
  features/
    auth/              LoginScreen (role simulation)
    recipe-bom/        Module 1: recursive BOM calculator + tree UI
    shift-roster/      Module 2: drag-and-drop weekly roster
    stock-transfer/    Module 3: optimistic stock transfers
    offline-sync/      Module 4: IndexedDB queue + auto-sync
  lib/                 Utilities (theme.js, db.js)
  store/               Zustand slices (useAppStore, rosterStore, stockStore)
  main.jsx             Entry point with ThemeProvider + ErrorBoundary
```

**Key patterns:**
- Feature-based folder structure — each module owns its components, hooks, and logic
- No prop-drilling beyond 2 levels — Zustand selectors connect components to state
- Pure selectors exported from stores — safe for useMemo, no store.get() calls
- All async actions handle loading, success, error, and rollback states
- Mock API calls simulate 400-900ms latency with ~20% random failure rate

---

## Test Credentials

| User | Role | Location | Access |
|------|------|----------|--------|
| **Sarah Manager** | manager | Central Kitchen | BOM Calculator + Shift Roster + Stock Transfer (all locations) |
| **Ravi OutletA** | staff | Outlet A | Shift Roster + Stock Transfer (Outlet A as source only) |
| **Priya OutletB** | staff | Outlet B | Shift Roster + Stock Transfer (Outlet B as source only) |

---

## Setup & Development

```bash
# Clone the repository
git clone https://github.com/Lokesh777/RestoOps-Core.git
cd RestoOps-Core

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Lint the codebase
npm run lint
```

---

## Design Decisions

- **Enterprise dashboard aesthetic** — dense, muted blues/grays, minimal border-radius, subtle shadows
- **14px base font** — compact for data-heavy views, not consumer-app spacious
- **Theme-driven styling** — all colors, spacing, and typography reference a shared theme object
- **No external UI library** — all components built from scratch with styled-components for full control
- **Error boundaries** — global ErrorBoundary catches render crashes and shows the error stack

---

## Known Limitations

- All backend calls are mocked with simulated latency and random failures (no real API)
- No real authentication or authorization — UI-level role simulation only
- No automated tests (would add Vitest + React Testing Library)
- Offline queue uses last-write-wins with no conflict resolution
- In-memory stock/roster resets on a full reload, then is rebuilt from any still-queued IndexedDB actions (offline flag is kept in localStorage so a refresh stays Offline until you toggle Online to sync)
- No real-time multi-user collaboration
- No TypeScript — runtime checks via PropTypes and JSDoc only

---

## Time Note

Built in approximately 3.5 hours as part of a technical assessment. Priority order:
1. BOM recursive logic and cost calculator
2. Drag-and-drop shift roster
3. Optimistic stock transfers with rollback
4. Offline sync queue with auto-reconciliation
