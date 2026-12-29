# Resolve the installed bundle by identity, including previously named Mac previews.
find_desktop() {
  found=''
  for cli in /Applications/*.app/Contents/Resources/bin/orca; do
    [ -x "$cli" ] || continue
    contents=${cli%/Resources/bin/orca}
    plist="$contents/Info.plist"
    id=$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$plist" 2>/dev/null) || continue
    [ "$id" = 'app.orca-fork.slim' ] || continue
    executable=$(/usr/bin/plutil -extract CFBundleExecutable raw -o - "$plist") || continue
    case "$executable" in ''|*/*|.|..) continue ;; esac
    [ -x "$contents/MacOS/$executable" ] || continue
    if [ -n "$found" ]; then
      echo '检测到多个 nanorca 安装，请在 /Applications 只保留一个版本。' >&2
      return 1
    fi
    found="$contents/MacOS/$executable"
  done
  if [ -z "$found" ]; then
    echo '请先将 nanorca 桌面版安装到 /Applications。' >&2
    return 1
  fi
  printf '%s\n' "$found"
}
