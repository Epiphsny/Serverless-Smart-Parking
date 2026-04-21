# ARC42 Architecture Documentation

> **Project:** Smart Parking Management System  
> **Team:** Team 10  
> **Last Updated:** 2026-04-06

---

## Documentation Roadmap

| Section | Title | Due | Milestone |
|---------|-------|-----|-----------|
| §1 | Introduction and Goals | Week 4 | M1 |
| §2 | Constraints | Week 4 | M1 |
| §3 | Context and Scope | Week 5 | M2 |
| §4 | Solution Strategy | Week 5 | M2 |
| §5 | Building Block View | Week 8 | M3 |
| §6 | Runtime View | Week 10 | M4 |
| §7 | Deployment View | Week 12 | M5 |
| §8 | Crosscutting Concepts | Week 13 | Final |

**ADRs are documented separately** in `docs/adrs/` — see `ADR-000-template.md`

---

# Section 1: Introduction and Goals

> **Due: M1 (Week 4)**

## 1.1 Requirements Overview

**What is the system?**

Our project is a Smart Parking Management System designed to help drivers quickly find and reserve available parking spots in real time. It solves the problem of wasted time, congestion, and frustration caused by searching for parking by clearly showing spot availability and allowing users to reserve spaces in advance. By centralizing parking data and user updates, the system improves efficiency for both drivers and parking operators.

Describe the key functional requirements.

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-1 | Track parking spot availability (occupied/available/reserved)  | Must |
| FR-2 | Allow users to search for available spots | Must |
| FR-3 | Support parking reservations | Must |
| FR-4 | Update status when spots are taken or released | Must |
| FR-5 | Notify users of relevant availability changes | Must |
| FR-6 | Process mock payments | Must |
| FR-7 | Allow users to filter parking spots by lot, availability, and/or type | Should |
| FR-8 | Allow users to cancel an existing reservation | Should |
| FR-9 | Allow users to save favorite parking lots | Could |
| FR-10 | User must be able to register an account | Must |
| FR-11 | User account registration requires email verification via a one-time code | Must |
| FR-12 | User must be able to log in | Must |
| FR-13 | User must be able to log out | Must |


**Core Features:**
1. Track parking spot availability (occupied/available/reserved)
2. Update status when spots are taken or released
3. Allow users to search for available spots

## 1.2 Quality Goals

List the top 3 quality attributes, ranked by priority.

| Priority | Quality Attribute | Motivation |
|----------|------------------|------------|
| 1 | Scalability | The system must handle fluctuating urban demand (peak traffic hours, etc.) without manual provisioning. A serverless architecture supports automatic scaling while helping control infrastructure costs as usage grows. |
| 2 | Reliability | Accurate and timely parking spot updates are critical to avoid user frustration and failed reservations. Serverless fault isolation can improve availability for core features such as availability tracking, reservations, and notifications. |
| 3 | Maintainability| Given a 13-week timeline and a small development team, modular serverless functions enable independent updates and testing, reducing coupling and simplifying the addition of new features such as enhanced notifications. |

## 1.3 Stakeholders

| Role | Description | Expectations |
|------|-------------|--------------|
| User (Driver) | Individuals using the system to find and reserve parking spaces | Ability to quickly locate available parking, view real-time availability, and reserve a spot with minimal effort |
| Administrator (Parking Operator) | Owners or operators responsible for managing parking lots | Visibility into parking lot status, ability to manage spots and reservations, and basic operational oversight |
| IT Administrator | Technical staff responsible for operating and supporting the platform | Simple deployment, automatic scaling, and minimal operational overhead enabled by serverless infrastructure |
| Developers  | The four-member student development team building the system | Deliver a successful, functional prototype leveraging the serverless architecture |
| Client (Course Stakeholder) | Prof. Cardenas acting as the project client | A successful, functional prototype that meets all defined course and project requirements | 

---

# Section 2: Constraints

> **Due: M1 (Week 4)**

## 2.1 Technical Constraints

