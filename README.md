# PayRouteX — Intelligent Payment Orchestration & Self-Healing Platform

> **Project Type:** Full-Stack Distributed Systems + Payment Simulation + Machine Learning  
> **Primary Goal:** Design a realistic payment-orchestration platform that intelligently routes mock payment transactions across multiple providers while monitoring health, detecting anomalies, handling failures, and automatically adapting traffic distribution.

---

## 1. Overview

**PayRouteX** is a full-stack payment orchestration simulator designed to demonstrate how a modern payment platform manages multiple payment processors through a single intelligent backend. Instead of connecting to real banking infrastructure, the platform uses configurable mock providers that emulate variable latency, success rates, failures, load conditions, and recovery behavior.

The central engineering problem is routing each transaction to an optimal provider while maintaining reliability and responsiveness. PayRouteX continuously collects operational metrics, calculates provider health, detects abnormal behavior via machine learning, adapts routing decisions dynamically, and records the complete lifecycle of every transaction.

> **Important Project Boundary:** PayRouteX is strictly a **payment orchestration simulator** built for engineering, distributed systems, and reliability testing. It uses mock/sandbox providers and synthetic transaction data—it does not process real UPI/card payments or handle real financial credentials.

---

## 2. Core Capabilities & Objectives

| Objective | Implementation Direction |
| :--- | :--- |
| **Unified Payment API** | Spring Boot REST API for payment creation, status queries, and transaction history. |
| **Intelligent Routing** | Configurable weighted routing score combining success rate, latency, health, and load. |
| **Provider Simulation** | Multiple mock providers with independently configurable latency, success rates, and failure modes. |
| **Self-Healing Engine** | Automatic detection of degraded providers, traffic reduction/isolation, and gradual recovery. |
| **Anomaly Detection** | Python (`scikit-learn`) unsupervised ML service flagging unusual latency, failure, or volume patterns. |
| **Observability** | End-to-end capture of transaction events, provider metrics, errors, routing decisions, and incidents. |
| **Operations Dashboard** | Real-time React + Vite dashboard visualizing payment KPIs, provider health, routing share, and alerts. |

---

## 3. High-Level Architecture

```text
                       ┌─────────────────────────┐
                       │     React Dashboard     │
                       └────────────┬────────────┘
                                    │
                                    ▼
                       ┌─────────────────────────┐
                       │      API Gateway /      │
                       │  Spring Boot REST API   │
                       └────────────┬────────────┘
                                    │
                                    ▼
              ┌──────────────────────────────────────────┐
              │      Payment Orchestration Service       │
              │  ┌────────────────┐  ┌────────────────┐  │
              │  │ Routing Engine │  │ Authentication │  │
              │  └────────────────┘  └────────────────┘  │
              └──────┬──────────────┬──────────────┬─────┘
                     │              │              │
                     ▼              ▼              ▼
              ┌────────────┐ ┌────────────┐ ┌────────────┐
              │ Provider A │ │ Provider B │ │ Provider C │
              └──────┬─────┘ └──────┬─────┘ └──────┬─────┘
                     │              │              │
                     └──────────────┼──────────────┘
                                    │
                                    ▼
                       ┌─────────────────────────┐
                       │   Transaction Events    │
                       └─────┬─────────────┬─────┘
                             │             │
                             ▼             ▼
                 ┌────────────────┐   ┌────────────────┐
                 │ Health Monitor │   │ Analytics / ML │
                 └───────┬────────┘   └───────┬────────┘
                         │                    │
                         └─────────┬──────────┘
                                   │
                                   ▼
                       ┌─────────────────────────┐
                       │   Self-Healing Engine   │
                       └─────┬─────────────┬─────┘
                             │             │
                             ▼             ▼
                     ┌──────────────┐ ┌─────────┐
                     │  PostgreSQL  │ │  Redis  │
                     └──────────────┘ └─────────┘
```

---

## 4. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js, Vite | Operations dashboard, provider health, routing & transaction visualization |
| **Backend** | Java, Spring Boot | REST APIs, business logic, payment orchestration, and routing engine |
| **Database** | PostgreSQL | Persistent storage for transactions, merchants, providers, routing decisions, and audits |
| **Caching / State** | Redis | Low-latency provider health states, sliding-window counters, and rate data |
| **Messaging** | Apache Kafka | Asynchronous streaming of transaction and operational metric events |
| **ML Service** | Python, scikit-learn | Unsupervised operational anomaly detection (Isolation Forest) |
| **Testing** | JUnit, Mockito | Unit, service-level, and failure-injection backend testing |
| **Containerization** | Docker, Docker Compose | Reproducible multi-service local deployment |

---

## 5. Intelligent Routing & Self-Healing Logic

### Weighted Routing Score
Rather than static round-robin routing, PayRouteX evaluates eligible providers (`HEALTHY` or penalized `DEGRADED`; `DOWN` providers are excluded) using a transparent, configurable weighted scoring model:

