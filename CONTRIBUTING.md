# Contributing

You need Node.js 22 or newer, Python 3.10 or newer and Git. There is nothing to install.

## Where things are

| Folder | Contents |
|---|---|
| `.github/agents` | The six roles |
| `.github/skills` | The 18 commands, and `qa-rules`, which all of them share |
| `.github/instructions` | Rules that apply by themselves when someone edits a test file |
| `.github/qa-kit` | Guides that are copied into repositories together with the kit |
| `.agents` | Exact copies of the providers' skills, their versions and licences |
| `examples/draft-editor` | The practice application |
| `scripts`, `install.mjs`, `tests` | Tools and tests for this repository |
| `plugin.json`, `.github/plugin` | The plugin and its marketplace |

## Change a role or command

1. Look for the topic in the provider's skill first. If it is there, refer to it and don't write your own version.
2. Refer to a provider's file like this, so that a test can check that it exists: `` `vitest` → `references/features-mocking.md` ``.
3. If the kit has to say something different from a source, add it to the table in [SOURCES](.github/qa-kit/SOURCES.md) with the reason.
4. Write for a tester who has never seen the kit: short sentences, common words, one term for one thing.
5. Run every command and code example that you add. For a test, also show that it fails when the application is wrong.
6. Try the change in a new chat with the prompt from the [prompt library](.github/qa-kit/PROMPTS.md).

A new command also needs `references/example.md`, a row and a section in the prompt library, and its place in the README and in the role that uses it. The tests tell you what is missing.

## Run the tests

```sh
node --test tests/*.test.mjs
python3 -B tests/test_check_report.py
```

After a change to the practice application, run its own tests too, without a fault and with each `BUG`:

```sh
cd examples/draft-editor
npm ci
npx playwright install chromium
npx playwright test
```

## Update a provider's skill

```sh
node scripts/providers.mjs outdated          # what has a newer version?
node scripts/providers.mjs update vitest     # copy it and note its version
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

## Publish a version

1. Describe the change in [CHANGELOG](CHANGELOG.md).
2. Set the same version in `plugin.json` and in `.github/plugin/marketplace.json`, so that people can see which one they have.
3. Run all tests, merge, and publish a tag such as `v1.1.0`. Everyone who hasn't pinned a tag gets each change on the default branch at the next update, even without a new version number.
