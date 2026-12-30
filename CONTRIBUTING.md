# Contributing

To change the kit, you need Node.js 22.12 or newer, Python 3.10 or newer and Git. The kit's own tests need no packages.

What you contribute is published under the kit's [MIT licence](LICENSE).

## What belongs here

Everything that a QA automation engineer does: planning tests, writing every kind of test, test data, reviews, failed tests and CI. Leave out changes to the application itself.

There is one agent, and there is one skill for each kind of work. Before you add a skill, check whether the topic fits into one that exists.

## Where things are

| Folder | Contents |
|---|---|
| `.github/agents` | The agent |
| `.github/skills` | The 17 skills that people call with `/qa-`, and `qa-rules`, which all of them share |
| `.github/instructions` | Rules that apply by themselves when someone edits a test file |
| `.github/qa-kit` | The guides that people need for their daily work |
| `.agents` | Exact copies of the providers' skills, their versions and licences |
| `examples/draft-editor` | The practice application |
| `docs` | The rollout guide |
| `scripts`, `tests` | Tools and tests for this repository |

Teams can copy the whole folders `.agents` and `.github` into their own repositories. So put nothing there that belongs only to this one, such as a workflow. Guides in `.github` link only to files in these two folders, and `.github/qa-kit/LICENSE` is a copy of `LICENSE`.

## Change the agent or a skill

1. Look for the topic in the provider's skill first. If it is there, refer to it and don't write your own version.
2. Refer to a provider's file like this, so that a test can check that it exists: `` `playwright-cli` → `references/tracing.md` ``.
3. If the kit has to say something different from a source, add it to the table in [SOURCES](.github/qa-kit/SOURCES.md) with the reason.
4. Write for a tester who has never seen the kit: short sentences, common words, one term for one thing.
5. Run every command and code example that you add. For a test, also show that it fails when the application is wrong.
6. Try the change in a new chat with the prompt from the [prompt library](.github/qa-kit/PROMPTS.md).

A new skill also needs `references/example.md`, a row and a section in the prompt library, and its place in the README and in the agent's table. The tests tell you what is missing.

## Run the tests

```sh
node --test tests/kit.test.mjs
python3 -B tests/test_check_report.py
```

After a change to the practice application, run its own tests too, without a fault and with each `BUG`:

```sh
cd examples/draft-editor
npm ci
npx playwright install chromium
npx vitest run
npx playwright test
k6 run k6/scripts/saving-a-draft.js   # while "npm start" runs in another terminal
```

Its [README](examples/draft-editor/README.md#switch-on-a-fault) says which tests each fault must break.

## Update a provider's skill

```sh
node scripts/providers.mjs outdated                # what has a newer version?
node scripts/providers.mjs update playwright-cli   # copy it and note its version
git diff .agents
```

Read the whole change before you commit it, because Copilot will follow it:

- Does it ask Copilot to run, download or install something new? Look at `allowed-tools` in particular.
- Does it still contain the files that the kit refers to? The tests check this.
- Does one of the differences in [SOURCES](.github/qa-kit/SOURCES.md) no longer apply?
- Has the licence changed? If so, update `.agents/THIRD_PARTY_NOTICES.md`.

Then update the link in SOURCES and repeat the affected checks from the [rollout guide](docs/ROLLOUT.md#2-try-it-with-a-few-teams).

To add a skill, add its provider, repository, path and license to `.agents/providers.json` and run `node scripts/providers.mjs update <name>`. Then add its licence to the notices, a row to SOURCES and a row to `qa-rules`.

Never edit a copied skill. If it is wrong, tell its author, and add a rule to the kit in the meantime.

## Publish a change

1. Describe it in the [changelog](CHANGELOG.md). List files that you deleted under "Removed", because teams with a copy have to delete them too.
2. Run all tests and merge. That's all: people get the change with their next `git pull`.
