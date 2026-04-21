# Ethics & Accessibility Statement

> **Milestone:** M5 — Tech Stack Retrospective  
> **Date:** 2026-03-30

---

## Purpose

Reflect on the ethical considerations and accessibility features of your system. This is increasingly important in professional software development and aligns with engineering ethics requirements.

---

## Ethical Considerations

### Data Privacy

**What data does your system collect?**

| Data Type | Purpose | Sensitivity | Retention |
|-----------|---------|-------------|-----------|
| First and Last Name | Displays under driver profile | Medium | Until account deletion |
| Email | To login to the system | High | Until account deletion |

**Privacy measures implemented:**

- [x] Data minimization (only collect what's needed)
- [ ] Encryption at rest
- [ ] Encryption in transit (HTTPS)
- [ ] User consent for data collection
- [ ] Data deletion capability
- [x] Access controls

**Privacy considerations we would address in production:**

User consent for data collection and data deletion capability would be added in the near future if we continued development. We would also explore adding encryption .

---

### Bias and Fairness

**Could your system produce biased outcomes?**

No, we have no algorithms or any other components that could produce biased outcomes and we do not collect any data from the user that could lead to any biased outcomes.

**Mitigation measures:**

N/A

---

### Security

**Security measures implemented:**

- [x] Input validation
- [x] Authentication
- [x] Authorization
- [ ] Protection against common vulnerabilities (SQL injection, XSS, etc.)
- [x] Secure password storage (hashing)
- [ ] Audit logging

**Known security limitations:**

- A user can access the system without logging in if they know the route to the homepage or any other page (/home, ect.). However, they cannot perform any actions like saving a lot or reserving a spot. This user would basically be a "spectator".
- I do not believe we currently have any protection against SQL injection or XSS attacks.

---

### Environmental Impact

**Considerations for production deployment:**

- Estimated resource usage: Low
- Cloud provider sustainability: N/A
- Optimization opportunities: Caching

---

## Accessibility

### Current State

**What accessibility features are implemented?**

- [ ] Semantic HTML
- [ ] Keyboard navigation
- [ ] Screen reader compatibility
- [ ] Color contrast compliance (WCAG AA)
- [ ] Alt text for images
- [x] Form labels
- [ ] Error messages accessible
- [ ] Responsive design

No accessability features were planned for our inital walking skeleton of the system and due to the shortened time we have to complete M5 and the final milestone, we will not have time to add any.

### WCAG Compliance

**Target level:** A

**Current assessment:**

| Criterion | Status | Notes |
|-----------|--------|-------|
| Perceivable | ✅ | We comply with all level A guidelines in the perceivable principle except for section 1.2 as it does not currently apply to our system |
| Operable | ⚠️ | We comply with all level A guideline under sections 2.2, 2.3, and 2.4 but not with sections 2.1 and 2.5 in the operable principle |
| Understandable | ✅ | We comply with all level A guidelines in the understandable principle |
| Robust | ✅ | We completely comply with the robust principle |

### Accessibility Improvements for Future

1. Screen reader compatibility
2. Color contrast compliance (WCAG AA)
3. Error messages accessible

---

## Professional Responsibility

As software engineers, we recognize our responsibility to:

- [x] Build software that respects user privacy
- [x] Consider the impact of our systems on all users
- [x] Design for inclusivity and accessibility
- [x] Be transparent about system limitations
- [x] Continuously improve based on user feedback

---

## References

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [ACM Code of Ethics](https://www.acm.org/code-of-ethics)
- [IEEE Code of Ethics](https://www.ieee.org/about/corporate/governance/p7-8.html)
- [Engineers Canada Code of Ethics](https://engineerscanada.ca/publications/public-guideline-on-the-code-of-ethics)
