# Removes tracked .env files from git history (local only). Use with caution.
# Requires git installed. This rewrites history and is destructive; back up your repo before running.

if (-not (Test-Path ".git")) {
  Write-Error ".git not found. Run this from the repository root. Aborting."; exit 1
}

Write-Host "Removing tracked environment files from the current commit (if any) and rewriting history..."

# Remove tracked files from current index
git rm --cached --ignore-unmatch .env .env.local || $null

# Commit removal if necessary
if (git status --porcelain | Select-String "\.env") {
  git commit -m "chore: remove tracked env files from repository"
}

# Rewrite history to remove these files from all commits
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch .env .env.local .env.*" --prune-empty --tag-name-filter cat -- --all

# Remove refs to the original history
git for-each-ref --format="%(refname)" refs/original/ | ForEach-Object { git update-ref -d $_ }

# Expire reflog and run GC
git reflog expire --expire=now --all
git gc --prune=now --aggressive

Write-Host "History rewritten. Inspect repository state. If you have a remote, you'll need to force-push."
