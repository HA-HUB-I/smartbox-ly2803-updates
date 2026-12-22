const vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const fields={},el=k=>fields[k]??={style:{},removeAttribute(k){delete this[k]}};
let sends=0,status=0;
const ctx={document:{getElementById:el,querySelectorAll:()=>[]},location:{hostname:'192.168.1.101',protocol:'http:'},AbortController,ArrayBuffer,Uint8Array,Blob,FormData,confirm:()=>true,setTimeout,clearTimeout,setInterval:()=>{},fetch:async(url,opt)=>{
 if(opt?.method==='POST'){assert.equal(url,'/cgi-bin/index.cgi?id=upload');sends++;return {ok:true}}
 return {ok:true,json:async()=>({sys:{appver:'26042017.2803.2'},update:status})}
}};
ctx.window=ctx;ctx.self=ctx;
const html=fs.readFileSync(__dirname+'/index.html','utf8');
vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],ctx);
(async()=>{
 const dir=__dirname+'/../release-0.6.0/',name=fs.readdirSync(dir).find(x=>x.endsWith('.img'));
 const bytes=fs.readFileSync(dir+name),file=new Blob([bytes]);file.name=name;
 const hash=crypto.createHash('sha256').update(bytes).digest('hex');
 assert(!ctx.allowedImage(name));assert(!ctx.allowedImage(name.replace('RC2','RC1')));
 file.name=name.replace('RC2','RC3');
 el('labimg').files=[file];el('labsum').files=[new Blob(['0'.repeat(64)+'  '+file.name])];
 await el('labverify').onclick();assert(el('labinstall').hidden);
 el('labsum').files=[new Blob([hash+'  '+file.name])];
 await el('labverify').onclick();assert(!el('labinstall').hidden,el('labresult').textContent);
 status=1;await el('labinstall').onclick();assert.equal(sends,0);
 status=0;await el('labinstall').onclick();await el('labinstall').onclick();assert.equal(sends,1);
 console.log('Offline SHA, format, version, busy and duplicate guards OK (mock POST)')
})().catch(e=>{console.error(e);process.exitCode=1})
