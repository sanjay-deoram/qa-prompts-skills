# Make your credits last

With Copilot Business, each person brings 1,900 AI credits a month into the company's pool. One credit is one US cent of work by a language model. On the first of the month the count starts again, and what is left over is lost. Your company decides whether you also have a limit of your own.

1,900 credits are about 90 for each working day. This page shows what you get for them.

1. [What costs credits](#what-costs-credits)
2. [What a chat costs](#what-a-chat-costs)
3. [Choose the model](#choose-the-model)
4. [Eight habits](#eight-habits)
5. [What you can do for free](#what-you-can-do-for-free)
6. [See what you use](#see-what-you-use)

## What costs credits

Suggestions while you type are free, and so is everything that you run yourself in a terminal. Chats, Copilot CLI, the agent on GitHub.com and code reviews by Copilot cost credits.

For one task, Copilot takes many steps: it searches, reads a file, writes a test, runs it. With each step it sends the whole chat to the model again. Text that was sent before is much cheaper, but not free. So three things decide what a chat costs:

- **the model,**
- **how much is in the chat,** including every file and every output that Copilot has read,
- **how many steps it takes.**

## What a chat costs

In credits, calculated with GitHub's prices of 23 December 2026:

| Model | Small: one unit test | Medium: a few integration tests, or one browser test | Large: a long search with many attempts | Medium chats for 1,900 credits |
|---|---|---|---|---|
| Claude Haiku 5.5, GPT-6 Luna | 1 | 2 | 6 | 1,000 |
| MAI Code 2 | 2 | 7 | 21 | 260 |
| GPT-6.1 Terra | 5 | 16 | 44 | 120 |
| Claude Sonnet 5.6, GPT-6.2 Sol | 10 | 32 | 88 | 59 |
| Claude Opus 5.6 | 21 | 63 | 175 | 29 |
| GPT-6.3 Astra | 42 | 127 | 350 | 14 |

This is an estimate, not a measurement. It assumes 10, 25 and 60 steps, and chats that grow to 20,000, 50,000 and 100,000 tokens. A token is a piece of a word. [Check your own chats](#see-what-you-use) after the first week.

## Choose the model

| Work | Model |
|---|---|
| Almost everything | **Copilot Fusion** with "Standard", or **Auto** if your menu shows that instead. GitHub recommends it as the default, because it chooses a model for each task. |
| A decision that is expensive if it's wrong: `/qa-strategy`, `/qa-plan` for a difficult ticket, `/qa-triage` for a failure that nobody understands | A strong model such as Claude Opus 5.6. These chats are few, and they save many others. |
| More of something that exists: another row in a table, a second test like the first, new names | A cheap model such as MAI Code 2, GPT-6.1 Terra or Claude Haiku 5.5 |

- **Choose before your first message.** If you change the model, its effort or the tools in the middle, Copilot pays the full price for the whole chat again. For a medium chat with Claude Sonnet 5.6 that is about 12 credits.
- **Leave the effort at its default.**
- **The cheapest model isn't always the cheapest result.** If you have to correct it three times, the better model would have cost less. Try both on the same small task and compare.

We couldn't test which model works best with this kit. Tell the others on your team what you find out.

## Eight habits

1. **One task for each chat.** With Claude Sonnet 5.6, four medium tasks in one chat cost about 176 credits. In four chats they cost about 127.
2. **Say what, where and with which result.** "Test `QuantityPolicy`. Only 1 to 100 is allowed. Run the tests." needs no search. "Write tests for the orders" makes Copilot read half the application and guess.
3. **Plan once and save it.** `/qa-strategy` and `/qa-plan` write files. The next chats start from there.
4. **Keep the project facts correct.** `/qa-audit` writes them once: commands, versions, addresses. Without them, every chat searches for them again.
5. **Never paste a whole log.** Paste the failed test and its message. A log of 100,000 tokens costs about 25 credits to read, and one more for every step after that.
6. **Don't write "try again".** After three failed attempts, the kit tells Copilot to stop and say what it knows. Take that into a new chat, together with something that it couldn't know.
7. **Switch off tools that you don't need,** above all MCP servers. The description of every tool is sent with every step.
8. **Finish a chat before your break.** After some minutes without work, the lower price for repeated text is gone.

## What you can do for free

**Run the kit's scripts yourself.** Copilot uses the same ones. The second and the third only show a plan until you add `--apply`:

| You want | Run in your repository |
|---|---|
| A list of applications, tests, pipelines and risky files | `node .github/skills/qa-audit/scripts/scan.mjs .` |
| The first test projects | `node .github/skills/qa-bootstrap/scripts/scaffold.mjs unit integration web e2e --folder .` |
| A pipeline for pull requests | `node .github/skills/qa-ci/scripts/pipeline.mjs` |
| The faults that no test noticed, after a run of Stryker | `node .github/skills/qa-mutation/scripts/survivors.mjs [report]` |

If the kit is a folder of its own next to your repository, begin the path with `../qa-prompts-skills/`.

**Let the editor finish the next test.** The first test of a kind is the hard one, so ask a skill for it. For the next case, open that file and type the first word of the new test or a new row of the table. The editor suggests the rest while you type, without credits. Correct the expected value yourself.

**Run the tests yourself** and show Copilot only what failed.

## See what you use

| | In VS Code | In Copilot CLI |
|---|---|---|
| One answer | Point at the answer | |
| The whole chat | Point at the round symbol in the text field | `/usage`, and `/context` for the tokens |
| The month | The Copilot symbol in the status bar | |
| Advice from your own chats | `/chronicle:cost-tips` | `/chronicle cost-tips` |
| Stop at a limit | | `/limits set max-ai-credits 60`, a preview |

Look at the most expensive chat of each week. Usually it is one that did several tasks, or one that tried the same thing again and again.

**If half of the credits are gone before the middle of the month,** use a cheap model for everything except planning, and do more of the list above by hand.

Sources: GitHub's pages about [prices](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing), [billing](https://docs.github.com/en/copilot/concepts/billing-and-usage/organizations-and-enterprises/billing) and [saving credits](https://docs.github.com/en/copilot/tutorials/optimize-ai-usage), and [the same for VS Code](https://code.visualstudio.com/docs/agents/guides/optimize-usage).
