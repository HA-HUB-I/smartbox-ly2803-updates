// BG channel. Only the exact public repository and its stable latest release.
const bgVersion='0.6.0',repo='HA-HUB-I/smartbox-ly2803-updates';
const api='https://api.github.com/repos/'+repo;
const github='https://github.com/'+repo;
const semver=/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
function compareBG(a,b){
 if(!semver.test(a)||!semver.test(b))throw Error('version');
 const x=a.split('.').map(Number),y=b.split('.').map(Number);
 return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]
}
function selectBG(r){
 if(r.draft!==false||r.prerelease!==false||!r.published_at||!Array.isArray(r.assets))throw Error('unstable');
 if(typeof r.tag_name!=='string'||r.tag_name[0]!=='v')throw Error('tag');
 const version=r.tag_name.slice(1),order=version===bgVersion?1:compareBG(version,bgVersion);
 const name='AI2303CP-ly2803-BG-'+version+'.img';
 const images=r.assets.filter(a=>a.name===name);
 if(images.length!==1)throw Error('asset');
 const a=images[0],href=github+'/releases/download/'+r.tag_name+'/'+name;
 if(a.state!=='uploaded'||a.browser_download_url!==href||!Number.isSafeInteger(a.size)||a.size<1048576||a.size>67108864||!/^sha256:[a-f0-9]{64}$/.test(a.digest))throw Error('metadata');
 return {version,order,href,size:a.size,hash:a.digest.slice(7)}
}
async function gitRead(path){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),11000);
 try{
 const r=await fetch(api+path,{referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:'no-store',signal:ctrl.signal});
 if(!r.ok)throw Error(String(r.status));return await r.json()
 }finally{clearTimeout(timer)}
}
let activeImage=null,checkID=0;
async function verifyFile(file,a){
 if(file.size!==a.size)return 'Размерът се различава. Не инсталирай файла.';
 const digest=await globalThis.crypto.subtle.digest('SHA-256',await file.arrayBuffer());
 const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 return hash===a.hash?'Размерът и SHA-256 съвпадат с GitHub.':'SHA-256 се различава. Не инсталирай файла.'
}
el('imagefile').onchange=async function(){
 const file=this.files[0],id=++checkID;
 set('filecheck','');
 if(!file||!activeImage)return;
 set('filecheck','Изчисляване…');
 try{const msg=await verifyFile(file,activeImage);if(id===checkID)set('filecheck',msg)}
 catch{if(id===checkID)set('filecheck','Проверката е неуспешна.')}
};
async function checkBG(){
 const button=el('checkbg'),down=el('downloadbg');
 if(button.disabled)return;
 checkID++;activeImage=null;el('verifybox').hidden=true;el('imagefile').value='';set('filecheck','');
 button.disabled=true;down.hidden=true;down.removeAttribute('href');el('digestbg').hidden=true;
 set('githubstatus','Проверка в GitHub…');
 try{
 let r;
 try{r=await gitRead('/releases/latest')}catch(e){
 if(e.message!=='404')throw e;
 const meta=await gitRead('');
 if(meta.full_name!==repo||meta.owner?.id!==4613768||meta.private!==false)throw Error('repo');
 set('githubstatus','Все още няма стабилна версия с IMG. Тестовите издания с код са в „Всички издания“.');return
 }
 const a=selectBG(r);
 set('githubstatus','BG '+a.version+' · '+(a.version===bgVersion?'Стабилно издание след RC2':a.order>0?'По-нова от този портал':a.order<0?'По-стара от този портал':'Съвпада с този портал'));
 set('hashbg',a.hash);el('digestbg').hidden=false;
 if(a.order>0){
 activeImage=a;el('verifybox').hidden=!globalThis.crypto?.subtle;
 down.href=a.href;down.hidden=false;
 down.textContent='Изтегли .img · '+(a.size/1048576).toFixed(2)+' MiB'
 }
 }catch(e){
 set('githubstatus',e.message==='404'?'Хранилището не е достъпно.':['403','429'].includes(e.message)?'GitHub ограничи заявките. Опитай по-късно.':['metadata','asset','version','unstable','tag','repo'].includes(e.message)?'Версията не отговаря на изискванията за ly2803.':'Няма връзка с GitHub. Провери интернет.')
 }finally{button.disabled=false}
}
el('checkbg').onclick=checkBG;
checkBG();setInterval(checkBG,3600000);
