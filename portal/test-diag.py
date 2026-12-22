"""Run in Linux or WSL. Redirect all device paths to a temporary directory."""
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

script = Path(__file__).with_name('bgdiag.sh').read_text()
with TemporaryDirectory() as folder:
    base = Path(folder)
    for name in ['tmp/ota/www/js','sys/class/udc/controller','sys/class/net/wlan0','proc','mnt/UDISK']:
        (base/name).mkdir(parents=True)
    for prefix in ['/tmp/','/sys/','/proc/','/mnt/']:
        script = script.replace(prefix,folder+prefix)
    (base/'proc/uptime').write_text('10.00 3.00\n')
    (base/'sys/class/udc/controller/state').write_text('configured\n')
    (base/'sys/class/net/wlan0/operstate').write_text('up\n')
    (base/'mnt/UDISK/ly_linktype_aa').touch()
    (base/'proc/mounts').touch()
    flag=base/'sys/class/misc/ly_misc_dev/ly/update'
    flag.parent.mkdir(parents=True)
    flag.write_text('0\n')
    target = base/'tmp/ota/www/js/bgdiag.txt'
    def run(count):
        fake = 'dmesg() { echo "watchdog reset"; }\ndf() { echo "test 1000 100 900 mount"; }\npidof() { echo 77; }\nn=0\nsleep() { n=$((n+1)); [ "$n" -lt '+str(count)+' ]; }\n'
        subprocess.run(['sh','-c',fake+script],check=True,timeout=5)
        return target.read_text().splitlines()
    assert run(16)==['t=10.00 mode=android aa_pid=77 usb=configured wifi=up boot=unknown pstore=unknown kernel=watchdog persist=off monitor=yes']*2
    target.write_text('old\n'*120)
    (base/'sys/class/udc/controller/state').unlink()
    (base/'mnt/UDISK/ly_linktype_aa').unlink()
    rows=run(1)
    assert len(rows)==120 and rows[-1].endswith('mode=carplay aa_pid=77 usb=unknown wifi=up boot=unknown pstore=unknown kernel=watchdog persist=off monitor=yes')
    (base/'proc/mounts').write_text('disk '+str(base)+'/mnt/UDISK ext4 rw 0 0\n')
    target.unlink()
    rows=run(1)
    assert rows[-1].endswith('persist=off monitor=yes')
    assert not (base/'mnt/UDISK/.smartbox-bg05').exists()
    (base/'mnt/UDISK/bg-persist.on').touch()
    target.unlink()
    rows=run(1)
    assert rows[-1].endswith('persist=ready monitor=yes')
    saved=base/'mnt/UDISK/.smartbox-bg05/latest'
    assert saved.read_text()==target.read_text()
    target.unlink()
    (base/'proc/uptime').write_text('2.00 1.00\n')
    rows=run(1)
    assert (target.parent/'bgprev.txt').read_text().startswith('t=10.00 ')
    assert saved.read_text().startswith('t=2.00 ')
    for bad in ['1','2','3','4','ly_update_status=1']:
        flag.write_text(bad)
        assert run(1)==rows
    flag.unlink()
    rows=run(1)
    assert rows[-1].endswith('persist=off monitor=no')
    flag.write_text('broken')
    rows=run(1)
    assert rows[-1].endswith('persist=off monitor=no')
    flag.write_text('0')
    (base/'mnt/UDISK/bg-diag.off').touch()
    assert run(1)==rows
    (base/'mnt/UDISK/bg-diag.off').unlink()
    (base/'tmp/bgdiag.lock').mkdir()
    assert run(1)==rows
    print('OK: sampling, heartbeat, retention, missing USB state, previous boot, kernel flag, duplicate lock')
