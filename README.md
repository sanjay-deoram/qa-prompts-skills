# QA Copilot Kit

This kit makes GitHub Copilot work like an experienced QA automation engineer. It brings testing into an application that never had any, plans tests from a ticket, writes and runs every kind of test, builds the pipeline, and finds out why tests fail.

It is made for C#, .NET, xUnit, Angular, Vitest and Playwright, and for people who have to make 1,900 credits last a month. You get one agent, 19 skills and a prompt to paste for each skill. There is nothing to install. Browse it here, or clone it and open it next to your project. It is free for everyone.

The testing advice comes from the makers of the tools. The kit includes exact copies of testing skills published by Microsoft, the Angular team, Testcontainers, Stryker, Grafana and others, and tells Copilot which chapter to follow for each task. See [all sources](.github/qa-kit/SOURCES.md).

## Where to start

| Your situation | Start with |
|---|---|
| The application has no tests, or almost none | [From no tests to a safety net in eight weeks](.github/qa-kit/ROADMAP.md) |
| You have a ticket to test | [Your first 15 minutes](.github/qa-kit/START.md) |
| You know what you want | [The prompt library](.github/qa-kit/PROMPTS.md) |
| You want to see how it looks when it's done | [The reference application](examples/drafts/README.md) in C# and Angular, with tests of every kind |

## What you can ask for

