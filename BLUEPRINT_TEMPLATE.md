# PROJECT BLUEPRINT

One file that takes a product from idea to deployed: **Intake → PRD → TRD → App Flow and Design → Backend Schema → Implementation Plan.**

## How to Use (for you)

1. Copy this file into your project root. Keep an untouched copy as `BLUEPRINT_TEMPLATE.md`.
2. Tell your AI coding tool: `Follow BLUEPRINT.md. I want to build: <one or two sentences>.`
3. Answer the intake questions (or reply `default`).
4. Review and approve the PRD. The AI then writes everything else in one go.
5. Review, then build phase by phase using the prompts in Doc 5.
6. To add a feature after launch, use Doc 5, Section 7.

---

## AI Protocol (read this first)

> This block is the only part you need to read before starting. Do not summarize the rest of the file back to the user.

### Workflow

| Step | Action | Stop? |
|---|---|---|
| 1. Intake | Extract answers from the user's description. Ask only for what is missing, in one message (Section I). If nothing is missing, post a 3-line summary and continue. | Wait for answers, only if something was missing |
| 2. Global Header + Doc 1 (PRD) | Fill the Global Header (Section G) and Doc 1. Show a summary of 10 lines or fewer: product, users, P0 stories, scope exclusions, key assumptions. | **STOP. Wait for approval or changes.** |
| 3. Docs 2 to 5 | Fill Doc 2 (TRD), Doc 3 (App Flow and Design), Doc 4 (Schema), Doc 5 (Plan) in that order, in one go. Ask nothing unless a missing detail blocks the design (max 3 questions). Finish with the failure review (Doc 5, Section 6) and show the user the Critical and High items. | No |
| 4. Build | Follow Doc 5 one phase at a time. Run the validation, stop at each gate. | At every gate |
| 5. Add a feature (after v1) | Follow Doc 5, Section 7. | **STOP after the impact check and before release.** |

### Rules for All Docs

1. **Trace everything.** Every requirement, table, endpoint, screen, and test must tie to an ID (US-x, FR-x, NFR-x, API-x, TBL-x, SCR-x, FLOW-x, SEC-x, TEST-x, FAIL-x, FEAT-x). Cut anything that does not trace to a requirement.
2. **No blanks.** Where information is missing, make a reasonable assumption and add it to the Assumptions Register (G.2). Never leave a placeholder empty.
3. **Be concrete.** Real names, numbers, hex values, SQL, endpoint specs. No "fast", "clean", "intuitive", or "best practices" without a measurable target.
4. **No unrequested additions.** Do not add features, tools, libraries, or services the requirements do not need. Pick the simplest option that works and give one line of justification plus one rejected alternative for each stack choice.
5. **No implementation code in Steps 1 to 3.** Schemas, SQL, endpoint contracts, and config examples are fine. Code is written in Step 4.
6. **Stay consistent.** Later docs must not contradict earlier ones. If a change is needed, update the earlier doc first and note it in Doc 4, Section 14 (Changes to TRD).
7. **Defaults** (use unless the intake says otherwise): responsive web, minimal visual style, dark mode first, left sidebar navigation (drawer on mobile), simplest stack that meets the requirements.

### Token-Saving Rules (apply while filling)

- **Delete as you go:** remove every instruction line, guidance bracket, and example row once the real content is written. Keep only filled content. Exception: keep the prompts in Doc 5 and all of Doc 5, Sections 6 and 7; they are reused.
- **Right-size.** Detail scales with product size. For sections that do not apply (e.g. integrations, background jobs, file uploads, multiple roles), write `N/A: <reason in one line>` and move on. Never pad.
- **Reference, do not repeat.** Cite IDs instead of restating earlier content.
- **Compact style:** tables over prose, one line per cell, no filler sentences.
- **Edit in sections.** Fill the file section by section; do not rewrite the whole file for a small change.
- **Save output** as `docs/BLUEPRINT.md` (keep this template untouched).
- **Ask once.** All questions in a single message with defaults shown.

---

## I. Intake

### I.1 Questions (ask only what the user's description did not already answer)

Send as one numbered list. The user can answer in free text, reply `default`, or reply by number (e.g. `3 default`).

| # | Question | Default if the user skips |
|---|---|---|
| 1 | **What are you building, and what problem does it solve?** (1 to 2 sentences) | None. Required. |
| 2 | **Who uses it?** Any separate roles (e.g. user and admin)? | One main user type plus an admin |
| 3 | **Platform:** web, mobile, or both? | Responsive web |
| 4 | **Top 3 to 5 must-have features for v1.** Anything that is definitely NOT in v1? | AI proposes features from Q1; user confirms in the PRD summary |
| 5 | **Needs:** login/accounts, payments, file uploads, notifications, third-party APIs? | Login yes; everything else no |
| 6 | **Constraints:** preferred tech, hosting/budget, deadline, existing code to build on? | Simplest stack, free or low-cost hosting, no deadline, greenfield |

### I.2 Intake Record (fill in)

| # | Answer | Source (User / Default / Assumed) |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |

### I.3 Where Each Answer Goes

| Answer | Feeds |
|---|---|
| 1 | Doc 1 Sections 1.1, 1.2, 2.1 |
| 2 | Doc 1 Section 1.3; Doc 2 Section 4.1 (roles and permissions) |
| 3 | Doc 1 Section 1.5; Doc 3 Part B Sections 4 and 9 |
| 4 | Doc 1 Sections 1.4 and 3.1 |
| 5 | Doc 1 Section 3.5; Doc 2 Sections 3.5, 3.6, 4; Doc 4 Section 12 |
| 6 | Doc 1 Sections 1.5 and 3.6; Doc 2 Section 2.4; Doc 2 Section 5.5 |

---

## G. Global Header

### G.1 Project Info

| Field | Value |
|---|---|
| Product name | |
| Type | Web app / Mobile app / Website / Desktop / API / Other |
| Author | |
| Version | 0.1 |
| Last updated | |
| Status | Intake / Draft / Approved / Building / Live |

### G.2 Assumptions Register

One register for all docs. Number A1, A2, A3 and so on. Note which doc each came from.

| # | Type (Assumption / Constraint / Question) | Item | Doc | Impact if wrong |
|---|---|---|---|---|
| A1 | | | | |

### G.3 Glossary

One glossary for all docs.

| Term | Meaning |
|---|---|
| | |

---

## Document Map

| Doc | Name | Answers | Depends on |
|---|---|---|---|
| 1 | PRD | What are we building, for whom, and how do we know it worked? | Intake |
| 2 | TRD | How is it built: architecture, stack, API, security, testing, deployment? | Doc 1 |
| 3 | App Flow and Design Brief | How do users move through it, and how does it look and feel? | Docs 1, 2 |
| 4 | Backend Schema | Exactly what is stored and who can access it? | Docs 1, 2 |
| 5 | Implementation Plan | In what order is it built, and what prompt builds each phase? | Docs 1 to 4 |

---

# DOC 1: PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Overview

### 1.1 Product Summary
One paragraph: what is it, who is it for, what problem does it solve.

### 1.2 Problem Statement
- **Current situation:** how people handle this today
- **Pain points:** what is broken, slow, or missing
- **Why now:** why this is worth building

### 1.3 Target Users

| Persona | Description | Main need | Tech comfort |
|---|---|---|---|
| Primary: | | | |
| Secondary: | | | |
| Admin (if any): | | | |

### 1.4 Scope

**In scope (v1):**
-

**Out of scope (not in v1):**
-

### 1.5 Platform and Tech Context
- **Platform:** (web / mobile / desktop / API)
- **Stack (if specified by the user):**
- **Existing code or services to integrate with:**
- **Hosting / deployment target:**
- **Users at launch (estimate):**

### 1.6 Assumptions and Open Questions

Record in the Assumptions Register (Global Header, G.2).

### 1.7 Glossary

Add terms to the Glossary (Global Header, G.3).

---

## 2. Goals and Objectives

### 2.1 Product Goal
One sentence describing the outcome this product must achieve.

### 2.2 Objectives
Specific, measurable objectives that support the goal.

| ID | Objective | Measure | Target |
|---|---|---|---|
| OBJ-1 | | | |
| OBJ-2 | | | |

### 2.3 Non-Goals
Things this product deliberately will not try to do, so scope does not creep.
-

### 2.4 Priorities
Rank what matters most when tradeoffs appear (e.g. speed to ship vs polish vs scalability).
1.
2.
3.

---

## 3. Requirements

### 3.1 User Stories

Format: **As a** [persona], **I want** [action], **so that** [benefit].
Priority: **P0** = must have for v1, **P1** = should have, **P2** = nice to have.

#### Epic A: [Name, e.g. Authentication]

**US-1 (P0):** As a [persona], I want [action], so that [benefit].
- **Acceptance criteria:**
  - [ ] Given [context], when [action], then [result]
  - [ ] Given [context], when [action], then [result]
- **Edge cases:**
  - [e.g. invalid input, empty state, network failure]

**US-2 (P0):** As a [persona], I want [action], so that [benefit].
- **Acceptance criteria:**
  - [ ] ...
- **Edge cases:**
  - ...

#### Epic B: [Name, e.g. Core Feature]

**US-3 (P0):** ...

**US-4 (P1):** ...

#### Epic C: [Name, e.g. Admin / Management]

**US-5 (P1):** ...

*(Add as many epics and stories as the product needs. Every functional requirement below must trace to at least one user story.)*

### 3.2 Functional Requirements

| ID | Requirement | Priority | Related stories |
|---|---|---|---|
| FR-1 | The system shall ... | P0 | US-1 |
| FR-2 | The system shall ... | P0 | US-2 |
| FR-3 | The system shall ... | P1 | US-3 |

### 3.3 Non-Functional Requirements

| ID | Category | Requirement | Target |
|---|---|---|---|
| NFR-1 | Performance | Page / response time | e.g. under 2s on 4G |
| NFR-2 | Security | Authentication, password handling, data protection | |
| NFR-3 | Reliability | Uptime, error handling, backups | |
| NFR-4 | Scalability | Expected load and growth | |
| NFR-5 | Accessibility | Standard to follow | e.g. WCAG 2.1 AA |
| NFR-6 | Compatibility | Browsers / devices / OS supported | |
| NFR-7 | Privacy / Compliance | Data collected, retention, legal needs | |
| NFR-8 | Maintainability | Code structure, docs, testing expectations | |

### 3.4 Data Requirements

**Entities:**

| Entity | Key fields | Relationships |
|---|---|---|
| User | id, name, email, role, created_at | has many ... |
| | | |

- **Data sources:** user input / imports / third-party APIs
- **Data retention and deletion rules:**
- **Sensitive data:** (what it is, how it is protected)

### 3.5 Integrations and APIs

| Service | Purpose | Required? | Notes |
|---|---|---|---|
| | | | |

### 3.6 Constraints and Dependencies
- **Technical constraints:**
- **Budget / time constraints:**
- **Dependencies:** (services, accounts, assets, other teams)

### 3.7 Build Order (for implementation)
Suggested sequence so the AI builds in testable slices.

1. **Foundation:** project setup, config, database schema, auth
2. **Core feature:** the P0 flow that delivers the main value (US-__)
3. **Supporting features:** remaining P0 stories
4. **Polish:** error states, empty states, loading states, responsive layout
5. **P1 features**
6. **Testing and deployment**

