"""Offline test build. Run with WSL Ubuntu and squashfs-tools. No device I/O."""
import hashlib,struct,tempfile,subprocess as sp,os,json,shutil,re
from pathlib import Path as P
src=P(__file__).resolve().parent
release=src.parent/'release-0.6.0'
release.mkdir(exist_ok=True)
stock=src.parent/'inputs/AI2303CP-26042017.2803.2.img'
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,why):
 if not ok:raise ValueError(why)
def parse(b):
 header,b=b.split(b'\n',1)
 require(header==hashlib.md5(b).hexdigest().encode()+b'  update.swu','outer checksum')
 i=0;entries={}
 while True:
  head=b[i:i+110]
  require(head[:6]==b'070702','cpio')
  nums=[int(head[j:j+8],16) for j in range(6,110,8)]
  name=b[i+110:i+109+nums[11]].decode()
  start=(i+110+nums[11]+3)&~3
  data=b[start:start+nums[6]]
  require(len(data)==nums[6] and sum(data)%2**32==nums[12],'member checksum')
  entries[name]=(b[i:start],data)
  i=(start+len(data)+3)&~3
  if name=='TRAILER!!!':break
 require(list(entries)==['sw-description','customer','kernel','TRAILER!!!'] and not any(b[i:]),'unexpected structure')
 return entries
def run(*a):return sp.check_output(a,stderr=sp.STDOUT)
def unpack(img,target):
 run('unsquashfs','-processors','2','-no-progress','-d',target,'-excludes',img,'dev/console')
def inventory(tree):
 return {str(p.relative_to(tree)):(sha(p.read_bytes()),p.stat().st_mode&0o7777) for p in tree.rglob('*') if p.is_file()}
from render import render
require((src/'index.html').read_bytes()==render().encode(),'run render.py first')
blob=stock.read_bytes()
require(sha(blob)=='4270f5781b2704921b168585af9e3f10f330782c711bf4cbed539cdc4445e5c6','wrong input')
raw=parse(blob)
crt=(src.parent/'inputs/raa.crt').read_bytes()
require(sha(crt)=='505b860e874f3ec39d0f32f0e1e227be9fe21e029e29673f1deb96a8ed9ac494','unexpected vendor package')
epoch=1797897600
with tempfile.TemporaryDirectory(prefix='smartbox-') as td:
 tmp=P(td);tree=tmp/'in';old=tmp/'stock';new=tmp/'customer'
 old.write_bytes(raw['customer'][1]);unpack(old,tree)
 before=inventory(tree)
 hook=tree/'app/lyUpdate.sh'
 orig=hook.read_bytes()
 target=b'httpd -c $d3/httpd.conf'
 require(orig.count(target)==2,'httpd layout')
 launch=b'( cd / && runtime=/tmp/bg-run.$$ && mkdir "$runtime" && cp "$WORKPATH/bgdiag.sh" "$runtime/diag" && exec /bin/sh "$runtime/diag" "$runtime" ) </dev/null >/dev/null 2>&1 &\n'
 hook.write_bytes(orig.replace(target,launch+target))
 diag=tree/'app/bgdiag.sh'
 diag.write_bytes((src/'bgdiag.sh').read_bytes())
 diag.chmod(0o644)
 for resolution in ('800x480','1024x480','768x884'):
  name=resolution+'.png'
  png=(src/name).read_bytes()
  require(png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24])==tuple(map(int,resolution.split('x'))),'image size')
  (tree/'app/logo'/name).write_bytes(png)
 www=tree/'ota/www'
 vendor=(www/'index.html').read_text()
 require(vendor.count('aa_update();')==1 and vendor.count('function onUpdate() {')==1,'unknown portal')
 vendor=vendor.replace('aa_update();','/* automatic writes disabled */')
 vendor=vendor.replace('function onUpdate() {','function onUpdate() {\n if (!confirm("Install manufacturer firmware and replace this test build?")) return;')
 vendor=vendor.replace('<head>','<head><base href="/">')
 (www/'js/vendor.html').write_text(vendor)
 (www/'index.html').write_bytes((src/'index.html').read_bytes())
 (tree/'app/raa.crt').write_bytes(crt)
 for p in [www,www/'index.html',www/'js',www/'js/vendor.html',tree/'app/raa.crt']:
  os.utime(p,(epoch,epoch))
 require(not any(p.is_symlink() for p in tree.rglob('*')),'symlink')
 tools=P(os.environ.get('SQUASHFS_PREFIX','/usr'))
 lines=[]
 for p in sorted(tree.rglob('*')):
  name=p.relative_to(tree).as_posix()
  kind='dir' if p.is_dir() else 'file'
  lines.append(f'{kind} /{name} {p.stat().st_mode&0o7777:04o} 0 0')
 lines.append('nod /dev/console 0600 0 0 c 5 1')
 (tmp/'order').write_text(chr(10).join(lines)+chr(10))
 sp.run([tools/'bin/gensquashfs','-D',tree,'-F',tmp/'order','-c','xz','-X','level=9,extreme,lc=2,lp=2,pb=2','-b','262144','-e','-j','2','-d',f'mtime={epoch}','-q',new],env={**os.environ,'LD_LIBRARY_PATH':str(tools/'lib/x86_64-linux-gnu')},check=True)
 customer=new.read_bytes()
 print(len(customer),int.from_bytes(customer[40:48],'little'),flush=True)
 require(len(customer)<=old.stat().st_size,'larger than stock; do not package')
 check=tmp/'verify';unpack(new,check)
 listing=run('unsquashfs','-lln',new).decode()
 require(re.search(r'crw-------\s+0/0\s+5,\s+1.*dev/console',listing),'console')
 after=inventory(check)
 require(after==inventory(tree),'roundtrip')
 diff=sorted(k for k in before.keys()|after.keys() if before.get(k)!=after.get(k))
 require(diff==['app/bgdiag.sh','app/logo/1024x480.png','app/logo/768x884.png','app/logo/800x480.png','app/lyUpdate.sh','app/raa.crt','ota/www/index.html','ota/www/js/vendor.html'],'unexpected changes')
 body=bytearray()
 for n,(h,d) in raw.items():
  if n=='customer':
   d=customer
   h=h[:54]+('%08X'%len(d)).encode()+h[62:102]+('%08X'%(sum(d)%2**32)).encode()+h[110:]
  body+=h+d
  body+=bytes(-len(body)%4)
 body+=bytes(-len(body)%512)
 output=hashlib.md5(body).hexdigest().encode()+b'  update.swu\n'+body
 parsed=parse(output)
 require(parsed['customer'][1]==customer and parsed['kernel']==raw['kernel'] and parsed['sw-description']==raw['sw-description'],'package verification')
 dest=release/'AI2303CP-26042017.2803.2-BG-0.6.0-RC2.img'
 report=dict(stage='RC2',version='0.6.0',installed=False,source=sha(blob),output=sha(output),imageBytes=len(output),customerBytes=len(customer),unchangedFiles=len(before.keys()-set(diff)),changed=diff,verified={k:sha(d) for k,(h,d) in parsed.items() if k!='TRAILER!!!'},vendorPackage=sha(crt))
 require(len(customer)<=4718592,'customer overflow')
 dest.write_bytes(output)
 (release/'customer.squashfs').write_bytes(customer)
 (release/'build.json').write_text(json.dumps(report,indent=2))
 (release/'SHA256SUMS.txt').write_text(''.join(f'{sha(f.read_bytes())}  {f.name}\n' for f in (dest,release/'customer.squashfs')))
 (release/(dest.name+'.sha256')).write_text(sha(output)+'  '+dest.name+'\n')
 print(report['output'])
