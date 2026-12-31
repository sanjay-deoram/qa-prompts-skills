---
name: qa-tdd
description: "Work on a bug or new behaviour test-first: agree where to test it, write one failing test, hand it to the developer and confirm that it passes. Use when asked for TDD, red-green, a failing test that shows a bug, or a regression test for a fix."
argument-hint: "[bug or behaviour] [expected result]"
---
# Start from one failing test

Load `qa-rules` first, unless it is already loaded.

## Read first

- `tdd` → `SKILL.md`
- The `qa-` skill for the level that you agree on, such as `/qa-unit` or `/qa-api`. Load it after step 1.

## One cycle

1. **Agree.** Name the behaviour, where the expected result comes from, and the place to test it: a function, component, endpoint or page. Say what a test there would catch and what it would miss. Wait for the user's answer before you write the test.
2. **Red.** Write one test and run it. It must fail on its own assertion, because the behaviour is missing or wrong. A compile error, a missing function or a broken setup doesn't count. If the function doesn't exist yet, ask the developer for an empty version of it.
3. **Hand over.** Give the developer the test, the command and the failure message. The developer makes the smallest change that turns the test green. If the user wants Copilot to make that change, suggest its default agent, because this kit doesn't edit the application.
4. **Green.** Run the same test again without changing it. Then run the suite.
5. **Next.** Use what you learned to choose the next test. Don't write several tests ahead.

## Watch for

- A new test that passes straight away proves nothing yet. The bug may be somewhere else, or the test may miss it. Try it against a faulty version.
- For a bug fix, follow `test-evidence` → `references/test-value-evidence.md`. The same test fails on the code from before the fix and passes on the code after it.
- `tdd` advises against checking the database when the public interface can show the result. For something that must not be stored, a direct read is still the stronger proof.
- Never change the test to turn it green. If the expected result was wrong, go back to step 1.
- Cleaning up the code is a separate change after green.

## Return

1. The agreed behaviour and where it is tested
2. Red: the command and the failure message
3. Green: the same command, with its counts and those of the suite
4. What the test doesn't cover, and the next one to write

See [one complete cycle](references/example.md).

## Example

`/qa-tdd Users can't order 100 items, but 100 is allowed. Show the bug with one failing test before anyone changes the code.`