---

## 4. User Experience

### 4.1 UX Principles
3 to 5 rules that guide design decisions (e.g. "mobile first", "fewest clicks to complete the main task", "no jargon").
-

### 4.2 Information Architecture

**Sitemap / screen list:**

```
Home
├── Auth
│   ├── Login
│   └── Register
├── Dashboard
├── [Core feature screen]
└── Settings
```

**Navigation:** (top bar / sidebar / bottom tabs) and what each item links to.

### 4.3 Key User Flows

For each major flow, list the steps, the success path, and the failure paths.

**Flow 1: [e.g. New user signs up and completes first task]**
1. User lands on ...
2. User clicks ...
3. System validates ...
4. System shows ...
- **Success:** ...
- **Failure paths:** invalid input -> inline error; server error -> retry message

**Flow 2: ...**

### 4.4 Screen Specifications

**Screen: [Name]**
- **Purpose:**
- **Entry points:** how the user gets here
- **Elements:** list of components (inputs, buttons, lists, cards)
- **Actions:** what each element does
- **States:**
  - Loading:
  - Empty:
  - Error:
  - Success:
- **Related stories:** US-__

*(Repeat for every screen in the screen list.)*

### 4.5 Visual and Interaction Guidelines
- **Style / mood:** (e.g. minimal, playful, professional)
- **Colors:** primary, secondary, background, error, success
- **Typography:**
- **Spacing and layout:** (grid, max width, breakpoints)
- **Components:** buttons, forms, modals, toasts, tables
- **Motion:** (what animates, how long, or "none")
- **Dark mode:** yes / no
- **References / inspiration:** (links or product names)

### 4.6 Content and Copy
- **Tone of voice:**
- **Key messages:** (headlines, CTAs, error messages, empty-state text)
- **Languages supported:**

### 4.7 Accessibility and Responsiveness
- Keyboard navigation, focus states, color contrast, alt text, form labels
- Breakpoints: mobile / tablet / desktop behavior

---

## 5. Success Metrics

### 5.1 North Star Metric
The single number that best shows the product is delivering value.
-

### 5.2 Metrics Table

| ID | Metric | Definition | Baseline | Target | How measured | Timeframe |
|---|---|---|---|---|---|---|
| M-1 | Activation | % of new users who complete [key action] | n/a | | | |
| M-2 | Retention | % of users who return within 7 / 30 days | n/a | | | |
| M-3 | Task success rate | % of users who finish the core flow | n/a | | | |
| M-4 | Performance | Median page / response time | | | | |
| M-5 | Reliability | Error rate / uptime | | | | |
| M-6 | Satisfaction | Rating or feedback score | n/a | | | |

### 5.3 Launch Criteria (Definition of Done for v1)
- [ ] All P0 user stories pass their acceptance criteria
- [ ] All NFR targets met
- [ ] No critical or high severity bugs open
- [ ] Core flows tested on supported browsers / devices
- [ ] Deployed and reachable at the target URL / store
- [ ] README and setup instructions written

### 5.4 Measurement Plan
- **Tracking:** what events or logs will be recorded
- **Tools:** (only if specified)
- **Review cadence:** when metrics are checked and by whom

### 5.5 Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| | | | |

---

---

# DOC 2: TECHNICAL REQUIREMENTS DOCUMENT (TRD)

## 1. Technical Overview

### 1.1 Summary
Two or three sentences: what is being built technically and the main approach.

### 1.2 Technical Goals
Derived from the PRD's goals and non-functional requirements.

| ID | Goal | Source (PRD ref) | Measurable target |
|---|---|---|---|
| TR-1 | | NFR-1 | |
| TR-2 | | NFR-3 | |

### 1.3 Scope
- **Technically in scope (v1):**
- **Technically out of scope:**

### 1.4 Assumptions, Constraints, and Open Questions

Record in the Assumptions Register (Global Header, G.2).

### 1.5 Glossary

Add terms to the Glossary (Global Header, G.3).

---

## 2. Architecture and Stack

### 2.1 Architecture Style
State the style (monolith, modular monolith, client-server, serverless, microservices, etc.) and why it fits this product's size and requirements.

### 2.2 System Diagram

```
[Client] --HTTPS--> [Server / API] --> [Database]
                        |
                        +--> [External service]
                        +--> [File storage]
```

*(Replace with the real diagram. Use ASCII or Mermaid.)*

### 2.3 Components

| Component | Responsibility | Talks to | Related PRD IDs |
|---|---|---|---|
| Frontend | | | |
| Backend / API | | | |
| Database | | | |
| Auth | | | |
| Background jobs (if any) | | | |
| File storage (if any) | | | |

### 2.4 Tech Stack Decisions

| Layer | Choice | Why | Rejected alternative |
|---|---|---|---|
| Language(s) | | | |
| Frontend framework | | | |
| Backend framework | | | |
| Database | | | |
| Auth approach | | | |
| Hosting / runtime | | | |
| Package manager / build | | | |
| Testing tools | | | |

### 2.5 Project Structure

```
project-root/
├── src/
│   ├── ...
├── tests/
├── docs/
├── .env.example
├── README.md
└── ...
```

Explain the purpose of each top-level folder in one line.

### 2.6 Coding Conventions
- **Naming:** files, functions, variables, database objects
- **Formatting / linting:** tool and config
- **Error handling pattern:**
- **Logging pattern:**
- **Config and secrets:** how environment variables are loaded and where they are stored
- **Git:** branch naming, commit message format

### 2.7 Third-Party Services and Dependencies

| Service / Library | Purpose | Required? | Cost / limits | Fallback |
|---|---|---|---|---|
| | | | | |

### 2.8 Architecture Decision Records

| ID | Decision | Context | Consequence |
|---|---|---|---|
| ADR-1 | | | |

---

## 3. Data Model and API Specs

### 3.1 Data Model

#### Entity Relationship Overview

```
User 1---* Order *---* Product
```

*(Replace with the real relationships.)*

#### Table Definitions

**TBL-1: users**

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID / BIGINT | PK | |
| email | VARCHAR(255) | UNIQUE, NOT NULL | |
| password_hash | VARCHAR(255) | NOT NULL | |
| role | VARCHAR(20) | NOT NULL, default 'user' | |
| created_at | TIMESTAMP | NOT NULL, default now | |
| updated_at | TIMESTAMP | NOT NULL | |

- **Indexes:**
- **Foreign keys:**
- **Related PRD IDs:**

**TBL-2: [name]**

*(Repeat for every table.)*

#### Data Rules
- **Validation rules:** (per field, e.g. email format, max lengths)
- **Soft delete vs hard delete:**
- **Migrations:** tool and process
- **Seed data:**
- **Backup and retention:**

### 3.2 API Design

- **Style:** REST / GraphQL / RPC / other (and why)
- **Base URL:** `/api/v1`
- **Auth:** how requests are authenticated (header, cookie, token type)
- **Content type:** `application/json`
- **Standard response shape:**

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

- **Standard error shape:**

```json
{
  "success": false,
  "data": null,
  "error": { "code": "VALIDATION_ERROR", "message": "Email is invalid", "details": [] }
}
```

- **Status codes used:** 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500
- **Pagination / filtering / sorting convention:**
- **Versioning strategy:**
- **Rate limiting:**

### 3.3 Endpoint Specifications

**API-1: Register user**
- **Method and path:** `POST /api/v1/auth/register`
- **Auth required:** No
- **Related stories:** US-1, FR-1
- **Request body:**

```json
{ "email": "string", "password": "string", "name": "string" }
```

- **Success response (201):**

```json
{ "success": true, "data": { "id": "uuid", "email": "string" }, "error": null }
```

- **Errors:**

| Status | Code | When |
|---|---|---|
| 400 | VALIDATION_ERROR | Missing or invalid field |
| 409 | EMAIL_EXISTS | Email already registered |

- **Business rules:**
  -

**API-2: [name]**

*(Repeat for every endpoint. Group by resource.)*

### 3.4 Endpoint Summary

| ID | Method | Path | Auth | Role | Purpose |
|---|---|---|---|---|---|
| API-1 | POST | /auth/register | No | Public | Create account |
| API-2 | POST | /auth/login | No | Public | Log in |

### 3.5 External Integration Contracts
For each third-party API or webhook: endpoint, auth method, request/response shape, failure handling, retry policy, timeout.

### 3.6 File and Media Handling (if applicable)
- Accepted types and max sizes
- Storage location and naming
- Access control (public / signed URLs)
- Processing (resize, scan, convert)

---

## 4. Security and Testing

### 4.1 Authentication and Authorization

| ID | Requirement | Implementation |
|---|---|---|
| SEC-1 | Password storage | Hash with a modern algorithm (bcrypt / argon2), never store plain text |
| SEC-2 | Session / token handling | Type, expiry, refresh, storage location, revocation |
| SEC-3 | Role-based access | Roles and what each can do |
| SEC-4 | Account protection | Lockout, rate limiting, optional MFA |

**Permission matrix:**

| Resource / Action | Public | User | Admin |
|---|---|---|---|
| View own data | | | |
| Edit own data | | | |
| View all data | | | |
| Manage users | | | |

### 4.2 Application Security Controls

| ID | Threat | Mitigation |
|---|---|---|
| SEC-5 | SQL injection | Parameterized queries / ORM only |
| SEC-6 | XSS | Output encoding, sanitize rich input, Content Security Policy |
| SEC-7 | CSRF | Tokens or SameSite cookies |
| SEC-8 | Broken access control | Server-side permission check on every endpoint, check ownership |
| SEC-9 | Sensitive data exposure | HTTPS only, encrypt at rest where needed, never log secrets |
| SEC-10 | Insecure file upload | Validate type and size, rename files, store outside web root |
| SEC-11 | Brute force / abuse | Rate limits, CAPTCHA if needed |
| SEC-12 | Dependency vulnerabilities | Audit command run in CI and before release |

### 4.3 Secrets and Configuration
- Secrets only in environment variables or a secret manager, never in the repo
- `.env.example` lists every variable with a description and no real values
- Separate configs for development, staging, production

### 4.4 Privacy and Compliance
- Personal data collected and why
- Retention and deletion process
- User data export and deletion requests
- Applicable regulations (from PRD NFR)

### 4.5 Testing Strategy

| Level | What it covers | Tool | Target |
|---|---|---|---|
| Unit | Functions, business logic, validators | | e.g. 70% coverage on core logic |
| Integration | API endpoints with a test database | | All endpoints in Section 3.4 |
| End-to-end | Key user flows from PRD Section 4.3 | | All P0 flows |
| Security | Auth, permissions, injection checks | | All SEC items |
| Performance | Load on critical endpoints | | NFR-1 targets |
| Manual / exploratory | UI states, responsive layout, accessibility | | Checklist below |

### 4.6 Test Cases

**TEST-1: [Name]**
- **Covers:** US-1, API-1
- **Preconditions:**
- **Steps:**
- **Expected result:**
- **Type:** Unit / Integration / E2E

*(Write at least one test case per P0 user story, plus negative and edge cases.)*

### 4.7 Test Data and Environments
- Test database setup and reset
- Fixtures and seed data
- Mocking of external services

