#!/bin/zsh

cd "$(dirname "$0")" || exit 1

echo ""
echo "Go Smart Job Importer - GitHub Upload"
echo "===================================="
echo ""
echo "Important:"
echo "1. Delete the GitHub token that was visible in your screenshot."
echo "2. Create a NEW token."
echo "3. When Git asks for Username, type: tomgduncan1999"
echo "4. When Git asks for Password, paste the NEW token."
echo ""
read "reply?Press Enter when you are ready..."

git init
git add .

if ! git diff --cached --quiet; then
  git commit -m "Initial Go Smart Job Importer"
else
  echo "Nothing new to commit."
fi

git branch -M main
git remote remove origin 2>/dev/null
git remote add origin https://github.com/tomgduncan1999/http-localhost-3000.git

echo ""
echo "Uploading to GitHub now..."
echo ""
git push -u origin main

echo ""
echo "If the upload worked, refresh:"
echo "https://github.com/tomgduncan1999/http-localhost-3000"
echo ""
read "done?Press Enter to close this window..."
