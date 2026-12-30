# QA Copilot Kit

Roles and commands that make GitHub Copilot plan, write, run and review tests for **Angular, .NET and Playwright**. There is nothing to install. Browse it on GitHub, or clone it and open it next to your project.

The testing advice comes from the people who make the tools. The kit includes exact copies of the skills published by Microsoft, the Angular team and other experts, and tells Copilot which one to follow for each task. It adds what a QA team needs around them: clear roles, limits on what may be changed or run, and a standard for what counts as proof. See [all sources](.github/qa-kit/SOURCES.md).

## See what it does

Choose the role `qa-planner` and paste a ticket:

```text
/qa-plan Plan the tests for this ticket. Ask if something important is missing.

People can change the quantity of a draft.
1. Only whole numbers from 1 to 100 are allowed.
2. If someone else has saved in the meantime, the save is refused, and nobody's work may be lost.
3. Only editors can save. Readers can look.
```

You get a short list of test cases, most serious first, with the cheapest level for each. Three of them:

| Case ID | Priority | What could go wrong | Expected, and what must not happen | Level |
|---|---|---|---|---|
| `DRAFT_API_02` | P0 | An old version overwrites a newer one | 409. The stored draft doesn't change. | `/qa-api` |
| `DRAFT_UI_01` | P0 | The page clears the field after a 409 | The typed quantity stays, with a message | `/qa-http` |
| `DRAFT_RULE_01` | P1 | The limit is off by one | 0 and 101 are refused, 1 and 100 are allowed | `/qa-xunit` |

You also get the open questions for the product owner and a prompt for writing the first test. [See the whole example](.github/skills/qa-plan/references/example.md).

## Use it

You need GitHub Copilot in VS Code, or Copilot CLI.

1. **Clone the kit** into the folder where your projects are:

   ```sh
   git clone https://github.com/sanjay-deoram/qa-prompts-skills
   ```

2. **Open it next to your project.**
   - **VS Code:** open your own project first. Then choose **File > Add Folder to Workspace…** and select `qa-prompts-skills`.
   - **Copilot CLI:** start it in your project with `copilot --add-dir ../qa-prompts-skills`.
3. **Choose a role** and type `/qa` in the chat to see all commands.

Only want to try it? Open `qa-prompts-skills` alone. That's enough to plan tests from a ticket and to do the exercises with the [practice application](examples/draft-editor/README.md).

To get the newest version, run `git pull` in `qa-prompts-skills`.

You can also copy the kit into a repository. Then everyone who works there has it, in Visual Studio, JetBrains IDEs (preview) and Copilot on GitHub.com too. The [rollout guide](docs/ROLLOUT.md#3-share-it) shows how.

## Choose a role

A role decides what Copilot may do. A command gives it the steps for one task. Choose the role first, then type the command. Each command links to a prompt that you can copy and to a full example.

| Role | It can | Commands |
|---|---|---|
| [`qa-planner`](.github/agents/qa-planner.agent.md) | read | [`/qa-audit`](.github/qa-kit/PROMPTS.md#qa-audit), [`/qa-plan`](.github/qa-kit/PROMPTS.md#qa-plan), [`/qa-contract`](.github/qa-kit/PROMPTS.md#qa-contract), [`/qa-fixtures`](.github/qa-kit/PROMPTS.md#qa-fixtures), [`/qa-regression`](.github/qa-kit/PROMPTS.md#qa-regression), [`/qa-environment`](.github/qa-kit/PROMPTS.md#qa-environment) |
| [`qa-angular`](.github/agents/qa-angular.agent.md) | read, edit, run | [`/qa-vitest`](.github/qa-kit/PROMPTS.md#qa-vitest), [`/qa-angular`](.github/qa-kit/PROMPTS.md#qa-angular), [`/qa-http`](.github/qa-kit/PROMPTS.md#qa-http) |
| [`qa-dotnet`](.github/agents/qa-dotnet.agent.md) | read, edit, run | [`/qa-xunit`](.github/qa-kit/PROMPTS.md#qa-xunit), [`/qa-api`](.github/qa-kit/PROMPTS.md#qa-api) |
| [`qa-browser`](.github/agents/qa-browser.agent.md) | read, edit, run | [`/qa-explore`](.github/qa-kit/PROMPTS.md#qa-explore), [`/qa-browser`](.github/qa-kit/PROMPTS.md#qa-browser) |
| [`qa-reviewer`](.github/agents/qa-reviewer.agent.md) | read | [`/qa-review`](.github/qa-kit/PROMPTS.md#qa-review), [`/qa-triage`](.github/qa-kit/PROMPTS.md#qa-triage) |
| [`qa-ci`](.github/agents/qa-ci.agent.md) | read, edit | [`/qa-ci`](.github/qa-kit/PROMPTS.md#qa-ci) |

[`/qa-bootstrap`](.github/qa-kit/PROMPTS.md#qa-bootstrap), [`/qa-tdd`](.github/qa-kit/PROMPTS.md#qa-tdd) and [`/qa-triage`](.github/qa-kit/PROMPTS.md#qa-triage) also work with the three roles that can run tests.

## Read next

| | |
|---|---|
| [Your first 15 minutes](.github/qa-kit/START.md) | From opening the kit to your first reviewed test, and what to do if something doesn't work |
| [Prompt library](.github/qa-kit/PROMPTS.md) | A prompt for every command, what you get back and a full example |
| [Practice application](examples/draft-editor/README.md) | A small app with faults that you can switch on, and exercises with known answers |
| [Sources](.github/qa-kit/SOURCES.md) | Which provider's skill leads for which task, and where the kit deviates and why |
| [Rollout guide](docs/ROLLOUT.md) | Pilot, sharing, updates and settings for a company |
| [Contributing](CONTRIBUTING.md) | Change a role or skill, or update a provider's skill |

The provider skills keep their own licences. They are listed in [third-party notices](.agents/THIRD_PARTY_NOTICES.md).