### 4.8 Quality Gates
- [ ] Linter and formatter pass
- [ ] All tests pass
- [ ] No high or critical dependency vulnerabilities
- [ ] All P0 acceptance criteria verified
- [ ] No secrets in the repo history

---

## 5. Deployment and DevOps

### 5.1 Environments

| Environment | Purpose | URL | Data |
|---|---|---|---|
| Local | Development | localhost | Seed / fake |
| Staging | Pre-release testing | | Fake or anonymized |
| Production | Live users | | Real |

### 5.2 Local Setup
Exact commands to get running from a fresh clone:

```bash
git clone <repo>
cd <project>
cp .env.example .env
# install dependencies
# run migrations
# seed data
# start dev server
```

- **Prerequisites:** runtime versions, database, tools
- **Common setup problems and fixes:**

### 5.3 Build and Release Process
- **Build command:**
- **Output:**
- **Versioning scheme:** (e.g. semantic versioning)
- **Release checklist:**

### 5.4 CI/CD Pipeline

| Stage | Trigger | Actions | Failure behavior |
|---|---|---|---|
| Lint and test | Every push / PR | Lint, unit, integration | Block merge |
| Build | Merge to main | Build artifacts | Stop pipeline |
| Deploy staging | Merge to main | Deploy, run smoke tests | Stop pipeline |
| Deploy production | Manual approval / tag | Deploy, run smoke tests | Auto rollback |

### 5.5 Infrastructure
- **Hosting:** where each component runs
- **Database hosting:** managed or self-hosted, region
- **Domain, DNS, SSL:**
- **CDN / caching (only if needed):**
- **Estimated monthly cost:**

### 5.6 Database Operations
- Migration process in production (order, backup before, rollback plan)
- Backup schedule and restore test
- Connection and pool settings

### 5.7 Monitoring and Logging

| ID | What | How | Alert when |
|---|---|---|---|
| DEP-1 | Uptime | Health check endpoint `/health` | Down for 2+ minutes |
| DEP-2 | Errors | Error tracking / structured logs | Error rate above threshold |
| DEP-3 | Performance | Response time metrics | Above NFR target |
| DEP-4 | Resources | CPU, memory, disk, database | Above 80% |

- **Log format and retention:**
- **Where logs are viewed:**

### 5.8 Backup, Recovery, and Rollback
- **Backup targets and frequency:**
- **Recovery time objective (RTO):**
- **Recovery point objective (RPO):**
- **Rollback procedure for a bad release:**

### 5.9 Operational Runbook
Short steps for common problems: app down, database full, failed migration, leaked secret, traffic spike.

---

## 6. Implementation Plan

### 6.1 Milestones

| Milestone | Deliverable | Covers (PRD / TRD IDs) | Done when |
|---|---|---|---|
| M1: Foundation | Repo, config, database, auth | TBL-1, API-1, API-2, SEC-1 to SEC-4 | Login works end to end, tests pass |
| M2: Core feature | P0 flow | US-__, API-__ | Acceptance criteria pass |
| M3: Supporting features | Remaining P0 | | |
| M4: Hardening | Security, error states, performance | SEC-5 to SEC-12 | Quality gates pass |
| M5: Release | Deploy, monitoring, docs | DEP-1 to DEP-4 | Production live, smoke tests pass |

### 6.2 Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| | | | |

### 6.3 Definition of Done (Technical)
- [ ] Code merged and reviewed
- [ ] Tests written and passing
- [ ] Security checks for the feature done
- [ ] Documentation and `.env.example` updated
- [ ] Deployed to staging and verified
- [ ] Monitoring covers the new feature

---

---

# DOC 3: APP FLOW AND UI/UX DESIGN BRIEF

# PART A: APP FLOW

## 1. Flow Overview

### 1.1 Summary
Two or three sentences: how a user moves through the product from first visit to getting the main value.

### 1.2 User Types and Entry Points

| User type | How they arrive | First screen | Goal |
|---|---|---|---|
| New visitor | Landing page / link / store | | |
| Returning user | Direct URL / saved session | | |
| Admin (if any) | | | |

### 1.3 Assumptions and Open Questions

Record in the Assumptions Register (Global Header, G.2).

---

## 2. Screen Inventory

| ID | Screen | Purpose | Access (Public / User / Admin) | Related PRD IDs |
|---|---|---|---|---|
| SCR-1 | Landing | | Public | |
| SCR-2 | Register | | Public | US-1 |
| SCR-3 | Login | | Public | US-2 |
| SCR-4 | Dashboard | | User | |
| SCR-5 | [Core feature] | | User | |
| SCR-6 | Settings | | User | |
| SCR-7 | 404 / Error | | Public | |

---

## 3. Site Map and Navigation Structure

### 3.1 Site Map

```
Public
├── Landing (SCR-1)
├── Register (SCR-2)
└── Login (SCR-3)

Authenticated
├── Dashboard (SCR-4)
├── [Core feature] (SCR-5)
│   ├── List
│   ├── Detail
│   └── Create / Edit
└── Settings (SCR-6)
    ├── Profile
    ├── Appearance
    └── Account

System
└── 404 / Error (SCR-7)
```

### 3.2 Navigation Map

| Item | Label | Icon | Goes to | Visible to |
|---|---|---|---|---|
| Nav 1 | Dashboard | | SCR-4 | User |
| Nav 2 | | | | |
| Nav 3 | Settings | | SCR-6 | User |

- **Primary navigation:** left sidebar on desktop (see Part B, Section 8)
- **Secondary navigation:** (tabs within a page, breadcrumbs)
- **Mobile navigation:** sidebar collapses into a drawer opened by a menu button (or a bottom tab bar if the product has 5 or fewer core destinations; state which and why)
- **Deep links:** which screens can be opened directly by URL and what happens if the user is logged out

---

## 4. User Flows

For each flow: trigger, steps, decision points, success end, and failure paths.

### FLOW-1: Registration and onboarding
- **Related stories:** US-1
- **Trigger:** User clicks "Get started"
- **Preconditions:** User is logged out

| Step | User action | System response | Next screen |
|---|---|---|---|
| 1 | Opens Register | Shows form | SCR-2 |
| 2 | Submits valid details | Creates account, logs in | SCR-4 |
| 2a | Submits invalid details | Inline field errors, focus on first error | SCR-2 |
| 2b | Email already used | Error message with link to Login | SCR-2 |
| 3 | Completes onboarding (if any) | Saves progress | SCR-4 |

- **Success end:** User lands on the dashboard with first-run state
- **Failure paths:** validation error, duplicate email, server error (retry message), network offline

```
[Landing] -> [Register] -> {valid?} -yes-> [Dashboard]
                              |
                              no -> [Register with errors]
```

### FLOW-2: Login and logout
*(Same structure. Include: wrong password, locked account, expired session, password reset.)*

### FLOW-3: Core task, [name it, e.g. "Create and publish an item"]
- **Related stories:** US-__
*(Same structure. This is the most important flow; map every branch.)*

### FLOW-4: [Admin / management flow, if applicable]

### FLOW-5: Settings and account changes

*(Add a flow for every P0 user story group in the PRD.)*

---

## 5. State and Edge Case Flows

| Situation | Behavior | Screen / message |
|---|---|---|
| First visit, no data | Empty state with call to action | |
| Session expires mid-task | Preserve unsaved input, redirect to login, return to same screen after login | |
| Network lost | Show offline banner, queue or block actions | |
| Server error (500) | Friendly error, retry button, no data loss | |
| Not found (404) | Message and link back to a safe screen | |
| No permission (403) | Message and link back | |
| Slow load | Skeleton placeholders, not blank screen | |
| Duplicate submit | Disable button while pending | |
| Destructive action | Confirmation dialog stating exactly what will be lost | |
| Browser back / refresh | State preserved or safely reset | |

---

## 6. Screen-by-Screen Specifications

Repeat this block for every screen in the inventory.

### SCR-1: [Screen name]
- **Purpose:**
- **Entry points:** how the user gets here
- **Exit points:** where the user can go next
- **Related stories / flows:** US-__, FLOW-__

**Layout (desktop):**
Describe regions top to bottom, left to right (sidebar, header, content area, panels).

**Layout (mobile):**
Describe how the same content reflows (stacking order, hidden or collapsed elements, drawer behavior).

**Elements:**

| ID | Element | Type | Behavior / action | Content / copy |
|---|---|---|---|---|
| E1 | Page title | Heading | | |
| E2 | Primary button | Button | On click: ... | "Save changes" |
| E3 | | | | |

**Data shown:** fields and where they come from (API-x from TRD).

**States:**

| State | What the user sees |
|---|---|
| Loading | |
| Empty | |
| Error | |
| Success | |
| Disabled / no permission | |

**Validation and messages:**

| Trigger | Message |
|---|---|
| Required field empty | "Please enter your [field]." |
| Invalid format | |

---

# PART B: UI/UX DESIGN BRIEF

## 1. Design Intent

### 1.1 Product Feel
Three to five adjectives with a one-line meaning each, tied to the product's users (e.g. "Calm: no visual noise, one primary action per screen").

### 1.2 Design Principles
1. **Minimal first.** Remove anything that does not help the user finish their task.
2. **Content over chrome.** Borders, shadows, and decoration stay quiet so content leads.
3. **One primary action per screen.** It is always visually obvious.
4. **Consistent patterns.** Same component, same behavior, everywhere.
5. **Fast feedback.** Every action gets an immediate visible response.

*(Add product-specific principles below.)*

### 1.3 Default Style Direction
- **Style:** minimal, flat, generous spacing, restrained use of color
- **Theme:** dark mode is the primary design; light mode is supported as an alternative (see Section 5)
- **Navigation:** left sidebar (see Section 8)
- **Inspiration / references:** (links or product names)
- **Avoid:** heavy gradients, drop shadows everywhere, more than one accent color, decorative illustrations that carry no meaning, dense walls of text

---

## 2. Color System

### 2.1 Dark Theme (primary)

| Token | Role | Hex | Usage |
|---|---|---|---|
| `--bg` | App background | #0B0B0C | Page background |
| `--surface` | Cards, sidebar | #131316 | Raised areas |
| `--surface-2` | Hover, inputs | #1B1B20 | Interactive surfaces |
| `--border` | Dividers | #26262C | 1px lines |
| `--text` | Primary text | #EDEDEF | Body and headings |
| `--text-muted` | Secondary text | #9A9AA3 | Labels, hints |
| `--accent` | Primary action | #6366F1 | Buttons, active nav, links |
| `--accent-hover` | Hover for accent | #7C7FF5 | |
| `--success` | Success | #22C55E | |
| `--warning` | Warning | #F59E0B | |
| `--danger` | Error / destructive | #EF4444 | |

*(Adjust hex values to fit the product. Keep a single accent color.)*

### 2.2 Light Theme (alternative)

| Token | Hex |
|---|---|
| `--bg` | #FFFFFF |
| `--surface` | #F7F7F8 |
| `--surface-2` | #EFEFF1 |
| `--border` | #E3E3E7 |
| `--text` | #111113 |
| `--text-muted` | #62626B |
| `--accent` | #4F46E5 |

### 2.3 Color Rules
- Text contrast at least 4.5:1 against its background (3:1 for large text and UI borders)
- Never use color alone to show state; pair with an icon or text
- Accent color is reserved for the primary action and active/selected state

---

