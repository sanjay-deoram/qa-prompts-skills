# Test architecture

The target for an application with an ASP.NET Core API, an Angular front end and a relational database. Every part of it was built and run in this kit's repository, in `examples/drafts`. Leave out what your application doesn't need.

## 1. Which test answers which question

| Kind of test | Question | What is real | What is replaced | Written with |
|---|---|---|---|---|
| **Unit** | Is this rule right? | One class or function | Everything outside it | `/qa-unit` |
| **Component** | Does the page react correctly to people, and to every answer of the server? | Template, routes, guards and services of Angular | The server | `/qa-component`, `/qa-mock` |
| **Integration** | Does the API do and store the right thing, for the right people? | Routing, permission rules, validation, SQL, migrations and the database engine | The sign-in, services of others, email, the clock | `/qa-api` |
| **End-to-end** | Do all parts work together in this journey? | The whole application in a browser | Email, payment and other companies' services | `/qa-browser` |
| **System** | Does the deployed system meet its requirements? | The same, but installed in a test environment | Nothing, or sandboxes of other companies | `/qa-browser`, `/qa-api` |
| **Acceptance** | Does it do what the ticket asks for? | Whatever the cheapest suitable level uses | | `/qa-plan` gives every acceptance criterion a case. The product owner accepts the result. |
| **Smoke** | Is this deployment worth testing? | Everything | Nothing | `/qa-smoke` |
| **Sanity** | Does the one thing that we just changed work in this build? | Everything | Nothing | `/qa-smoke` |
| **Regression** | Does everything that worked still work? | All tests above | | `/qa-regression` chooses, `/qa-ci` runs |
| **Load** | Is it fast enough when many people use it? | Everything | Email, payment | `/qa-load` |

System, acceptance, smoke, sanity and regression aren't separate suites with tests of their own. They are reasons to run a test. One good test can serve several of them, chosen by its tag or its case ID.

**Where one fault is caught.** Each fault needs one level, the cheapest that would notice it:

- a wrong limit, sum or date: unit
- a message that doesn't appear, a double click, input that gets lost: component
- a missing permission, a wrong query, an overwritten change: integration
- a wrong address, a missing setting, a broken journey: end-to-end

## 2. Where everything lives

```text
docs/testing/
  strategy.md                  what is tested where, and why
  backlog.md                   the next tasks, riskiest first
  plans/<feature>.md           the cases of one feature, from its acceptance criteria
src/                           the application, unchanged
tests/
  Directory.Build.props        rules for all test projects: banned calls, coverage
  BannedSymbols.txt            Thread.Sleep, DateTime.Now and others stop the build
  Shop.UnitTests/              folders like in src, one test class for each class
  Shop.IntegrationTests/
    Infrastructure/            starts the API once: ApiFixture, DatabaseServer, TestSignIn, NoNetwork
    Orders/OrderApiTests.cs    one folder for each area
web/src/
  app/orders/order-page.spec.ts    next to order-page.ts
  testing/                     helpers that use a page by its labels
e2e/                           Playwright, with a package.json of its own
  accounts.ts                  one test account for each role
  fixtures.ts                  data for one test, and signed-in windows
  pages/                       how to find and use each page
  tests/                       sign-in.setup.ts, smoke.spec.ts, orders.spec.ts
k6/scripts/                    load tests
.github/
  instructions/qa-project.instructions.md    commands and addresses, for Copilot
  qa/                          cases that must run, lowest coverage, the scripts that check both
  workflows/                   qa-pr.yml, qa-smoke.yml, qa-regression.yml, qa-mutation.yml
```

- **Two .NET test projects for each application, not one for each project in `src`.** Unit tests must stay fast, and integration tests need a database. Add a third only for an API that is deployed on its own.
- **`tests/` is next to the solution.** In a repository with `backend/` and `frontend/`, that is `backend/tests/`. `docs/testing/`, `e2e/` and `k6/` stay at the top, because they cover both.
- **`e2e/` stands alone,** because it also tests deployed environments and changes at another pace than the front end. It is written in TypeScript, also by a C# team: reports, traces and screenshot checks belong to [Playwright's own test runner](https://playwright.dev/docs/languages), which exists only for Node.js.

