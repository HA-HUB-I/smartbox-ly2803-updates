#!/bin/sh
# Run only from volatile storage. Unlink the private copy after sh has opened it.
case "$1" in
 /tmp/bg-run.[0-9]*) if [ "$0" = "$1/diag" ]; then rm -f "$0"; rmdir "$1"; fi ;;
esac
cd / || exit 0
idle() {
 monitored=no
 [ ! -e /mnt/UDISK/bg-diag.off ] || return 1
 for flag in /sys/class/misc/ly_misc_dev/ly/update /sys/devices/virtual/misc/ly_misc_dev/ly/update; do
  [ -r "$flag" ] || continue
  value=
  read -r value <"$flag" || :
  case "$value" in
   0|ly_update_status=0) monitored=yes; return 0 ;;
   [1-9]*|ly_update_status=[1-9]*) return 1 ;;
  esac
 done
 # No readable state: stay in RAM and never use persistent writes.
 return 0
}
idle || exit 0
out=/tmp/ota/www/js/bgdiag.txt
[ -d /tmp/ota/www/js ] || exit 0
lock=/tmp/bgdiag.lock
mkdir "$lock" 2>/dev/null || exit 0
trap 'rm -f "$lock/next"; rmdir "$lock"' EXIT
trap 'exit 0' HUP TERM INT
# Summarise selected kernel events. Never export raw messages.
boot=unknown
if [ -r /proc/sys/kernel/random/boot_id ]; then
 read -r uuid </proc/sys/kernel/random/boot_id
 boot=$(printf '%s' "$uuid" | cut -c1-8)
 case "$boot" in ''|*[!0-9a-f]*) boot=unknown;; esac
fi
pstore=unknown
if [ -d /sys/fs/pstore ]; then
 pstore=empty
 for entry in /sys/fs/pstore/*; do
  if [ -f "$entry" ]; then pstore=present; break; fi
 done
fi
kernel=unknown
check_kernel() {
 kernel=$(dmesg 2>/dev/null | awk '
 NR==1 { k="none" }
 /Out of memory:|oom-kill:|Killed process .*raaservice/ { k="oom" }
 /watchdog.*(lockup|timed out)|[Ww]atchdog reset/ { k="watchdog" }
 /raaservice.*(segfault|unhandled fault)/ { k="aa_fault" }
 /Kernel panic|Oops:/ { k="oops" }
 END { print (NR ? k : "unknown") }')
 [ -n "$kernel" ] || kernel=unknown
}
store=/mnt/UDISK/.smartbox-bg05
prev=/tmp/ota/www/js/bgprev.txt
saved=0
lastsave=-10
persist=off
if [ "$monitored" = yes ] && [ -f /mnt/UDISK/bg-persist.on ] && [ ! -L /mnt/UDISK/bg-persist.on ] && [ -r /proc/mounts ] && [ ! -L "$store" ] && grep -q ' /mnt/UDISK ' /proc/mounts &&
 df -k /mnt/UDISK | awk 'END { exit !($4+0 >= 256) }' &&
 (mkdir -m 700 "$store" 2>/dev/null || [ -d "$store" ]); then
 persist=ready
 if [ -f "$store/latest" ] && [ ! -L "$store/latest" ]; then
  # Only accept records in this logger's own format.
  head -c 8192 "$store/latest" | grep -E '^t=[0-9.]+ mode=(android|carplay) aa_pid=([0-9 ]+|absent|unknown) usb=[a-zA-Z0-9_ -]+ wifi=[a-zA-Z0-9_-]+ boot=[a-z0-9]+ pstore=[a-z]+ kernel=[a-z_]+ persist=[a-z]+( monitor=(yes|no))?$' >"$lock/previous"
  if [ -s "$lock/previous" ]; then mv -f "$lock/previous" "$prev"; fi
  rm -f "$lock/previous"
 fi
fi
checkpoint() {
 [ "$persist" = ready ] && [ "$saved" -lt 6 ] || return 0
 sec=$(echo "$up" | cut -d. -f1)
 [ "$((sec-lastsave))" -ge 5 ] || return 0
 idle || exit 0
 [ "$monitored" = yes ] || return 0
 [ -f /mnt/UDISK/bg-persist.on ] && [ ! -L /mnt/UDISK/bg-persist.on ] && [ ! -L "$store" ] && [ ! -L "$store/latest" ] && [ ! -d "$store/latest" ] || return 0
 grep -q ' /mnt/UDISK ' /proc/mounts || return 0
 df -k /mnt/UDISK | awk 'END { exit !($4+0 >= 256) }' || return 0
 temp=$(mktemp "$store/part.XXXXXX") || { persist=error; return 0; }
 if tail -n 16 "$out" >"$temp" && mv -f "$temp" "$store/latest"; then
  saved=$((saved+1))
  lastsave=$sec
 else
  rm -f "$temp"
  persist=error
 fi
}

last= tick=0
while idle; do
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
 if [ -z "$last" ] || [ "$tick" -ge 15 ] || [ "$aa" != "$oldaa" ]; then check_kernel; fi
 oldaa=$aa
 state="mode=$mode aa_pid=$aa usb=$usb wifi=$wifi boot=$boot pstore=$pstore kernel=$kernel persist=$persist monitor=$monitored"
 if [ "$state" != "$last" ] || [ "$tick" -ge 15 ]; then
  {
   if [ -s "$out" ]; then tail -n 119 "$out" || exit 0; fi
   printf 't=%s %s\n' "$up" "$state"
  } >"$lock/next" || exit 0
  mv -f "$lock/next" "$out" || exit 0
  if [ "$state" != "$last" ]; then checkpoint; fi
  last=$state
  tick=0
 fi
 sleep 1 || exit 0
 tick=$((tick+1))
done
