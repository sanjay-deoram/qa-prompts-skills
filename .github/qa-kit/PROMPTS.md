# Choose a role and copy a prompt

Select the agent in VS Code Copilot, check its tools, then send one slash command. The command loads a skill into the current chat. It does not select a role or grant permissions. A **plan** requests read-only guidance. **Implement** authorizes only the specified test assets. State separately whether an isolated run is approved.

Attach the reviewed requirement, relevant source or diff, target project and any approved [provider reference](SOURCES.md). Replace the fictional draft examples with local facts. In a new chat include decisions from the previous step. Use sanitized evidence only.

| Select this role | Start with | Requested tools |
|---|---|---|
| [qa-planner](../agents/qa-planner.agent.md) | Audit a repo, plan a requirement, compare contracts, design fixtures, assess a change or check readiness | Read, search |
| [qa-angular](../agents/qa-angular.agent.md) | Pure TypeScript, Angular views and HTTP consumers | Read, search, edit, execute |
| [qa-dotnet](../agents/qa-dotnet.agent.md) | C# rules, API and database integration | Read, search, edit, execute |
| [qa-browser](../agents/qa-browser.agent.md) | Microsoft CLI exploration or Playwright Test automation | Read, search, edit, execute |
| [qa-reviewer](../agents/qa-reviewer.agent.md) | Independent review or failure investigation | Read, search |
| [qa-ci](../agents/qa-ci.agent.md) | GitHub Actions design or inert templates | Read, search, edit |

## Understand the change with qa-planner

### [qa-audit](../skills/qa-audit/SKILL.md) · qa-planner

```text
/qa-audit Trace saving a draft from the Angular route to storage. List each project, actual builder, runner, approved provider references and CI selection. Give paths, missing evidence and the smallest first three test changes. No commands.
```

### [qa-plan](../skills/qa-plan/SKILL.md) · qa-planner

```text
/qa-plan Two editors open v7. A saves 11, B submits 12 against v7. R2 requires a 409, 11 at v8, one accepted event and B's input retained. Map each risk to a public assertion, test ID, layer and owner. Separate a simultaneous race.
```

### [qa-contract](../skills/qa-contract/SKILL.md) · qa-planner

```text
/qa-contract Compare the Angular save client, approved API contract, C# response and mock. Check the version type, 409 status, version_conflict code and nullability. Show one mismatched example and the consumer and provider checks that would expose it.
```

### [qa-fixtures](../skills/qa-fixtures/SKILL.md) · qa-planner

```text
/qa-fixtures Design two independent editor accounts and draft factories. Show how two parallel runs, one worker restart and partial setup failure affect ownership, cleanup and leak detection.
```

### [qa-regression](../skills/qa-regression/SKILL.md) · qa-planner

```text
/qa-regression Review the attached base-to-head diff changing the shared version serializer. Map indirect consumers, deleted checks and required regression IDs. Separate predicted detection from supplied run evidence.
```

### [qa-environment](../skills/qa-environment/SKILL.md) · qa-planner

```text
/qa-environment Review the sanitized readiness record. The UI revision matches but the API revision is unknown. Identify blocked work, the missing proof, who can supply it and what can continue locally. Do not contact the host.
```

## Start one test with the layer owner

### [qa-bootstrap](../skills/qa-bootstrap/SKILL.md) · qa-angular, qa-dotnet or qa-browser

Choose the role matching the first argument. Use a separate request for each target.

```text
/qa-bootstrap angular portal — plan one test with the existing builder. Identify missing wiring, dependencies, discovery, verification and rollback. Preserve the current runner.
```

```text
/qa-bootstrap dotnet — inspect solution filters, central versions, SDK and platform. Plan one xUnit project and a real boundary test. Show solution and CI changes. Do not install packages.
```

```text
/qa-bootstrap browser — plan a local Playwright Test project and a read-only navigation smoke spec with the locked runner. Identify setup hooks, target containment and browser prerequisites. Do not initialize agents.
```

### [qa-tdd](../skills/qa-tdd/SKILL.md) · qa-angular, qa-dotnet or qa-browser

