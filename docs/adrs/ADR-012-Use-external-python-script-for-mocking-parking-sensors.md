# ADR-012: Use An External Python Script To Mock Parking Sensors
**Date:** 2026-02-11
**Status:** Accepted

**Deciders:** Scott, Kaitlin, Adnan, Justin

**Quality Attribute(s):** Maintainability, Scalability, Reliability

---

## Context

Our 'Parking Sensors' are defined as an externality to our project, so we require some system to simulate a real world analog to what is effectively an industrial IoT parking sensor.  This entity would be responsible for simulating various frequency / load of parking events against the system.  While much of its behaviour can be tweaked, we wanted a realistic communication/gateway with the backend processing of the serverless application.  For this reason, it operates externally (via anyones laptop, etc.) and generates events that are posted to a public facing API Gateway within AWS that internal lambda functions process.

**Key questions we needed to answer:**
- Can we effectively simulate many sensors/parking spots in this manner?
- Can we make it secure?
- Can it mimic parking behaviour effectively?
- Can we tune its event generation rate for testing?

---

## Decision

We will create a python script with some configuration options and some modest behaviour logic to simulate parking events for the system.

---

## Alternatives Considered

None.

---

## Consequences

### Positive

- Flexible
- Free

### Negative

- An externality we still need to create.

### Risks

- We risk it becoming overly complex or tightly coupled to the application.

---

## Related Decisions

- None yet.

---

## Notes

The 'parkmonkey.py' script has been created and documented within the /scripts/parkmonkey directory.

---