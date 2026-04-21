# ADR Retrospective

> **Milestone:** M5 — Tech Stack Retrospective  
> **Date:** 2026-04-01

---

## Purpose

Review all Architecture Decision Records (ADRs) created during the project. Which decisions held up? Which would you change with hindsight?

---

## ADR Summary

| ADR | Title | Date | Status | Verdict |
|-----|-------|------|--------|---------|
| ADR-001 | Use AWS Lambda for Serverless | 2026-01-21 | Accepted | ✅ Held up |
| ADR-002 | Use AWS Cognito for Authentication | 2026-01-28 | Accepted | ⚠️ Partially |
| ADR-003 | Use AWS IAM for Development Security/Auditing | 2026-01-30 | Accepted | ✅ Held up |
| ADR-004 | Use AWS DynamoDB for State Storage | 2026-02-08 | Accepted | ✅ Held up |
| ADR-005 | Use Strategy and Factory for Lot Spot-Type Filtering | 2026-03-07 | Accepted | ✅ Held up |
| ADR-012 | Use External Python Script for Mocking Parking Sensors | 2026-02-11 | Accepted | ✅ Held up |
| ADR-013 | Use mTLS to Secure Sensor API | 2026-02-18 | Accepted | ✅ Held up |
| ADR-014 | Use AWS EventBridge for Event Handling | 2026-03-03 | Accepted | ✅ Held up |
| ADR-015 | Decouple Infrastructure Access in SensorEventHandler | 2026-03-19 | Accepted | ✅ Held up |

---

## Detailed Review

### ADR-001: Use AWS Lambda for Serverless

**Original Decision:** Use AWS Lambda as the primary compute platform for all backend functions, chosen for its free tier and mature serverless framework.

**What Happened:** Lambda worked well throughout the project. All backend functions (sensor processing, reservations, notifications, Cognito triggers) run on Lambda with Node.js. The free tier was sufficient for our workload, and the auto-scaling nature meant we never had to manage servers.

**Verdict:** ✅ Held up

**If we could redo it:** We would start with a more structured project layout from day one. Early Lambda functions were deployed via inline CloudFormation code, while later ones used SAM with proper file-based handlers. Starting with SAM everywhere would have saved rework.

---

### ADR-002: Use AWS Cognito for Authentication

**Original Decision:** Use AWS Cognito for user registration and authentication, chosen because it integrates natively with other AWS services.

**What Happened:** Cognito handled the core auth flows (sign-up, sign-in, email verification, password reset) and the post-confirmation Lambda trigger for creating Driver records worked reliably. However, the Amplify SDK integration on the frontend was cumbersome at times, and Cognito's documentation was hard to navigate for edge cases.

**Verdict:** ⚠️ Partially

**If we could redo it:** Cognito was functional but had a steep learning curve. For a project of this scope, a simpler third-party auth provider might have saved development time.

---

### ADR-003: Use AWS IAM for Development Security/Auditing

**Original Decision:** Set up a shared AWS account with individual IAM developer accounts under a root account, giving each team member unique credentialed access.

**What Happened:** The IAM setup worked as intended. Each developer had their own credentials, and we could audit who deployed what. The security groups kept permissions scoped appropriately. No billing surprises occurred.

**Verdict:** ✅ Held up

**If we could redo it:** Nothing major. We would document the IAM policies earlier so new team members could onboard faster.

---

### ADR-004: Use AWS DynamoDB for State Storage

**Original Decision:** Use DynamoDB as the primary NoSQL database for the parking system, with tables for Drivers, ParkingSpots, and Reservations.

**What Happened:** DynamoDB worked well for our use cases. On-demand billing kept costs at zero. DynamoDB Streams enabled the reservation expiration flow via TTL, and Global Secondary Indexes supported our query patterns (e.g., querying reservations by driverId, spots by lotId). Conditional writes prevented race conditions on spot reservations.

**Verdict:** ✅ Held up

**If we could redo it:** We would spend more time upfront designing the table schema and access patterns. Some early queries required full table scans that could have been avoided with better index planning.

---

### ADR-005: Use Strategy and Factory Method for Lot Spot-Type Filtering

