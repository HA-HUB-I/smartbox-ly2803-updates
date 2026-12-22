const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
async function check(local){
 let fields={},calls=[];
 const el=k=>fields[k]??={style:{},removeAttribute(k){delete this[k]}};
 const ctx={document:{getElementById:el,querySelectorAll:()=>[]},location:{hostname:local?'127.0.0.1':'192.168.1.101',protocol:'http:'},AbortController,clearTimeout,setTimeout,setInterval:()=>{},fetch:async path=>{
   calls.push(path);
   return {ok:true,json:async()=>path==='/version'?{appver:'26042017.2803.2'}:{sys:{appver:'25102817.2803.2'},aa:'test',update:2,live:true,usb:'Accessory',dhu:'DHU',detail:'OK'}}
 }};
 vm.runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],ctx);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(el('fw').textContent,'25102817.2803.2');
 assert.match(el('progress').textContent,/захранването/);assert.match(ctx.updateText(3),/завършен/);assert.match(ctx.updateText(4),/Грешка/);assert.equal(ctx.updateText(null),'');assert.equal(el('device').hidden,local);
 assert.deepEqual(calls.filter(x=>x.startsWith("/")),[local?'/state':'/cgi-bin/index.cgi?id=host']);
 if(local){await el('versions').onclick();assert.match(el('result').textContent,/Съвпада/)}
 assert.equal(el('diag').hidden,local);
 if(!local){
 ctx.fetch=async url=>({ok:url==='/js/bgdiag.txt',text:async()=> 't=1 first\nt=2 second'});
 await el('trace').onclick();assert.equal(el('lines').textContent,'t=2 second\nt=1 first');
 ctx.fetch=async url=>({ok:url==='/js/bgprev.txt',text:async()=> 't=10 previous'});
 await el('prev').onclick();assert.equal(el('lines').textContent,'t=10 previous');
 ctx.fetch=async()=>({ok:true,text:async()=>'<html>'});
 await el('trace').onclick();assert.match(el('lines').textContent,/Няма/);
 }
 ctx.fetch=async()=>{throw Error()};await el('reload').onclick();assert.equal(el('mode').textContent,'ОФЛАЙН');
 assert.equal(el('fw').textContent,'—');
}
Promise.all([check(false),check(true)]).then(()=>console.log('OK: embedded + local status, manual release check, offline state')).catch(e=>{console.error(e);process.exitCode=1});