| | Skill | You get |
|---|---|---|
| **Start** | [`/qa-audit`](.github/qa-kit/PROMPTS.md#qa-audit) | What is tested today, what CI really runs and the biggest gaps |
| | [`/qa-strategy`](.github/qa-kit/PROMPTS.md#qa-strategy) | **A test strategy** with the risks, the folders and a list of small tasks |
| | [`/qa-bootstrap`](.github/qa-kit/PROMPTS.md#qa-bootstrap) | The first unit, integration, component and browser tests, set up by a script |
| **Decide** | [`/qa-plan`](.github/qa-kit/PROMPTS.md#qa-plan) | Test cases from a ticket, with **edge cases** and **errors**, most serious first. Each acceptance criterion gets one, for **acceptance testing**. |
| | [`/qa-regression`](.github/qa-kit/PROMPTS.md#qa-regression) | **Regression testing:** what a change could break and what to retest |
| | [`/qa-explore`](.github/qa-kit/PROMPTS.md#qa-explore) | **Exploratory testing:** the bugs on a page, and locators for your tests |
| **Write tests** | [`/qa-unit`](.github/qa-kit/PROMPTS.md#qa-unit) | **Unit tests** for a rule, a calculation or a class, with xUnit or Vitest. Also protects old code before a change. |
| | [`/qa-component`](.github/qa-kit/PROMPTS.md#qa-component) | **Component tests** for a form, a message or a route in Angular, React or Vue |
| | [`/qa-mock`](.github/qa-kit/PROMPTS.md#qa-mock) | **Tests with mocks** for error handling: refused, slow and lost answers |
| | [`/qa-api`](.github/qa-kit/PROMPTS.md#qa-api) | **Integration and API tests** with a real database, for permissions, validation and what is stored |
| | [`/qa-browser`](.github/qa-kit/PROMPTS.md#qa-browser) | **End-to-end and system tests** with Playwright, also for accessibility, visual changes, other browsers and phones |
| | [`/qa-smoke`](.github/qa-kit/PROMPTS.md#qa-smoke) | **Smoke tests** after every deployment, and a **sanity check** after a small fix |
| | [`/qa-load`](.github/qa-kit/PROMPTS.md#qa-load) | **Load tests** with k6: is it still fast when many people use it? |
| | [`/qa-tdd`](.github/qa-kit/PROMPTS.md#qa-tdd) | One failing test that shows a bug before it is fixed |
| | [`/qa-fixtures`](.github/qa-kit/PROMPTS.md#qa-fixtures) | Test data and accounts that don't clash |
| **Keep them reliable** | [`/qa-review`](.github/qa-kit/PROMPTS.md#qa-review) | The gaps and weak checks in your tests |
| | [`/qa-mutation`](.github/qa-kit/PROMPTS.md#qa-mutation) | **Mutation testing:** the faults that your tests wouldn't notice |
| | [`/qa-triage`](.github/qa-kit/PROMPTS.md#qa-triage) | The cause of a failed or **flaky test** |
| | [`/qa-ci`](.github/qa-kit/PROMPTS.md#qa-ci) | **Tests that run by themselves** in GitHub Actions or Azure Pipelines, and checks that aren't green by mistake |

Each skill links to a prompt that you can copy and to a full example.

## See what it does

Choose the agent [`qa-automation-engineer`](.github/agents/qa-automation-engineer.agent.md) and paste a ticket:

```text
/qa-plan Plan the tests for this ticket. Ask if something important is missing.

People can change the quantity of a draft.
1. Only whole numbers from 1 to 100 are allowed.
2. If someone else has saved in the meantime, the save is refused, and nobody's work may be lost.
3. Only editors can save. Readers can look.
```

You get a short list of test cases with the cheapest way to test each one. Four of them:

| Case ID | Priority | What could go wrong | Expected, and what must not happen | Test with |
|---|---|---|---|---|
| `DRAFT_API_02` | P0 | An old version overwrites a newer one | 409. The stored draft doesn't change. | `/qa-api` |
| `DRAFT_UI_01` | P0 | The page clears the field after a refused or failed save | The typed quantity stays, with a message | `/qa-mock` |
| `DRAFT_RULE_01` | P1 | The limit is off by one | 0 and 101 are refused, 1 and 100 are allowed | `/qa-unit` |
| `DRAFT_E2E_03` | P1 | The form can't be used without a mouse | Type and save with the keyboard alone. A reload shows the new quantity. | `/qa-browser` |

You also get the open questions for the product owner and a prompt for writing the first test. [See the whole example](.github/skills/qa-plan/references/example.md).

## The practices behind it

Every skill follows the same [rules](.github/skills/qa-rules/SKILL.md):

- **Start with the biggest risk:** lost data, access by the wrong person, a wrong result, a broken main journey.
- **Test at the cheapest level** that would catch the failure. The [test architecture](.github/skills/qa-strategy/references/architecture.md) shows the levels, the folders and the order.
- **Test errors and edge cases** as carefully as the normal case.
- **Take expected results from the requirement,** never from what the application does today.
- **Prove that a test can fail.** The tests in the examples come with the faults that they caught.
- **Keep tests independent.** Each one creates its own data.
- **Find the cause of a flaky test** instead of adding a retry.
- **Never test production,** and use a shared environment only if its owner allows it.
- **Don't pay for work that a script can do.** Scripts map the repository, set up the test projects and write the pipeline. Copilot does the thinking. [Make your credits last](.github/qa-kit/CREDITS.md) has the prices and eight habits.

## Use it

You need GitHub Copilot in VS Code, or Copilot CLI, and Node.js 22 or newer for the scripts.

1. **Clone the kit** into the folder where your projects are:

   ```sh
   git clone https://github.com/sanjay-deoram/qa-prompts-skills
   ```

2. **Open it next to your project.**
   - **VS Code:** open your own project first. Then choose **File > Add Folder to Workspace…** and select `qa-prompts-skills`.
   - **Copilot CLI:** start it in your project with `copilot --add-dir ../qa-prompts-skills`.
3. **Choose the agent** `qa-automation-engineer` and type `/qa` in the chat to see all skills.

Only want to try it? Open the folder `examples/draft-editor` as your project, and add `qa-prompts-skills` in the same way. This [practice application](examples/draft-editor/README.md) has faults that you can switch on, and exercises with known answers.

To get the newest version, run `git pull` in `qa-prompts-skills`.

You can also copy the kit into a repository. Then everyone who works there has it, in Visual Studio, JetBrains IDEs (preview) and Copilot on GitHub.com too. The [rollout guide](docs/ROLLOUT.md#3-share-it) shows how.

## Read next

| | |
|---|---|
| [Your first 15 minutes](.github/qa-kit/START.md) | From opening the kit to your first reviewed test, and what to do if something doesn't work |
| [Eight weeks](.github/qa-kit/ROADMAP.md) | From no tests to a safety net, week by week, with prompts and a credit budget |
| [Make your credits last](.github/qa-kit/CREDITS.md) | What a chat costs, which model to choose, and what you can do for free |
| [Prompt library](.github/qa-kit/PROMPTS.md) | Prompts for every skill, what you get back and a full example |
| [Reference application](examples/drafts/README.md) | C# with PostgreSQL, Angular and Playwright: unit, integration, component, end-to-end, smoke and mutation tests, a strategy and pipelines. Look here when you want to know where a file belongs. |
| [Practice application](examples/draft-editor/README.md) | A small app to try the skills on, with faults that you can switch on |
| [Sources](.github/qa-kit/SOURCES.md) | Which provider's skill leads for which task, and where the kit deviates and why |
| [Rollout guide](docs/ROLLOUT.md) | Pilot, sharing, credits, updates and settings for a company |
| [Contributing](CONTRIBUTING.md) | Change the agent or a skill, or update a provider's skill |

## Licence

Anyone can use, change and share this kit free of charge, also at work, under the [MIT licence](LICENSE). The provider skills are free too and keep their own licences, which are in the [third-party notices](.agents/THIRD_PARTY_NOTICES.md).
