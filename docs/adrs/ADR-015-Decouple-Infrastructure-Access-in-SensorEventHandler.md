# ADR-001: Decouple Infrastructure Access in SensorEventHandler via Ports and Adapters

**Status:** Accepted  
**Date:** 2026-03-19 
**Deciders:** Scott Olsen

## Context

The original SensorEventHandler Lambda handler contained raw AWS SDK calls (`UpdateCommand` for DynamoDB and `PutEventsCommand` for EventBridge) directly embedded in the core business decision logic. This created tight coupling between the sensor processing flow and concrete infrastructure details (AWS SDK syntax, expression strings, error handling patterns, configuration like table and bus names).

This violated separation of concerns and harmed **maintainability** and **testability**.  
- Maintainability suffered because changing persistence or notification mechanisms required modifying the handler itself.  
- Testability was reduced because unit tests would have to mock complicated and heavy AWS subsystems and were in fact preventing us from creating adequate tests for these lambdas (It turns out testing / pipelining a lot of could native elements is difficult).

The primary quality attribute harmed was **maintainability** — direct SDK usage inside business logic makes future changes brittle and error-prone.

## Decision

I refactored SensorEventHandler to follow the **ports and adapters** pattern (https://medium.com/the-software-architecture-chronicles/ports-adapters-architecture-d19f2d476eca):

- Introduced two ports: `ParkingSpotRepository` (for conditional status updates) and `EventPublisher` (for publishing spot update events).
- Implemented concrete adapters: `DynamoParkingSpotRepository` (hides `UpdateCommand`, conditional checks, and error mapping) and `EventBridgePublisher` (hides `PutEventsCommand`, event formatting, and logging).
- Moved core functionality into a pure function `handleSensorEvent(body, repo, publisher)` that depends only on the ports (injected at runtime).

The handler itself is now thinner: it handles input parsing, validation, logging, mTLS cert extraction, and delegates to `handleSensorEvent`.

## Alternatives Considered

**Option A — Keep everything in the handler (do nothing)**  
This preserves the original tight coupling, continues harming maintainability/testability, and makes future evolution (multi-DB support, event schema changes, mocking for tests) unnecessarily difficult.

**Option B — Split into two separate Lambda functions** (one for DynamoDB update, one for EventBridge publish)  
Introduces unnecessary latency, cost, complexity (extra EventBridge rules or Functions), and deployment overhead. The operations are tightly sequential (publish only if update occurred), so separation adds more problems than it solves for this scope.

## Consequences

**Positive:**
**Improved maintainability** — infrastructure details (SDK calls, expressions, config) are now isolated in adapters; changing DynamoDB behavior or switching to another store requires only a new adapter implementation.
**Improved testability** — `handleSensorEvent` is now pure and easily unit-testable by injecting mock ports (no AWS SDK mocks needed).
**Better separation of concerns** — handler focuses on AWS-runtime concerns (event parsing, response formatting); business logic is cleaner and more reusable.
**Future-proofing** — easier to add retries, circuit breakers, schema validation, or alternative transports (e.g., SNS, SQS) without touching the handler.

**Negative / risk:**
**Added Indirection** The extra layer (ports/adapters) makes tracing the call stack a bit harder and more complicated than seems intuitive.
**Over-abstraction risk** — if the project remains very small and never evolves (no tests, no schema changes), the pattern adds unnecessary structure, but it *would* be ready.

This decision trades a small amount of initial complexity for significantly better long-term maintainability and testability.