```text
/qa-tdd Write one Vitest regression test for the public quantity rule. Exactly 100 is valid under R1. Use the approved local test target. Stop at the first meaningful failure and hand it to the developer.
```

After the developer provides a fix, use the same role and attach the original test, revision and first result.

```text
/qa-tdd Verify the supplied fix with the unchanged boundary test in the approved isolated target. Compare both revisions and inputs. If green, run related cases and identify what is still unproven.
```

## Frontend with qa-angular

### [qa-vitest](../skills/qa-vitest/SKILL.md) · qa-angular

```text
/qa-vitest Implement tests for isValidQuantity. Only integers 1–100 are accepted. Prove both endpoints, both neighbours and a fraction. Use the current target and identify the cases that actually ran.
```

### [qa-angular](../skills/qa-angular/SKILL.md) · qa-angular

```text
/qa-angular Implement a TestBed case for DraftEditor. Invalid quantity shows feedback on blur. Correcting it to 1 enables Save. Use the real form, template and existing runner. State which browser behaviours remain unverified.
```

### [qa-http](../skills/qa-http/SKILL.md) · qa-angular

```text
/qa-http Implement tests for DraftEditor and its real client. Hold PUT open, try a second click, then return 409. Assert the wire payload, preserved input and no second write. Include a successful 200 control.
```

## Backend with qa-dotnet

### [qa-xunit](../skills/qa-xunit/SKILL.md) · qa-dotnet

```text
/qa-xunit Implement a Theory for the inclusive quantity rule and a Fact proving a rejected draft cannot publish a saved event. Include an accepted control. Identify the installed xUnit major and matching runner command.
```

### [qa-api](../skills/qa-api/SKILL.md) · qa-dotnet

```text
/qa-api Plan a two-editor stale PUT with WebApplicationFactory and an isolated instance of the existing DB provider. Verify the first commit, 409, surviving value and one accepted event. Identify host startup risks before any execution.
```

## Browser work with qa-browser

### [qa-explore](../skills/qa-explore/SKILL.md) · qa-browser

Attach the approved loopback path, containment record and permitted actions. If unavailable, request a plan.

```text
/qa-explore Inspect the approved isolated draft fixture with playwright-cli. Identify Quantity and Save by role and name. Do not submit. Report observations and close your session.
```

### [qa-browser](../skills/qa-browser/SKILL.md) · qa-browser

```text
/qa-browser local-mocked — implement the documented keyboard flow after a 409. Prove the PUT payload, retained input and focus on Review conflict. Use the approved local build with no live API.
```

```text
/qa-browser real-qa — draft an offline Playwright Test spec for two independent editors. B must retain the unsaved value and see a conflict. Verify the surviving state independently. Identify missing fixtures. Do not contact QA.
```

## CI and independent review

### [qa-ci](../skills/qa-ci/SKILL.md) · qa-ci

```text
/qa-ci Draft inert PR and protected regression templates. Map each project to a command verified by supplied evidence or mark it pending. Show how missing reports, empty suites, retries, stale builds and failed cleanup block success. Do not activate workflows.
```

### [qa-review](../skills/qa-review/SKILL.md) · qa-reviewer

```text
/qa-review Review the attached conflict test and CI diff against R2. Could a server that returns 409 but still writes pass? Identify the assertion that would catch it. Rank findings by impact and separate static predictions from demonstrated results.
```

### [qa-triage](../skills/qa-triage/SKILL.md) · qa-reviewer

```text
/qa-triage The conflict check timed out first and passed on retry. Compare worker ownership, builds and request timing using the sanitized evidence. Rank hypotheses and give one safe local experiment. Do not edit, rerun or skip tests.
```

## Pass work between roles

Use this short record in a new chat. Attach [detailed evidence](templates/EVIDENCE.md) when a decision depends on execution.

```text
Requirement [ID and source revision]
Behaviour [boundary, actor, expected and forbidden effects]
Context [project, files, versions and approved provider guidance]
Evidence [case ID, test revision, first outcome and reference]
Handoff [open questions, blocked actions and next role]
```

Follow [the worked change](examples/SCENARIO.md) for a complete sequence.