$$\text{Routing Score} = (0.40 \times \text{Success Rate}) + (0.30 \times \text{Normalized Latency Score}) + (0.20 \times \text{Provider Health Score}) + (0.10 \times \text{Load Score})$$

### Self-Healing Lifecycle
1. **Metric Collection:** Tracks rolling response times, success/failure rates, timeouts, and error codes.
2. **Threshold Evaluation:** Flags latency spikes or high failure rates over a configurable time window.
3. **State Transition:** Moves provider state from `HEALTHY` $\rightarrow$ `DEGRADED` $\rightarrow$ `DOWN`.
4. **Traffic Shifting:** Caps or halts new traffic to degraded/down providers and fails over eligible transactions.
5. **Anomaly Integration:** Consumes ML anomaly alerts (e.g., Provider B latency spiking from `120 ms` to `>900 ms`) as an additional routing penalty signal.
6. **Gradual Recovery:** Runs health probes and incrementally restores traffic weight once stability is verified.

---

## 6. Repository Structure

```text
payroutex/
├── backend/
│   ├── api/                # REST controllers & DTOs
│   ├── orchestration/      # Payment lifecycle & retry/fallback coordinator
│   ├── routing/            # Weighted scoring & eligibility engine
│   ├── provider/           # Provider adapter interfaces
│   ├── health/             # Rolling health monitor & self-healing logic
│   ├── security/           # JWT auth, RBAC, rate limiting, idempotency
│   └── persistence/        # PostgreSQL entities & Redis state repositories
├── frontend/
│   └── src/
│       ├── dashboard/      # KPI overview & live traffic charts
│       ├── providers/      # Provider health controls & simulation triggers
│       ├── transactions/   # Payment creation & attempt audit logs
│       ├── anomalies/      # ML anomaly feed
│       └── incidents/      # Self-healing incident timeline
├── ml-service/
│   ├── anomaly_detection/  # Isolation Forest pipeline & metric consumer
│   └── requirements.txt
├── mock-providers/
│   ├── provider-a/
│   ├── provider-b/
│   └── provider-c/
├── infrastructure/
│   └── docker-compose.yml
└── docs/
    └── README.md
```

---

## 7. Getting Started (Local Setup)

### Current Development Status
* **Frontend (`Project/frontend`):** Ready to run immediately in **simulation mode** (uses built-in simulated traffic and provider states without requiring a running backend).
* **Backend (`Project/backend`):** Core modules are structured; the Spring Boot application entry point is currently in progress, so `dev:live` mode cannot be started yet.

### Running the Frontend (Simulation Mode)

From PowerShell or your terminal:

```powershell
cd C:\Users\HP\Desktop\coding\PayRouteX\Project\frontend
npm install        # first time only
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Building Frontend for Production

```powershell
npm run build
```

The compiled production bundle is generated in `Project/frontend/dist`.

### Live Mode (Once Spring Boot Entry Point is Active)

```powershell
npm run dev:live
```
*Note: Expects the Spring Boot REST API to be running on `http://localhost:8080`.*

---

## 8. API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/payments` | Create and dynamically route a new payment (supports `Idempotency-Key`) |
| `GET` | `/api/payments/{id}` | Retrieve current payment status and metadata |
| `GET` | `/api/payments/{id}/attempts` | Inspect all provider routing attempts and latencies for a payment |
| `GET` | `/api/providers` | List all configured providers and their current health states |
| `GET` | `/api/providers/{id}/metrics` | Retrieve rolling performance metrics (success rate, p95 latency, load) |
| `POST` | `/api/providers/{id}/simulate` | Inject failure scenarios (timeouts, latency spikes, rate limits, outages) |
| `GET` | `/api/anomalies` | List ML-detected operational anomalies |
| `GET` | `/api/incidents` | View active and resolved self-healing incidents |

---

## 9. Failure Scenarios & Resilience Guarantees

* **Provider Timeout:** Enforces bounded timeouts, logs the failed attempt, and executes safe retry/fallback routing.
* **High Failure Rate / Latency Spike:** Transitions provider to `DEGRADED`, reduces routing weight, and flags ML anomaly.
* **Provider Outage:** Marks provider `DOWN`, triggers circuit breaker, and excludes it from routing until recovery probes pass.
* **Duplicate Payment Request:** Enforces idempotency keys to return the existing transaction without double-charging.
* **Redis Unavailability:** Falls back gracefully to default routing weights without corrupting persistent PostgreSQL transaction state.

---

## 10. Security & Reliability

* **Authentication & RBAC:** JWT-based authentication with role-based access control for merchants, operators, and admins.
* **Idempotency & Rate Limiting:** Idempotency keys prevent duplicate transactions; public endpoints enforce rate limits.
* **Circuit Breakers & Bounded Retries:** Prevents cascading failures when downstream providers stall or fail.
* **Configuration Hygiene:** All secrets and thresholds are injected via environment variables rather than hard-coded credentials.[cite: 1, 2, 3, 4, 5, 6, 7, 8]
