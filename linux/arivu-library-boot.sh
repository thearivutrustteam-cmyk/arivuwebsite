#!/bin/sh
# Arivu public library boot setup for Mint Xfce. Run on one test PC first.
set -eu
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo."; exit 1; }
command -v lightdm >/dev/null && [ -x /usr/sbin/guest-account ] && command -v startxfce4 >/dev/null || { echo "LightDM guest-account or Xfce missing. No login settings changed."; exit 1; }
apt-get update
apt-get install -y zenity locales fonts-noto-core language-pack-ta language-pack-si
locale-gen en_US.UTF-8 ta_LK si_LK
for locale in en_US.UTF-8 ta_LK.UTF-8 si_LK.UTF-8; do
  LC_ALL="$locale" locale charmap 2>/dev/null | grep -qx UTF-8 || { echo "Locale not ready: $locale"; exit 1; }
done
install -d -m 0755 /usr/local/bin /usr/share/xsessions /etc/lightdm/lightdm.conf.d /usr/local/share/applications
cat > /usr/local/bin/arivu-library-session <<'SESSION'
#!/bin/sh
# This runs as the logged-in user, not root.
case "$(id -un)" in
  guest-*) ;;
  *) exec startxfce4 ;;
esac
choice=$(LC_ALL=en_US.UTF-8 zenity --list --radiolist --title="Arivu | Language" --text="Choose your language / உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் / ඔබේ භාෂාව තෝරන්න" --column="Select" --column="Language" TRUE "English" FALSE "தமிழ்" FALSE "සිංහල" --width=460 --height=300 --timeout=90 2>/dev/null) || choice=English
unset LC_ALL LC_MESSAGES LC_CTYPE LC_COLLATE LC_TIME LC_NUMERIC LC_MONETARY LC_PAPER LC_NAME LC_ADDRESS LC_TELEPHONE LC_MEASUREMENT LC_IDENTIFICATION
case "$choice" in
  தமிழ்) LANG=ta_LK.UTF-8; LANGUAGE=ta:en ;;
  සිංහල) LANG=si_LK.UTF-8; LANGUAGE=si:en ;;
  *) LANG=en_US.UTF-8; LANGUAGE=en ;;
esac
export LANG LANGUAGE
if command -v dbus-update-activation-environment >/dev/null && [ -n "${DBUS_SESSION_BUS_ADDRESS:-}" ]; then
  dbus-update-activation-environment LANG LANGUAGE >/dev/null 2>&1 || :
fi
exec startxfce4
SESSION
chmod 0755 /usr/local/bin/arivu-library-session
cat > /usr/share/xsessions/arivu-library.desktop <<'DESKTOP'
[Desktop Entry]
Name=Arivu Library
Comment=Temporary library session with language selection
Exec=/usr/local/bin/arivu-library-session
TryExec=/usr/local/bin/arivu-library-session
Type=Application
DesktopNames=XFCE
DESKTOP
chmod 0644 /usr/share/xsessions/arivu-library.desktop
cat > /usr/local/share/applications/arivu-id.desktop <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Arivu ID
Name[ta]=அறிவு அடையாளம்
Name[si]=Arivu හැඳුනුම
Exec=xdg-open https://thearivuinitiative.org/arivu-id.html
Icon=applications-education
Terminal=false
Categories=Education;Network;
DESKTOP
chmod 0644 /usr/local/share/applications/arivu-id.desktop
conf=/etc/lightdm/lightdm.conf.d/99-arivu-library-boot.conf
if [ -e "$conf" ]; then cp -a "$conf" "$conf.previous"; fi
cat > "$conf" <<'CONF'
[Seat:*]
allow-guest=true
greeter-allow-guest=true
greeter-show-manual-login=true
allow-user-switching=true
guest-session=arivu-library
autologin-user=
autologin-guest=true
autologin-user-timeout=10
autologin-session=arivu-library
CONF
chmod 0644 "$conf"
if ! lightdm --show-config; then
  echo "Could not read LightDM configuration; restoring prior settings."
  if [ -e "$conf.previous" ]; then mv "$conf.previous" "$conf"; else rm -f "$conf"; fi
  exit 1
fi
echo "Inspect the effective configuration above for autologin-guest=true, empty autologin-user, and guest-session=arivu-library. If overridden, do not reboot yet."
echo "Reboot only after verifying guest isolation and administrator access. The greeter gives 10 seconds for staff login."
echo "Undo via administrator terminal: sudo rm /etc/lightdm/lightdm.conf.d/99-arivu-library-boot.conf ; sudo reboot"
