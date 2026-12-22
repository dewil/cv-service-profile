const devPreview=!offline && location.pathname.startsWith('/profile/dev/');
const databaseName=offline?'cv-offline-v2:'+location.pathname+':'+seed.dataset.copy:
 devPreview?'cv-dev:'+location.pathname.replace(/index\.html$/,''):'cv-web-profile-v2';
let db=null,previous=null,localMode=false,busy=false;
function controls(){
 for(const id of ['pasteResume','importHH','editBio','compose','owner','add','localData','openData','jsonCopy','resetWeb'])$(id).disabled=busy;
 $('variantBox').inert=busy;$('startOpen').disabled=busy;$('demo').disabled=busy||dirty||hasWork()||localMode;$('builder').inert=busy;

 $('list').inert=busy;$('detail').inert=busy;
 $('localData').disabled=busy||!db||!!fileTarget||!!rememberedFile;
 for(const id of ['bindFile','saveData','retry','disconnect'])$(id).disabled=busy||localMode;
 $('bindFile').disabled=busy||localMode||!!fileTarget||!!rememberedFile;
 $('saveData').disabled=busy||localMode||!!rememberedFile&&!fileTarget;
 $('resumeFile').hidden=!rememberedFile||!!fileTarget;
 $('resumeFile').disabled=busy;
 $('rememberLabel').hidden=!db||!fileTarget;
 $('rememberFile').checked=!!rememberedFile;
 $('rememberFile').disabled=busy;
 $('fileTools').hidden=!direct;
 $('fileHint').hidden=!localMode;
 $('disconnect').hidden=!fileTarget&&!rememberedFile;
 $('retry').hidden=!(fileTarget&&dirty);
 if(fileTarget||rememberedFile){
  for(const id of ['openData','resetWeb','pasteResume','importHH'])$(id).disabled=true;
 }
 if($('download'))$('download').disabled=busy;
 $('localData').checked=localMode;
 $('binding').textContent=fileTarget?'Файл · '+fileTarget.name:localMode?'Сохранение в этом браузере':'Без сохранения. При закрытии вкладки изменения пропадут.';
 ;refreshTransfer()
}
async function run(fn){
 if(busy)return;
 const start=revision;
 let completed=false;
 busy=true;controls();
 try{await fn();completed=true}catch(err){
  if(err.message==='size'){alertState(sizeMessage,true);return}
  if(err.name==='AbortError')return;
  if(err.message==='permission'){alertState('Нет разрешения на запись. Скачайте резервную копию профиля.',true);return}
  if(err.message==='diskConflict')alertState('Файл изменен в другом окне. Запись остановлена. Сохраните копию под другим именем.',true);
  else if(err.message==='conflict')alertState('В другой вкладке данные изменились. Скачайте свою копию перед обновлением страницы.',true);
  else if(err.message==='format'||err instanceof SyntaxError)alertState('Не удалось прочитать профиль. Выберите исправный файл профиля версии 1 или 2. Прежние записи не изменены.',true);
  else alertState('Сохранить изменения не удалось. Скачайте резервную копию профиля до закрытия страницы.',true);
  }finally{
  busy=false;
  const newer=revision!==start;
  if(newer)dirty=true;
  controls();
  if(newer&&completed&&(fileTarget||localMode))persist()
 }
}
function saveRecord(raw){
 return new Promise((ok,fail)=>{
  const t=db.transaction('profiles','readwrite'),st=t.objectStore('profiles');
  let conflict=false;
  st.get('current').onsuccess=e=>{
   if((e.target.result??null)!==previous){conflict=true;t.abort();return}
   if(raw===null)st.delete('current');else st.put(raw,'current')
  };
  t.oncomplete=()=>{previous=raw;ok()};
  t.onabort=()=>fail(Error(conflict?'conflict':'storage'))
 })
}
const sizeMessage='Профиль больше 25 МБ. Уменьшите объем данных и повторите сохранение. Правки остались во вкладке.';
function checkedData(p){
 const raw=dataJSON(p);
 if(new Blob([raw]).size>25000000)throw Error('size');
 return raw
}
function persist(){
 if(fileTarget)return run(()=>writeFile(fileTarget,fileSnapshot));
 if(!localMode){alertState('Изменения во вкладке. Сохраните профиль на устройство или включите сохранение в браузере.',true);return}
 return run(async()=>{await saveRecord(checkedData(profile));dirty=false;alertState('Сохранено в этом браузере в '+new Date().toLocaleTimeString('ru-RU'),false)})
}
$('localData').onchange=()=>{
 const next=$('localData').checked;
 run(async()=>{
  if(fileTarget)return;
  if(!next&&!await askInside('Копия в браузере будет удалена. Все записи останутся в этой вкладке до ее закрытия. Скачанные файлы сохранятся.','Отключить сохранение'))return;
  await saveRecord(next?checkedData(profile):null);
  localMode=next;dirty=!next&&Boolean(hasWork()||profile.owner||profile.photo||profile.rows.length||profile.skills?.length||bioKeys.some(k=>profile[k]));
  alertState(next?'После перезагрузки профиль откроется в этом браузере.':'Сохраненная копия удалена. Перед закрытием сохраните профиль на устройство.',!next);
 })
};
$('jsonCopy').onclick=()=>{
 let raw;
 try{raw=checkedData(profile)}catch{alertState(sizeMessage,true);return}
 const a=document.createElement('a');a.download='cv-profile-2-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
 a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 alertState('Проверьте файл в загрузках. Он содержит все записи и личные данные. Храните его в надежном месте.',false)
};
$('openData').onclick=()=>$('jsonFile').click();
function replaceProfile(p){incoming=null;
 profile=p;dirty=false;$('cvPhoto').checked=false;drawAvatar();
 $('pageCV').replaceChildren();$('cvChoices').replaceChildren();$('form').reset();resetFilters();render(orderedIds()[0]??-1);window.scrollTo(0,0)
}
$('jsonFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||fileTarget)return;
 if(/\.(?:rtf|pdf|docx?)$/i.test(f.name)){await openResume(f);return}
 await run(async()=>{
  if(f.size>25000000||!f.name.toLowerCase().endsWith('.json'))throw Error('format');
  const model=validate(await f.text()),raw=checkedData(model);
  if((dirty||hasWork()||profile.rows.length||profile.owner||profile.photo||profile.views.length||profile.skills?.length||bioKeys.some(k=>profile[k]))&&!await askInside('Заменить текущий профиль записями из файла? Объединения не будет.'+(localMode?' Копия в браузере тоже будет заменена.':''),'Заменить профиль'))return;
  if(localMode)await saveRecord(raw);
  replaceProfile(model);
  alertState(localMode?'Профиль восстановлен и сохранен в этом браузере.':'Профиль открыт во вкладке. Исходный файл не изменится.',false)
 })
};
$('resetWeb').onclick=()=>{
 run(async()=>{
  if(fileTarget)return;
  if(!await askInside('Очистить профиль во вкладке и удалить его сохраненную копию в браузере? Скачанные файлы останутся на диске.','Очистить профиль'))return;
  if(localMode)await saveRecord(null);
  localMode=false;replaceProfile(upgrade(structuredClone(emptyProfile)));alertState('Профиль очищен. Сохранение отключено.',false)
 })
};
async function init(){
 await run(async()=>{
  db=await new Promise((ok,fail)=>{
   const req=indexedDB.open(databaseName,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('profiles');req.onsuccess=()=>ok(req.result);req.onerror=req.onblocked=()=>fail(Error('storage'))
  });
  const raw=await new Promise((ok,fail)=>{
   const q=db.transaction('profiles').objectStore('profiles').get('current');q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(Error('storage'))
  });
  if(raw!==undefined){const p=validate(raw);previous=raw;localMode=true;replaceProfile(p);alertState('Профиль восстановлен из этого браузера.',false)}
  else {alertState('Без сохранения данные исчезнут при обновлении или закрытии страницы.',false);await offerLastFile()}
 })
}