| Constraint | Rationale |
|------------|-----------|
| IoT Sensor Simulation | Physical parking sensors are outside the scope of the project, so parking spot state changes must be simulated to mimic sensor feedback for availability updates. |
| Cloud Platform | The system must use a cloud platform that supports serverless computing in order to meet scalability and operational constraints and to align with the project’s architectural goals. |
| Mock Payment Processing | Real payment processing is not required for this project, so payment functionality must be simulated without handling real financial transactions. |
| SES Sandbox Mode | Our AWS account operates in SES (Simple Email Service) Sandbox mode, and production sending access was not approved during the project timeline. Reservation notification emails therefore require manually verified sender and recipient identities in SES. Unverified recipients will not receive emails, although reservation creation and expiration still complete normally. The sandbox also enforces a sending limit of 200 emails per day and 1 email per second. |

## 2.2 Organizational Constraints

| Constraint | Rationale |
|------------|-----------|
| 13-week timeline | The limited course duration constrains the scope of the system. |
| Team of 4 students | A small development team limits development speed. |
| Limited Budget | The project has no dedicated funding, requiring the use of free or low-cost cloud services such as the AWS Free Tier and influencing technology choices. |
| Skill Level (Serverless Experience) | As team members are new to serverless architectures, initial implementations may prioritize simplicity and clarity over advanced optimizations to reduce development risk and learning overhead. |

## 2.3 Conventions

| Convention | Description |
|------------|-------------|
| Coding Style | JavaScript code follows Google’s JavaScript Style Guide, enforced using ESLint and Prettier to ensure consistency and readability across the codebase. |
| Documentation | Architectural documentation follows the ARC42 template, supported by Architecture Decision Records (ADRs). Inline code comments are used where appropriate, with documentation updated on a weekly basis. |
| Git Workflow | Development occurs on feature branches branched from main. All changes require a pull request with at least one review by a non-requesting team member before merging. |


---

# Section 3: Context and Scope

> **Due: M2 (Week 5)**

## 3.1 Business Context

The Smart Parking Management System operates in a parking environment where drivers and parking operators need an easy way to manage parking spaces. The system helps track parking availability, manage reservations, and reduce confusion about where parking spots are available.

Who interacts with the system:
- Drivers (users) use the system to search for available parking spots and reserve a space. 
- Parking operators use the system to manage parking lots, parking spots, and reservations.

External systems it connects to:
- A database to store parking lots, parking spots, and reservation information. 
- An outbound email service to send reservation confirmations and expiration notices.
- A login/authentication system so users can sign in securely.
- Mock Payment System.

**Context Diagram:**

![C4 Context Diagram Level 1](../diagrams/C4_Context_L1.png)

## 3.2 Technical Context

Map business interfaces to technical protocols.

| External Entity | Channel/Protocol | Data Format |
|-----------------|------------------|-------------|
| Driver | HTTPS (REST API) | JSON |
| Parking Operator | HTTPS (REST API) | JSON |
| Mock Payment Service | HTTPS (REST API) | JSON |
| Notification Service | Internal AWS events (EventBridge + SNS), then AWS SES API | Event JSON + plain-text email content |
| Mock Parking Sensors | HTTPS (REST API) | JSON |

---

# Section 4: Solution Strategy

> **Due: M2 (Week 5)**

## 4.1 Technology Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Programming language | Node.js (Javascript) | We chose this because our team is familiar with it, reducing development time. Its non-blocking, event-driven model supports strong performance under concurrent workloads, and its seamless integration with serverless platforms like Amazon Web Services Lambda helps ensure high availability through automatic scaling and managed infrastructure. |
| Web framework | React | We chose React because our team is familiar with it, which helps us develop faster. Its component-based structure improves UI performance by updating only what is needed, and its reliability and strong support make it a good choice for maintaining availability. |
| Database | DynamoDB | It is integrated with AWS Lamda and should be the easiest to setup and use |
| Notifications | Amazon SES + EventBridge + SNS + EventBridge Scheduler | We chose an event-driven notification pipeline instead of sending emails directly inside the reservation API. EventBridge provides decoupled routing for reservation lifecycle events, SNS provides fan-out to notification consumers, SES handles delivery, and EventBridge Scheduler gives exact reservation-expiry timing. This keeps the reservation Lambda focused on domain work while making it easy to add more consumers later. |

