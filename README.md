# Smart Parking Management System

> **Course:** SWE4403/CS4015 — Software Architecture & Design Patterns  
> **Term:** Winter 2026  
> **Architectural Pattern:** Serverless Architecture

---

## Team

| Name | GitHub | Role |
|------|--------|------|
| Kaitlin Martin | @Kaitlin-Martin | Project Lead |
| Adnan Khan | @aadnank | Tech Lead |
| Scott Olsen | @rsounb | Documentation Lead |
| Justin Babineau | @jbabine1 | QA Lead  |

---

## Project Overview

Our project is a Smart Parking Management System designed to help drivers quickly find and reserve available parking spots in real time. It solves the problem of wasted time, congestion, and frustration caused by searching for parking by clearly showing spot availability and allowing users to reserve spaces in advance. By centralizing parking data and user updates, the system improves efficiency for both drivers and parking operators.

---

## Quick Start

### Prerequisites

- Node.js 18

### Installation

```bash
# Clone the repository
git clone https://github.com/UNB-SWE4403/wi26-prj08-cp-08-team2.git
cd wi26-prj08-cp-08-team2

# Install dependencies
npm i
cd app
npm i

# Run the application
npm start
```

### Running Tests

```bash
npm test
```

### Mock Parking Sensors

A python script has been created to perform the task of mocking "parking occupancy events" for Group 10s serverless architecture project ("Park Pro").  It is both relatively simple and somewhat configurable via some passed arguments.  It communicates to the Park Pro backend via a secure mTLS API Gateway and required the creation of a small (mock enterprise) Public Key Infrastructure.  Provided the pre-requisite client X509 certificate accompanies the utility, it should be able to be executed from effectively anywhere on any environment that can execute python code.  

Specific documentation for the ParkMonkey script can be found here: [ParkMonkey README](scripts/parkmonkey/README.md).

Specific documentation for the setup of the mock enterprise PKI to simulate IIoT security can be found here: [OpenSSL Self-Signed README](scripts/Self-Signed/README.md).

### Mock Payments

Use the following card numbers when testing the payment modal. All cards use **any future expiry date** and **any 3-digit CVC**.

#### ✅ Successful Payments (will return 200 + clientSecret)

| Card Number              | Description                          | Expected Result                  |
|--------------------------|--------------------------------------|----------------------------------|
| `4242 4242 4242 4242`    | Standard successful Visa card        | Payment succeeds immediately     |
| `5555 5555 5555 4444`    | Successful Mastercard                | Payment succeeds immediately     |

#### ❌ Failed / Declined Payments (will show error message)

| Card Number              | Description                          | Expected Result                          |
|--------------------------|--------------------------------------|------------------------------------------|
| `4000 0000 0000 0002`    | Generic decline                      | Payment fails with decline message       |
| `4000 0000 0000 9995`    | Card declined (insufficient funds)   | Payment fails                            |
| `4000 0000 0000 0127`    | Card declined (incorrect CVC)        | Payment fails with validation error      |


**Important Notes:**
- Use **any future expiration date** (e.g., 12/2030) and **any 3-digit CVC** (e.g., 123).
- The system charges the exact `reservationPrice` from the Parking Lot record (converted to cents).
- All test cards are provided by Stripe and will never charge real money.
- Successful payments will trigger the reservation creation in the backend.
- Failed payments will show a user-friendly error message in the modal without creating a reservation.

---

## Email Notifications

Reservation emails are implemented as an asynchronous AWS event pipeline rather than being sent directly from the API Lambda.

1. `createReservation` writes the reservation, marks the spot as `reserved`, publishes `ReservationCreated` to `ParkProEventBus`, and creates a one-time EventBridge Scheduler job for the reservation end time.
2. An EventBridge rule in `backend/reservations/notifications/template.yaml` listens for reservation lifecycle events and publishes them to the SNS topic `reservation-notifications`.
3. `sendReservationEmail` is subscribed to that SNS topic. It loads the driver's email from the `Drivers` DynamoDB table and sends the message through Amazon SES v2.
4. When the reservation end time is reached, `expireReservation` deletes the reservation, sets the parking spot back to `available`, publishes `ReservationExpired`, and deletes the one-time schedule. The expiration email then follows the same EventBridge -> SNS -> Lambda -> SES path.

