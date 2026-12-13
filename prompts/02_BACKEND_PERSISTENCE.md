# PROMPT 02 — Durable backend, request workflow and server-side RBAC (checkpoint 2)

Read project context and last handoff first. Inspect existing API schemas and run relevant existing tests. Edit real files, maintain compatibility with phase 01.

### DB schema and migration
Implement SQLite tables using migrations with foreign keys/indices and timestamps. Minimum:
- users(id,email,displayName,passwordHash/seed-safe auth,role,createdAt)
- sessions (or real signed cookie/session storage), role `requester | stakeholder | pm | engineer | admin`
- requests(id,title,description,kind,classificationReason,confidence,status,requesterId,createdAt,updatedAt,version)
- messages(id,requestId,actorId,role,content,createdAt)
- agent_runs(id,requestId,model,status,startedAt,finishedAt,calls,latencyMs,error)
- tool_runs(id,runId,toolName,argumentsJson,status,observationJson,sourceTrust,createdAt)
- evidence(id,requestId,type,source,sourceVersion,summary,payloadRef,createdAt)
- decisions(id,requestId,previousClass,newClass,reason,evidenceIds,at)
- prd_versions(id,requestId,version,bodyJson,status,authorId,approvedBy,approvedAt,createdAt)
- conflicts(id,requestId,prdVersion,field,claimA,claimB,actorA,actorB,status,resolvedBy,resolution,createdAt)
- tickets(id,requestId,prdVersion,description,status,assigneeId,blocker,dueAt,createdAt,updatedAt)
- followups(id,requestId,requestedFrom,question,status,dueAt,createdAt)
- knowledge(id,type,title,text,source,trust,lastVerifiedAt,version)
- audit_events(id,requestId,actorType,actorId,eventType,detailsJson,createdAt)
- feedback(id,requestId,actorId,subject,correction,createdAt)
Adjust exact schema for efficient delivery, but don't omit core semantics, invent status, or couple state to an in-memory array.

### Seeded demo entities
Create explicitly labeled synthetic users/roles, 5 scenario seeds and a small realistic collection ledger dataset with date/branch/amount, 7 PM sample policy docs, sample logs and previous resolved issues. Never label sample policy "law" or claim sample ledgers are live. Seed must be deterministic and repeatable without destroying real user data; use an explicit demo reset command for destructive fixture reset.

### API endpoints
Implement REAL validated APIs from `docs/API_CONTRACT.md` focusing on auth, request creation/list/details, message history/post (AI hook not yet needed), audit and status. Expose appropriate CRUD for evidence/tickets/knowledge only as needed for following phases. Align response envelope `{data}` and errors `{error:{code,message,requestId}}`. Use Zod validation for all write handlers; protect paths against cross-user access. Pagination on lists. Prefer stable readable routes over wide mock stubs.

### Auth & authorization
Use a working seed-demo login with hashed passwords and server-verified session, HttpOnly cookie where feasible. A client-controlled dropdown/header is not authority; demo role switch MUST acquire proper server session for the chosen pre-seeded demo user. Enforce rules: requester can create and see their requests; assigned engineer can investigate; PM/stakeholder approves relevant versions; only admin can reset fixtures; anonymous cannot read private data. Never copy secrets to logs.

### Automated tests
- Create request, add messages, read back after DB reinitialization / API restart.
- Only permitted user sees request/evidence; cross-user and unauthenticated access denied.
- Requester blocked from PM approval and engineer-only tools.
- Invalid input returns 400/422 with code; unknown request 404; duplicate session/seed stable.
- Audit log written on key mutations.

### Gate & handoff
Run `npm run typecheck`, `npm run test`, `npm run build`, and actual HTTP integration tests. Confirm no in-memory-only state. Update `TASKS.md`, `HANDOFF.md`, decision log and API contract. Stop and identify next prompt `03_GEMINI_AGENT.md`. If DB driver fails on host, investigate and choose a working replacement; don't hide runtime errors.
