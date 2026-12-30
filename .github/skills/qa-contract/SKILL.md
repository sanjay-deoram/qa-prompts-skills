---
name: qa-contract
description: "Compare a client with the API it calls: fields, types, status codes, errors and mocks. Use when an API or client changes, when mocks may no longer match the real service, or when the frontend and backend disagree."
argument-hint: "[endpoint] [client code] [contract or OpenAPI file]"
---
# Compare a client with its API

Role: `qa-planner`. Load `qa-rules` first. Read and search only.

## Steps

1. **Find what was agreed:** the OpenAPI file, the ticket or the owner's decision, with its version. An OpenAPI file generated from code shows what the code does, which may not be what was agreed.
2. **Read both sides.** For the client, read the call, generated client, interceptors and error handling. For the server, read the route, input binding, validation, permissions, JSON settings and error handling.
3. **Compare** the method, path, query, headers, body and status code, for success and for each error the client handles. Check required and optional fields, missing and null values, upper and lower case, enums, number precision, dates with time zones, paging and version fields.
4. **Compare the mocks with the same list.** Two mocks that agree with each other say nothing about the real service.
5. **Propose a pair of tests for each mismatch:** `/qa-api` checks the JSON the server really returns, and `/qa-http` checks the client against that same status and body.

## Watch for

- `http.get<Draft>()` doesn't check the response. The type is only the developer's promise.
- ASP.NET Core's default JSON settings accept a number sent as text, so `"version": "7"` can work until someone tightens the settings.
- A 200 response that contains an error body is a common mock mistake.

## Return

A table: field or status, agreed, server, client, mocks, risk, test to add. Then say who has to decide each open point, and whether older clients are still in use.

See [a client, an API and a mock that disagree](references/example.md).

## Example

`/qa-contract Compare how the draft editor handles a refused save with what the API returns and what our mocks return.`