This design was chosen for a few reasons:

- `createReservation` and `expireReservation` only publish domain events; they do not contain SES-specific delivery logic.
- EventBridge acts as the central observer/pub-sub mechanism for backend events.
- SNS gives us a clean fan-out point so more notification consumers can be added later without changing the reservation code.
- EventBridge Scheduler is used for exact reservation expiry timing. The `Reservations` table also has DynamoDB TTL enabled on `endsAt`, but TTL is eventual cleanup rather than a precise user-facing trigger.

The email Lambda currently has templates for these reservation event types:

- `ReservationCreated`
- `ReservationUpdated`
- `ReservationDeleted`
- `ReservationExpired`

At the moment, the implemented reservation workflow emits `ReservationCreated` and `ReservationExpired`. The update/delete templates are already in place for future reservation lifecycle APIs.

Our AWS account is currently in **SES Sandbox mode**. This is a default safety restriction that AWS places on all new accounts to prevent unauthorized bulk email sending. In sandbox mode:

- Emails can only be sent **to and from** addresses that have been manually verified in the SES console.
- The sending limit is capped at **200 emails per 24-hour period** and **1 email per second**.
- Sending to an unverified address will result in a `MessageRejected: Email address is not verified` error from SES. The reservation itself still works normally — only the email delivery is affected.

To verify a new email address so it can receive notifications, run:

```bash
aws ses verify-email-identity --email-address user@example.com --region ca-central-1
```

The person will receive a confirmation link in their inbox that they need to click once. After that, the system can send emails to that address.

In our project environment, we were not granted SES production access during the course timeline, so demos and testing must still use verified addresses.

---

## Architecture

**Architectural Pattern:** Serverless Architecture

**Key Design Patterns:** Factory, Strategy, Observer

📄 [Full Architecture Documentation](docs/arc42/arc42.md)

---

## Documentation

| Document | Description |
|----------|-------------|
| [ARC42](docs/arc42/arc42.md) | Architecture documentation (Sections 1-8) |
| [ADRs](docs/adrs/) | Architecture Decision Records |
| [Diagrams](docs/diagrams/) | C4 and sequence diagrams |

---

## Project Status

| Milestone | Due | Status | Tag |
|-----------|-----|--------|-----|
| M0: Team Formation | Week 2 | ✅ Complete | — |
| M1: Proposal | Week 4 | ✅ Complete | `v1.0-proposal` |
| M2: Definition | Week 5 | ✅ Complete | `v2.0-definition` |
| M3: Implementation | Week 8 | ✅ Complete | `v3.0-implementation` |
| M4: Evolution | Week 10 | ✅ Complete | `v4.0-evolution` |
| M5: Retrospective | Week 12 | ✅ Complete | `v5.0-tooling` |
| Final Delivery | Week 13 | ✅ Complete | `v6.0-final` |

---

## Repository Structure

```
├── .github/workflows/   # CI pipeline
├── app/src              # Source code
│       └── __tests__    # Frontend tests
├── backend/             # Backend 
│   ├── functions/       # AWS Lambda functions
|   └── sensors/         # AWS CloudForge / SAM IaC Sensor Backend
├── docs/
│   ├── arc42/           # Architecture documentation
│   ├── adrs/            # Decision records
│   ├── diagrams/        # C4, sequence diagrams
│   ├── meeting-notes/   # Team meetings
│   └── retrospective/   # M5 deliverables
└── scripts/             # Ancillary code & materials.
```

---

## License

[MIT](LICENSE)

---

## Acknowledgments

This project is part of SWE4403/CS4015 at the University of New Brunswick.
