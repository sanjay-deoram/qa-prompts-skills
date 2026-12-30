"""Tests for the CI report check. Run: python3 -B tests/test_check_report.py

The samples have the same shape as reports from Playwright 1.66 and from xUnit 2 and 3 (VSTest and
Microsoft.Testing.Platform).
"""
import contextlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github/skills/qa-ci/scripts"))
from check_report import Blocked, check, main  # noqa: E402

ONE = {"required": ["DRAFT_01"]}


def trx(*cases, total=None, passed=None, summary="Completed", inner="", start='\ufeff<?xml version="1.0" encoding="utf-8"?>'):
    """Each case is a name or a tuple of name and outcome."""
    cases = [case if isinstance(case, tuple) else (case, "Passed") for case in cases]
    total = len(cases) if total is None else total
    passed = sum(outcome == "Passed" for _, outcome in cases) if passed is None else passed
    body = "".join(f'<UnitTestResult testName="{name}" outcome="{outcome}">{inner}</UnitTestResult>'
                   for name, outcome in cases)
    return (f'{start}<TestRun xmlns="http://microsoft.com/schemas/VisualStudio/TeamTest/2010">'
            f'<Results>{body}</Results><ResultSummary outcome="{summary}">'
            f'<Counters total="{total}" executed="{passed}" passed="{passed}" failed="0" notExecuted="0" /></ResultSummary>'
            "</TestRun>").encode()


def playwright(*tests, errors=(), stats=None):
    """Each test is a title or a dict that overrides the defaults of a passed test."""
    specs, found = [], {"expected": 0, "unexpected": 0, "skipped": 0, "flaky": 0}
    for test in tests:
        test = {"title": test} if isinstance(test, str) else test
        test = {"file": "a.spec.ts", "line": 1, "project": "chromium", "expect": "passed", "status": "expected",
                "attempts": ["passed"], **test}
        found[test["status"]] += 1
        specs.append({"title": test["title"], "file": test["file"], "line": test["line"], "tests": [{
            "projectName": test["project"], "expectedStatus": test["expect"], "status": test["status"],
            "results": [{"status": status, "retry": retry} for retry, status in enumerate(test["attempts"])]}]})
    return json.dumps({"errors": list(errors), "stats": stats or found,
                       "suites": [{"specs": [], "suites": [{"specs": specs}]}]}).encode()