## 3. Typography

| Style | Font | Size (desktop / mobile) | Weight | Line height | Use |
|---|---|---|---|---|---|
| H1 | | 32 / 26 px | 600 | 1.2 | Page title |
| H2 | | 24 / 20 px | 600 | 1.3 | Section title |
| H3 | | 18 / 16 px | 600 | 1.4 | Card title |
| Body | | 15 / 15 px | 400 | 1.6 | Main text |
| Small | | 13 / 13 px | 400 | 1.5 | Labels, captions |
| Code / mono | | 13 / 13 px | 400 | 1.5 | Code, IDs |

- **Font choice:** one sans-serif family (system font stack acceptable); state the exact stack
- **Max line length:** 65 to 75 characters for reading text
- **Minimum tap-target text size on mobile:** 14 px

---

## 4. Spacing, Layout, and Grid

- **Spacing scale (4px base):** 4, 8, 12, 16, 24, 32, 48, 64
- **Border radius:** 8px for controls and cards, 12px for modals, full for avatars and pills
- **Borders over shadows:** 1px `--border` lines; shadows only for floating layers (menus, modals)
- **Content max width:** 1200px for pages, 720px for forms and reading
- **Grid:** 12 columns on desktop, 4 on mobile, 24px gutters desktop, 16px mobile
- **Breakpoints:**

| Name | Width | Layout |
|---|---|---|
| Mobile | under 640px | Single column, sidebar becomes drawer |
| Tablet | 640 to 1023px | Collapsed icon sidebar, 1 to 2 columns |
| Desktop | 1024px and up | Full sidebar, multi-column |

---

## 5. Theming and Dark Mode

- Dark mode is the default; respect the OS setting on first visit, then remember the user's choice
- Theme switch location: Settings > Appearance, plus a quick toggle in the sidebar footer
- All colors come from tokens; no hard-coded colors in components
- Images and icons must remain visible in both themes (no black-on-black)
- No flash of wrong theme on page load

---

## 6. Components

For each component: purpose, variants, states, and rules.

### CMP-1: Buttons
- **Variants:** primary (accent fill), secondary (border only), ghost (text only), destructive (danger)
- **Sizes:** medium 40px tall, small 32px; mobile tap target at least 44px
- **States:** default, hover, focus (visible 2px ring), active, loading (spinner, label kept, disabled), disabled
- **Rules:** one primary button per view; label is a verb ("Save", "Create project")

### CMP-2: Inputs and Forms
- **Types:** text, password (with show/hide), email, number, textarea, select, checkbox, radio, toggle, date, file
- **Layout:** label above field, hint below, error replaces hint in danger color with icon
- **Validation:** on blur and on submit; never block typing
- **Rules:** one column on mobile; mark optional fields, not required ones

### CMP-3: Sidebar Navigation
- Covered in Section 8

### CMP-4: Cards and Lists
- Surface color, 1px border, 16 to 24px padding
- List rows: hover highlight, clear primary text, muted secondary text, actions aligned right (move to overflow menu on mobile)

### CMP-5: Tables
- Sticky header, sortable columns, row hover, pagination or infinite scroll (state which)
- Mobile: convert rows to stacked cards or allow horizontal scroll inside a container

### CMP-6: Modals and Dialogs
- Centered on desktop, bottom sheet on mobile
- Close with X, Escape, and overlay click (except destructive confirmations)
- Focus trapped inside, returns to the trigger on close

### CMP-7: Toasts and Alerts
- Toast: bottom right desktop, top on mobile, auto-dismiss in 4s, stays if it has an action
- Inline alert: for page-level errors and warnings

### CMP-8: Empty, Loading, and Error States
- **Empty:** short message, one sentence of guidance, one primary action
- **Loading:** skeleton shapes matching the final layout
- **Error:** what happened, what to do, retry button

### CMP-9: Other Components Needed
List any more from the PRD (tabs, dropdown menus, tooltips, badges, avatars, charts, file uploader, search, filters).

---

## 7. Icons, Imagery, and Motion

- **Icons:** one consistent outline set, 20px default, 1.5px stroke, always paired with a label in navigation
- **Imagery:** only when it carries meaning; define aspect ratios and lazy loading
- **Motion:**
  - Duration: 150 to 200ms for hover and small transitions, 250 to 300ms for panels and modals
  - Easing: ease-out
  - Animate only opacity and transform
  - Respect `prefers-reduced-motion` (turn motion off)

---

## 8. Sidebar Navigation Specification

### 8.1 Desktop (1024px and up)
- **Width:** 240px expanded, 64px collapsed (icons only with tooltips)
- **Position:** fixed left, full height, `--surface` background, 1px right border
- **Structure top to bottom:**
  1. Logo / product name
  2. Primary navigation items (icon + label)
  3. Spacer
  4. Footer: theme toggle, user avatar and menu (profile, settings, log out)
- **Active item:** accent text and a subtle `--surface-2` background plus a 2px accent bar on the left edge
- **Hover:** `--surface-2` background
- **Collapse control:** button at the sidebar top or bottom; state saved per user

### 8.2 Tablet (640 to 1023px)
- Collapsed 64px icon sidebar by default; expands as an overlay on tap

### 8.3 Mobile (under 640px)
- Sidebar hidden; opened as a left drawer from a menu button in the top bar
- Drawer covers 80% of screen width with a dim overlay; closes on overlay tap, swipe, link tap, or Escape
- Top bar: menu button, page title, one contextual action

### 8.4 Behavior Rules
- Maximum 7 primary items; group or move extras into a "More" section
- Current page always visually marked and exposed with `aria-current="page"`
- Keyboard: Tab through items, Enter to open, Escape closes the drawer
- Badges (counts) only for items needing user attention

---

## 9. Responsive Behavior

| Element | Desktop | Tablet | Mobile |
|---|---|---|---|
| Sidebar | Full | Icons | Drawer |
| Page padding | 32px | 24px | 16px |
| Columns | Multi | 1 to 2 | 1 |
| Tables | Full table | Full table | Cards / scroll |
| Modals | Centered | Centered | Bottom sheet |
| Primary action | In page header | In page header | Full-width or fixed bottom bar |
| Hover effects | Yes | Limited | None (use active state) |

- Design mobile first, then add desktop enhancements
- No horizontal page scrolling at any width
- Touch targets at least 44 x 44px; spacing between tappable items at least 8px
- Test widths: 360, 390, 768, 1024, 1440

---

## 10. Accessibility

Target: WCAG 2.1 AA.

- [ ] Color contrast meets minimums in both themes
- [ ] Every interactive element reachable and usable by keyboard
- [ ] Visible focus ring on all focusable elements
- [ ] Semantic HTML (landmarks, headings in order, buttons vs links)
- [ ] Form fields have labels; errors are announced to screen readers
- [ ] Images have alt text; decorative images are hidden from assistive tech
- [ ] Modals trap focus and restore it on close
- [ ] Motion respects `prefers-reduced-motion`
- [ ] Text can scale to 200% without breaking layout

---

## 11. Content and Copy Guidelines

- **Voice:** plain, direct, friendly; no jargon
- **Buttons:** verb first ("Create project", not "Submit")
- **Errors:** say what happened and how to fix it; never blame the user
- **Empty states:** one line of explanation plus the action to take
- **Confirmations for destructive actions:** name the thing being deleted and say it cannot be undone
- **Capitalization:** sentence case everywhere
- **Languages / localization:** (from PRD)

**Core copy table:**

| Location | Copy |
|---|---|
| Primary CTA on landing | |
| Empty state, [screen] | |
| Generic error | "Something went wrong. Please try again." |
| Offline | "You're offline. Changes will sync when you reconnect." |
| Delete confirm | |

---

## 12. Design Deliverables and Handoff

- **Design tokens:** colors, type, spacing as CSS variables or equivalent
- **Component list:** every component in Section 6 built once and reused
- **Screens to design first:** (priority order from the PRD)
  1.
  2.
  3.
- **Review checklist before marking a screen done:**
  - [ ] Matches the screen spec in Part A, Section 6
  - [ ] All states implemented (loading, empty, error, success)
  - [ ] Works at all test widths
  - [ ] Works in dark and light themes
  - [ ] Passes the accessibility checklist
  - [ ] Uses tokens and shared components only

---

---

# DOC 4: BACKEND SCHEMA

## 1. Overview

### 1.1 Summary
Two or three sentences: what data the product stores and the main entities.

### 1.2 Schema Goals
Derived from the PRD and TRD requirements.

| ID | Goal | Source | Target |
|---|---|---|---|
| SG-1 | Data integrity enforced at the database level | NFR | All business-critical rules have constraints |
| SG-2 | Query performance | NFR-1 | Critical queries under target ms at expected data volume |
| SG-3 | Safe evolution | NFR-8 | Every change shipped as a reversible migration |

### 1.3 Assumptions and Open Questions

Record in the Assumptions Register (Global Header, G.2).

### 1.4 Expected Data Volume

| Entity | Rows at launch | Rows after 1 year | Growth driver |
|---|---|---|---|
| | | | |

---

## 2. Conventions

State the rules once; every table follows them.

- **Table names:** plural snake_case (`users`, `order_items`)
- **Column names:** singular snake_case (`created_at`, `user_id`)
- **Primary keys:** type and generation method (UUID / bigint identity) and why
- **Foreign keys:** named `<table_singular>_id`
- **Timestamps:** every table has `created_at` and `updated_at`; stored in UTC; type with timezone
- **Soft delete:** which tables use `deleted_at` and which hard delete; default query behavior
- **Money:** integer minor units (e.g. cents) or fixed-point decimal; never floating point
- **Booleans:** prefixed `is_` or `has_`
- **Enums:** native enum type or lookup table (state which and why)
- **Text lengths:** limits and why
- **Constraint and index naming:** `pk_`, `fk_`, `uq_`, `ck_`, `idx_` prefixes with table and column names
- **Case sensitivity:** how emails and usernames are compared (e.g. stored lowercase or case-insensitive unique index)

---

## 3. Entity Relationship Overview

