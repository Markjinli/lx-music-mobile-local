#!/usr/bin/env bash
# Build the manifest-only fixture once. Reuse the bundled APK across releases.
# A rebuilt fixture has a new certificate. Uninstall any previous test app first.
set -euo pipefail
cd "$(dirname "$0")"
framework=${1:?Pass the path to android.jar or framework-res.apk}
out=../app/src/main/assets/install-test.apk
tmp=$(mktemp -d)
trap 'rm -rf -- "${tmp:?}"' EXIT
aapt2 link -I "$framework" --manifest AndroidManifest.xml -o "$tmp/unsigned.apk"
zipalign 4 "$tmp/unsigned.apk" "$tmp/aligned.apk"
export TEST_STORE_PASS=$(openssl rand -hex 24)
keytool -genkeypair -alias test -keyalg RSA -keysize 2048 -validity 10000 \
  -dname 'CN=M Music Install Test' -keystore "$tmp/test.p12" -storepass:env TEST_STORE_PASS
apksigner sign --ks "$tmp/test.p12" --ks-pass env:TEST_STORE_PASS \
  --v4-signing-enabled false --out "$tmp/test.apk" "$tmp/aligned.apk"
apksigner verify "$tmp/test.apk"
mkdir -p "$(dirname "$out")"
cp "$tmp/test.apk" "$out"
