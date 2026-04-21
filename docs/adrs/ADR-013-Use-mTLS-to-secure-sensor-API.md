# ADR-013: Use mTLS To Secure Sensor API
**Date:** 2026-02-18
**Status:** Accepted

**Deciders:** Scott, team review

**Quality Attribute(s):** Security

---

## Context

We required some form of secure authentication for our simulated parking sensors (script emulated) and wanted to leverage something inline with how actual IoT sensors authenticate and encrypt traffic.  In this case it was relatively straightforward to implement a dedicated API gateway on it's own child domain (sensors.team10parking.online) that could implement mutual Transport Layer Security (mTLS) in AWS.  They facilitate deploying your own PKI cryptographic material to handle the client authentication aspect of the secure connection.  What this means is that the initial connection attempts to the sensor API gateway is initially secured and encrypted with an AWS signed SSL certificate, but then the connecting client is prompted to present its own client certificate (which our script provides).  The API gateway confirms it is a valid certificate and signed by the certificate authority that has been configured for the Sensor API gateway.  If this condition is not met, the connection is dropped by AWS and none of our application resources see the request.

**Key questions we needed to answer:**
- Does this secure the sensor API from external abuse?
- Does it mimic a real industrial IoT security posture?
- Can we implement it for free?

---

## Decision

We will use the FOSS utility OpenSSL to create an absolutely minimal PKI with a root CA and client certificate that can mutually authenticate the parkmonkey script and its communication with the sensor API.

---

## Alternatives Considered

### Option 1: [Some other form of persistent Method request authentication]

**Description:** Utilize some other form of authentication or keying, either within the API Gateway, or the lambda functions themselves.

**Pros:**
- More traditional web-style authentication

**Cons:**
- Initial options seemed more proprietary to AWS offerings leveraging IAM that none of us were imminently familiar with.
- Not typical for an Industrial IoT style sensor.

---

## Consequences

### Positive

- Relatively easy to implement / test in python or other utlities (curl, etc.)
- One time setup at the API Gateway.

### Negative

- Could be considered overkill for the application

### Risks

- It may not function as envisioned, or additional AWS specific caveats may be encountered.

---

## Related Decisions

- ADR-012: Use An External Python Script To Mock Parking Sensors


---

## Notes

Once some AWS specific knowledge was acquired, intergrating our own minimal 'truststore.pem' public CA certificate in the dedicated API Gateway functioned as anticipated.

---