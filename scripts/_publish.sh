set -e
cd /tmp/g
npm run build >/dev/null 2>&1
cp -r dist/. docs/
touch docs/.nojekyll
git add -A
git -c user.name="Instinct" -c user.email="noreply@instinct.invalid" commit -q -m "$1"
T=$(cat /home/sandbox/.vault/github-token-2ddc96/password)
git -c http.extraHeader="Authorization: Basic $(printf 'x-access-token:%s' "$T" | base64 -w0)" push origin HEAD:refs/heads/arena/30e73a27-repo 2>&1 | sed "s/$T/***/g" | tail -2
git diff --name-status HEAD~1 | grep '^D' || echo no-deletions
git rev-parse --short HEAD
