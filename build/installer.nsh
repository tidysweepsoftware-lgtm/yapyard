; The first versions were called P2P Chat and lived in a folder with that name.
!macro customInit
  ${StrContains} $0 "Programs\P2P Chat" "$INSTDIR"
  ${if} $0 != ""
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Yapyard"
  ${endIf}
!macroend

; Invite links (yapyard://, and p2pchat:// from the first versions) open the app. Removed again by the uninstaller.
!macro linkKey NAME
  WriteRegStr HKCU "Software\Classes\${NAME}" "" "URL:Yapyard invite"
  WriteRegStr HKCU "Software\Classes\${NAME}" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\${NAME}\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Classes\${NAME}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend
!macro customInstall
  !insertmacro linkKey "yapyard"
  !insertmacro linkKey "p2pchat"
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegKey HKCU "Software\Classes\yapyard"
    DeleteRegKey HKCU "Software\Classes\p2pchat"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${PRODUCT_NAME}"
  ${endIf}
!macroend
