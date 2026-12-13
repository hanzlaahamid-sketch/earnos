#!/usr/bin/env bash
# Runs Claude Code on loop.md, one plan step per run. Stop it at any time with Ctrl+C.
MAX_RUNS=10

cd "$(dirname "$0")" || exit 1

# Only what a step needs: file edits, the four checks and local git. Pushing and deploying are refused.
allowed=("Bash(npm run typecheck)" "Bash(npm run lint)" "Bash(npm test)" "Bash(npm run build)"
  "Bash(git status)" "Bash(git diff:*)" "Bash(git log:*)" "Bash(git add:*)" "Bash(git commit:*)")
refused=("Bash(git push:*)" "Bash(vercel:*)")

finished() { head -n 1 PROGRESS.md | grep -Eq '^[^A-Za-z]*(DONE|STUCK)\b'; }

for ((run = 1; run <= MAX_RUNS; run++)); do
  finished && break
  echo "=== Run $run of $MAX_RUNS ==="
  claude -p --permission-mode acceptEdits --allowedTools "${allowed[@]}" --disallowedTools "${refused[@]}" < loop.md ||
    { echo "Claude exited with an error. Stopping."; break; }
done

finished && echo "Stopped: $(head -n 1 PROGRESS.md)"
