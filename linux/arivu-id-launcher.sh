#!/bin/sh
# Install a system-wide Arivu ID menu shortcut on Linux Mint/Xfce.
# Does not change Linux passwords, guest isolation, or user files.
set -eu
if [ "$(id -u)" -ne 0 ]; then
  printf '%s\n' 'Run with sudo: sudo sh arivu-id-launcher.sh' >&2
  exit 1
fi
install -d -m 0755 /usr/local/share/applications
cat > /usr/local/share/applications/arivu-id.desktop <<'DESKTOP'
[Desktop Entry]
Version=1.0
Type=Application
Name=Arivu ID
Name[ta]=அறிவு அடையாளம்
Name[si]=Arivu හැඳුනුම
Comment=Open your Arivu learning account
Exec=xdg-open https://thearivuinitiative.org/arivu-id.html
Icon=applications-education
Terminal=false
Categories=Education;Network;
DESKTOP
chmod 0644 /usr/local/share/applications/arivu-id.desktop
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database /usr/local/share/applications
fi
printf '%s\n' 'Arivu ID shortcut installed. Open the Education or Internet menu. Internet is required.'
