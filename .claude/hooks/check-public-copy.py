#!/usr/bin/env python3
"""After Claude edits a public file (.html, .js, .css), check it for wording
that must never go live. Exit 2 makes Claude fix it before carrying on."""
import json, re, sys

try:
    path = json.load(sys.stdin).get("tool_input", {}).get("file_path", "")
except Exception:
    sys.exit(0)
if not path.endswith((".html", ".js", ".css")):
    sys.exit(0)
try:
    text = open(path, encoding="utf-8", errors="ignore").read()
except OSError:
    sys.exit(0)

checks = [
    (re.compile(r"\bsurveyors?\b|\bchartered\b", re.I),
     "mentions being a surveyor or chartered. Public pages never say this."),
    (re.compile("[\U0001F000-\U0001FAFF☀-➿️]"),
     "contains an emoji. The site uses none."),
]
problems = []
for n, line in enumerate(text.splitlines(), 1):
    for pat, why in checks:
        if pat.search(line):
            problems.append(f"line {n} {why}")
if problems:
    print(f"{path}:\n- " + "\n- ".join(problems) + "\nFix these before you carry on.", file=sys.stderr)
    sys.exit(2)