## 4.2 Top-Level Decomposition

**Architectural Style:** Serverless (Event-driven)

**Why this style:**

We chose a serverless architecture because our Smart Parking Management System is event-driven and must scale based on real usage without requiring manual infrastructure management. Serverless allows us to implement the system as small, independent functions that execute only when triggered by events such as parking updates or user actions.

This approach aligns well with our quality goals. It supports scalability by automatically handling varying request loads, and it reduces operational overhead since infrastructure provisioning and maintenance are managed by cloud services such as Amazon Web Services.

We also considered a traditional monolithic architecture and a container-based microservices approach. A monolithic design would have been simpler to set up initially but would make scaling and independent feature updates more difficult. A container-based approach (e.g., using Kubernetes) would provide flexibility and control, but it introduces additional operational complexity that is not ideal for a small team and project timeline.

A trade-off of serverless is reduced control over execution environments and potential cold start latency, which can impact performance for infrequently used functions. However, we determined these drawbacks were acceptable given the benefits in scalability, reduced maintenance effort, and faster development.

For reservation notifications specifically, we avoided synchronous email sending in the request path. The reservation workflow publishes domain events and continues, while downstream notification delivery is handled asynchronously. This reduces coupling and prevents transient SES issues from blocking a successful reservation.

**Container Diagram:**

![C4 Context Diagram Level 2](../diagrams/C4_Container_L2.png)

## 4.3 Approach to Quality Goals

How does your architecture address the quality goals from §1.2?

| Quality Goal | Architectural Approach |
|--------------|----------------------|
| Scalability | Stateless Amazon Web Services Lambda functions allow the platform to automatically create multiple concurrent instances in response to incoming requests. Because no state is shared between instances, the system can handle peak demand (e.g., many users searching or reserving spots at once) without manual provisioning. |
| Reliability | Each backend feature (e.g., reservations, notifications) is implemented as an independent Lambda function. This isolates failures so that if one function fails, others continue to operate. Reservation emails are sent asynchronously from EventBridge/SNS, so notification failures do not prevent reservation creation. EventBridge Scheduler is used for exact expiration timing instead of relying on eventual DynamoDB TTL cleanup. |
| Maintainability | The system uses multiple serverless functions organized by feature area. This reduces coupling compared with a monolith and allows some features, such as notifications, to be updated and tested more independently. Reservation functions only publish events to `ParkProEventBus`; SES-specific logic is isolated in the notification Lambda. |

---

# Section 5: Building Block View

> **Due: M3 (Week 8)**

Show the static structure of your system—modules, components, and their relationships.

## 5.1 Level 1: Overall System

*Already shown in §3 Context Diagram*

## 5.2 Level 2: Container Internals

For each major container, show its internal components.

*Include C4 Level 3 (Component Diagrams) for key containers.*

**Component Diagram — [Container Name]:**

![C4 Context Diagram Level 3](../diagrams/C4_Component_L3.png)

### Component Catalog

| Component | Responsibility | Technology |
|-----------|---------------|------------|
| Single-Page Application | Front-end web page for Park Pro | Primarily node.js and React |
| Park Pro EventBus | Relays events within the backend of Park Pro in AWS | AWS EventBridge |
| Reservations API | Creates reservations, claims spots, and publishes reservation lifecycle events | AWS API Gateway, AWS Lambda |
| Reservation Scheduler | Triggers reservation expiration at the exact end time | AWS EventBridge Scheduler |
| Reservation Expirer | Deletes expired reservations, releases parking spots, and emits `ReservationExpired` | AWS Lambda |
| Reservation Notifications Topic | Fan-out channel for reservation notification events | AWS SNS |
| Reservation Email Worker | Loads the driver's email from DynamoDB and sends reservation emails | AWS Lambda, DynamoDB, Amazon SES v2 |
| API Gateway / Sensor Backend | Ingests simulated parking events from an external script/utility | Python (script), AWS Lambda functions, X509 certificate PKI for secure authentication (mTLS) |
| External (Mock) Parking Sensors | Standalone script that autonomously generates parking events across parking spots in Park Pro | Python, HTTPS, JSON, mTLS |
| API Gateway / General | Internal API methods that the web front-end uses | AWS Lambda. AWS API Gateway |
| Database | Stores all stateful data for ParkPro functionality | AWS DynamoDB |

