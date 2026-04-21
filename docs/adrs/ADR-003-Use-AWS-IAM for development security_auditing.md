
# ADR-003: Use AWS IAM for development security/auditing
**Date:** 2026-01-30
**Status:** Accepted

**Deciders:** Scott

**Quality Attribute(s):** Security

---

## Context

Due to complications with accessing AWS services under the 6-month free teir within the context of a _shared group project_, some basic IAM administration within a singular group members AWS account has been performed to accomodate the group project on Amazons 6-month free tier. This was accomplished by first creating a group 'root' account within the AWS account that has effectively all of the permissions that the account owner has with the exception of billing information and account changes. Then, using this new 'Group 10 root account', additional security/policy groups, as well as individual developer accounts were created for individual access and development activities.  An initial pass at assigning appropriate policies/permissions to these groups/users was attempted to allow the individual developer accounts to use the AWS services we have targetted as part of our tech stack. This activity should, at a minimum, allow a clear deliniation of group activities related to the project within the AWS account, as well as auditable logging of individial developer activities as well. Our *intentions* are to try and follow the ideal of 'least access' need to accomplish development activities, but will likely be in constant contention with our ability to accomplish development tasks coupled with the reality that all of this framework and the vendors cloud services are completely new to all team members.


**Key questions we needed to answer:**
- Is it free?
- Can IAM and AWS access administration create the group separation and allow individual access we need for the project?
- Is everyone comfortable attempting to interact with this providers service and learning how to utilize it?

---

## Decision

We will leverage AWS IAM to create a security / access setup that permits each of us unique, credentialed access to an AWS '6-month free tier' account, while sparingly leveraging a 'Group 10 root' account to adjust this access setup as needed.


---

## Alternatives Considered

None, as this appeared the only viable option to salvage our decision to utilize AWS services for our 'serverless' project.

## Consequences

### Positive

- We should now have individualized and auditable access to a full 6-month free teir offering from AWS.
- We'll each gain experience in utilizing IAM for account/security administration in an AWS cloud environment.
- No one should need to incur any actual financial cost to support this project via a commerical cloud platform.
- We don't have to pivot our entire project platform.

### Negative

- An additional meta-layer of administrative complexity not _directly_ related to the project itself.
- Not as clean as having a genuine 'Group AWS account' that isn't directly tied to an individual team member.
- We are becomming increasingly dependent and locked-in to offerings from a single vendor.

### Risks

- Yet more unknown unknowns related to Administration/Ownership/Free-Teir caveats that haven't yet been discovered.

---

## Related Decisions

- ADR-001
- ADR-002

---

## Notes

The individual AWS account commandeered for this purpose is my own AWS account sign up under 'scott.olsen@unb.ca'.  As my own personal AWS sign-up (which qualified for the 6-month free teir offering) was only performed ~72 hours before the attempt at a group sign up ran into issues, I made an executive decision (after discussing with an Amazon Customer Service Representative) to use IAM to establish a "segregated group access" setup for the purposes of our project.  

---