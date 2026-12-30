"""Check that the required test cases ran and passed on the first attempt.

    python3 check_report.py junit|trx|playwright REPORT MANIFEST

The report is a JUnit file from Vitest or Angular, a .NET TRX file or Playwright's JSON report.
The manifest is a JSON file:

    {"required": ["DRAFT_API_02", "DRAFT_E2E_01"], "minimum": 20, "maxSkipped": 0}

    required     case IDs that must have passed. A test name starts with its case ID.
    minimum      fewest tests that must have passed (default: the number of required cases)
    maxSkipped   most tests that may be skipped or expected to fail (default: 0)
    projects     Playwright only: projects in which every required case must have passed

Exit code: 0 passed, 1 blocked, 2 wrong usage. Run it only after the test command has succeeded.
It checks that a report is complete. It can't tell whether a report is genuine.
"""
from collections import Counter, defaultdict, namedtuple
import json
import os
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

MAX_BYTES = 100 * 1024 * 1024
CASE_ID = r"[A-Z][A-Z0-9]*(?:[_-][A-Z0-9]+)*[_-][0-9]+"
# After the ID comes the end, a space, a colon, or the next word of a C# method name.
LEADING_ID = re.compile(rf"({CASE_ID})(?=$|[\s:]|_[A-Za-z])")
# Everything that may stand before the root element. A DTD may not.
XML_START = re.compile(r"\s*(?:<\?.*?\?>\s*|<!--.*?-->\s*)*<[A-Za-z]", re.S)

# labels: parts of the name that may start with an ID. source: the test function or file.
Case = namedtuple("Case", "labels source outcome project", defaults=[None])


class Blocked(Exception):
    """The reason is safe to print: it never contains text from the report."""


def need(condition, reason):
    if not condition:
        raise Blocked(reason)


def local(element):
    return element.tag.rsplit("}", 1)[-1]


def xml_root(data):
    text = data.decode("utf-8-sig")
    need(XML_START.match(text), "the report has a DTD or isn't XML")
    return ET.fromstring(text)


def xml_case(name, source, outcome):
    need(name and name.strip(), "a test has no name")
    method = name.partition("(")[0]
    if re.search(r"\s", method):
        return Case(name.split(" > "), source, outcome)  # Group > DRAFT_UI_01 keeps the quantity
    return Case([method.rsplit(".", 1)[-1]], source, outcome)  # Shop.Tests.DRAFT_API_02_Refuses(row: 1)


def junit_cases(root):
    need(local(root) in ("testsuites", "testsuite"), "this isn't a JUnit report")
    cases = []

    def walk(suite):
        found = Counter()
        for child in suite:
            if local(child) == "testsuite":
                found += walk(child)
            elif local(child) == "testcase":
                marks = {local(mark) for mark in child}
                outcome = ("flaky" if marks & {"flakyFailure", "flakyError", "rerunFailure", "rerunError"}
                           else "failed" if marks & {"failure", "error"}
                           else "skipped" if "skipped" in marks else "passed")
                cases.append(xml_case(child.get("name"), child.get("classname"), outcome))
                found[outcome] += 1
        need(int(suite.get("tests", found.total())) == found.total()
             and int(suite.get("skipped", found["skipped"])) == found["skipped"],
             "the totals don't match the tests in the report")
        if not found["failed"]:
            need(not int(suite.get("failures", 0)) + int(suite.get("errors", 0)), "a test file or its setup failed")
        return found

    walk(root)
    return cases


def trx_cases(root):
    need(local(root) == "TestRun", "this isn't a TRX report")
    parts = {local(child): child for child in root}
    summary, results = parts.get("ResultSummary"), parts.get("Results")
    need(summary is not None and results is not None, "the TRX report is incomplete")
    cases = []
    for result in results:
        need(local(result) == "UnitTestResult" and not any(local(child) == "InnerResults" for child in result),
             "the TRX report has nested results, which this check doesn't support")
        name = result.get("testName") or ""
        outcome = {"Passed": "passed", "NotExecuted": "skipped"}.get(result.get("outcome"), "failed")
        cases.append(xml_case(name, name.partition("(")[0], outcome))
    found = Counter(case.outcome for case in cases)
    if not found["failed"]:
        need(summary.get("outcome") in ("Completed", "Passed"), "the test run didn't complete")
    for counters in summary:
        if local(counters) == "Counters":
            need(int(counters.get("total", -1)) == len(cases) and int(counters.get("passed", -1)) == found["passed"],
                 "the totals don't match the tests in the report")
    return cases