## 5.3 Design Patterns Applied

| Pattern | Where Applied | Rationale |
|---------|--------------|-----------|
| Strategy (GoF) | `app/src/strategies/parkingLotFilterStrategies.js` used by `app/src/components/ParkingMap.jsx` | Encapsulates lot-filtering behavior per spot type (`All`, `Regular`, `EV`, `Accessible`) so new filter rules can be added without changing map-rendering flow. |
| Factory Method (GoF, simple factory) | `createParkingLotFilterStrategy(filterType)` in `app/src/strategies/parkingLotFilterStrategies.js` | Centralizes strategy selection and keeps UI components decoupled from concrete strategy classes. |
| Observer Pattern | `ParkProEventBus` uses AWS EventBridge to broadcast backend domain events such as parking spot updates and reservation lifecycle events. Reservation notifications then flow through EventBridge to SNS subscribers such as `sendReservationEmail`. | This gives the system a pub/sub style relationship where producers publish once and do not depend on concrete consumers such as SES email delivery. |

---

# Section 6: Runtime View

> **Due: M4 (Week 10)**

Show how building blocks interact at runtime for key scenarios.

## 6.1 Scenario: Login / Registration

**Description:**

The driver should be able to login to the webapp using their email and password if they have an account, or create an account if not. To create an account, a driver must provide a valid email, their first and last name, and a valid password following standard password rules. After the driver creates an account, they must verify it using a OTP sent to their email. On a successful login, the driver is redirected to the homepage.

**Sequence Diagram:**

![Sequence Diagram 1](../diagrams/SequenceDiagram1.png)

## 6.2 Scenario: Parking Spot Reservation and Payment

**Description:**

The driver should be able to click on the pin on the map thats associated with their chosen parking lot. This pin will redirect the driver to a page that lists the parking spots, their spot type, and their status. Any spot with the status "available" can be reserved by clicking the Reserve button. This opens up the payment form which requires the driver to provide a valid form of payment in order to reserve their desired spot. If the Driver clicks cancel on the payment form, it closes and the spots status does not change to "reserved".

**Sequence Diagram:**

![Sequence Diagram 2](../diagrams/SequenceDiagram2.png)

## 6.3 Scenario: Reservation Confirmation and Expiration Emails

**Description:**

After a successful payment, the reservation backend creates the reservation, publishes a `ReservationCreated` event, and schedules an exact expiration time. Notification delivery is asynchronous. When the reservation expires, a separate Lambda releases the spot, publishes `ReservationExpired`, and the same notification pipeline sends the expiration email.

The notification Lambda already contains templates for `ReservationUpdated` and `ReservationDeleted`, but the current implemented reservation workflow emits `ReservationCreated` and `ReservationExpired`.

**Runtime Steps:**

1. The frontend calls the reservation API after Stripe payment succeeds.
2. `createReservation` conditionally updates the parking spot from `available` to `reserved` and writes the reservation to DynamoDB.
3. `createReservation` publishes `ReservationCreated` to `ParkProEventBus`.
4. An EventBridge rule matches reservation events and publishes them to the SNS topic `reservation-notifications`.
5. `sendReservationEmail` consumes the SNS record, loads the driver's email from the `Drivers` table, and sends the confirmation email through Amazon SES.
6. `createReservation` also creates a one-time EventBridge Scheduler job for the reservation end timestamp.
7. At the scheduled time, EventBridge Scheduler invokes `expireReservation`.
8. `expireReservation` deletes the reservation, sets the parking spot back to `available`, publishes `ReservationExpired`, and deletes the completed schedule.
9. The `ReservationExpired` event follows the same EventBridge -> SNS -> Lambda -> SES path to send the expiration email.

