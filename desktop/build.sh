#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run desktop:bundle
sdk=1.0.3537.50
pkg="build/webview2-$sdk.zip"
if [[ ! -f "$pkg" ]]; then
  curl -fLsS "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdk/microsoft.web.webview2.$sdk.nupkg" -o "$pkg"
fi
echo "5ea526bbd728adda0da4d31219267e96460494a427e4894c4e09d9f320f4b9aa  $pkg" | sha256sum -c -
unzip -qo "$pkg" -d build/webview2
dest=build/windows
cp build/webview2/lib/net462/Microsoft.Web.WebView2.{Core,WinForms}.dll "$dest/"
cp build/webview2/runtimes/win-x64/native/WebView2Loader.dll "$dest/"
cp build/webview2/LICENSE.txt "$dest/WebView2-LICENSE.txt"
node -e 'require("sharp")("app/icon.svg",{density:576}).resize(256).png().toFile("build/icon.png")'
convert build/icon.png -define icon:auto-resize=256,128,64,48,32,16 build/icon.ico
mcs -target:winexe -platform:x64 -optimize+ -win32icon:build/icon.ico \
  -out:"$dest/Enigma.exe" -r:System.Drawing -r:System.Windows.Forms \
  -r:"$dest/Microsoft.Web.WebView2.Core.dll" -r:"$dest/Microsoft.Web.WebView2.WinForms.dll" desktop/Enigma.cs
makensis -V2 desktop/installer.nsi
sha256sum build/Enigma-Setup-x64.exe
