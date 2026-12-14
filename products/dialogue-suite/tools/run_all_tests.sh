#!/usr/bin/env bash
# Runs every offline check in the kit. No Unreal Engine required.
#
#   ./tools/run_all_tests.sh
#
# Exit 0 = everything in the toolchain is consistent.

set -uo pipefail
cd "$(dirname "$0")/.."

FAILED=0
pass() { printf '  \033[92m✓\033[0m %s\n' "$1"; }
fail() { printf '  \033[91m✗\033[0m %s\n' "$1"; FAILED=1; }

echo "=============================================================="
echo "  Dialogue Suite Pro — offline test suite"
echo "=============================================================="

# 1. choice grammar -----------------------------------------------------------
echo
echo "1. Choice grammar (17 delimiter edge cases)"
if python3 tools/test_choice_grammar.py > /tmp/grammar.log 2>&1; then
  pass "$(tail -1 /tmp/grammar.log)"
else
  fail "choice grammar regressions — run: python3 tools/test_choice_grammar.py"
  sed -n '/FAIL/,+2p' /tmp/grammar.log
fi

# 2. shipped sample dialogues -------------------------------------------------
echo
echo "2. Shipped sample dialogues"
for csvfile in plugin/Content/Dialogue/*.csv; do
  [ -e "$csvfile" ] || continue
  name=$(basename "$csvfile")
  if python3 tools/test_csv_roundtrip.py "$csvfile" > /tmp/csv.log 2>&1; then
    pass "$name — $(grep -o 'nodes: [0-9]*' /tmp/csv.log | head -1), 0 errors"
  else
    fail "$name failed validation"
    grep '✖' /tmp/csv.log | head -5
  fi
done

# 3. validator catches deliberate breakage ------------------------------------
echo
echo "3. Validator still rejects broken input"
BROKEN=$(mktemp /tmp/DS_Broken_XXXX.csv)
cat > "$BROKEN" <<'BROKEN_CSV'
NodeId,Type,Speaker,Text,Next,Choices,Event,ForceRTL,EnterConditions
N_1,Line,A,"Hello.",N_MISSING,,,0,
N_1,Line,A,"Duplicate id.",N_3,,,0,
N_2,Choice,A,"Pick.",,"badchoice|c2=OK>N_1",,0,
N_4,Line,A,"Orphan ending with no next.",,,,0,
BROKEN_CSV
if python3 tools/test_csv_roundtrip.py "$BROKEN" > /tmp/broken.log 2>&1; then
  fail "validator accepted a file with 5 obvious defects"
else
  COUNT=$(grep -c '✖' /tmp/broken.log)
  if [ "$COUNT" -ge 4 ]; then
    pass "caught $COUNT defects and exited non-zero"
  else
    fail "only caught $COUNT defects (expected 4+)"
  fi
fi
rm -f "$BROKEN"

# 4. documentation integrity --------------------------------------------------
echo
echo "4. Documentation"
if python3 tools/check_docs.py > /tmp/docs.log 2>&1; then
  pass "$(tail -1 /tmp/docs.log | sed 's/^OK — //')"
else
  fail "documentation has broken links or orphans"
  cat /tmp/docs.log
fi

# 5. Unreal C++ static checks ------------------------------------------------
echo
echo "5. Unreal C++ static checks"
if python3 tools/static_check.py > /tmp/static.log 2>&1; then
  pass "delegates, reflection, module wiring, includes"
else
  fail "static checks found problems — run: python3 tools/static_check.py"
  grep 'x ' /tmp/static.log | head -10
fi

# 6. Fab submission preflight -------------------------------------------------
echo
echo "6. Fab submission preflight"
if python3 tools/preflight.py > /tmp/preflight.log 2>&1; then
  pass "$(grep -E '^\s+[0-9]+ passed' /tmp/preflight.log | sed 's/^ *//')"
else
  fail "preflight has blocking errors — run: python3 tools/preflight.py"
  grep '✗' /tmp/preflight.log | head -10
fi

# summary ---------------------------------------------------------------------
echo
echo "--------------------------------------------------------------"
if [ "$FAILED" -eq 0 ]; then
  echo "  \033[92mALL TESTS PASSED\033[0m"
  echo "--------------------------------------------------------------"
  exit 0
fi
echo "  \033[91mFAILURES ABOVE\033[0m"
echo "--------------------------------------------------------------"
exit 1
