# Start a QA session

Open the repository root in VS Code with the Copilot harness. Choose **qa-planner**, check that only read and search are enabled, and type the following in a new chat.

```text
/qa-audit Map the actual projects, runner versions and required checks. Trace one high-impact user action to its durable effects. Cite files, missing evidence and the first test you would add. Read only. No commands.
```

1. Verify the inventory. Copy [the profile](templates/PROJECT.md) to `.github/qa-kit/PROJECT.md` in the **target repo**, then record reviewed facts, approved [provider references](SOURCES.md) and unknowns. Keep credentials and customer data out.
2. Select a role and a [copy-ready prompt](PROMPTS.md). Supply the requirement, paths and scope. For an existing bug start with one failing test using `/qa-tdd`. For a new requirement use `/qa-plan`. For a failed run use `/qa-triage`.
3. Follow [the worked example](examples/SCENARIO.md) for the relevant layer. Verify discovery and record [evidence](templates/EVIDENCE.md). Keep unexecuted work explicit. Ask a reviewer to identify a defect that could still pass.
4. Check [operating rules](RULES.md) and [pilot exercises](PILOT.md) before wider use. Adapt [test-only CI](ci/README.md) separately.

If a command is missing, use **Chat: Open Customizations** to check the active harness, enabled skills, workspace root, naming collisions and organization policy. Reopen a fresh chat. If the session permits it, attach the linked skill and rules to the matching role with the same request. Do not bypass policy or grant extra tools to restore discovery.
