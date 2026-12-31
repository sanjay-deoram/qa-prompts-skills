"""Tests for the coverage check. Run: python3 -B tests/test_check_coverage.py

The samples have the same shape as Cobertura files from .NET, Vitest and Angular.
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
from check_coverage import main  # noqa: E402


def cobertura(**files):
    """Each file is a list with the number of hits for line 1, 2, 3 and so on."""
    classes = "".join(
        f'<class name="{name}" filename="{name.replace("__", "/")}.cs"><methods/><lines>'
        + "".join(f'<line number="{number}" hits="{hits}"/>' for number, hits in enumerate(lines, 1))
        + "</lines></class>" for name, lines in files.items())
    return f'<coverage line-rate="0"><packages><package name="a"><classes>{classes}</classes></package></packages></coverage>'


class CoverageCheck(unittest.TestCase):
    def run_main(self, lowest, *reports, name="api", env=None):
        with tempfile.TemporaryDirectory() as folder, mock.patch.dict(os.environ, env or {}, clear=True):
            limits = Path(folder, "lowest-coverage.json")
            limits.write_text(lowest if isinstance(lowest, str) else json.dumps({"api": lowest}), encoding="utf-8")
            paths = []
            for index, report in enumerate(reports):
                paths.append(Path(folder, f"{index}.xml"))
                if report is not None:
                    paths[-1].write_text(report, encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()) as output:
                return main([str(limits), name, *map(str, paths)]), output.getvalue()

    def test_coverage_may_rise_but_not_fall(self):
        half = cobertura(Draft=[1, 0])
        self.assertEqual((0, "api: 50.0% of 2 lines are covered. The lowest allowed is 50%.\n"), self.run_main(50, half))
        self.assertEqual((0, "api: 50.0% of 2 lines are covered. The lowest allowed is 40%. Raise it to 50.\n"), self.run_main(40, half))
        self.assertEqual((1, "Blocked: api: 50.0% of 2 lines are covered. The lowest allowed is 51%. Test what this change adds.\n"),
                         self.run_main(51, half))

    def test_rounding_doesnt_block(self):
        third = cobertura(Draft=[1, 0, 0])
        self.assertEqual(0, self.run_main(33.4, third)[0])
        self.assertEqual(1, self.run_main(33.5, third)[0])

    def test_reports_add_up(self):
        unit, integration = cobertura(Draft=[1, 0, 0], Rule=[2]), cobertura(Draft=[0, 3, 0])
        self.assertIn("api: 75.0% of 4 lines", self.run_main(0, unit, integration)[1])

    def test_generated_code_doesnt_count(self):
        report = cobertura(Draft=[1], src__Api__obj__Debug__Generated=[0, 0], src__Api__Migrations__First=[0])
        self.assertIn("api: 100.0% of 1 lines", self.run_main(0, report)[1])

    def test_tests_and_libraries_dont_count(self):
        src = "/examples/drafts/src/Drafts.Domain/"
        root = str(Path(__file__).resolve().parents[1])
        test = root + "/examples/drafts/tests/Drafts.UnitTests/QuantityPolicyTests"
        library = "/_/src/Docker.DotNet/DockerClient"
        for own in (root + src, "/_" + src):  # The second one is how a build in a pipeline can name it.
            with self.subTest(own=own):
                report = cobertura(**{own + "QuantityPolicy": [1, 0], own + "Draft": [1, 1], test: [1] * 50, library: [0] * 1000})
                self.assertIn("api: 75.0% of 4 lines", self.run_main(0, report)[1])

    def test_unreadable_input_blocks(self):
        good = cobertura(Draft=[1])
        for lowest, report, name in [(0, None, "api"), (0, "", "api"), (0, "<a", "api"), (0, good, "web"),
                                     ("{", good, "api"), (0, cobertura(), "api")]:
            with self.subTest(lowest=lowest, report=report, name=name):
                code, output = self.run_main(lowest, report, name=name, env={"GITHUB_ACTIONS": "true"})
                self.assertEqual(1, code)
                self.assertTrue(output.startswith("::error title=Coverage::Blocked: the coverage can't be read ("), output)

    def test_wrong_usage(self):
        with contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(2, main(["lowest-coverage.json", "api"]))


if __name__ == "__main__":
    unittest.main()
