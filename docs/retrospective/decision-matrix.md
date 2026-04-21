# Tech Stack Decision Matrix

> **Milestone:** M5 — Tech Stack Retrospective  
> **Date:** 2026-03-31

---

## Purpose

Evaluate the tools and frameworks used in this project with the benefit of hindsight. Would you make the same choices again?

---

## Evaluation Criteria

Define your criteria and weights:

| Criterion | Weight | Description |
|-----------|--------|-------------|
| Learning Curve | /10 | How quickly could the team become productive? |
| Documentation | /10 | Quality and availability of docs/tutorials |
| Performance | /10 | Did it meet performance requirements? |
| Team Experience | /10 | Prior team familiarity |
| Community Support | /10 | Stack Overflow, GitHub issues, forums |
| [Your Criterion] | /10 | [Description] |

---

## Decision Matrix

### Programming Language: Javascript

| Criterion | Score (1-5) | Weight | Weighted Score | Notes |
|-----------|-------------|--------|----------------|-------|
| Learning Curve | 4 | /10 | 8 | Easy to pick up |
| Documentation | 5 | /10 | 10 | Extensive documentation and tutorials available online |
| Performance | 4 | /10 | 8 | Good performance for web and serverless applications, though not the fastest language |
| Team Experience | 4 | /10 | 8 | Team had prior experience from courses and projects |
| Community Support | 5 | /10 | 10 | Very large community with strong support across platforms |
| **Total** | | | **44/50** | |

**Verdict:** Would choose again.

**Hindsight:** We would spend more time planning our code structure before starting.

---

### Framework: React

| Criterion | Score (1-5) | Weight | Weighted Score | Notes |
|-----------|-------------|--------|----------------|-------|
| Learning Curve | 4 | /10 | 8 | Easy to pick up but there were some inital issues setting up tests |
| Documentation | 5 | /10 | 10 | Extensive documentation and tutorials available online |
| Performance | 4 | /10 | 8 | Good performance |
| Team Experience | 4 | /10 | 8 | Team had prior experience from courses and projects |
| Community Support | 5 | /10 | 9 | Good community support |
| **Total** | | | **43/50** | |

**Verdict:** Would choose again.

**Hindsight:** Consider manually setting up react instead of using the CRA to avoid some testing issues we encountered.

---

### Database: DynamoDB

| Criterion | Score (1-5) | Weight | Weighted Score | Notes |
|-----------|-------------|--------|----------------|-------|
| Learning Curve | 4 | /10 | 8 | We became productive quicker than expected |
| Documentation | 4 | /10 | 8 | AWS documentation is detailed but can be overwhelming and hard to navigate for beginners |
| Performance |  5 | /10 | 10 | Very fast read/write performance and scales automatically, ideal for real-time parking updates |
| Team Experience | 1 | /10 | 2 | No prior experience with DynamoDB |
| Community Support | 3 | /10 | 6 | Large community and many tutorials available, but solutions can be inconsistent depending on use case |
| **Total** | | | **34/50** | |

**Verdict:** Would choose again.

**Hindsight:** We would plan our database structure and how we use the data earlier. Learning DynamoDB sooner would have made things easier.

---

### User Authentication: AWS Cognito

| Criterion | Score (1-5) | Weight | Weighted Score | Notes |
|-----------|-------------|--------|----------------|-------|
| Learning Curve | 2 | /10 | 4 | Took some time to setup and some trial and error to get it to work how we needed it to |
| Documentation | 4 | /10 | 8 | Decent documentation  |
| Performance | 5 | /10 | 10 | Performed very well |
| Team Experience | 1 | /10 | 0 | No prior experience |
| Community Support | 4 | /10 | 8 | Decent community support |
| **Total** | | | **30/50** | |

**Verdict:** Would choose again.

**Hindsight:** We would setup AWS Cognito earlier on.

---

### Serverless Functions: AWS Lambda

| Criterion | Score (1-5) | Weight | Weighted Score | Notes |
|-----------|-------------|--------|----------------|-------|
| Learning Curve | 1 | /10 | 2 | Also took considerable time, especially understanding how to properly interface to cloud native lambda functions (API exposure, execution security context, IaC deployment, testing!) |
| Documentation | 4 | /10 | 8 | Abundant (potentially overwhelming ) documentation online. Absorption and integration of knowledge / experience in timeframe a challenge. |
| Performance | 5 | /10 | 10 | Can be very performant, and many metric insights are readily available via the console out-of-the-box |
| Team Experience | 1| /10 | 1 | Learning curve was extreme and AWS as a whole was considerable overhead for the entire project. |
| Community Support | 4 | /10 | 8 | Many resources online, from official AWS, to endless blog posts. |
| **Total** | | | **29/50** | |

**Verdict:** Would choose again.

**Hindsight:** Spend the time upfront (if at all possible) to commit to using SAM or other IaC framework to adhere to true 'serverless' architecture.

---

## Summary

### Technologies That Worked Well

1. **[AWS Cognito]:** It handled registering a user and logging into the system.
2. **[OpenSSL / mTLS]:** Adequately simulated real IoT security paradigms for the parking sensors.

### Technologies We'd Reconsider

1. **[AWS SAM]:** Had a bunch of overhead to setup and a high learning curve.
2. **[AWS SES]:** We went through the effort to set it up but in the end we were denied full access to it. This meant we had to individually add emails to recieve reservation notifications. We would instead look into using a different emailing service like Resend.

### Key Lessons Learned

1. Familiarity matters
2. Free tier of AWS only gets you so far
3. There were more technical constraints than anticipated
