import json
import unittest

from check_report import check


POLICY = {"minimum": 1, "required": ["DRAFT_01"]}
CASE = '<testcase name="DRAFT_01 saves"/>'
TRX = b"""<TestRun xmlns="urn:example">
<Results><UnitTestResult testName="App.Tests.DRAFT_01" outcome="Passed"/></Results>
<ResultSummary outcome="Completed">
<Counters total="1" executed="1" passed="1" failed="0" notExecuted="0"/>
</ResultSummary></TestRun>"""


def junit(inner, count=1):
    return f'<testsuites tests="{count}"><testsuite tests="{count}">{inner}</testsuite></testsuites>'.encode()


def pw(status="expected", retry=0, expected=1, errors=None):
    result = {"status": "passed", "retry": retry}
    test = {"projectName": "chromium", "expectedStatus": "passed", "status": status, "results": [result]}
    spec = {"title": "DRAFT_01 saves", "tests": [test], "ok": True}
    stats = {"expected": expected, "unexpected": 0, "skipped": 0, "flaky": 0}
    return json.dumps({"stats": stats, "errors": errors or [], "suites": [
        {"suites": [{"specs": [spec]}]}
    ]}).encode()


class Gate(unittest.TestCase):
    def test_formats(self):
        for fmt, data in [("junit", junit(CASE)), ("trx", TRX), ("playwright", pw())]:
            with self.subTest(fmt=fmt):
                self.assertEqual(1, check(fmt, data, POLICY))

    def test_junit(self):
        for report in [
            junit("", 0), junit(CASE + CASE, 2), junit(CASE.replace("01", "010")),
            junit(CASE + "<skipped/>"), junit(CASE + "<failure/>"), junit(CASE + "<error/>"),
            junit(CASE + "<rerunFailure/>"), junit(CASE, 2),
            junit(CASE).replace(b'testsuite tests="1"', b'testsuite tests="2"'),
            junit(CASE).replace(b'testsuites tests="1"', b'testsuites tests="0"'),
            junit(CASE).replace(b'tests="1"', b'tests="1" disabled="1"'),
            junit("<system-out>" + CASE + "</system-out>"), b"<!DOCTYPE testsuites>" + junit(CASE),
        ]:
            with self.subTest(report=report), self.assertRaises(ValueError):
                check("junit", report, POLICY)

    def test_trx(self):
        for before, after in [
            (b"Passed", b"NotExecuted"), (b"Completed", b"Failed"),
            (b'total="1"', b'total="2"'), (b'failed="0"', b'failed="1"'),
            (b'passed="1"', b'passed="0"'), (b'notExecuted="0"', b'notExecuted="1"'),
            (b'outcome="Passed"/>', b'outcome="Passed"><InnerResults/></UnitTestResult>'),
        ]:
            with self.subTest(before=before), self.assertRaises(ValueError):
                check("trx", TRX.replace(before, after), POLICY)

    def test_playwright(self):
        for data in [pw("flaky"), pw(retry=1), pw("skipped"), pw(expected=0),
                     pw(errors=[{"message": "setup failed"}]), pw(expected=True)]:
            with self.subTest(data=data), self.assertRaises(ValueError):
                check("playwright", data, POLICY)

    def test_distinct_cases(self):
        policy = {"minimum": 2, "required": ["DRAFT_01", "DRAFT_02"]}
        self.assertEqual(2, check("junit", junit(CASE + CASE.replace("01", "02"), 2), policy))
        collapsed = '<testcase name="DRAFT_01 DRAFT_02"/><testcase name="other"/>'
        with self.assertRaises(ValueError):
            check("junit", junit(collapsed, 2), policy)

    def test_names_cannot_borrow_an_id(self):
        for fmt, data in [
            ("junit", junit(CASE.replace("DRAFT_01", "DRAFT_01-old"))),
            ("junit", junit(CASE.replace("DRAFT_01", "other mentions DRAFT_01"))),
            ("trx", TRX.replace(b"DRAFT_01", b"Other(value: &quot;DRAFT_01&quot;)")),
            ("trx", TRX.replace(b"DRAFT_01", b"DRAFT_01.Other")),
            ("playwright", pw().replace(b"DRAFT_01", b"case about DRAFT_01")),
        ]:
            with self.subTest(fmt=fmt, data=data), self.assertRaises(ValueError):
                check(fmt, data, POLICY)

    def test_project_identity(self):
        policy = dict(POLICY, projectName="chromium")
        self.assertEqual(1, check("playwright", pw(), policy))
        for data in [pw().replace(b"chromium", b"firefox"), pw().replace(b"projectName", b"other")]:
            with self.subTest(data=data), self.assertRaises(ValueError):
                check("playwright", data, policy)
        with self.assertRaises(ValueError):
            check("junit", junit(CASE), policy)

    def test_policy(self):
        for policy in [dict(POLICY, minimum=2), dict(POLICY, minimum=True),
                       dict(POLICY, required=[]), dict(POLICY, required=["DRAFT_01"] * 2)]:
            with self.subTest(policy=policy), self.assertRaises(ValueError):
                check("trx", TRX, policy)


if __name__ == "__main__":
    unittest.main()
