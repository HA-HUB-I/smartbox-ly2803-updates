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
    target = base/'tmp/ota/www/js/bgdiag.txt'
    def run(count):
        fake = 'pidof() { echo 77; }\nn=0\nsleep() { n=$((n+1)); [ "$n" -lt '+str(count)+' ]; }\n'
        subprocess.run(['sh','-c',fake+script],check=True,timeout=5)
        return target.read_text().splitlines()
    assert run(16)==['t=10.00 mode=android aa_pid=77 usb=configured wifi=up']*2
    target.write_text('old\n'*120)
    (base/'sys/class/udc/controller/state').unlink()
    (base/'mnt/UDISK/ly_linktype_aa').unlink()
    rows=run(1)
    assert len(rows)==120 and rows[-1].endswith('mode=carplay aa_pid=77 usb=unknown wifi=up')
    (base/'tmp/bgdiag.lock').mkdir()
    assert run(1)==rows
    print('OK: sampling, heartbeat, retention, missing USB state, duplicate lock')