### 3.1 Diagram

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : "appears in"
```

*(Replace with the real diagram.)*

### 3.2 Relationship Summary

| Parent | Child | Type | On delete | Notes |
|---|---|---|---|---|
| users | orders | 1 to many | RESTRICT | |
| | | | | |

---

## 4. Table Definitions

Repeat this block for every table.

### TBL-1: users
- **Purpose:**
- **Related PRD/TRD IDs:** US-__, FR-__
- **Expected rows:**
- **Delete behavior:** soft / hard

| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | UUID | NO | generated | PRIMARY KEY | |
| email | VARCHAR(255) | NO | | UNIQUE (case-insensitive), CHECK format | |
| password_hash | VARCHAR(255) | NO | | | Hash only, never plain text |
| name | VARCHAR(120) | NO | | | |
| role | enum / VARCHAR(20) | NO | 'user' | CHECK in allowed values | |
| is_active | BOOLEAN | NO | true | | |
| last_login_at | TIMESTAMPTZ | YES | | | |
| created_at | TIMESTAMPTZ | NO | now | | |
| updated_at | TIMESTAMPTZ | NO | now | | Updated on every change |
| deleted_at | TIMESTAMPTZ | YES | | | Soft delete marker |

**SQL:**

```sql
-- Write in the dialect of the database chosen in the TRD.
CREATE TABLE users (
  id            UUID PRIMARY KEY,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(120) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'user',
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMP    NULL,
  created_at    TIMESTAMP    NOT NULL,
  updated_at    TIMESTAMP    NOT NULL,
  deleted_at    TIMESTAMP    NULL,
  CONSTRAINT ck_users_role CHECK (role IN ('user', 'admin'))
);
```

- **Business rules enforced here:**
- **Business rules enforced in the application:**

### TBL-2: [name]
*(Same structure. Include every table: core entities, join tables, audit/log tables, sessions or tokens, files/media metadata, settings.)*

---

## 5. Constraints and Integrity Rules

| ID | Table | Rule | Mechanism |
|---|---|---|---|
| CON-1 | users | Email unique regardless of case | Unique index on lower(email) |
| CON-2 | orders | Total cannot be negative | CHECK constraint |
| CON-3 | order_items | Quantity at least 1 | CHECK constraint |
| CON-4 | | | |

**Foreign key summary:**

| Constraint | Child column | Parent | On delete | On update |
|---|---|---|---|---|
| fk_orders_user_id | orders.user_id | users.id | RESTRICT | CASCADE |

---

## 6. Enums and Lookup Values

| ID | Name | Values | Used by | Storage |
|---|---|---|---|---|
| ENUM-1 | user_role | user, admin | users.role | CHECK / native enum |
| ENUM-2 | | | | |

State how new values are added later (migration steps).

---

## 7. Indexes

| ID | Table | Index | Columns | Type | Unique | Supports |
|---|---|---|---|---|---|---|
| IDX-1 | users | idx_users_email | lower(email) | B-tree | Yes | Login lookup (API-2) |
| IDX-2 | orders | idx_orders_user_id_created_at | user_id, created_at DESC | B-tree | No | "My orders" list |
| IDX-3 | | | | | | |

**Rules:**
- Index every foreign key column unless justified
- Every index must name the query or endpoint it supports
- No speculative indexes; each one costs write speed

**Full-text / search (if required):** approach and columns.

---

## 8. Access Control and Row Security

Define who can read and write each table. Use the mechanism the TRD chose (application-level checks, database roles, row-level security, or a mix).

| ID | Table | Operation | Who | Condition |
|---|---|---|---|---|
| POL-1 | users | SELECT | Own user | id = current user |
| POL-2 | users | SELECT | Admin | always |
| POL-3 | users | UPDATE | Own user | id = current user, cannot change role |
| POL-4 | orders | SELECT | Own user | user_id = current user |
| POL-5 | | | | |

- **Database roles / accounts:** application account, migration account, read-only account (least privilege for each)
- **Row-level security:** on / off, and for which tables
- **Sensitive columns:** which are never returned by default (e.g. `password_hash`) and how that is enforced
- **Policy SQL examples:**

```sql
-- Example only; adapt to the chosen database.
-- ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY pol_orders_owner ON orders
--   FOR SELECT USING (user_id = current_setting('app.user_id')::uuid);
```

---

## 9. Migrations

- **Tool:** (from TRD)
- **File naming:** `NNN_short_description` (ordered, never edited after merge)
- **Rules:**
  - One logical change per migration
  - Every migration has an up and a down (or a documented reason it cannot be reversed)
  - Destructive changes (drop column/table) use a two-step process: stop using it, then drop in a later release
  - Large-table changes run in a way that avoids long locks (state approach)
  - Migrations are idempotent where the tool allows

**Migration plan:**

| ID | Order | Name | Creates / changes | Depends on | Reversible |
|---|---|---|---|---|---|
| MIG-1 | 001 | create_users | TBL-1, IDX-1 | none | Yes |
| MIG-2 | 002 | create_[next] | | MIG-1 | Yes |
| MIG-3 | 003 | add_indexes | IDX-2, IDX-3 | MIG-2 | Yes |
| MIG-4 | 004 | enable_access_policies | POL-1 to POL-5 | MIG-3 | Yes |
| MIG-5 | 005 | seed_reference_data | Seed set A | MIG-4 | Yes |

---

## 10. Seed and Test Data

### 10.1 Reference Data (required in every environment)
List rows that must always exist (roles, statuses, categories, default settings), with exact values.

### 10.2 Development Data
Fake users and sample records for local work: how many, how generated, how reset.

### 10.3 Test Data
Fixtures for automated tests (link to TEST-x in the TRD). Data must be deterministic.

### 10.4 Rules
- Never seed real personal data
- Seed scripts are repeatable without creating duplicates
- Default admin account is created with a one-time password or from environment variables, never a hard-coded password

---

## 11. Critical Queries and Performance

| ID | Query purpose | Endpoint / feature | Tables | Expected frequency | Target time | Supporting index |
|---|---|---|---|---|---|---|
| Q-1 | Login lookup by email | API-2 | users | High | under 10 ms | IDX-1 |
| Q-2 | List user's items, newest first, paginated | API-__ | | High | under 50 ms | IDX-2 |
| Q-3 | | | | | | |

**Rules:**
- Pagination: cursor-based or offset (state which and why)
- Avoid N+1 patterns; state how related data is loaded for list endpoints
- Reporting or heavy aggregation: precomputed table, view, or scheduled job (only if the PRD needs it)
- Connection pool sizing and timeouts (from TRD Section 5.6)

---

## 12. Data Lifecycle

| Data | Retention | Deletion method | Notes |
|---|---|---|---|
| User accounts | Until deletion request | Soft delete then purge after N days | |
| Sessions / tokens | Until expiry | Scheduled cleanup | |
| Logs / audit records | N months | Scheduled purge | |
| Uploaded files metadata | With parent record | Cascade / cleanup job | |

- **Audit trail:** which tables record who changed what and when (table, columns, trigger or app-level)
- **Personal data:** columns containing personal data, how they are protected, how a user export and a user deletion request are handled
- **Backups:** schedule, location, restore test frequency (from TRD Section 5.8)
- **Encryption:** at rest (platform) and column-level for specific sensitive fields, if required

---

## 13. Traceability Matrix

| PRD / TRD ID | Tables | Endpoints | Notes |
|---|---|---|---|
| US-1 | TBL-1 | API-1 | |
| FR-2 | | | |

Every P0 story and functional requirement must appear here with at least one table.

---

## 14. Changes to TRD
List any difference from TRD Section 3.1 and why. Write "None" if there are none.

| TRD item | Change | Reason |
|---|---|---|
| | | |

---

## 15. Validation Checklist

- [ ] Every table has a primary key, `created_at`, and `updated_at`
- [ ] Every foreign key has an index and a defined delete behavior
- [ ] Every PRD data requirement maps to a table or column
- [ ] No floating-point money columns
- [ ] Sensitive columns are identified and protected
- [ ] Every index names the query it supports
- [ ] Every migration has a rollback
- [ ] Schema can be built from empty by running all migrations in order
- [ ] Seed scripts can run twice without errors or duplicates
- [ ] Access rules cover every table that holds user data

---

---

# DOC 5: IMPLEMENTATION PLAN

## 1. Plan Overview

### 1.1 Build Strategy
- **Approach:** vertical slices, each phase leaves the project in a working, testable state
- **Order:** foundation, database, auth, core feature, supporting features, frontend integration, hardening, testing, deployment
- **Working rules:**
  - One phase at a time; one task at a time inside a phase
  - Commit after every passing task with a clear message
  - Update `.env.example` and README whenever setup changes
  - If a doc is wrong or unclear, fix the doc first, then the code

### 1.2 Phase Summary

| Phase | Name | Delivers | Covers | Gate |
|---|---|---|---|---|
| 1 | Foundation | Runnable project skeleton | TRD 2.5, 2.6 | App starts, lint and tests run |
| 2 | Database | Schema, migrations, seeds | Doc 4 (Schema) | Fresh DB builds from migrations |
| 3 | Auth and access | Register, login, roles | US-{{auth}}, SEC-1 to SEC-4 | Auth tests pass |
| 4 | Core feature API | Main P0 flow endpoints | US-{{core}}, API-{{core}} | Endpoint tests pass |
| 5 | Supporting features | Remaining P0 endpoints | US-{{rest}} | All P0 endpoints pass |
| 6 | Frontend integration | Screens wired to API | SCR-1 to SCR-{{n}} | All flows work end to end |
| 7 | Security hardening | Controls and checks | SEC-5 to SEC-12 | Security checks pass |
| 8 | Testing and polish | Coverage, edge cases | TEST-1 to TEST-{{n}} | Quality gates pass |
| 9 | Deployment | Live with monitoring | DEP-1 to DEP-4 | Smoke tests pass in production |

**Before Phase 1:** the failure review (Section 6) must pass its gate.

### 1.3 Assumptions and Open Questions

Record in the Assumptions Register (Global Header, G.2).

---

## 2. How to Use the Prompts

Each phase has a **checklist** (what must be done) and a **ready-to-paste prompt** (how to ask your AI coding tool to do it).

1. Put the filled BLUEPRINT.md in the project folder so the tool can read it.
2. Paste the phase prompt into your AI coding tool.
3. Review the output, run the validation commands, tick the checklist.
4. Pass the gate before moving on.

Prompts use this fixed structure: ROLE, OBJECTIVE, CONTEXT, INPUT, OUTPUT, CONSTRAINTS, DO / DON'T, PROCESS, QUALITY CRITERIA, EXAMPLES, EDGE CASES, VALIDATION.

### 2.1 Master Prompt Template (for tasks not covered below)

```
ROLE
You are a senior {{backend / frontend / full-stack}} engineer working on {{product name}}.

OBJECTIVE
{{One sentence: what must exist when this task is done.}}

CONTEXT
The product blueprint is BLUEPRINT.md in the project root (Docs 1 to 5).
Current state: {{what already works}}.
This task implements: {{IDs}}.

INPUT
Read first: {{files and sections}}.

OUTPUT
{{Exact files to create or change, and any commands to run.}}

CONSTRAINTS
- Follow the stack and conventions in TRD Sections 2.4 to 2.6.
- Do not add libraries, services, or features not in the docs.
- Do not change files outside the scope of this task.

DO / DON'T
DO: write complete files, handle errors, keep naming consistent with the docs.
DON'T: leave TODOs, placeholder logic, hard-coded secrets, or partial snippets.

PROCESS
1. Read the input files and restate the task in two lines.
2. List the files you will touch.
3. Implement in small steps.
4. Run the validation.
5. Report what changed and anything you could not verify.

QUALITY CRITERIA
- Matches the IDs listed in CONTEXT.
- Passes lint and tests.
- No unused code or dead files.

EXAMPLES
{{One example input and expected output, if useful.}}

EDGE CASES
{{List: empty input, invalid input, duplicates, permission denied, server error.}}

VALIDATION
{{Commands to run and the exact results expected.}}
```

---

## 3. Phases

---

### PHASE 1: Foundation

**Goal:** a runnable project skeleton that follows the TRD structure and conventions.
**Covers:** TRD 2.5 (structure), 2.6 (conventions), 5.2 (local setup).

**Checklist**
- [ ] Repository initialized with `.gitignore`, README, `.env.example`
- [ ] Project structure created exactly as TRD Section 2.5
- [ ] Dependencies installed (only those listed in the TRD stack)
- [ ] Linter and formatter configured and passing
- [ ] Config loader reads environment variables with validation (app fails fast if a required variable is missing)
- [ ] Logging set up per TRD Section 2.6
- [ ] Health endpoint `/health` returns status
- [ ] Test runner configured with one passing sample test
- [ ] README has exact local setup commands from TRD Section 5.2

**Prompt**

```
ROLE
You are a senior full-stack engineer setting up the project foundation for {{product name}}.

