const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let fields={},resp,interval,urls=[];
const el=k=>fields[k]??={removeAttribute(k){delete this[k]}};
const repo='HA-HUB-I/smartbox-ly2803-updates';
function release(v='0.6.1'){
 const name='AI2303CP-ly2803-BG-'+v+'.img';
 return {draft:false,prerelease:false,published_at:'2026-12-22',tag_name:'v'+v,assets:[{name,digest:'sha256:'+'1'.repeat(64),size:6320173,state:'uploaded',browser_download_url:'https://github.com/'+repo+'/releases/download/v'+v+'/'+name}]}
}
const ctx={crypto:require('node:crypto').webcrypto,AbortController,el,set:(k,v)=>el(k).textContent=v,clearTimeout,setTimeout,setInterval:(fn,n)=>{interval=n},fetch:async(url,params)=>{
 assert.equal(params.credentials,'omit');assert.equal(params.referrerPolicy,'no-referrer');urls.push(url);
 if(resp===404&&!url.endsWith('latest'))return {ok:true,json:async()=>({full_name:repo,owner:{id:4613768},private:false})};
 return {ok:typeof resp==='object',status:resp,json:async()=>resp}
}};
async function test(){
 resp=release();vm.runInNewContext(fs.readFileSync(__dirname+'/channel.js','utf8'),ctx);
 await new Promise(resolve=>setImmediate(resolve));
 const file=new Blob(['abc']),asset={size:3,hash:require('node:crypto').createHash('sha256').update('abc').digest('hex')};
 assert.match(await ctx.verifyFile(file,asset),/съвпадат/);
 assert.match(await ctx.verifyFile(new Blob(['abd']),asset),/SHA-256 се различава/);
 assert.match(await ctx.verifyFile(new Blob(['a']),asset),/Размерът се различава/);
 assert.equal(interval,3600000);
 assert.equal(urls[0],'https://api.github.com/repos/'+repo+'/releases/latest');
 assert.equal(el('downloadbg').href,resp.assets[0].browser_download_url);
 for(const fn of [r=>r.draft=true,r=>r.prerelease=true,r=>r.tag_name='v0.6.0-rc',r=>r.assets[0].name='other.img',r=>r.assets[0].digest=null,r=>r.assets[0].size=9,r=>r.assets[0].browser_download_url='https://invalid.example/file',r=>r.assets.push(r.assets[0])]){
  resp=release();fn(resp);await ctx.checkBG();assert.equal(el('downloadbg').hidden,true);assert.equal(el('downloadbg').href,undefined);assert.match(el('githubstatus').textContent,/изискванията/);
 }
 for(const v of ['0.1.0','0.2.0','0.3.0','0.4.0','0.5.0','0.5.1','0.6.0','0.6.1','0.10.0','1.0.0']){
  resp=release(v);await ctx.checkBG();assert.equal(el('downloadbg').hidden,['0.1.0','0.2.0','0.3.0','0.4.0','0.5.0','0.5.1'].includes(v))
 }
 resp=404;await ctx.checkBG();assert.match(el('githubstatus').textContent,/няма стабилна/);
 resp=403;await ctx.checkBG();assert.match(el('githubstatus').textContent,/ограничи/);
 assert.equal(el('downloadbg').hidden,true);
 console.log('OK: GitHub auto-check, versions, validation, no release, throttling')
}
test().catch(e=>{console.error(e);process.exitCode=1})
