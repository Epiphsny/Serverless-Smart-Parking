# ADR-014: Implement EventBridge as an Observer Pattern for Decoupled Event Handling in Serverless Architecture
**Date:** 2026-03-03
**Status:** Accepted

**Deciders:** Scott, team review

**Quality Attribute(s):** Maintainability, Scalability, Reliability

## Context

As we are using AWS natively for much of our 'serverless' application, we required a way to implment an 'Observer' design pattern in our chosen cloud architecture. We have a functional, but very minimal parking sensor event ingestion system in place within AWS utilizing a secured API Gateway and Lambda functions as well as some DynamoDB tables for state storage.  We wanted a method for other resources/entities within the application to be notified whenever the status of one or more parking spots changes.  Initial research into AWS native offerings indicated a few different technologies that could be utilized to provide a communication/notification medium that would work.

**Key questions we needed to answer:**
- Is it free?
- Is it relatively simple?
- Will it accomplish what we need?

---

## Decision

We will use a dedicated AWS EventBridge bus within the Park Pro serverless application to facilitate event driven notification triggers to other lambda functions as needed.

The exact integration aspect between the public facing app/web based component of Park Pro are not fully realized yet.

---

## Alternatives Considered

### Option 1: [AWS SQS]

**Description:** [SQS is a fully managed message queuing service that enables reliable, asynchronous decoupling between distributed components by allowing producers to send messages to queues and consumers to poll and process them at their own pace.]

**Pros:**
- Reliable point-to-point queuing with guaranteed delivery

**Cons:**
- Requires polling and lacks native fan-out

### Option 2: [AWS SNS]

**Description:** [SNS is a fully managed pub/sub messaging service that enables fast, push-based fan-out of messages from publishers to multiple subscribers]

**Pros:**
- Fast, simple pub/sub fan-out with push delivery to multiple subscribers.

**Cons:**
- Limited attribute-based filtering. Can't really target specifically which internal targets should react ("run"!)

## Consequences

### Positive

- Loose coupling. Sensor producers publish events once without knowing or depending on downstream consumers.
- Enables automatic, per-event scaling and cost efficiency in a serverless environment. Only spun up during event ingestion and if it is applicable to your function.
- Provides powerful routing and observability.

### Negative

- Introduces an additional AWS service (EventBridge) and learning curve.
- Adds slight end-to-end latency (~100–300 ms for event delivery + Lambda cold starts worst case) 

### Risks

- Growing complexity of the central event bus as more event types and consumers are added over time?

---

## Related Decisions

- ADR-012: Use An External Python Script To Mock Parking Sensors

---

## Notes

It was suprisingly straightforward to actually implement an EventBridge bus for this activity.

---