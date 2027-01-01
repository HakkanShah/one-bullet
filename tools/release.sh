#!/usr/bin/env bash
# Builds the signed app and makes a GitHub release that phones update from. usage: tools/release.sh "What is new"
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -ge 1 ] || { echo 'Say what is new: tools/release.sh "New world: Harbor"'; exit 1; }
[ -f android/key.properties ] || { echo "android/key.properties is missing. Without the release key, phones refuse the update."; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
name=$(sed -n "s/.*'name_') ?: '\([^']*\)'.*/\1/p" android/app/build.gradle); tag="v$name"
[ -n "$name" ] || { echo "No version name found in android/app/build.gradle."; exit 1; }
if gh release view "$tag" >/dev/null 2>&1; then echo "$tag is already out. Raise versionCode and versionName first."; exit 1; fi
(cd android && ./gradlew --console=plain -q :app:assembleRelease)
mkdir -p android/build; apk="android/build/OneBullet-$name.apk"; cp android/app/build/outputs/apk/release/app-release.apk "$apk"
signer=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)/apksigner
"$signer" verify --print-certs "$apk" | grep -qi c40f5f1f9029679650829f0c129e8cb099f42357a4774a140a3c529f04273381 || { echo "This APK is signed with another key. Phones would refuse it."; exit 1; }
git push origin HEAD
gh release create "$tag" "$apk" --title "One Bullet $name" --notes "$1" --latest
echo "$tag is out. Phones find it within a day, or at once from Settings."