---

# Section 7: Deployment View

> **Due: M5 (Week 12)**

This section explains the technical infrastructure used to run the Smart Parking Management System and shows how the software components are deployed across that infrastructure.

## 7.1 Infrastructure

The system is deployed using a serverless cloud architecture on AWS. The frontend is hosted separately from the backend services. User requests flow from the React frontend to AWS API Gateway, which routes them to backend Lambda functions. These functions handle business logic and interact with DynamoDB for data storage. Amazon Cognito is used for user authentication. Reservation notifications are deployed as a separate asynchronous pipeline using EventBridge, SNS, a notification Lambda, and Amazon SES. EventBridge Scheduler is used to trigger exact reservation expiration.

*Include deployment diagram showing nodes, containers, and network topology.*

**Deployment Diagram:**

![Deployment Diagram](../diagrams/DeploymentDiagram.png)

## 7.2 Component-to-Infrastructure Mapping

| Component | Deployed On | Notes |
|-----------|-------------|-------|
| Account email verification | Amazon Cognito User Pool | Cognito sends the one-time verification code and validates it during sign-up confirmation. |
| Driver profile creation after account confirmation | Cognito Post Confirmation Lambda + Amazon DynamoDB | The post-confirmation trigger writes the `Drivers` table record that later provides the email address for reservation notifications. |
| Parking and user data | Amazon DynamoDB | Stores parking lots, spots, users, and reservations |
| User authentication | Amazon Cognito User Pool | Handles sign up, login, password reset, and account confirmation. |
| Reservation event routing | Amazon EventBridge (`ParkProEventBus`) | Carries reservation lifecycle events such as `ReservationCreated` and `ReservationExpired`. |
| Reservation notification fan-out | Amazon SNS (`reservation-notifications`) | Decouples EventBridge rules from notification consumers. |
| Reservation email delivery | Notification Lambda + Amazon SES | The Lambda resolves the driver's email from DynamoDB and sends the email via SES v2. |
| Reservation expiration timing | Amazon EventBridge Scheduler + `expireReservation` Lambda | A one-time schedule is created per reservation so expiration occurs close to the requested end time. |
| Payment processing | Stripe | External service used for mock payment handling. |

## 7.3 Configuration

Describe environment-specific configurations.

| Environment | Configuration | Purpose |
|-------------|--------------|---------|
| Development | `SES_FROM_ADDRESS` must be a verified SES identity | Defines the sender used by the notification Lambda. |
| Development | SES sandbox verified recipient addresses | Required because the account can only send to approved recipients during the project. |
| Development / Production | `EventBusName=ParkProEventBus` | Shared event bus for parking and reservation domain events. |
| Development / Production | `DRIVERS_TABLE`, `RESERVATIONS_TABLE`, `PARKING_SPOTS_TABLE` | Table names used by reservation and notification Lambdas. |
| Development / Production | `EXPIRE_FUNCTION_ARN`, `SCHEDULER_ROLE_ARN` | Allows `createReservation` to create one-time schedules that invoke `expireReservation`. |
| Development |  Stripe test keys |  Supports safe payment testing without real charges. |
| Development |  Mock sensor script configuration | Sends simulated parking events to the development sensor endpoint. |
| Production | Production Stripe credentials | Enables real payment intent handling if used beyond testing. |

---

# Section 8: Crosscutting Concepts

> **Due: Final (Week 13)**

Describe approaches that apply across multiple building blocks.

## 8.1 Domain Model

The domain model centers on the Reservation aggregate, which coordinates changes to ParkingSpot status and triggers domain events via EventBridge (Observer pattern). All persistent state lives in DynamoDB tables that closely mirror these entities. Cognito manages Driver identity, while asynchronous notifications decouple email delivery from the core reservation flow. This design supports our key quality attributes of scalability and reliability in a serverless environment.

**Domain Model:**

![Domain Model](../diagrams/DomainModel.png)

### Key Entities