## 3. Rules that keep the tests cheap

- **One place starts the application.** Every integration test uses `ApiFixture`, every browser test uses `fixtures.ts`. When the start changes, one file changes.
- **Tests use the front door:** HTTP for the API, labels and buttons for a page, public methods for a class. Developers can then rebuild the inside without touching a test.
- **Every test creates its own data** with a new ID. There is no order and no shared start data, except for lists that no test changes, such as countries. So all tests run at the same time.
- **The database engine is the one from production.** SQLite and EF Core's in-memory provider behave differently, and the EF Core team advises to [test against the real one](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy).
- **The compiler and the linter catch the usual mistakes:** a fixed wait, a missing `await`, the real clock. That costs no credits and no review.
- **Names say what is promised:** `DRAFT_API_02_RefusesSaveBasedOnOldVersion`. The ID connects requirement, test and report.
- **No base classes for tests.** Write the third copy of something into a helper, not the first.

## 4. In which order, when nothing exists

1. **One test of each kind in the pipeline,** required for every merge. It shows that everything can be tested before anyone writes the second test.
2. **The three to five journeys that must never break,** in the browser. They protect old code that nobody can test in pieces yet.
3. **Integration tests for the riskiest endpoints:** permissions, validation, stored data, two people at once. For an old application this gives the most safety for each hour, because the code doesn't have to change.
4. **Component tests for the pages where people type.**
5. **Unit tests for rules with many decisions,** and tests that record today's behaviour before old code is changed.
6. **Locks:** coverage can't fall, required cases can't disappear, mutation tests for the critical rules.

As soon as step 1 is done, **every change brings its test**. The backlog is only for the old code.

## 5. When the tests run

| When | What | At most | If it fails |
|---|---|---|---|
| Every pull request | Unit, integration, component, then end-to-end | 15 minutes | No merge |
| After every deployment | Smoke | 5 minutes | No further testing, no release |
| Every night | Regression in the test environment, other browsers | 1 hour | First task of the morning |
| Every week, or by hand | Mutation tests, load tests | | A task in the backlog |

## 6. If your application is different

| You have | Do this |
|---|---|
| .NET Framework 4.x | The API can't start in memory. Test it over HTTP in a test environment, with Playwright's `request`. Unit tests work with xUnit v3 from .NET Framework 4.7.2. |
| No Docker on laptops or in the pipeline | Set `TEST_DATABASE` to the connection string of a database server for tests. Each run creates its own databases there and removes them. Any runtime with Docker's API works too. Windows build agents can't run Linux containers. |
| Dapper, stored procedures, or a database that comes from SQL files | Integration tests are the only level that sees these rules. `/qa-bootstrap` creates the test database from your real files, so they are tested too. |
| Single sign-on, or a second factor | Integration tests don't need it, because `TestSignIn` takes its place. For browser tests, ask for one account for each role in a test environment, without a second factor. For Entra ID, Microsoft advises [a separate tenant](https://learn.microsoft.com/en-us/entra/identity-platform/test-automate-integration-testing). Checks of a pull request get no passwords. So run these browser tests after the deployment, or ask the developers for a sign-in that exists only in development. |
| An application that can't start on one computer, because it needs many other services | `ApiFixture` replaces them for the integration tests. Run the browser tests only after a deployment. Pull requests keep the other three kinds. |
| Tests with NUnit, MSTest, Karma, Jest, or Playwright in C# | Keep them running and write new tests the same way. Moving to another tool is a task of its own. |
| Generated Angular tests that only say `should create` | They prove almost nothing, and many fail because nobody ran them. Delete those that fail. Replace the others when you write real tests for the page. |
| The front end and the API in two repositories | Each repository gets its own kinds of tests and its own pipeline. Put `e2e/` next to the front end, and run it after a deployment of either one. |
| Several APIs | One integration test project for each. Compare what they send each other with `/qa-mock`. Keep end-to-end tests few. |
| Rules inside controllers or components | Integration and component tests first. Suggest to move a rule out only when it needs many cases. |
| An application that will be replaced soon | Only the browser journeys. They can check the new one too. |
