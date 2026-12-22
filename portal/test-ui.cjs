const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
async function check(local){
 let fields={},calls=[];
 const el=k=>fields[k]??={style:{},removeAttribute(k){delete this[k]}};
 const ctx={document:{getElementById:el,querySelectorAll:()=>[]},location:{hostname:local?'127.0.0.1':'192.168.1.101',protocol:'http:'},AbortController,clearTimeout,setTimeout,setInterval:()=>{},fetch:async path=>{
   calls.push(path);
   return {ok:true,json:async()=>path==='/version'?{appver:'26042017.2803.2'}:{sys:{appver:'25102817.2803.2'},aa:'test',update:2,live:true,usb:'Accessory',dhu:'DHU',detail:'OK'}}
 }};
 ctx.window=ctx;ctx.self=ctx;vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],ctx);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(el('fw').textContent,'25102817.2803.2');
 assert(ctx.tagOrder('v0.6.0-rc.10','v0.6.0-rc.2')>0);
 assert(ctx.tagOrder('v0.6.0','v0.6.0-rc.10')>0);
 assert(!ctx.tagParts('v0.6.0-rc.2/other'));
 const orig=ctx.fetch;
 ctx.fetch=async()=>({ok:true,json:async()=>[{name:'v0.6.0-rc.3'},{name:'v0.5.0'}]});
 await el('tagCheck').onclick();
 assert.equal(el('privateRelease').href,'https://github.com/HA-HUB-I/smartbox-ly2803-lab/releases/tag/v0.6.0-rc.3');
 ctx.fetch=orig;
 assert.match(el('progress').textContent,/захранването/);assert.match(ctx.updateText(3),/завършен/);assert.match(ctx.updateText(4),/Грешка/);assert.equal(ctx.updateText(null),'');assert.equal(el('device').hidden,true);
 assert.deepEqual(calls.filter(x=>x.startsWith("/")),[local?'/state':'/cgi-bin/index.cgi?id=host']);
 if(!local){
 for(const status of [0,1,2,3,4,null,undefined,0]){
 ctx.fetch=async()=>({ok:true,json:async()=>({sys:{appver:'26042017.2803.2'},update:status})});
 await el('reload').onclick();assert.equal(el('device').hidden,status!==0);
 if(status===1)assert.match(el('progress').textContent,/Подготовка/);
 }
 }
 if(local){await el('versions').onclick();assert.match(el('result').textContent,/Съвпада/)}
 assert.equal(el('diag').hidden,local);
 if(!local){
 ctx.fetch=async url=>({ok:url==='/js/bgdiag.txt',text:async()=> 't=1 first\nt=2 second'});
 await el('trace').onclick();assert.equal(el('lines').textContent,'t=2 second\nt=1 first');
 ctx.fetch=async url=>({ok:url==='/js/bgprev.txt',text:async()=> 't=10 previous'});
 await el('prev').onclick();assert.equal(el('lines').textContent,'t=10 previous');
 ctx.fetch=async()=>({ok:false,status:404});await el('trace').onclick();assert.match(el('lines').textContent,/404/);
 ctx.fetch=async()=>({ok:true,text:async()=>'<html>'});
 await el('trace').onclick();assert.match(el('lines').textContent,/Няма/);
 }
 ctx.fetch=async()=>{throw Error()};await el('reload').onclick();assert.equal(el('mode').textContent,'ОФЛАЙН');
 assert.equal(el('fw').textContent,'—');
}
Promise.all([check(false),check(true)]).then(()=>console.log('OK: embedded + local status, manual release check, offline state')).catch(e=>{console.error(e);process.exitCode=1});
