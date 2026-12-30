"""Check a fresh, single-project, single-attempt report for completeness.

Also require a successful runner exit and an independently reviewed manifest.
"""
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def tag(el):
    return el.tag.rsplit("}", 1)[-1]


def junit_cases(suite):
    """Reconcile each declared total with that suite's actual leaf cases."""
    names = []
    for child in suite:
        if tag(child) == "testcase":
            require(tag(suite) == "testsuite", "case outside a suite")
            require(child.get("status", "passed") in ("passed", "run", "success"), "JUnit status")
            names.append(child.get("name"))
        elif tag(child) == "testsuite":
            names.extend(junit_cases(child))
    if "tests" in suite.attrib:
        require(int(suite.get("tests")) == len(names), "JUnit total mismatch")
    for key in ("failures", "errors", "skipped", "disabled"):
        require(int(suite.get(key, "0")) == 0, "JUnit summary nonpass")
    return names


def xml_cases(data, fmt):
    # Accept only UTF-8, DTD-free input. Run in a bounded disposable job.
    text = data.decode("utf-8-sig")
    require("\0" not in text and "<!DOCTYPE" not in text and "<!ENTITY" not in text, "unsafe XML")
    root = ET.fromstring(text)
    if fmt == "junit":
        require(tag(root) in ("testsuite", "testsuites"), "wrong JUnit root")
        nonpasses = {"skipped", "error", "failure", "flakyFailure", "rerunFailure", "flakyError", "rerunError"}
        require(not any(tag(e) in nonpasses for e in root.iter()), "JUnit nonpass")
        names = junit_cases(root)
        require(sum(tag(e) == "testcase" for e in root.iter()) == len(names), "misplaced JUnit case")
        return names

    require(fmt == "trx" and tag(root) == "TestRun", "wrong TRX root or format")
    summaries = [x for x in root if tag(x) == "ResultSummary"]
    require(len(summaries) == 1 and summaries[0].get("outcome") in ("Completed", "Passed"), "TRX summary")
    results = [x for x in root if tag(x) == "Results"]
    require(len(results) == 1, "TRX results")
    names = []
    for result in results[0]:
        require(tag(result) == "UnitTestResult" and result.get("outcome") == "Passed", "TRX nonpass")
        require(not any(tag(ch) == "InnerResults" for ch in result), "nested TRX unsupported")
        names.append(result.get("testName"))
    counters = [x for x in summaries[0] if tag(x) == "Counters"]
    require(len(counters) <= 1, "multiple TRX counters")
    if counters:
        counts = counters[0].attrib
        for key in ("total", "executed", "passed"):
            require(int(counts.get(key, "-1")) == len(names), "TRX total mismatch")
        for key, value in counts.items():
            if key not in ("total", "executed", "passed"):
                require(int(value) == 0, "TRX summary nonpass")
    return names


def browser_cases(data, project):
    obj = json.loads(data)
    require(obj["errors"] == [], "Playwright global error")
    stats = obj["stats"]
    for key in ("expected", "unexpected", "skipped", "flaky"):
        require(type(stats[key]) is int, "invalid Playwright count")
    require(all(stats[k] == 0 for k in ("unexpected", "skipped", "flaky")), "Playwright summary nonpass")

    def walk(suites):
        for suite in suites:
            for spec in suite.get("specs", []):
                require(spec["ok"] is True and spec["tests"], "Playwright empty or failed spec")
                for test in spec["tests"]:
                    if project is not None:
                        require(test.get("projectName") == project, "unexpected Playwright project")
                    require(test["expectedStatus"] == "passed" and test["status"] == "expected",
                            "Playwright expected failure or nonpass")
                    results = test["results"]
                    require(len(results) == 1, "missing or repeated Playwright attempt")
                    result = results[0]
                    require(result["status"] == "passed" and result["retry"] == 0
                            and not result.get("error") and not result.get("errors"), "Playwright retry or failure")
                    yield spec["title"]
            yield from walk(suite.get("suites", []))

    names = list(walk(obj["suites"]))
    require(len(names) == stats["expected"], "Playwright total mismatch")
    return names


def check(fmt, data, policy):
    minimum = policy["minimum"]
    ids = policy["required"]
    require(type(minimum) is int and minimum > 0, "invalid minimum")
    require(isinstance(ids, list) and ids and len(set(ids)) == len(ids), "invalid required list")
    require(all(isinstance(case, str) and re.fullmatch("[A-Z][A-Z0-9_]{2,80}", case)
                for case in ids), "invalid case ID")
    project = policy.get("projectName")
    if "projectName" in policy:
        require(fmt == "playwright" and isinstance(project, str) and project.strip(), "invalid project policy")
    names = browser_cases(data, project) if fmt == "playwright" else xml_cases(data, fmt)
    require(all(isinstance(n, str) and n.strip() for n in names), "missing test name")
    require(len(names) >= minimum, "insufficient test cases")

    # A single title cannot stand in for two different mandatory tests.
    required = set(ids)
    seen = set()
    for name in names:
        if fmt == "trx":
            # Only the method name can be a sentinel. Exclude namespace and data arguments.
            case = name.partition("(")[0].rsplit(".", 1)[-1]
        else:
            # Require a leading ID, so a description mentioning a different test cannot count.
            words = name.split()
            case = words[0]
            if case in required:
                require(required.isdisjoint(words[1:]), "multiple mandatory IDs in a single test")
        if case in required:
            require(case not in seen, "duplicated mandatory ID")
            seen.add(case)
    require(seen == required, "missing mandatory ID")
    return len(names)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit("Usage: python3 check_report.py junit|trx|playwright report manifest.json")
    try:
        f = Path(sys.argv[2])
        require(f.is_file() and not f.is_symlink() and 0 < f.stat().st_size <= 32*1024*1024, "bad report path or size")
        count = check(sys.argv[1], f.read_bytes(), json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")))
        print(f"Report checks passed for {count} cases")
    except Exception as err:
        # Do not echo arbitrary content from logs or failed reports.
        sys.exit("Report gate blocked. Check format, counts, mandatory IDs and first-attempt results. " + type(err).__name__)
