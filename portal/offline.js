let selected=null,revision=0,sent=false;
const manualTarget=()=>location.hostname==='192.168.1.101'&&location.protocol==='http:';
el('manual').hidden=!manualTarget();
function clearLab(){revision++;selected=null;el('labinstall').hidden=true;if(!sent)set('labresult','')}
el('labimg').onchange=el('labsum').onchange=clearLab;
function allowedImage(name){
 const m=/^AI2303CP-26042017\.2803\.2-BG-(\d+\.\d+\.\d+)(?:-RC([1-9]\d{0,3}))?\.img$/.exec(name);
 if(!m||!semver.test(m[1]))return false;
 const cmp=compareBG(m[1],bgVersion);
 return cmp>0||(cmp===0&&(!m[2]||Number(m[2])>2))
}
el('labverify').onclick=async()=>{
 if(sent||!manualTarget())return;
 clearLab();const seq=revision;
 try{
 const f=el('labimg').files[0],s=el('labsum').files[0];
 if(!f||!s||!allowedImage(f.name)||f.size<1048576||f.size>6500000||s.size>256)throw Error('Избери по-нов IMG за ly2803 и съответния .sha256.');
 const pair=(await s.text()).trim().split(/\s+/);
 const data=await f.arrayBuffer();
 if(pair.length!==2||pair[1]!==f.name||!(/^[a-f0-9]{64}$/i.test(pair[0]))||sha256(data)!==pair[0].toLowerCase())throw Error('Името или SHA-256 се различава.');
 const head=String.fromCharCode(...new Uint8Array(data,0,51));
 if(!/^[a-f0-9]{32}  update\.swu\n070702$/.test(head))throw Error('Непознат формат на пакета.');
 if(seq!==revision)return;
 selected={data,name:f.name};el('labinstall').hidden=false;set('labresult','Проверен файл · '+f.name)
 }catch(e){if(seq===revision)set('labresult',e.message)}
};
el('labinstall').onclick=async()=>{
 if(sent||!manualTarget()||!selected||el('labinstall').disabled)return;
 el('labinstall').disabled=true;
 const candidate=selected;
 try{
 if(!confirm('Запис на '+candidate.name+'? Остави захранването включено до код 3. Не повтаряй при прекъсване.'))return;
 const j=await read('/cgi-bin/index.cgi?id=host');
 if(j.update!==0||j.sys?.appver!=='26042017.2803.2'||candidate!==selected)throw Error('Провери устройството и статуса преди запис.');
 const body=new FormData();body.append('file',new Blob([candidate.data]));
 sent=true;for(const key of ['labimg','labsum','labverify'])el(key).disabled=true;
 set('labresult','Изпращане… Не изключвай захранването.');
 const r=await fetch('/cgi-bin/index.cgi?id=upload',{method:'POST',body,redirect:'error'});
 if(!r.ok)throw Error();
 set('labresult','Изпратено. Следи кода горе. Изчакай код 3. Не повтаряй изпращането.');refresh()
 }catch(e){set('labresult',sent?'Неясен резултат. Провери статуса и не повтаряй записа.':e.message)}
 finally{if(!sent)el('labinstall').disabled=false}
}
