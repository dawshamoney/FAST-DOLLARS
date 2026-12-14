# Validate every dialogue in CI

Ship a broken dialogue once and you learn this lesson.

```yaml
# .github/workflows/dialogue.yml
name: Validate dialogues
on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Validate CSV files
        run: python3 tools/test_csv_roundtrip.py
```

The validator exits non-zero on any structural error, so the pull request fails
before a reviewer ever sees it.

**What it catches:** duplicate node ids, broken targets, choice nodes with no choices,
dead-end lines, unreachable nodes, empty conditions, and Arabic text with `ForceRTL=0`.

**What it cannot catch:** whether the writing is any good. That is still your job.
