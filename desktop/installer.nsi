Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "Enigma Studio"
OutFile "../build/Enigma-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Enigma Studio"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "../build/icon.ico"
!define MUI_UNICON "../build/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Enigma.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK "Enigma Studio requires 64-bit Windows."
    Abort
  ${EndIf}
FunctionEnd

Section "Enigma Studio"
  SetOutPath "$INSTDIR"
  File "../build/windows/Enigma.exe"
  File "../build/windows/*.dll"
  File "../build/windows/WebView2-LICENSE.txt"
  SetOutPath "$INSTDIR\web"
  File "../build/windows/web/*"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Enigma Studio.lnk" "$INSTDIR\Enigma.exe"
  CreateShortcut "$DESKTOP\Enigma Studio.lnk" "$INSTDIR\Enigma.exe"
  WriteRegStr HKCU "Software\Classes\Enigma.Studio" "" "Enigma document"
  WriteRegStr HKCU "Software\Classes\Enigma.Studio\DefaultIcon" "" '"$INSTDIR\Enigma.exe",0'
  WriteRegStr HKCU "Software\Classes\Enigma.Studio\shell\open\command" "" '"$INSTDIR\Enigma.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\.enigma\OpenWithProgids" "Enigma.Studio" ""
  !define APPKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\EnigmaStudio"
  WriteRegStr HKCU "${APPKEY}" "DisplayName" "Enigma Studio"
  WriteRegStr HKCU "${APPKEY}" "DisplayVersion" "1.0.0"
  WriteRegStr HKCU "${APPKEY}" "DisplayIcon" "$INSTDIR\Enigma.exe"
  WriteRegStr HKCU "${APPKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${APPKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${APPKEY}" "NoRepair" 1
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Section "Uninstall"
  DeleteRegValue HKCU "Software\Classes\.enigma\OpenWithProgids" "Enigma.Studio"
  DeleteRegKey HKCU "Software\Classes\Enigma.Studio"
  DeleteRegKey HKCU "${APPKEY}"
  Delete "$DESKTOP\Enigma Studio.lnk"
  Delete "$SMPROGRAMS\Enigma Studio.lnk"
  Delete "$INSTDIR\Enigma.exe"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\WebView2-LICENSE.txt"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$INSTDIR\web\index.*"
  Delete "$INSTDIR\web\trace.worker.js"
  Delete "$INSTDIR\web\work-sans-*"
  Delete "$INSTDIR\web\icon.svg"
  RMDir "$INSTDIR\web"
  RMDir "$INSTDIR"
SectionEnd
