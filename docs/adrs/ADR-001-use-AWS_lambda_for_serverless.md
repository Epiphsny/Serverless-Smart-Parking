
# ADR-001: Use AWS Lambda for Serverless

**Date:** 2026-01-21

**Status:** Accepted

**Deciders:** Kaitlin, Adnan, Justin, Scott

**Quality Attribute(s):** Performance, Reliability, Maintainability, Scalability

---

## Context

We need to settle on a tech/stack solution that is established for a serverless architecture, and it appears AWS Lambda has a generous free teir that can be utilized for projects such as this.  While it may be possible to simulate a serverless architecture with alternate tools, we wanted to avoid the additional complexity.


**Key questions we needed to answer:**
- Is it free?
- Will it meet all of our currently understood requirements/constraints?
- Is everyone comfortable attempting to interact with this providers service and learning how to utilize it?

---

## Decision

We will leverage AWS lambda where appropriate to implement our serverless functions.

We are all currently completely inexperienced with AWS lambda, but feel confident that anything required for this simple class project should be acheivable with this vendor solution.

---

## Alternatives Considered

### Option 1: Docker

**Description:** Attempt to use Docker to simulate a 'serverless' provider of some kind

**Pros:**
- Relative familiarity with underlying Docker concepts.
- No cost / Free.

**Cons:**
- Additional level of abstraction / complexity.

---

## Consequences

### Positive

- We now have a clear direction for learning a new tech stack / skillset
- We are able to focus on how to solve / implement additional tasks within a mature framework

### Negative

- There is a large amount of new information to learn and integrate regarding this specific vendor platform.
- Potentially biased towards leveraging vendor specific solutions for architectural challenges.

### Risks

- Some unexpected implementation roadblock or challenge with AWS Lambdas free tier.

---

## Related Decisions

- N/A

---

## Notes

Any additional context, links to discussions, or implementation notes

---