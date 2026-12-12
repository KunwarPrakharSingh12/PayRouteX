# PayRouteX Console

Operations console for PayRouteX, a payment-orchestration and self-healing **simulator**. It does not process real money or credentials.

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · TanStack Query · Recharts · Lucide.

## Run

```bash
npm install
npm run dev        # simulation mode (in-browser stateful simulator)
npm run dev:live   # live mode (Spring Boot API; /api is proxied to http://localhost:8080)
npm run build      # type-check + production build
```

Configuration (see `.env.example`):

| Variable | Meaning |
| --- | --- |
| `VITE_DATA_MODE` | `live` (default) or `simulation` |
| `VITE_API_BASE_URL` | Backend origin; empty means same-origin `/api` |
| `VITE_ENV_NAME` | Label shown in the header |

## Architecture

```
src/
  types/        domain models shared by live and simulated data
  services/     typed API layer (one file per domain); only place that talks to the backend
  mocks/        stateful simulation engine (health state machine, routing, anomalies, incidents)
  features/     per-domain queries and feature components
  components/   reusable UI (DataTable, StatusBadge, Timeline, SideDrawer, ...)
  layouts/      app shell, sidebar, top bar
  pages/        route components
  lib/          config, formatting, realtime transport
```

* Components call TanStack Query hooks, which call `services/*`. In `live` mode services issue HTTP requests; in `simulation` mode they delegate (lazily imported) to `mocks/`. Both return the same types.
* Live mode never falls back to generated data. Backend failures render error states, and previously received data is flagged as stale.
* Real-time: Server-Sent Events from `/api/stream` trigger refetches; polling is the fallback. In simulation mode the engine's tick drives refreshes.

## Backend contract

See the Documentation page in the app (`/docs`) for the endpoint list. Beyond the endpoints in the original brief, the console expects `GET /api/overview`, `GET /api/routing/scores|decisions`, `PUT /api/routing/weights`, `GET /api/system/health`, `GET /api/simulation/state|events`, `POST /api/simulation/scenario|traffic` and `GET /api/stream` (SSE). Response shapes are the interfaces in `src/types/index.ts`.