**Original Decision:** Apply the Strategy pattern for filtering parking lots by spot type (All, Regular, EV, Accessible) and a Factory Method to select the correct strategy, keeping filtering logic separate from UI rendering.

**What Happened:** The pattern was implemented in `parkingLotFilterStrategies.js` and consumed by ParkingMap and HomePage. When availability filtering was added later (Available, Reserved, Occupied) there was minimal code refactoring that was needed.

**Verdict:** ✅ Held up

**If we could redo it:** The pattern paid off when requirements grew. No changes needed.

---

### ADR-012: Use An External Python Script To Mock Parking Sensors

**Original Decision:** Build a Python script (`parkmonkey.py`) to simulate IoT parking sensors by generating events and posting them to our API.

**What Happened:** The parkmonkey script was fully implemented with Poisson-distributed event timing, dynamic parking structure fetching, and mTLS authentication. It gave us a realistic way to test the entire event pipeline end-to-end without real hardware.

**Verdict:** ✅ Held up

**If we could redo it:** The script could have been built earlier in the project to enable integration testing sooner. Otherwise, the approach was solid.

---

### ADR-013: Use mTLS To Secure Sensor API

**Original Decision:** Use mutual TLS with a self-signed PKI (OpenSSL) to authenticate the sensor simulator against a dedicated API Gateway endpoint.

**What Happened:** The mTLS setup on a dedicated subdomain (`sensors.team10parking.online`) worked as expected. The truststore integration with API Gateway was straightforward, and the sensor handler logs the client certificate DN for auditing.

**Verdict:** ✅ Held up

**If we could redo it:** This maybe considered overkill for a class project, but it demonstrated a real-world IoT security pattern. We would keep this decision.

---

### ADR-014: Use AWS EventBridge for Event Handling

**Original Decision:** Use a dedicated EventBridge bus (`ParkProEventBus`) as an Observer pattern implementation for decoupled event-driven communication between Lambda functions.

**What Happened:** EventBridge handled routing for sensor update events, reservation events, and notification triggers. Adding new event consumers (e.g., email notifications, CloudWatch logging). The slight latency was never an issue.

**Verdict:** ✅ Held up

**If we could redo it:** The ADR noted EventBridge was "surprisingly straightforward" and that held true throughout. No changes needed.

---

### ADR-015: Decouple Infrastructure Access in SensorEventHandler

**Original Decision:** Refactor the SensorEventHandler Lambda from raw AWS SDK calls to a Ports and Adapters (Hexagonal Architecture) pattern, with injected `ParkingSpotRepository` and `EventPublisher` ports.

**What Happened:** The refactored handler became easier to test the core `handleSensorEvent()` function with simple mocks. Infrastructure concerns (DynamoDB, EventBridge) are isolated in adapters.

**Verdict:** ✅ Held up

**If we could redo it:** We would apply this pattern to more Lambda functions earlier, especially the reservation functions which still have some direct SDK coupling.

---

## Decisions We Wish We'd Made Earlier

1. **Consistent IaC approach:** Early functions used inline CloudFormation while later ones used SAM templates. We should have standardized on SAM from the start to avoid maintaining two deployment styles.
2. **API Gateway consolidation:** We ended up with multiple separate API Gateway instances (reservations POST, reservations GET, sensor endpoints). A single unified API Gateway with proper route definitions would have been cleaner and easier to manage.

---

## Key Takeaways

### What Made Good ADRs

- Clear statement of the problem and why the decision was needed
- Listing alternatives considered and why they were rejected
- Documenting consequences (positive, negative, risks) upfront

### What Made Poor ADRs

- Missing follow-up when the implementation diverged from the original plan
- Some ADRs lacked enough detail on alternatives considered (e.g., ADR-001 only briefly mentioned Docker)

### Advice for Future Teams

1. Write ADRs early and update them when reality changes since an outdated ADR is worse than no ADR.
2. Apply architectural patterns (Strategy, Ports and Adapters) from the start rather than refactoring later. ADR-015 was a late refactor that should have been the default approach.
3. Standardize the infrastructure tooling (SAM, CDK, etc.) in the first sprint before any code is deployed.
