#!/bin/zsh
# Выложить MC HUB: код → main, сайт → gh-pages (GitHub Pages), APK → релиз на GitHub.
set -e
HERE=${0:A:h:h}
GH=~/CODE/hay-hunter/tools/gh/bin/gh
LOGIN=$($GH api user -q .login)
REPO="$LOGIN/mc-hub"
VER=$(grep -m1 "MC.VERSION" $HERE/web/js/util.js | sed -E "s/.*'([0-9.]+)'.*/\1/")
CRED=(-c credential.helper= -c "credential.helper=!$GH auth git-credential")
sed -i '' -E "s/\?v=[A-Za-z0-9.]+/?v=$VER/g" $HERE/web/index.html
printf '{"version": "%s"}\n' "$VER" > $HERE/web/version.json
$HERE/tools/build_apk.sh
cd $HERE
$GH repo view $REPO >/dev/null 2>&1 || $GH repo create $REPO --public --description "MC HUB — моды, шейдеры, скины и читы для Minecraft: Android-приложение и сайт"
git config user.name "$LOGIN"; git config user.email "$LOGIN@users.noreply.github.com"
git add -A
git commit -q -m "MC HUB $VER" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || true
git $CRED push -q "https://github.com/$REPO.git" main
SITE=$HERE/build/site
[ -n "$HERE" ] && rm -rf "$HERE/build/site"
cp -R $HERE/web $SITE && rm -f $SITE/_*.js
touch $SITE/.nojekyll
cd $SITE
git init -q -b gh-pages
git add -A
git -c user.name="$LOGIN" -c user.email="$LOGIN@users.noreply.github.com" commit -q -m "Сайт MC HUB $VER" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git $CRED push -q -f "https://github.com/$REPO.git" gh-pages
$GH api "repos/$REPO/pages" >/dev/null 2>&1 || $GH api -X POST "repos/$REPO/pages" -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null 2>&1 || true
cp $HERE/web/version.json $HERE/build/version.json
if $GH release view "v$VER" -R $REPO >/dev/null 2>&1; then
  $GH release upload "v$VER" $HERE/build/MCHub.apk $HERE/build/version.json -R $REPO --clobber
else
  $GH release create "v$VER" $HERE/build/MCHub.apk $HERE/build/version.json -R $REPO -t "MC HUB $VER" -n "Моды, шейдеры, скины и читы для Minecraft. Скачай MCHub.apk и установи на Android-телефон."
fi
echo "Код:    https://github.com/$REPO"
echo "Сайт:   https://$LOGIN.github.io/mc-hub/"
echo "APK:    https://github.com/$REPO/releases/latest/download/MCHub.apk"
