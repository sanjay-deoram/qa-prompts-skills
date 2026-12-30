# Repository QA profile

Copy to `.github/qa-kit/PROJECT.md` inside the target repo after independent review. Retain unknown values explicitly. Do not copy an environment profile to another repo.

- Scope, responsible QA lead, business owner, reviewers, review date and revision
- Requirements, domain hazards, severity scheme, mandatory cases, change approval process
- Angular roots and libraries, versions, builder, package manager, lockfiles, runner, DOM and browser assumptions
- .NET solution, filters, target frameworks, SDK, test project paths, xUnit major, adapter, VSTest or MTP
- Contract sources, authentication model, API entry point, DB provider and version, migrations, background jobs, outbound effects
- Local containment, approved fakes, DB provisioning, data namespace and cleanup
- CI platform, protected paths, permitted runners and actions, branch requirements
- Shared QA approval reference, environment identity source, build ID source, synthetic tenant owner, allowed operations, lease, cleanup contact
- Evidence location, retention, redaction, exception process and escalation

| Lane and project | Working directory | Verified discovery and execution commands | Report path and format | Required IDs and minimum | Last verified |
|---|---|---|---|---|---|
| Angular | unknown | unknown | unknown | unknown | unknown |
| xUnit unit | unknown | unknown | unknown | unknown | unknown |
| xUnit integration | unknown | unknown | unknown | unknown | unknown |
| Local browser | unknown | unknown | unknown | unknown | unknown |
| Protected QA | unknown | unknown | unknown | unknown | unknown |

Use approved configuration references only. No URLs with tokens, credentials or private records.

## Approved guidance available to the team

Record a reviewed path accessible in the session or an approved attachment. Include the installed package version independently of the source revision. Leave missing entries unknown. See [source selection](../SOURCES.md).

| Task | Provider or community skill | Reviewed revision and path | Tool version and local evidence | Owner and review date | Exceptions |
|---|---|---|---|---|---|
| Browser exploration | Microsoft playwright-cli | unknown | unknown | unknown | unknown |
