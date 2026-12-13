# Runs Claude Code on loop.md, one plan step per run. Stop it at any time with Ctrl+C.
$MAX_RUNS = 10

Set-Location $PSScriptRoot
$OutputEncoding = [System.Text.Encoding]::UTF8

# Only what a step needs: file edits, the four checks and local git. Pushing and deploying are refused.
$allowed = foreach ($shell in "Bash", "PowerShell") {
    foreach ($command in "npm run typecheck", "npm run lint", "npm test", "npm run build", "git status", "git diff:*", "git log:*", "git add:*", "git commit:*") {
        "$shell($command)"
    }
}
$refused = "Bash(git push:*)", "PowerShell(git push:*)", "Bash(vercel:*)", "PowerShell(vercel:*)"

function Test-Finished { (Get-Content PROGRESS.md -TotalCount 1) -cmatch '^\W*(DONE|STUCK)\b' }

for ($run = 1; $run -le $MAX_RUNS; $run++) {
    if (Test-Finished) { break }
    Write-Host "=== Run $run of $MAX_RUNS ==="
    Get-Content -Raw -Encoding UTF8 loop.md | claude -p --permission-mode acceptEdits --allowedTools $allowed --disallowedTools $refused
    if ($LASTEXITCODE -ne 0) { Write-Host "Claude exited with an error. Stopping."; break }
}

if (Test-Finished) { Write-Host "Stopped: $(Get-Content PROGRESS.md -TotalCount 1)" }
