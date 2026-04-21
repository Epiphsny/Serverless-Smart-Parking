
# ADR-002: Use AWS Cognito for identity and access management (IAM)
**Date:** 2026-01-28
**Status:** Accepted

**Deciders:** Kaitlin, Adnan, Justin, Scott

**Quality Attribute(s):** Reliability, Scalability

---

## Context

We need to employ a tried and tested authentication framework to onboard/authenticate users for the parking system that integrates well with a serverless architecture.  Rolling our own customer identity solution is fraught with risk and further complicated by attempting to adhere to serverless architecture.  Using an existing solution will reliably resolve any concerns around secure authentication for users.


**Key questions we needed to answer:**
- Is it free?
- Will it meet all of our currently understood requirements/constraints?
- Is it mature and ammenable to integration with other aspects of our architectures tech stack?
- Is everyone comfortable attempting to interact with this providers service and learning how to utilize it?

---

## Decision

We will leverage AWS Cognito for user registration/authentication for our serverless parking solution.

This native AWS solution obviously integrates well with other AWS ecosystem services, including Lambda functions.

---

## Alternatives Considered

### Option 1: Auth0

**Description:** An alternate identity and access management (IAM) drop in solution

**Pros:**
- Seems to be mature and capable. 
- No cost / Free 

**Cons:**
- External to AWS whereas Cognito is native.

---

## Consequences

### Positive

- We now have a clear direction for IAM and can focus on solving other techncial challenges.
- Free tier should absolutely be sufficient for our project.

### Negative

- Yet more API / integration that will need to be explored and learned on top of current tasks.

### Risks

- Some unexpected implementation roadblock or challenge with free tier Cognito that is currently an unknown.

---

## Related Decisions

- N/A

---

## Notes

No additional notes at this time.

---