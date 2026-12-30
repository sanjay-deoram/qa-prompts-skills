# QA Copilot Kit

Roles and commands that make GitHub Copilot plan, write, run and review tests for **Angular, .NET and Playwright**.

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

## Install

If your company has its own copy of this repository, use that address instead of `sanjay-deoram/qa-prompts-skills`.

**In VS Code, for all your projects.** Press F1, run **Chat: Install Plugin from Source** and enter `https://github.com/sanjay-deoram/qa-prompts-skills`.

**In Copilot CLI, for all your projects:**

```sh
copilot plugin marketplace add sanjay-deoram/qa-prompts-skills
copilot plugin install qa-copilot-kit@qa-marketplace
```

**In one repository, for everyone who works in it.** You need Node.js 22 or newer. The first command only shows what would be added:

```sh
git clone https://github.com/sanjay-deoram/qa-prompts-skills
node qa-prompts-skills/install.mjs path/to/your-repository
node qa-prompts-skills/install.mjs path/to/your-repository --apply
```

Which one to choose:

| | Plugin | Copy in the repository |
|---|---|---|
| Works in | VS Code, Copilot CLI and the GitHub Copilot app | The same, plus Visual Studio, JetBrains IDEs (preview) and Copilot on GitHub.com |
| Who gets it | You, in every project | Everyone who works in that repository |
| Rules that apply by themselves when someone edits a test file | Not in Copilot CLI | Yes |
| Update | `copilot plugin update qa-copilot-kit@qa-marketplace`, or **Chat: Update Plugins** in VS Code | Run the installer again |

Introducing the kit to a whole company? Read the [rollout guide](docs/ROLLOUT.md).

## Choose a role

A role decides what Copilot may do. A command gives it the steps for one task. Choose the role first, then type the command.

| Role | It can | Commands |
|---|---|---|
| `qa-planner` | read | `/qa-audit`, `/qa-plan`, `/qa-contract`, `/qa-fixtures`, `/qa-regression`, `/qa-environment` |
| `qa-angular` | read, edit, run | `/qa-vitest`, `/qa-angular`, `/qa-http` |
| `qa-dotnet` | read, edit, run | `/qa-xunit`, `/qa-api` |
| `qa-browser` | read, edit, run | `/qa-explore`, `/qa-browser` |
| `qa-reviewer` | read | `/qa-review`, `/qa-triage` |
| `qa-ci` | read, edit | `/qa-ci` |

`/qa-bootstrap`, `/qa-tdd` and `/qa-triage` also work with the three roles that can run tests.

## Read next

| | |
|---|---|
| [Your first 15 minutes](.github/qa-kit/START.md) | From installing to your first reviewed test, and what to do if something doesn't work |
| [Prompt library](.github/qa-kit/PROMPTS.md) | A prompt for every command, what you get back and a full example |
| [Practice application](examples/draft-editor/README.md) | A small app with faults that you can switch on, and exercises with known answers |
| [Sources](.github/qa-kit/SOURCES.md) | Which provider's skill leads for which task, and where the kit deviates and why |
| [Rollout guide](docs/ROLLOUT.md) | Pilot, distribution, updates and settings for a company |
| [Contributing](CONTRIBUTING.md) | Change a role or skill, or update a provider's skill |

The provider skills keep their own licences. They are listed in [third-party notices](.agents/THIRD_PARTY_NOTICES.md).
