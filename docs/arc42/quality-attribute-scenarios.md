# Quality Attribute Scenarios

**Project Name:** Smart Parking Management System
**Team Members:** Kaitlin Martin, Adnan Khan, Scott Olsen, Justin Babineau
**Date:** 27th January 2026

---

## QAS-01: Notification Response Latency for User Alerts

**Quality Attribute:** Performance

| Component            | Specification                          |
| -------------------- | -------------------------------------- |
| **Source**           | External user                          |
| **Stimulus**         | Gets notification                      |
| **Environment**      | Normal business hours (Peak Load)      |
| **Artifact**         | API Gateway                            |
| **Response**         | Call the lambda function               |
| **Response Measure** | 95th percentile response time <= 100ms |

**Applicable Tactics (Bass Ch. 5):**

- [Prioritize Notification Events]: [The Gatewway prioritizes notification events over other less critical tasks to ensure timely processing.]
- [Bound Execution Times]: [Handles notification processing within defined time limits to meet latency requirements.]

**Priority Assessment:**

- [ ] Architectural Driver (High Value, High Risk)
- [✅] Contractual Guarantee (High Value, Low Risk)
- [ ] Nice-to-Have (Low Value, Low Risk)
- [ ] Potential Risk (Low Value, High Risk)

**Justification:** Not as important as accurately tracking the status of parking spots, but still important to ensure users receive timely notifications about their parking status.

---

## QAS-02: AWS Lambda Function Availability

**Quality Attribute:** Availability

| Component            | Specification                                             |
| -------------------- | --------------------------------------------------------- |
| **Source**           | AWS Lambda Service                                        |
| **Stimulus**         | AWS Lambda Service unavailable                            |
| **Environment**      | Normal business hours (peak load)                         |
| **Artifact**         | API Gateway                                               |
| **Response**         | Alert parking operators, if retry within 30 seconds fails |
| **Response Measure** | Send an alert within 30 seconds of no AWS response        |

**Applicable Tactics (Bass Ch. 5):**

- [Ping/Echo]: [Ping the AWS Lambda service periodically to detect unavailability.]
- [Process Monitor]: [Operator has a monitoring system that tracks the health of sensors and alerts when it becomes unavailable.]

**Priority Assessment:**

- [✅ ] Architectural Driver (High Value, High Risk)
- [ ] Contractual Guarantee (High Value, Low Risk)
- [ ] Nice-to-Have (Low Value, Low Risk)
- [ ] Potential Risk (Low Value, High Risk)

**Justification:** Very important to handle and track AWS Lambda health and availability as it is a critical component of the system.

---

## QAS-03: Intrusion Detection for Unauthorized Access

**Quality Attribute:** Security

| Component            | Specification                                                   |
| -------------------- | --------------------------------------------------------------- |
| **Source**           | Unauthorized user                                               |
| **Stimulus**         | Attempts to connect to the API Gateway                          |
| **Environment**      | Production, normal load                                         |
| **Artifact**         | Authentication service                                          |
| **Response**         | AWS request blocked by network, log attack and source IP        |
| **Response Measure** | Zero unauthorized network calls made and alert parking operator |

**Applicable Tactics (Bass Ch. 5):**

- [Detect and Resist]: [Don't allow unauthorized access to the API Gateway by implementing strong authentication and sign in mechanisms (like multi-factor authentication).]
- [Recover]: [Log attack and source IP of the unauthorized user]

**Priority Assessment:**

- [✅] Architectural Driver (High Value, High Risk)
- [ ] Contractual Guarantee (High Value, Low Risk)
- [ ] Nice-to-Have (Low Value, Low Risk)
- [ ] Potential Risk (Low Value, High Risk)

**Justification:** [Security is a high priority for the system to prevent unauthorized access and potential data breaches.]
