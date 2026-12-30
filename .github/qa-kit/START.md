# Your first 15 minutes

You need GitHub Copilot in your editor and a repository with some tests. The steps use VS Code. Other editors have the same roles and commands, but the menus differ.

## 1. Check that Copilot sees the kit

Open your repository and a new Copilot chat. Type `/qa`. You should see 18 commands. Then open the agent menu at the bottom of the chat. You should see six roles that start with `qa-`.

If you installed the kit as a plugin in Copilot CLI, the role names start with `qa-copilot-kit:`.

## 2. Find out what is tested today

Choose the role **qa-planner** and paste this prompt with your own journey:

```text
/qa-audit Map the tests in this repository. The journey that matters most is placing an order.
```

Compare a few lines of the answer with the repository. The answer ends with a page of project facts: test commands, versions and the addresses that tests may use. Correct it, save it as `.github/instructions/qa-project.instructions.md` and commit it. From then on Copilot knows these facts in every chat, for everyone on the team.

## 3. Plan the tests for a real ticket

Stay in **qa-planner**. Paste the text of the ticket after the command, without customer data:

```text
/qa-plan [text of the ticket]
```

Check the expected results. They must come from the ticket and not from what the code does today.

## 4. Write the first test

The plan ends with a role and a prompt. Switch to that role and paste the prompt. Copilot asks before it runs a command, unless your settings or a skill already allow it. Microsoft's skills allow Playwright's own commands.

## 5. Ask for a second opinion

Open a new chat, so that the reviewer doesn't know the author's arguments. Choose **qa-reviewer** and paste:

```text
/qa-review Would [new test file] notice if this requirement is broken? [requirement]
```

That's the whole cycle: audit, plan, write, review. The [prompt library](PROMPTS.md) has a prompt for every other task.

## How to judge an answer

- **Expected results** come from a requirement that you know.
- **"Passed" comes with numbers** from a real run, such as `4 passed`. A run with 0 tests proves nothing.
- **Each new test names the defect it catches.** Best of all, Copilot has shown it failing.
- **It says what wasn't run or checked.** If that part is missing, ask for it.

## If something doesn't work

| Problem | Try this |
|---|---|
| `/qa` shows no commands | Open the folder that contains `.github`, not a folder inside it. Start a new chat. Run **Chat: Open Customizations** and look under **Skills**. Your organization can also switch skills and plugins off. |
| The roles are missing | Look in **Chat: Open Customizations** under **Agents**. |
| Copilot can't edit or run anything | The roles qa-planner and qa-reviewer only read. Switch to the role named in the plan. |
| It uses the wrong command or test runner | Correct the project facts from step 2. |
| It ignores the provider's advice | Name the skill in your prompt, for example "Load `playwright-cli` first". |
| `playwright-cli` isn't found | Projects with Playwright 1.59 or newer have it built in: `npx playwright cli`. Otherwise ask your team before you install it with `npm install -g @playwright/cli@latest`. |
| It refuses to use a shared test environment | Only addresses under "Allowed test targets" in the project facts are allowed. Ask the owner of the environment before you add one. |

## Update or remove the kit

With the plugin, use **Chat: Update Plugins** in VS Code or `copilot plugin update qa-copilot-kit@qa-marketplace`.

With a copy in the repository, get the newest version of the kit and run its installer again:

```sh
node install.mjs path/to/your-repository --apply
```

It never overwrites a file that your team has changed. It lists such files and stops. To keep your own version of a file or folder, add `--keep` and its path. To take the kit out again, add `--remove`.
