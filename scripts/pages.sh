#!/bin/bash
set -euo pipefail
npm run build
touch dist/.nojekyll
git -C dist init -q --initial-branch=gh-pages
url=$(git remote get-url origin)
auth_git() {
  git -C dist -c credential.helper= -c 'credential.https://github.com.helper=!gh auth git-credential' "$@"
}
git -C dist remote add origin "$url"
if auth_git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
 auth_git fetch -q origin gh-pages
 git -C dist reset --mixed FETCH_HEAD
fi
git -C dist add .
git -C dist -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" commit -qm "Publish static canvas $(git rev-parse --short HEAD)"
auth_git push -q origin HEAD:gh-pages