OBJECTIVE
Create a runnable project skeleton that matches the TRD structure, with config, logging, linting, a health endpoint, and a working test runner.

CONTEXT
The product blueprint is BLUEPRINT.md in the project root (Docs 1 to 5). This is Phase 1 of Doc 5 (Plan). Nothing is built yet.

INPUT
Read: Doc 2 (TRD) Sections 2.4 (stack), 2.5 (structure), 2.6 (conventions), 5.2 (local setup).

OUTPUT
- Project folders and files per TRD 2.5
- Config module, logger, health endpoint, one sample test
- .env.example listing every variable with a comment
- README with setup commands

CONSTRAINTS
- Use only the stack in TRD 2.4.
- No business features yet.
- No secrets in the repo.

DO / DON'T
DO: fail fast on missing config, keep folders as specified, write complete files.
DON'T: add extra libraries, example features, or unused boilerplate.

PROCESS
1. Restate the stack and structure in three lines.
2. Scaffold the project.
3. Add config, logging, health endpoint.
4. Configure lint, format, and tests.
5. Run everything and fix failures.

QUALITY CRITERIA
- Fresh clone to running app takes only the README commands.
- Lint and tests pass.
- Folder structure identical to TRD 2.5.

EXAMPLES
GET /health -> 200 { "success": true, "data": { "status": "ok" }, "error": null }

EDGE CASES
- Missing required environment variable: app exits with a clear message naming the variable.
- Port already in use: clear error.

VALIDATION
Run the install, lint, test, and start commands. Confirm /health returns 200.
```

**Gate:** fresh clone runs with README steps only; lint and tests pass.

---

### PHASE 2: Database

**Goal:** the full schema built by migrations, plus seeds and access rules.
**Covers:** Doc 4 (Schema) Sections 2 to 10 (TBL-x, CON-x, IDX-x, POL-x, MIG-x).

**Checklist**
- [ ] Database created locally; connection config via environment variables
- [ ] Migration tool configured (TRD choice)
- [ ] One migration per item in the MIG plan, in order
- [ ] All tables, constraints, enums, and indexes created exactly as specified
- [ ] Access policies or role grants applied (POL-x)
- [ ] Reference seed data and development seed data scripts written and repeatable
- [ ] Down migrations tested
- [ ] Database connection module with pool settings from TRD
- [ ] Schema validation script or test confirms tables and constraints exist

**Prompt**

```
ROLE
You are a senior backend engineer and database specialist implementing the schema for {{product name}}.

OBJECTIVE
Implement the complete database schema as reversible migrations, with seeds, indexes, constraints, and access rules, matching Doc 4 (Schema) exactly.

CONTEXT
Phase 1 is done: the project runs. This is Phase 2 of Doc 5 (Plan). No tables exist yet.

INPUT
Read: Doc 4 (Schema) in full; Doc 2 (TRD) Sections 2.4 and 5.6.

OUTPUT
- Migration files for MIG-1 to MIG-{{n}}, in order, each with up and down
- Seed scripts (reference data and development data)
- Database connection module
- A schema check (script or test)

CONSTRAINTS
- Use the database and migration tool named in the TRD.
- Do not add tables, columns, or indexes not in Doc 4 (Schema).
- Seeds must be repeatable without duplicates.
- No hard-coded passwords in seeds.

DO / DON'T
DO: enforce rules with NOT NULL, UNIQUE, CHECK, and FOREIGN KEY; name constraints and indexes as in the conventions.
DON'T: edit a migration after it is applied; do destructive changes in one step.

PROCESS
1. List every table, index, policy, and migration from the doc.
2. Write migrations in the order of the MIG plan.
3. Run up, then down, then up again on an empty database.
4. Write and run seeds twice.
5. Write the schema check.
6. Report any mismatch or ambiguity found in Doc 4 (Schema).

QUALITY CRITERIA
- Every item in the doc exists in the database.
- Every migration is reversible.
- Fresh database builds from migrations alone.

EXAMPLES
MIG-1 creates users with a unique case-insensitive email constraint; inserting 'A@x.com' then 'a@x.com' fails.

EDGE CASES
- Running migrations twice.
- Rolling back a migration that other tables depend on.
- Seeds run on a populated database.

VALIDATION
Run migrate up, down, up; run seeds twice; run the schema check. Show the table list and constraint list.
```

**Gate:** empty database builds from migrations; down and up both work; schema check passes.

---

### PHASE 3: Authentication and Authorization

**Goal:** users can register, log in, stay logged in safely, and are limited by role.
**Covers:** US-{{auth stories}}, API-{{auth endpoints}}, SEC-1 to SEC-4, Doc 3 (App Flow and Design) FLOW-1 and FLOW-2.

**Checklist**
- [ ] Password hashing per SEC-1
- [ ] Register, login, logout, current-user endpoints per TRD Section 3.3
- [ ] Session or token handling per SEC-2 (expiry, refresh, revocation)
- [ ] Role-based access middleware per the permission matrix (TRD 4.1)
- [ ] Rate limiting on auth endpoints
- [ ] Standard response and error shapes used everywhere (TRD 3.2)
- [ ] Input validation on every field
- [ ] Tests for success, wrong password, duplicate email, expired session, forbidden role

**Prompt**

```
ROLE
You are a senior backend engineer specializing in authentication and access control, working on {{product name}}.

OBJECTIVE
Implement registration, login, logout, current-user lookup, session/token handling, and role-based authorization exactly as specified.

CONTEXT
Phases 1 and 2 are done: the project runs and the database schema exists. This is Phase 3 of Doc 5 (Plan).
Implements: {{US-x}}, {{API-x}}, SEC-1 to SEC-4.

INPUT
Read: Doc 2 (TRD) Sections 3.2 to 3.4 and 4.1; Doc 4 (Schema) tables {{users, sessions/tokens}}; Doc 3 (App Flow and Design) FLOW-1 and FLOW-2.

OUTPUT
- Auth endpoints with validation and standard response/error shapes
- Password hashing and verification module
- Session/token module
- Authorization middleware using the permission matrix
- Tests for all flows

CONSTRAINTS
- Follow the TRD's chosen auth approach; do not invent another.
- Never store or log plain passwords or tokens.
- Error messages must not reveal whether an email exists on login.
- No libraries beyond the TRD stack unless required; justify any in one line.

DO / DON'T
DO: validate input at the boundary, return consistent error codes, apply least privilege.
DON'T: trust client-supplied roles or user IDs, skip rate limiting, leave debug routes.

PROCESS
1. Restate each endpoint contract from the TRD.
2. Implement hashing and validation.
3. Implement endpoints one by one, testing each.
4. Add middleware and apply it to routes per the permission matrix.
5. Add rate limiting.
6. Run all tests.

QUALITY CRITERIA
- Every endpoint matches its contract (path, body, status codes, error codes).
- Permission matrix enforced on the server.
- Tests cover success and failure for each endpoint.

EXAMPLES
POST /api/v1/auth/register with a duplicate email -> 409 { "success": false, "data": null, "error": { "code": "EMAIL_EXISTS", "message": "..." } }

EDGE CASES
- Email with different casing; leading/trailing spaces.
- Weak or very long password.
- Expired or tampered token.
- User deactivated while logged in.
- Brute force attempts.

VALIDATION
Run the auth test suite. Manually call register, login, a protected route with and without a token, and an admin route as a normal user. Show the results.
```

**Gate:** auth tests pass; protected and admin routes reject unauthorized requests.

---

### PHASE 4: Core Feature API

**Goal:** the main P0 flow works through the API.
**Covers:** US-{{core stories}}, API-{{core endpoints}}, FLOW-3.

**Checklist**
- [ ] Endpoints for the core feature per TRD Section 3.3 (create, read, list, update, delete as specified)
- [ ] Ownership and role checks on every endpoint
- [ ] Validation matches schema constraints and PRD rules
- [ ] Pagination, filtering, sorting per TRD 3.2
- [ ] Queries use the indexes planned in the schema (Q-x)
- [ ] Business rules from the PRD implemented
- [ ] Integration tests for each endpoint, including permission failures

**Prompt**

```
ROLE
You are a senior backend engineer implementing the core feature API for {{product name}}.

OBJECTIVE
Implement all endpoints for the core feature ({{feature name}}) so the main user flow (FLOW-3) works end to end through the API.

CONTEXT
Phases 1 to 3 are done: project, database, and auth work. This is Phase 4 of Doc 5 (Plan).
Implements: {{US-x}}, {{FR-x}}, {{API-x}}.

INPUT
Read: Doc 1 (PRD) stories {{US-x}} with acceptance criteria; Doc 2 (TRD) Sections 3.2 to 3.4; Doc 4 (Schema) tables {{TBL-x}} and queries {{Q-x}}; Doc 3 (App Flow and Design) FLOW-3.

OUTPUT
- Route, handler, service, and data-access code for each endpoint
- Validation for every request
- Integration tests per endpoint
- Updated API docs if the TRD requires them

CONSTRAINTS
- Match each endpoint contract exactly (path, method, body, response, error codes).
- Enforce ownership on the server for every record access.
- Use parameterized queries or the ORM only.
- No endpoints beyond those in the TRD.

DO / DON'T
DO: wrap multi-step writes in transactions, return the standard response shape, paginate list endpoints.
DON'T: return fields the client should not see, load related data in loops (N+1), skip validation.

PROCESS
1. List the endpoints and acceptance criteria being implemented.
2. Implement data access, then business logic, then handlers.
3. Write tests alongside each endpoint.
4. Check query plans for list endpoints against Q-x targets.
5. Run all tests.

QUALITY CRITERIA
- Every acceptance criterion in the listed stories passes.
- Users cannot read or change other users' data.
- List endpoints stay within the performance targets.

EXAMPLES
GET /api/v1/{{resource}}?page=1&limit=20 as user A returns only A's records, newest first, with pagination metadata.

EDGE CASES
- Empty list; page beyond the last page.
- Another user's record ID (expect 404 or 403 per TRD).
- Invalid or missing fields; oversized payloads.
- Concurrent updates to the same record.
- Referenced record deleted.

VALIDATION
Run the integration tests. Run each endpoint with valid input, invalid input, no auth, and another user's data. Show the results.
```

**Gate:** core flow works through the API; all related tests pass.

---

### PHASE 5: Supporting Features

**Goal:** all remaining P0 backend features are complete.
**Covers:** US-{{remaining P0 stories}}, API-{{remaining endpoints}}, FLOW-4, FLOW-5, file handling and integrations from TRD 3.5 and 3.6.

**Checklist**
- [ ] Remaining P0 endpoints implemented per TRD
- [ ] Settings and profile endpoints
- [ ] File upload/download handling (if in scope) with type and size checks
- [ ] Third-party integrations with timeout, retry, and failure handling (if in scope)
- [ ] Admin or management endpoints (if in scope)
- [ ] Background jobs (if in scope)
- [ ] Tests for every new endpoint

**Prompt**

```
ROLE
You are a senior backend engineer completing the remaining P0 features of {{product name}}.

