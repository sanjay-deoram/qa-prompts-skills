---
description: "Rules for C# test files."
applyTo: "**/*Tests.cs,**/*Test.cs,**/*.Tests/**/*.cs,**/tests/**/*.cs"
---
# C# tests

- Load the matching skill before you change the file: `qa-api` if the test starts the application or sends an HTTP request, and `qa-xunit` for everything else.
- Follow the test framework, version and style that the project already uses. xUnit v2 and v3 differ, and so do the `dotnet test` commands for VSTest and Microsoft.Testing.Platform.
- Take expected results from the requirement. Never change an expected value, skip a test or add a retry just to get a pass.
- Each test prepares its own data and works alone and in any order. Don't use `Thread.Sleep` or shared static state.
- Check an exact result or a specific exception. For something that must not be saved, also read what was stored.
- If a test name starts with a case ID such as `DRAFT_API_02`, keep the ID. CI may look for it.
