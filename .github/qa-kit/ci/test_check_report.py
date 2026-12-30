import json
import unittest
from check_report import check
policy = {"minimum":1,"required":["DRAFT_01"]}
def junit(inner):
    return ("<testsuite>"+inner+"</testsuite>").encode()
case = '<testcase name="DRAFT_01 saves"/>'
trx = b'<TestRun xmlns="urn:example"><Results><UnitTestResult testName="App.Tests.DRAFT_01" outcome="Passed"/></Results><ResultSummary outcome="Completed"/></TestRun>'
def pw(status="expected",retry=0):
    test={"expectedStatus":"passed","status":status,"results":[{"status":"passed","retry":retry}]}
    return json.dumps({"stats":{"expected":1,"unexpected":0,"skipped":0,"flaky":0},"errors":[],"suites":[{"suites":[{"specs":[{"title":"DRAFT_01 saves","tests":[test],"ok":True}]}]}]}).encode()

class Gate(unittest.TestCase):
    def test_formats(self):
        for fmt,data in [("junit",junit(case)),("trx",trx),("playwright",pw())]:
            with self.subTest(fmt=fmt):
                self.assertEqual(1,check(fmt,data,policy))
    def test_blocked(self):
        for fmt,data in [("junit",junit(c)) for c in ["",case+case,case.replace("01","010"),case+"<skipped/>",case+"<failure/>",case+"<error/>"]] + [
            ("trx",trx.replace(b"Passed",b"NotExecuted")),("trx",trx.replace(b"Completed",b"Failed")),
            ("playwright",pw("flaky")),("playwright",pw(retry=1)),("playwright",pw("skipped"))]:
            with self.subTest(fmt=fmt,data=data):
                with self.assertRaises(ValueError):
                    check(fmt,data,policy)
    def test_minimum(self):
        with self.assertRaises(ValueError):
            check("trx",trx,dict(policy,minimum=2))
if __name__ == "__main__":
    unittest.main()
