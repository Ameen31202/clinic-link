# PowerShell remove-git-secrets script (safe-ish)
if (-not (Test-Path ".git")) { Write-Error ".git not found. Aborting."; exit 1 }
Write-Host "Removing tracked env files from index if present..."
try { git rm --cached --ignore-unmatch .env .env.local .env.* } catch {}

$porcelain = (& git status --porcelain) -join "`n"
if ($porcelain -match '\.env') {
  try { git commit -m "chore: remove tracked env files from repository" } catch { Write-Host "Commit failed: $_" }
} else {
  Write-Host "No tracked .env files staged for removal."
}

Write-Host "Rewriting history to purge these files from all commits... (this may take time)"
& git filter-branch --force --index-filter 'git rm --cached --ignore-unmatch .env .env.local .env.*' --prune-empty --tag-name-filter cat -- --all

Write-Host "Cleaning up refs and optimizing repository..."
& git for-each-ref --format='%(refname)' refs/original/ | ForEach-Object { git update-ref -d $_ }
& git reflog expire --expire=now --all
& git gc --prune=now --aggressive

Write-Host "History rewrite complete. If you have a remote, force-push with: git push --force --all && git push --force --tags"