OBJECTIVE
Implement every remaining P0 endpoint, integration, and job so the backend covers all P0 user stories.

CONTEXT
Phases 1 to 4 are done. This is Phase 5 of Doc 5 (Plan).
Remaining work: {{list of US-x and API-x}}.

INPUT
Read: Doc 1 (PRD) P0 stories not yet done; Doc 2 (TRD) Sections 3.3, 3.5, 3.6; Doc 4 (Schema) tables {{TBL-x}}; Doc 3 (App Flow and Design) FLOW-4 and FLOW-5.

OUTPUT
- Handlers, services, and data access for each remaining endpoint
- Integration clients with timeouts, retries, and error mapping
- Upload handling (if in scope)
- Tests per endpoint

CONSTRAINTS
- Follow the same patterns used in Phase 4.
- Integrations must fail safely: a failing external service must not crash the app or corrupt data.
- Uploads: validate type and size, rename files, store outside the web root.

DO / DON'T
DO: reuse existing middleware and helpers, log failures with context (no secrets).
DON'T: duplicate logic from earlier phases, add unrequested features.

PROCESS
1. List remaining stories and endpoints.
2. Implement in priority order (P0 first).
3. Test each as you go.
4. Run the full test suite to catch regressions.

QUALITY CRITERIA
- Every P0 story has working backend support.
- No regressions in Phases 3 and 4.
- External failures return clean errors.

EXAMPLES
External service times out -> endpoint returns 502/503 with code SERVICE_UNAVAILABLE and no partial data saved.

EDGE CASES
- Oversized or wrong-type upload.
- Duplicate webhook delivery.
- Job runs twice.
- Admin acting on a deleted user.

VALIDATION
Run the full test suite. Call each new endpoint with valid, invalid, and unauthorized requests. Show the results.
```

**Gate:** all P0 endpoints exist, pass tests, and match the TRD endpoint summary.

---

### PHASE 6: Frontend Integration

**Goal:** screens built and wired to the API; all P0 flows work in the browser on desktop and mobile.
**Covers:** Doc 3 (App Flow and Design) Parts A and B (SCR-x, FLOW-x, CMP-x).

**Checklist**
- [ ] Design tokens (colors, type, spacing) set up for dark and light themes
- [ ] Shared components built once (CMP-x)
- [ ] Sidebar navigation: desktop, tablet, mobile drawer
- [ ] Every screen in the inventory built with all states (loading, empty, error, success)
- [ ] Forms validated with messages from the copy table
- [ ] API client with standard error handling and session expiry behavior
- [ ] Each FLOW-x works end to end
- [ ] Accessibility checklist passes (Doc 3 (App Flow and Design) Part B, Section 10)
- [ ] Tested at widths 360, 390, 768, 1024, 1440

**Prompt**

```
ROLE
You are a senior frontend engineer building the UI for {{product name}} from a written design spec.

OBJECTIVE
Build all screens and flows from Doc 3 (App Flow and Design), wired to the working API, responsive across mobile and desktop, in dark mode by default with light mode supported.

CONTEXT
Backend phases are done and tested. This is Phase 6 of Doc 5 (Plan).
Implements: SCR-1 to SCR-{{n}}, FLOW-1 to FLOW-{{n}}, CMP-1 to CMP-{{n}}.

INPUT
Read: Doc 3 (App Flow and Design) in full; Doc 2 (TRD) Sections 3.2 to 3.4 (API contracts) and 2.4 (frontend stack); Doc 1 (PRD) Section 4.

OUTPUT
- Design tokens and theme setup
- Shared components
- All screens with all states
- API client module
- Tests for key flows

CONSTRAINTS
- Use the frontend stack in the TRD only.
- Follow the colors, type scale, spacing, and sidebar spec in the design doc; use tokens, never hard-coded colors.
- One component per pattern; reuse everywhere.
- No features or screens outside the inventory.

DO / DON'T
DO: build mobile first, handle every state, use the exact copy from the doc, keep focus and keyboard behavior correct.
DON'T: leave placeholder text, skip empty and error states, hide errors, add animations beyond the spec.

PROCESS
1. Set up tokens, theme switching, and the layout shell with the sidebar.
2. Build shared components.
3. Build screens in the priority order from the design doc, wiring each to the API.
4. Verify each FLOW-x manually and with tests.
5. Run accessibility and responsive checks.

QUALITY CRITERIA
- Each screen matches its spec on desktop and mobile.
- All states implemented.
- Contrast and keyboard checks pass in both themes.
- No horizontal page scroll at any tested width.

EXAMPLES
Dashboard with no data shows the empty-state message and one primary action; with the API down it shows the error state with a retry button.

EDGE CASES
- Session expires mid-task: input preserved, redirect to login, return to the same screen.
- Offline.
- Very long text and large lists.
- Double-clicking submit.
- Browser back and refresh.

VALIDATION
Run the app; walk through every flow at 360px and 1440px in dark and light themes; run lint, tests, and an accessibility checker. Report results.
```

**Gate:** every P0 flow works in the browser on mobile and desktop; accessibility checklist passes.

---

### PHASE 7: Security Hardening

**Goal:** all planned security controls verified.
**Covers:** SEC-5 to SEC-12, TRD Sections 4.2 to 4.4.

**Checklist**
- [ ] Injection protection verified (SEC-5)
- [ ] XSS protections and security headers (SEC-6)
- [ ] CSRF protection (SEC-7)
- [ ] Access control audit: every endpoint checked for auth and ownership (SEC-8)
- [ ] HTTPS enforced; secrets not logged; sensitive fields excluded from responses (SEC-9)
- [ ] File upload controls (SEC-10)
- [ ] Rate limits on sensitive endpoints (SEC-11)
- [ ] Dependency audit clean of high/critical issues (SEC-12)
- [ ] Secrets scan of repo and history
- [ ] CORS locked to known origins

**Prompt**

```
ROLE
You are an application security engineer reviewing and hardening {{product name}}.

OBJECTIVE
Verify and fix every control listed in TRD Section 4 so the app has no known high or critical weaknesses against the planned threat list.

CONTEXT
Features are complete. This is Phase 7 of Doc 5 (Plan).
Covers: SEC-1 to SEC-12.

INPUT
Read: Doc 2 (TRD) Section 4; Doc 4 (Schema) Section 8; the full codebase.

OUTPUT
- A findings table (ID, location, issue, severity, fix status)
- Fixes for every finding
- Security tests covering each SEC item
- Updated .env.example and README if configuration changed

CONSTRAINTS
- Fix issues with minimal, targeted changes.
- Do not weaken a control to make a test pass.
- Do not add security tools beyond the TRD unless needed; justify any in one line.

DO / DON'T
DO: check every route for authentication and ownership, review all raw queries, review all places user input is rendered.
DON'T: rely on client-side checks, log secrets or tokens, expose stack traces.

PROCESS
1. Walk through SEC-1 to SEC-12 and inspect the code for each.
2. List findings with severity.
3. Fix in order of severity.
4. Write a test for each fix.
5. Run dependency audit and secrets scan.

QUALITY CRITERIA
- Zero open high or critical findings.
- Every SEC item has a passing test or a documented verification.
- No secrets in the repo or its history.

EXAMPLES
Finding: GET /orders/:id returns another user's order -> severity high -> fix: add ownership check -> test: user B gets 404 for user A's order.

EDGE CASES
- Direct object reference with guessed IDs.
- Mixed-case or Unicode tricks in emails and usernames.
- Malformed JSON, huge bodies, deeply nested payloads.
- Expired but not revoked tokens.

VALIDATION
Run security tests, dependency audit, and secrets scan. Show the final findings table with all items closed or explained.
```

**Gate:** findings table has no open high/critical items; security tests pass.

---

### PHASE 8: Testing and Polish

**Goal:** the full test plan is in place and quality gates pass.
**Covers:** TRD Section 4.5 to 4.8 (TEST-x), PRD success criteria.

**Checklist**
- [ ] Every TEST-x case implemented
- [ ] Every Critical and High FAIL-x has a passing test (Section 6.2)
- [ ] Unit, integration, and end-to-end tests run in one command
- [ ] Coverage meets targets from the TRD
- [ ] Performance check on critical endpoints (NFR targets)
- [ ] Manual exploratory pass using the checklist
- [ ] Error messages and empty states reviewed against the copy table
- [ ] No console errors, no unused code, no leftover TODOs
- [ ] README and docs accurate

**Prompt**

```
ROLE
You are a senior QA-minded engineer closing out the build of {{product name}}.

OBJECTIVE
Make the test suite match the TRD test plan, meet coverage and performance targets, and clean up the codebase for release.

CONTEXT
Phases 1 to 7 are done. This is Phase 8 of Doc 5 (Plan).

INPUT
Read: Doc 2 (TRD) Sections 4.5 to 4.8; Doc 1 (PRD) acceptance criteria and Section 5 (success metrics, launch criteria); Doc 3 (App Flow and Design) Part B Section 10; Doc 5 (Plan) Section 6.2 (Failure Register).

OUTPUT
- Missing tests written for every TEST-x, every P0 acceptance criterion, and every Critical and High FAIL-x
- Performance check script or results
- Cleanup commits (dead code, TODOs, console logs)
- Updated README

CONSTRAINTS
- Tests must be deterministic and independent.
- Do not delete or loosen failing tests; fix the cause.
- Do not add features.

DO / DON'T
DO: add negative and edge-case tests, test permission boundaries, test error states in the UI.
DON'T: test implementation details, depend on test order, call real external services.

PROCESS
1. Map every P0 acceptance criterion to a test; list gaps.
2. Write the missing tests.
3. Run the full suite and coverage.
4. Run performance checks against NFR targets.
5. Clean up and re-run everything.

QUALITY CRITERIA
- All P0 acceptance criteria covered by passing tests.
- Coverage and performance targets met.
- Quality gates in TRD 4.8 all ticked.

EXAMPLES
US-3 criterion "user cannot delete another user's item" -> integration test: user B deletes user A's item -> expect 404/403 and the item still exists.

EDGE CASES
- Flaky tests (timing, shared state).
- Empty database vs populated database.
- Timezone and locale differences.

VALIDATION
Run the single test command, coverage report, and performance checks. Show results against each target.
```

**Gate:** all quality gates in TRD Section 4.8 pass; every Critical and High FAIL-x has a passing test.

---

### PHASE 9: Deployment

**Goal:** the product is live, monitored, and recoverable.
**Covers:** TRD Section 5 (DEP-1 to DEP-4), PRD launch criteria.

**Checklist**
- [ ] Production environment created (hosting, database, domain, SSL)
- [ ] Environment variables and secrets set in production
- [ ] CI pipeline runs lint, tests, build per TRD 5.4
- [ ] Production migrations run safely with a backup taken first
- [ ] Reference seed data loaded; admin account created securely
- [ ] Health check, uptime monitoring, error tracking, resource alerts
- [ ] Backups scheduled and one restore tested
- [ ] Rollback procedure tested on staging
- [ ] Smoke tests pass in production
- [ ] README and runbook complete

**Prompt**

```
ROLE
You are a senior DevOps-minded engineer deploying {{product name}} to production.