class ReportCheck(unittest.TestCase):
    def accept(self, kind, report, manifest=ONE, count=(1, 0)):
        self.assertEqual(count, check(kind, report, manifest))

    def block(self, reason, kind, report, manifest=ONE):
        with self.assertRaises(Blocked) as caught:
            check(kind, report, manifest)
        self.assertIn(reason, str(caught.exception))

    def test_finds_the_id_at_the_start_of_a_name(self):
        for name in ["Shop.Tests.DRAFT_01_Saves", "Shop.Tests.DRAFT_01(row: 1)", "Shop.Tests.DRAFT_01_Saves(row: 1)",
                     "DRAFT_01", "DRAFT_01_Saves (1,2)", "DRAFT_01 keeps v1.0 readable", "DRAFT_01: saves",
                     "DRAFT_01 has rows(id: &quot;b&quot;)"]:
            with self.subTest(name=name):
                self.accept("trx", trx(name))
        for name in ["DRAFT_01", "DRAFT_01 saves", "DRAFT_01: saves"]:
            with self.subTest(name=name):
                self.accept("playwright", playwright(name))
        self.accept("playwright", playwright("DRAFT-12 saves"), {"required": ["DRAFT-12"]})

    def test_a_name_cannot_borrow_an_id(self):
        for name in ["DRAFT_010 saves", "DRAFT_01-old saves", "DRAFT_01x", "other than DRAFT_01", "XDRAFT_01 saves",
                     "DRAFT_01_02 saves", "Shop.DRAFT_01.Other", 'Other(value: "DRAFT_01")', 'Other(value: "x.DRAFT_01")']:
            with self.subTest(name=name):
                self.block("required cases didn't run: DRAFT_01", "playwright", playwright(name))
                self.block("required cases didn't run: DRAFT_01", "trx", trx(name.replace('"', "&quot;")))

    def test_rows_of_one_test_may_share_an_id_but_two_tests_may_not(self):
        self.accept("trx", trx("T.DRAFT_01_Allows(1)", "T.DRAFT_01_Allows(100)"), count=(2, 0))
        self.accept("trx", trx("DRAFT_01 allows(row: 1)", "DRAFT_01 allows(row: 100)"), count=(2, 0))
        self.accept("playwright", playwright("DRAFT_01 allows 1", "DRAFT_01 allows 100"), count=(2, 0))
        shared = "more than one test uses the ID DRAFT_01"
        self.block(shared, "trx", trx("T.DRAFT_01_Saves", "T.DRAFT_01_Loads"))
        self.block(shared, "trx", trx("A.DRAFT_01_Saves", "B.DRAFT_01_Saves"))
        self.block(shared, "playwright", playwright("DRAFT_01 a", {"title": "DRAFT_01 b", "line": 9}))
        self.block(shared, "playwright", playwright("DRAFT_01 a", {"title": "DRAFT_01 b", "file": "b.spec.ts"}))

    def test_one_test_cannot_stand_for_two_cases(self):
        both = {"required": ["DRAFT_01", "DRAFT_02"], "minimum": 1}
        self.block("didn't run: DRAFT_02", "playwright", playwright("DRAFT_01 DRAFT_02 saves"), both)

    def test_failures_block(self):
        for outcome in ["Failed", "Timeout", "Aborted", "Inconclusive", ""]:
            self.block("1 failed", "trx", trx("T.DRAFT_01_A", ("T.Other", outcome), summary="Failed"))
        self.block("didn't complete", "trx", trx("T.DRAFT_01_A", summary="Aborted"))
        self.block("1 failed", "playwright", playwright("DRAFT_01", {"title": "b", "status": "unexpected", "attempts": ["failed"]}))
        self.block("error outside the tests", "playwright", playwright("DRAFT_01", errors=[{"message": "setup"}]))

    def test_a_retry_is_not_a_pass(self):
        flaky = {"title": "DRAFT_01", "status": "flaky", "attempts": ["failed", "passed"]}
        self.block("1 passed only on a retry", "playwright", playwright(flaky))
        self.block("1 passed only on a retry", "playwright", playwright({**flaky, "status": "expected"}))

    def test_skipped_tests_need_permission_and_never_count_as_required(self):
        reports = {
            "trx": trx("T.DRAFT_01_A", ("T.DRAFT_02_B", "NotExecuted")),
            "playwright": playwright("DRAFT_01", {"title": "DRAFT_02", "status": "skipped", "attempts": ["skipped"]}),
        }
        for kind, report in reports.items():
            with self.subTest(kind=kind):
                self.block("1 skipped or expected to fail, and the manifest allows 0", kind, report)
                self.accept(kind, report, {**ONE, "maxSkipped": 1}, (1, 1))
                self.block("didn't run: DRAFT_02", kind, report, {"required": ["DRAFT_02"], "maxSkipped": 1})
        known_bug = playwright({"title": "DRAFT_01", "expect": "failed", "attempts": ["failed"]}, "other")
        self.block("1 skipped or expected to fail", "playwright", known_bug)
        self.block("didn't run: DRAFT_01", "playwright", known_bug, {**ONE, "maxSkipped": 1})

    def test_empty_or_cut_off_reports_block(self):
        for kind, empty in [("trx", trx()), ("playwright", playwright())]:
            self.block("0 passed, and the manifest expects at least 1", kind, empty)
        self.block("2 passed, and the manifest expects at least 3", "playwright", playwright("DRAFT_01", "b"), {**ONE, "minimum": 3})
        totals = "the totals don't match"
        self.block(totals, "trx", trx("T.DRAFT_01", total=2))
        self.block(totals, "trx", trx("T.DRAFT_01", passed=0))
        self.block(totals, "playwright", playwright("DRAFT_01", stats={"expected": 2, "unexpected": 0, "skipped": 0, "flaky": 0}))

    def test_every_listed_browser_must_run_the_case(self):
        policy = {**ONE, "projects": ["chromium", "firefox"]}
        in_firefox = {"title": "DRAFT_01", "project": "firefox"}
        self.accept("playwright", playwright("DRAFT_01", in_firefox), policy, (2, 0))
        self.block("didn't run: DRAFT_01 in firefox", "playwright", playwright("DRAFT_01"), policy)
        self.block("unknown setting", "trx", trx("T.DRAFT_01"), policy)

    def test_unsafe_or_foreign_files_block(self):
        self.block("DTD", "trx", trx("DRAFT_01", start='<!DOCTYPE t [<!ENTITY a "b">]>'))
        self.block("DTD", "trx", trx("DRAFT_01", start='<?xml version="1.0"?>\n<!-- x --><!DOCTYPE t>'))
        self.block("isn't XML", "trx", b"{}")
        self.block("isn't a TRX report", "trx", b"<testsuites/>")
        self.block("no name", "trx", trx(" "))
        self.block("incomplete", "trx", b'<TestRun xmlns="http://microsoft.com/schemas/VisualStudio/TeamTest/2010"/>')
        self.block("nested results", "trx", trx("T.DRAFT_01", inner="<InnerResults/>"))

    def test_mistakes_in_the_manifest_block(self):
        self.block("lists a case twice", "playwright", playwright("DRAFT_01", "b"), {"required": ["DRAFT_01"] * 2})
        for change in [{"required": []}, {"required": ["draft_01"]}, {"required": ["DRAFT"]}, {"required": "DRAFT_01"},
                       {"minimum": 0}, {"minimum": True}, {"maxSkipped": -1}, {"require": []}, {"projects": []}]:
            with self.subTest(change=change), self.assertRaises(Blocked):
                check("playwright", playwright("DRAFT_01"), {**ONE, **change})

    def run_main(self, report, manifest=json.dumps(ONE), kind="trx", env=None):
        with tempfile.TemporaryDirectory() as folder, mock.patch.dict(os.environ, env or {}, clear=True):
            files = [Path(folder, name) for name in ("report", "manifest")]
            for file, content in zip(files, (report, manifest.encode())):
                if content is not None:
                    file.write_bytes(content)
            with contextlib.redirect_stdout(io.StringIO()) as output:
                return main([kind, *map(str, files)]), output.getvalue()

    def test_command_line(self):
        self.assertEqual((0, "All required cases passed. 1 passed, 0 skipped.\n"), self.run_main(trx("DRAFT_01")))
        self.assertEqual((1, "Blocked: the report is missing or empty.\n"), self.run_main(None))
        self.assertEqual((1, "Blocked: the report is missing or empty.\n"), self.run_main(b""))
        with contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(2, main(["trx"]))
            self.assertEqual(2, main(["junit", "a", "b"]))

    def test_output_never_repeats_text_from_the_report(self):
        secret = "::set-env name=X::token-123"
        reports = [trx((secret, "Failed"), summary="Failed"), trx(secret), f"<a>{secret}".encode(),
                   trx("DRAFT_01", total=secret)]
        for report in reports:
            code, output = self.run_main(report, env={"GITHUB_ACTIONS": "true"})
            self.assertEqual(1, code)
            self.assertTrue(output.startswith("::error title=Required test cases::Blocked: "), output)
            self.assertNotIn("token-123", output)
        self.assertNotIn("token-123", self.run_main(trx("DRAFT_01"), manifest="token-123")[1])


if __name__ == "__main__":
    unittest.main()
