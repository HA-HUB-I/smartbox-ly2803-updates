#!/bin/sh
# Read-only sampling. The HTTP server serves only the small snapshot in tmpfs.
out=/tmp/ota/www/js/bgdiag.txt
[ -d /tmp/ota/www/js ] || exit 0
lock=/tmp/bgdiag.lock
mkdir "$lock" 2>/dev/null || exit 0
trap 'rm -f "$lock/next"; rmdir "$lock"' EXIT
trap 'exit 0' HUP TERM INT
last= tick=0
while :; do
 read -r up rest </proc/uptime || exit 0
 usb=unknown
 for file in /sys/class/udc/*/state /sys/class/android_usb/android0/state; do
  [ -r "$file" ] || continue
  read -r usb <"$file" && break
 done
 case "$usb" in *[!A-Za-z0-9_\ -]*|'') usb=unknown;; esac
 wifi=unknown
 if [ -r /sys/class/net/wlan0/operstate ]; then
  read -r wifi </sys/class/net/wlan0/operstate || wifi=unknown
 fi
 aa=unknown
 if command -v pidof >/dev/null 2>&1; then
  aa=$(pidof raaservice 2>/dev/null) || aa=absent
 fi
 mode=carplay
 [ ! -f /mnt/UDISK/ly_linktype_aa ] || mode=android
 state="mode=$mode aa_pid=$aa usb=$usb wifi=$wifi"
 if [ "$state" != "$last" ] || [ "$tick" -ge 15 ]; then
  {
   if [ -s "$out" ]; then tail -n 119 "$out" || exit 0; fi
   printf 't=%s %s\n' "$up" "$state"
  } >"$lock/next" || exit 0
  mv -f "$lock/next" "$out" || exit 0
  last=$state
  tick=0
 fi
 sleep 1 || exit 0
 tick=$((tick+1))
done