OBJECTIVE
Set up CI/CD, deploy to production, and add monitoring, backups, and a tested rollback so the product is live and recoverable.

CONTEXT
Phases 1 to 8 are done and all tests pass. This is Phase 9 of Doc 5 (Plan).

INPUT
Read: Doc 2 (TRD) Section 5 in full; Doc 4 (Schema) Sections 9, 10, and 12; Doc 1 (PRD) launch criteria.

OUTPUT
- CI/CD configuration
- Deployment configuration and environment variable list
- Production migration and seed procedure
- Monitoring and alert configuration
- Backup and restore procedure
- Runbook for common incidents

CONSTRAINTS
- Use only the hosting and tools named in the TRD.
- No secrets in the repository or logs.
- Every production change must be reversible.

DO / DON'T
DO: deploy to staging first, back up before migrating, run smoke tests after every deploy.
DON'T: run untested migrations in production, use default or hard-coded credentials, skip the rollback test.

PROCESS
1. Build the CI pipeline and confirm it blocks failing changes.
2. Deploy to staging; run migrations, seeds, and smoke tests.
3. Test rollback on staging.
4. Configure monitoring and backups; test a restore.
5. Deploy to production with the release checklist.
6. Run production smoke tests.

QUALITY CRITERIA
- Production reachable over HTTPS at the target URL.
- DEP-1 to DEP-4 monitoring active and alerting.
- Restore and rollback tested, not just written.

EXAMPLES
Smoke test list: /health returns 200; register and login work; core flow creates and reads a record; admin route rejects a normal user.

EDGE CASES
- Migration fails halfway.
- Bad release needs rollback.
- Missing production environment variable.
- Database connection limits under load.

VALIDATION
Show: pipeline run results, staging smoke tests, rollback test result, restore test result, production smoke tests, and the active alert list.
```

**Gate:** production smoke tests pass; monitoring alerts verified; rollback and restore tested.

---

## 4. Progress Tracker

| Phase | Status | Started | Finished | Notes / blockers |
|---|---|---|---|---|
| 1 Foundation | Not started | | | |
| 2 Database | Not started | | | |
| 3 Auth and access | Not started | | | |
| 4 Core feature API | Not started | | | |
| 5 Supporting features | Not started | | | |
| 6 Frontend integration | Not started | | | |
| 7 Security hardening | Not started | | | |
| 8 Testing and polish | Not started | | | |
| 9 Deployment | Not started | | | |

---

## 5. Risks and Contingencies

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Docs contradict each other | Medium | High | Stop, fix the docs, then continue |
| AI tool drifts from the spec | Medium | Medium | Small tasks, validate after each, commit often |
| Scope creep | High | Medium | Anything not in the PRD goes to a "later" list |
| Migration error in production | Low | High | Backup first, rehearse on staging, tested rollback |

---

## 6. Failure and Loophole Review

Find what can go wrong before it is built. Run after Docs 1 to 4 are filled and before Phase 1. Run again for each feature added later (Section 7).

### 6.1 Areas to Check

Walk every P0 flow, endpoint, and table through each area.

| Area | Ask |
|---|---|
| Input and logic | What if input is empty, huge, duplicated, malformed, or out of order? Wrong timezone or rounding? |
| Loopholes | Can a user skip a step, repeat a reward, change a price, or bypass a limit without breaking a written rule? |
| Access and abuse | Can someone see or change data that is not theirs? Can they spam, scrape, or guess IDs? |
| Timing and data | What if two people edit at once, a save fails halfway, or data is deleted while in use? |
| User mistakes | What if the user clicks the wrong button, double-clicks, loses a password, closes the tab, or deletes by accident? |
| Outside failures | What if the network, a third-party service, email, storage, or hosting is down? What if cost or quota spikes? |

### 6.2 Failure Register

| ID | Related IDs | What goes wrong | How it happens | Severity | Prevention | Test |
|---|---|---|---|---|---|---|
| FAIL-1 | | | | Critical / High / Medium / Low | | TEST-x |

### 6.3 Severity

| Level | Meaning |
|---|---|
| Critical | Money or data is lost, or private data is exposed |
| High | A P0 flow is blocked, or a business rule can be bypassed |
| Medium | Something fails, but the user has a workaround |
| Low | Cosmetic or minor annoyance |

### 6.4 Rules
- Every area has at least one finding or `N/A: <reason in one line>`.
- Every Critical and High item has a prevention and a TEST-x (added to TRD Section 4.6) before building starts.
- Write each prevention into the doc that owns it (endpoint, constraint, access policy, screen state). Do not leave it only in the register.
- If a prevention needs a new feature, ask the user first.
- This list does not prove that nothing else can fail. Add a row whenever a new bug is found.

### 6.5 Review Prompt

```
ROLE
You are a senior QA and security engineer trying to break {{product name}} before its users do.

OBJECTIVE
Find the bugs, loopholes, user mistakes, and outside failures that could hurt the product, and plan a prevention for each.

CONTEXT
The product blueprint is the filled BLUEPRINT.md (Docs 1 to 5).
Current state: {{nothing built yet / what already works}}.
Scope of this review: {{whole product / FEAT-x only}}.

INPUT
Read: Doc 1 (PRD) Section 3; Doc 2 (TRD) Sections 3 and 4; Doc 3 (App Flow and Design) Part A; Doc 4 (Schema) Sections 4, 5, and 8; Doc 5 (Plan) Section 6; the code in scope, if it exists.

OUTPUT
- Failure Register (Doc 5, Section 6.2) filled, most severe first
- Preventions written into the docs that own them
- One TEST-x in TRD Section 4.6 for each Critical and High item
- A short summary of Critical and High items for the user

CONSTRAINTS
- Do not change application code in this task.
- Every finding must cite at least one existing ID.
- Do not add features; ask the user if a prevention needs one.

DO / DON'T
DO: describe the exact steps that cause each failure; combine findings that share one cause.
DON'T: list generic risks that do not apply to this product; claim the product is bug-free.

PROCESS
1. List the P0 flows, endpoints, and tables in scope.
2. Walk each one through every area in Section 6.1.
3. Record findings and set severity using Section 6.3.
4. Write preventions and tests into the docs.
5. Report the summary and anything you could not check.

QUALITY CRITERIA
- Every area has a finding or a stated reason for N/A.
- Every Critical and High item has a prevention and a test.
- Someone else can reproduce each failure from its description.

EXAMPLES
FAIL-1 | US-3, API-5 | Discount applied twice | User double-clicks "Apply" and two requests run at once | High | Unique constraint on order and discount code | TEST-9

EDGE CASES
- Two low-severity problems that combine into a serious one.
- A prevention that breaks another flow.
- Docs that contradict each other: fix the earlier doc first.

VALIDATION
Show the register, the list of doc sections changed, and a count of Critical and High items with and without a test. The "without" count must be 0.
```

**Gate:** every area is covered; no Critical or High item lacks a prevention or a test.

---

## 7. Adding a Feature After v1

Use for any new feature once v1 is live. Do not restart the blueprint.

### 7.1 Steps

| Step | Action | Stop? |
|---|---|---|
| 1. Describe | User states the feature in one or two sentences. Ask only for what is missing, in one message. | Only if something is missing |
| 2. Impact check | List affected stories, endpoints, tables, and screens, plus existing behavior that could break. | **STOP. Wait for approval of scope and impact.** |
| 3. Update docs | Add the feature to Docs 1 to 4. Continue existing ID numbers; never reuse or renumber. Database changes are new migrations; never edit an applied one. | No |
| 4. Failure review | Run Section 6 on this feature only. | Only if a prevention needs a new feature |
| 5. Build | Work on a separate branch in small slices, with tests. | No |
| 6. Gate | Meet the gate below, then release using TRD Section 5.3. | **STOP. Wait for approval to release.** |

### 7.2 Feature Log

| ID | Feature | New or changed IDs | Status | Released |
|---|---|---|---|---|
| FEAT-1 | | | Proposed / Approved / Building / Live | |

### 7.3 Feature Prompt

```
ROLE
You are a senior full-stack engineer adding a feature to {{product name}}, which is already live.

OBJECTIVE
Add this feature without breaking existing behavior: {{feature in one or two sentences}}.

CONTEXT
The product blueprint is the filled BLUEPRINT.md (Docs 1 to 5). v1 is live with real users and data.
This task is {{FEAT-x}} in Doc 5 (Plan), Section 7.2.

INPUT
Read: Doc 5 (Plan) Sections 6 and 7; the parts of Docs 1 to 4 this feature touches; the related code and tests.

OUTPUT
- Impact check: affected IDs, files, and existing behavior at risk
- Updated Docs 1 to 4, Failure Register, and Feature Log
- Code, migrations (if needed), and tests

CONSTRAINTS
- Write no code and change no docs until the user approves the impact check.
- Follow the existing stack, patterns, and conventions.
- Continue existing ID numbers; never reuse or renumber.
- Never edit an applied migration; existing data must survive.

DO / DON'T
DO: reuse existing components and helpers, keep the change small, keep existing API contracts working.
DON'T: refactor unrelated code, add extras, loosen existing tests.

PROCESS
1. Restate the feature. Ask for anything missing in one message.
2. Post the impact check. STOP and wait for approval.
3. Update the docs and the Feature Log.
4. Run the failure review (Section 6) on this feature.
5. Build on a separate branch in small slices, with tests.
6. Run the validation and report. STOP and wait for approval to release.

QUALITY CRITERIA
- Every acceptance criterion for the feature passes.
- All existing tests still pass.
- Docs match the code.

EXAMPLES
Impact check: adds US-12, API-18, SCR-9; changes TBL-2 (new nullable column, MIG-7); at risk: the list screen that reads TBL-2.

EDGE CASES
- Records created before this feature have no value for its new fields.
- Users still have the old version open during release.
- The feature must be rolled back after users have saved data with it.
- The request conflicts with a PRD non-goal: ask the user.

VALIDATION
Run lint, the new tests, and the full existing suite. Run new migrations up, down, and up on a copy with existing records. Run smoke tests on staging. Show the results.
```

**Gate:** new and existing tests pass; migrations work up and down without losing existing data; no Critical or High FAIL-x lacks a passing test; staging smoke tests pass.

---

---

# APPENDIX

## Revision History

| Version | Date | Change |
|---|---|---|
| 0.1 | | Initial draft |

## ID Index

| Prefix | Meaning | Defined in |
|---|---|---|
| US | User story | Doc 1 |
| FR / NFR | Functional / non-functional requirement | Doc 1 |
| OBJ / M | Objective / success metric | Doc 1 |
| TR / ADR | Technical goal / architecture decision | Doc 2 |
| API | API endpoint | Doc 2 |
| SEC | Security control | Doc 2 |
| TEST | Test case | Doc 2 |
| DEP | Deployment and monitoring item | Doc 2 |
| FLOW / SCR / CMP | User flow / screen / component | Doc 3 |
| TBL / CON / IDX / ENUM / POL / MIG / Q | Table / constraint / index / enum / access policy / migration / critical query | Doc 4 |
| FAIL / FEAT | Possible failure or loophole / feature added after v1 | Doc 5 |
| A | Assumption, constraint, or open question | Global Header G.2 |

## Links

Designs, repositories, reference docs, and any external resources.