| Entity | Description | Key Attributes |
|--------|-------------|----------------|
|Driver/User|A Driver is a user of the system who is looking for parking. Drivers can view available parking spots, reserve a spot, and receive relevant notifications. Simply, a person searching for or reserving parking.|driverId, email, firstName, lastName, phoneNumber, createdAt|
|Parking Operator|A Parking Operator is a user responsible for managing one or more parking locations. Parking Operators can add and update parking spots, monitor availability, and oversee reservations within their parking facilities.||
|Parking Lot|A Parking Lot is a physical location that contains multiple parking spots. It represents a single parking area managed by a parking operator and is used by the system to group and track all related parking spots, availability, and reservations.|lotId, name, address, reservationPrice|
|Parking Spot|A Parking Spot is an individual parking space within a parking lot. Each parking spot has a unique identifier, a parking type (such as Regular, EV, or Accessible), and each parking spot has a current status (such as available or occupied) and can be reserved by a driver for a specific period of time.|spotId, lotId, spotNumber, spotType, status, lastUpdated|
|Reservation|A Reservation is a booking made by a driver to hold a specific parking spot for a defined period of time. It links a driver to a parking spot and includes details such as the start time, end time. Payment is made at time of reservation.|reservationId, driverId, lotId, spotId, status, createdAt, endsAt, durationMinutes|
|Reservation Status|The status of a given reservation|active, expired, cancelled|
|Saved Lot|Driver’s favorite parking lots|userId, lotId|
|Payment|A Payment is the transaction completed by a driver when booking a reservation. Payments are only made at the time a reservation is created. The cost of the reservation is set and managed by the parking operator for each parking lot. Each payment is linked to a specific reservation.|paymentIntentId, amount, currency, status, reservationId|
|Parking Spot Type|A Parking Spot Type categorizes a parking spot based on its intended use. Common parking types include Regular, Electric Vehicle (EV), and Accessible. Parking type can be used by drivers to filter available parking spots when searching for parking.|Regular, EV, Accessible|
|Parking Spot Status|The occupancy status of a given Parking Spot|available, reserved, occupied|
|Sensor Event|Signal indicating spot status occupancy change.|sensorId, lotId, spotId, newStatus, timestamp|
|Notification|Domain event for user communication (via EventBridge → SES).  Informs driver/user of Reservation status changes.|notificationId, driverId, reservationId, type, message|


## 8.2 Error Handling

How does the system handle errors consistently?

| Error Type | Handling Strategy |
|------------|------------------|
| Spot already reserved | `createReservation` uses a conditional DynamoDB update and returns HTTP `409` if the spot is no longer `available`. |
| Invalid reservation request | Reservation Lambdas validate request bodies and return HTTP `400` for missing or malformed input. |
| Notification delivery failure | `sendReservationEmail` handles SNS records one by one, logs the error, and continues processing other records instead of failing the whole batch. Reservation creation is therefore not rolled back because SES failed. |
| Missing driver email | The notification Lambda logs a warning and skips the email if the driver record is missing or does not contain an email address. |
| Expiration cleanup issues | `expireReservation` treats reservation deletion as critical, but spot update, event publication, and schedule cleanup are logged as follow-up failures so the main expiration flow can still complete as far as possible. |

## 8.3 Logging and Monitoring

| Aspect | Approach |
|--------|----------|
| Log format | Backend Lambdas use AWS Lambda Powertools Logger to emit structured logs with contextual fields such as `reservationId`, `driverId`, `eventType`, and error messages. |
| Log levels | `info` is used for normal lifecycle events, `warn` for recoverable issues such as missing driver emails or schedule cleanup failures, and `error` for failed AWS operations. |
| Monitoring | Lambda and EventBridge logs are available in CloudWatch. `ParkProEventBus` is also configured with EventBridge logging so routing failures can be diagnosed separately from Lambda execution logs. |

## 8.4 Security

