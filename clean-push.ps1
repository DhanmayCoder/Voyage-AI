# =====================================================
# Clean Push Script - Resets git history and pushes
# only the files allowed by .gitignore
# =====================================================

$repoUrl = "https://github.com/DhanmayCoder/Voyage-AI.git"
$branch  = "main"

Write-Host "`n[1/5] Deleting old .git folder..." -ForegroundColor Yellow
Remove-Item -Recurse -Force ".git"

Write-Host "[2/5] Initialising fresh git repo..." -ForegroundColor Yellow
git init
git branch -M $branch

Write-Host "[3/5] Staging files (node_modules, .next etc. will be skipped by .gitignore)..." -ForegroundColor Yellow
git add .

Write-Host "[4/5] Creating initial commit..." -ForegroundColor Yellow
git commit -m "Initial commit"

Write-Host "[5/5] Adding remote and pushing..." -ForegroundColor Yellow
git remote add origin $repoUrl
git push -u origin $branch --force

Write-Host "`nDone! Check your repo at: $repoUrl" -ForegroundColor Green