def playwright_cases(report):
    need(report["errors"] == [], "Playwright reported an error outside the tests")
    cases = []

    def walk(suites):
        for suite in suites:
            for spec in suite.get("specs", []):
                need(spec["tests"], "a test has no result")
                for test in spec["tests"]:
                    attempts = [(result["status"], result["retry"]) for result in test["results"]]
                    if test["status"] == "skipped" or (test["status"], test["expectedStatus"]) == ("expected", "failed"):
                        outcome = "skipped"
                    elif test["status"] == "expected" and attempts == [("passed", 0)]:
                        outcome = "passed"
                    else:
                        outcome = "failed" if test["status"] == "unexpected" else "flaky"
                    cases.append(Case([spec["title"]], (spec["file"], spec["line"]), outcome, test["projectName"]))
            walk(suite.get("suites", []))

    walk(report["suites"])
    need(sum(report["stats"][key] for key in ("expected", "unexpected", "skipped", "flaky")) == len(cases),
         "the totals don't match the tests in the report")
    return cases


READERS = {
    "junit": lambda data: junit_cases(xml_root(data)),
    "trx": lambda data: trx_cases(xml_root(data)),
    "playwright": lambda data: playwright_cases(json.loads(data)),
}


def read_manifest(manifest, kind):
    allowed = {"required", "minimum", "maxSkipped"} | ({"projects"} if kind == "playwright" else set())
    need(isinstance(manifest, dict) and not set(manifest) - allowed, "the manifest has an unknown setting")
    required = manifest.get("required")
    need(isinstance(required, list) and required, "the manifest lists no required cases")
    need(all(isinstance(case, str) and re.fullmatch(CASE_ID, case) for case in required),
         "a case ID in the manifest isn't valid. Use capital letters and digits, and end with a number")
    need(len(set(required)) == len(required), "the manifest lists a case twice")
    minimum, max_skipped = manifest.get("minimum", len(required)), manifest.get("maxSkipped", 0)
    need(type(minimum) is int and minimum > 0, "minimum must be a whole number above 0")
    need(type(max_skipped) is int and max_skipped >= 0, "maxSkipped must be a whole number from 0")
    projects = manifest.get("projects", [None])
    need(isinstance(projects, list) and projects and all(re.fullmatch(r"[\w .-]+", p) for p in projects if p is not None),
         "projects must be a list of names")
    return required, minimum, max_skipped, projects


def check(kind, data, manifest):
    """Return the number of passed and skipped tests, or raise Blocked."""
    required, minimum, max_skipped, projects = read_manifest(manifest, kind)
    cases = READERS[kind](data)
    count = Counter(case.outcome for case in cases)
    need(not count["failed"], f"{count['failed']} failed")
    need(not count["flaky"], f"{count['flaky']} passed only on a retry")
    need(count["skipped"] <= max_skipped,
         f"{count['skipped']} skipped or expected to fail, and the manifest allows {max_skipped}")
    need(count["passed"] >= minimum, f"{count['passed']} passed, and the manifest expects at least {minimum}")

    sources, ran_in = defaultdict(set), defaultdict(set)
    for case in cases:
        if case.outcome == "passed":
            for match in filter(None, map(LEADING_ID.match, case.labels)):
                sources[match[1]].add(case.source)
                ran_in[match[1]].update({None, case.project})
    missing = [case + (f" in {project}" if project else "")
               for case in required for project in projects if project not in ran_in[case]]
    need(not missing, "required cases didn't run: " + ", ".join(missing))
    shared = [case for case in required if len(sources[case]) > 1]
    need(not shared, "more than one test uses the ID " + ", ".join(shared))
    return count["passed"], count["skipped"]


def main(arguments):
    if len(arguments) != 3 or arguments[0] not in READERS:
        print("Usage: python3 check_report.py junit|trx|playwright REPORT MANIFEST", file=sys.stderr)
        return 2
    kind, report, manifest = arguments[0], Path(arguments[1]), Path(arguments[2])
    try:
        need(manifest.is_file(), "the manifest is missing")
        need(report.is_file() and report.stat().st_size, "the report is missing or empty")
        need(report.stat().st_size <= MAX_BYTES, "the report is too large")
        passed, skipped = check(kind, report.read_bytes(), json.loads(manifest.read_text(encoding="utf-8")))
    except Exception as error:
        # Other errors may quote the report, which can hold private data. Print only their type.
        reason = str(error) if isinstance(error, Blocked) else f"the file can't be read ({type(error).__name__})"
        on_github = "::error title=Required test cases::" if os.environ.get("GITHUB_ACTIONS") else ""
        print(f"{on_github}Blocked: {reason}.")
        return 1
    print(f"All required cases passed. {passed} passed, {skipped} skipped.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