| Concern | Approach |
|---------|----------|
| Authentication | End-user authentication is handled by Amazon Cognito User Pools, which support sign-up, login, password reset, and account confirmation. The sensor ingestion API uses mutual TLS (mTLS) with client certificates to authenticate the external parking sensor simulator before requests reach the Lambda function. |
| Authorization | IAM policies are scoped per Lambda. For example, the notification Lambda only has read access to the `Drivers` table plus SES send permissions, while the scheduler uses a dedicated execution role that can invoke only the expiration Lambda. |
| Data protection | Reservation events carry identifiers such as `driverId` and `reservationId`, but the recipient email address is resolved inside the notification Lambda from DynamoDB instead of being embedded in the event payload. This limits the spread of contact information across the event bus and SNS topic. |

## 8.5 Testing Strategy

| Test Type | Scope | Tools |
|-----------|-------|-------|
| Unit | React pages/components, filter strategies, and selected backend Lambda handlers | Jest, React Testing Library |
| Integration | Manual AWS integration testing of reservation creation, expiration scheduling, EventBridge routing, SNS delivery, and SES sandbox email delivery | AWS Console, CloudWatch Logs, SES sandbox verification |
| End-to-end | Browser-based flows for sign-up, login, payment, reservation creation, and receiving emails at verified addresses | React app, Stripe test cards, Cognito, SES sandbox |

---

# ADR Index

Architecture Decision Records are maintained separately. See `docs/adrs/`.

| ADR | Title | Date | Status |
|-----|-------|------|--------|
| ADR-001 | Use AWS Lambda for Serverless | 2026-02-04 | Accepted |
| ADR-002 | Use AWS Cognito for Authentication | 2026-02-04 | Accepted |
| ADR-003 | Use AWS IAM for Development Security and Auditing | 2026-02-04 | Accepted |
| ADR-004 | Use AWS DynamoDB for State Storage | 2026-02-08 | Accepted |
| ADR-005 | Use Strategy and Factory Method for Lot Spot-Type Filtering | 2026-03-07 | Accepted |
| ADR-014 | Implement EventBridge as an Observer Pattern for Decoupled Event Handling in Serverless Architecture | 2026-03-03 | Accepted |
| ADR-015 | Decouple Infrastructure Access in SensorEventHandler | 2026-03-31 | Accepted |

---

# Glossary

| Term | Definition |
|------|------------|
| Driver | A user of the system who searches for and reserves parking. Drivers can view available spots, make reservations, and receive notifications. |
| Parking Operator | A user responsible for managing one or more parking lots. Operators can add/update parking spots, monitor availability, and manage reservations. |
| Parking Lot | A physical location containing multiple parking spots. It is managed by a parking operator and groups related spots, availability, and reservations. |
| Parking Spot | An individual space within a parking lot. Each spot has a unique identifier, a type (e.g., Regular, EV, Accessible), and a status (e.g., available, occupied, reserved). |
| Reservation | A booking made by a driver for a specific parking spot over a defined time period. It links a driver to a spot and includes start and end times. |
| Payment | A transaction made by a driver when creating a reservation. Each payment is associated with a specific reservation and is based on pricing set by the parking operator. |
| Parking Spot Type | A category that defines the intended use of a parking spot (e.g., Regular, EV, Accessible). Used for filtering available spots. |
| Sensor Event | A signal indicating a change in a parking spot’s status (e.g., from available to occupied), typically triggering system updates. |

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-01 | Team 10 | Initial M1 submission (§1–2) |
| 2.0 |  2026-02-08 | Team 10 | M2 submission (§3–4) |
| 3.0 | 2026-03-08 | Team 10 | M3 submission (§5) |
| 4.0 | 2026-03-24 | Team 10 | M4 submission (§6) |
| 5.0 | 2026-04-02 | Team 10 | M5 submission (§7) |
| 6.0 | 2026-04-06 | Team 10 | Final submission updates including reservation notification architecture and SES implementation details |

---

## References

- [ARC42 Template](https://arc42.org/overview)
- [C4 Model](https://c4model.com/)
- [Course ADR Template](../adrs/ADR-000-template.md)
- [Milestone Requirements](../MILESTONE_MAPPING.md)

