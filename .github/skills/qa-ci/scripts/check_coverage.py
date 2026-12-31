"""Block a change that lowers the line coverage. It never asks for a certain number.

    python3 check_coverage.py LOWEST NAME REPORT [REPORT ...]

The reports are Cobertura files, from .NET, Vitest or Angular. A line counts as covered if any of them
covers it, so unit and integration tests add up. LOWEST is a JSON file with the lowest coverage: {"api": 41.5, "web": 60}

Exit code: 0 not lower, 1 blocked, 2 wrong usage. Coverage shows which code no test runs.
It doesn't show whether the tests would notice a fault. For that, use /qa-mutation.
"""
from collections import defaultdict
import json
import os
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

# Nobody writes tests for generated code or for tests.
NOT_COUNTED = re.compile(r"[/\\]((?i:obj|migrations|tests?|testing)|[\w.-]*[a-z.]Tests?)[/\\]|(?i:\.(g|designer|generated)\.cs)$")
TOLERANCE = 0.1  # in points, for rounding


def is_here(name, folders):
    path = re.sub(r"^/_\d*/", "", name)  # A build in a pipeline can put this in place of the repository's folder.
    return any(os.path.exists(os.path.join(folder, path)) for folder in folders)


def covered_lines(reports):
    here, elsewhere = defaultdict(dict), defaultdict(dict)
    for report in reports:
        root = ET.parse(report).getroot()
        folders = [*(source.text or "" for source in root.iter("source")), Path.cwd(), *Path.cwd().parents]
        for file in root.iter("class"):
            name = file.get("filename")
            if NOT_COUNTED.search(name):
                continue
            lines = here[name] if is_here(name, folders) else elsewhere[name]
            for line in file.iter("line"):
                number = int(line.get("number"))
                lines[number] = lines.get(number, False) or int(line.get("hits")) > 0
    # VSTest also measures libraries, some with 100,000 lines. Their files aren't in this repository.
    return here or elsewhere


def main(arguments):
    if len(arguments) < 3:
        print("Usage: python3 check_coverage.py LOWEST NAME REPORT [REPORT ...]", file=sys.stderr)
        return 2
    limits, name, *reports = arguments
    prefix = "::error title=Coverage::" if os.environ.get("GITHUB_ACTIONS") else ""
    try:
        with open(limits, encoding="utf-8") as file:
            lowest = json.load(file)[name]
        files = covered_lines(reports)
        total = sum(map(len, files.values()))
        percent = 100 * sum(sum(lines.values()) for lines in files.values()) / total
    except (OSError, ET.ParseError, ValueError, KeyError, ZeroDivisionError) as error:
        print(f"{prefix}Blocked: the coverage can't be read ({type(error).__name__}).")
        return 1
    result = f"{name}: {percent:.1f}% of {total} lines are covered. The lowest allowed is {lowest}%."
    if percent < lowest - TOLERANCE:
        print(f"{prefix}Blocked: {result} Test what this change adds.")
        return 1
    print(result + (f" Raise it to {int(percent)}." if percent >= lowest + 1 else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
