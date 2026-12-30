"""Strict completeness check for a fresh, single-project, single-attempt report.
Use with a successful runner exit and a reviewed independent manifest.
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

def xml_cases(data, fmt):
    # Accept only UTF-8, DTD-free input. Run in a bounded disposable job.
    text = data.decode("utf-8-sig")
    require("\0" not in text and "<!DOCTYPE" not in text and "<!ENTITY" not in text, "unsafe XML")
    root = ET.fromstring(text)
    if fmt == "junit":
        require(tag(root) in ("testsuite", "testsuites"), "wrong JUnit root")
        for e in root.iter():
            require(tag(e) not in ("skipped", "error", "failure", "flakyFailure", "rerunFailure", "flakyError", "rerunError"), "JUnit nonpass")
            if tag(e) in ("testsuite", "testsuites"):
                for key in ("failures", "errors", "skipped", "disabled"):
                    require(int(e.get(key, "0")) == 0, "JUnit summary nonpass")
            if tag(e) == "testcase":
                require(e.get("status", "passed") in ("passed", "run", "success"), "JUnit status")
                yield e.get("name")
    elif fmt == "trx":
        require(tag(root) == "TestRun", "wrong TRX root")
        summaries = [x for x in root if tag(x) == "ResultSummary"]
        require(len(summaries) == 1 and summaries[0].get("outcome") in ("Completed", "Passed"), "TRX summary")
        results = [x for x in root if tag(x) == "Results"]
        require(len(results) == 1, "TRX results")
        for e in results[0]:
            require(tag(e) == "UnitTestResult" and e.get("outcome") == "Passed", "TRX nonpass")
            require(not any(tag(ch) == "InnerResults" for ch in e), "nested TRX unsupported")
            yield e.get("testName")
    else:
        raise ValueError("unknown format")

def browser_cases(data):
    obj = json.loads(data)
    require(obj["errors"] == [], "Playwright global error")
    stats = obj["stats"]
    require(all(stats[k] == 0 for k in ("unexpected","skipped","flaky")), "Playwright summary nonpass")
    def walk(suites):
        for s in suites:
            for spec in s.get("specs", []):
                require(spec["ok"] is True and spec["tests"], "Playwright empty or failed spec")
                for t in spec["tests"]:
                    r = t["results"]
                    require(t["expectedStatus"] == "passed" and t["status"] == "expected", "Playwright expected failure or nonpass")
                    require(len(r) == 1 and r[0]["status"] == "passed" and r[0]["retry"] == 0 and not r[0].get("errors"), "Playwright retry or failure")
                    yield spec["title"]
            yield from walk(s.get("suites", []))
    names = list(walk(obj["suites"]))
    require(len(names) == stats["expected"], "Playwright total mismatch")
    return names

def check(fmt, data, policy):
    minimum = policy["minimum"]
    ids = policy["required"]
    require(type(minimum) is int and minimum > 0, "invalid minimum")
    require(isinstance(ids, list) and ids and len(set(ids)) == len(ids), "invalid required list")
    names = browser_cases(data) if fmt == "playwright" else list(xml_cases(data, fmt))
    require(all(isinstance(n, str) and n.strip() for n in names), "missing test name")
    require(len(names) >= minimum, "insufficient test cases")
    for case in ids:
        require(re.fullmatch("[A-Z][A-Z0-9_]{2,80}", case), "invalid case ID")
        token = re.compile(r"(?<![A-Za-z0-9_])" + case + r"(?![A-Za-z0-9_])")
        require(sum(bool(token.search(n)) for n in names) == 1, "mandatory ID missing or duplicated: " + case)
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
