
# ADR-004: Use AWS DynamoDB for State Storage
**Date:** 2026-02-08
**Status:** Accepted

**Deciders:** Kaitlin, Adnan, Justin, Scott

**Quality Attribute(s):** Performance, Reliability, Maintainability, Scalability

---

## Context

Our serverless parking management system requires a database to persist data such as parking spot availability, user reservations, sensor events, and other realted data. Given our commitment to a serverless architecture on AWS, we need a storage solution that is fully managed, scales automatically, supports event-driven triggers (e.g., for notifications on status changes), and aligns with the current free tier model to minimize costs for a class project. Traditional relational databases may introduce overhead in provisioning and management, which contradicts serverless principles. We evaluated options based on integration with AWS Lambda and Cognito, query flexibility for real-time searches (e.g., available spots), and handling of unstructured data like reservation metadata.

**Key questions we needed to answer:**
- Is it free or within the AWS free tier limits for our project scale?
- Will it meet our requirements for real-time queries, event triggers, and scalability without manual provisioning?
- Is everyone comfortable attempting to interact with this provider's service and learning how to utilize it?

---

## Decision

We will leverage AWS DynamoDB as our primary data persistence solution for the serverless parking system.

DynamoDB is a fully managed NoSQL database that integrates natively with AWS Lambda for serverless workloads, supports streams for event-driven processing (e.g., triggering notifications on spot status changes), and provides automatic scaling.

---

## Alternatives Considered

### Option 1: MariaDB (on AWS RDS or local simulation)

**Description:** Open-source relational database (MySQL-compatible) that some team members have used in previous coursework or personal projects.

## Consequences

**Pros:**
- Familiar SQL syntax and relational modeling from prior experience.
- Strong consistency guarantees (ACID) useful for reservations.
- Could be run locally during early development for faster iteration.

**Cons:**
- Requires provisioning and managing RDS instances (even small ones), which adds cost, configuration, and cold-start-like behavior not ideal for serverless.
- No native integration with Lambda event sources (would need polling or additional services like EventBridge?).
- Higher management overhead and less automatic scaling compared to DynamoDB.
- Free tier limits on RDS are more restrictive for always-on instances it appears.

We ultimately ruled out MariaDB because it would pull us away from true serverless principles and increase operational complexity for a short class project.


### Risks

We all venture too far out of our comfort zone and struggle to accomplish what we set out to with DynamoDB (unlikely, but inexperience elevates this risk.)

---

## Related Decisions

- ADR-001: Use AWS Lambda for Serverless
- ADR-002: Use AWS Cognito for Authentication

---

## Notes

We plan to use DynamoDB Streams to integrate with Lambda for processing spot status updates and sending notifications. Initial table design will include tables for Drivers, ParkingLots, ParkingOperators, and ParkingSpots. This decision was discussed in our team meeting on 2026-02-04, where we reviewed AWS documentation and confirmed free tier adequacy for our prototype.

---