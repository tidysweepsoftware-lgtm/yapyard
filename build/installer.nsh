; The maker's name at the bottom of the setup window.
!macro customHeader
  BrandingText "TidySweep Software"
!macroend

; The first versions were called P2P Chat and lived in a folder with that name.
!macro customInit
  ; An update from inside the app stays where the app is, because the firewall permission belongs to that place.
  ${ifNot} ${isUpdated}
    ${StrContains} $0 "Programs\P2P Chat" "$INSTDIR"
    ${if} $0 != ""
      StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Yapyard"
    ${endIf}
  ${endIf}
!macroend

; Invite links (yapyard://, and p2pchat:// from the first versions) open the app. Removed again by the uninstaller.
!macro linkKey NAME
  WriteRegStr HKCU "Software\Classes\${NAME}" "" "URL:Yapyard invite"
  WriteRegStr HKCU "Software\Classes\${NAME}" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\${NAME}\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Classes\${NAME}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend
; Friends connect straight to this PC, so Windows Firewall has to let Yapyard through. That needs Windows' permission once,
; not again for updates. After a No everything else still works, and the app offers it again when a connection fails.
!define NET '"$SYSDIR\netsh.exe"'
!define EXE '$INSTDIR\${APP_EXECUTABLE_FILENAME}'
!macro hasRule
  nsExec::Exec '"$SYSDIR\cmd.exe" /s /c ""$SYSDIR\netsh.exe" advfirewall firewall show rule name="${PRODUCT_NAME}" verbose | "$SYSDIR\find.exe" /i "${EXE}""'
  Pop $0
!macroend
!macro customInstall
  !insertmacro linkKey "yapyard"
  !insertmacro linkKey "p2pchat"
  ${ifNot} ${Silent}
    !insertmacro hasRule
    ${if} $0 != 0
      MessageBox MB_OK|MB_ICONINFORMATION "One last step: Windows Firewall.$\r$\n$\r$\nYour friends connect straight to this PC, so Windows Firewall has to let ${PRODUCT_NAME} through. Windows asks for permission next. Please choose Yes." /SD IDOK
      ExecShellWait "runas" "$SYSDIR\cmd.exe" '/s /c "${NET} advfirewall firewall delete rule name=all program="${EXE}" & ${NET} advfirewall firewall add rule name="${PRODUCT_NAME}" dir=in action=allow program="${EXE}" protocol=udp profile=any enable=yes & ${NET} advfirewall firewall add rule name="${PRODUCT_NAME}" dir=in action=allow program="${EXE}" protocol=tcp profile=any enable=yes"' SW_HIDE
      ClearErrors
    ${endIf}
  ${endIf}
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ; People who want to start clean look for the folders and delete them by hand. So it asks, and says what happens. An update and a silent run never delete anything.
    ${if} ${Cmd} `MessageBox MB_YESNO|MB_ICONQUESTION "Keep your ${PRODUCT_NAME} account on this PC?$\r$\n$\r$\nYes: your account, servers and messages are there again when you install ${PRODUCT_NAME} the next time.$\r$\n$\r$\nNo: they are deleted from this PC for good. Nobody can bring them back." /SD IDYES IDNO`
      RMDir /r "$APPDATA\${PRODUCT_NAME}"
      RMDir /r "$LOCALAPPDATA\TidySweep Software\${PRODUCT_NAME} account"
    ${endIf}
    DeleteRegKey HKCU "Software\Classes\yapyard"
    DeleteRegKey HKCU "Software\Classes\p2pchat"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${PRODUCT_NAME}"
    ${ifNot} ${Silent}
      !insertmacro hasRule
      ${if} $0 == 0
        ExecShellWait "runas" "$SYSDIR\cmd.exe" '/s /c "${NET} advfirewall firewall delete rule name=all program="${EXE}""' SW_HIDE
        ClearErrors
      ${endIf}
    ${endIf}
  ${endIf}
!macroend
