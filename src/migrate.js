// Веб-сборке нужны databaseName='cv-web-profile-v2' и devPreview=false.
// В присланном контексте указана база беты: с ней перенос намеренно скрыт.
function canTransfer(){
 return !offline&&!devPreview&&databaseName==='cv-web-profile-v2'&&
  !localMode&&!dirty&&!fileTarget&&!rememberedFile&&!hasWork()
}
function refreshTransfer(){
 $('transfer').hidden=!canTransfer();
 $('fromOld').disabled=$('fromBeta').disabled=busy
}
function readLegacy(name){
 return new Promise((ok,fail)=>{
  let done=false,missing=false,timer;
  const finish=(err,value)=>{
   if(done)return;
   done=true;clearTimeout(timer);
   err?fail(err):ok(value)
  };
  const req=indexedDB.open(name,1);
  timer=setTimeout(()=>finish(Error('timeout')),10000);
  // Отмена создания не оставляет новую пустую базу
  req.onupgradeneeded=()=>{missing=true;req.transaction.abort()};
  req.onerror=e=>{e.preventDefault();finish(missing?null:Error('storage'))};
  req.onsuccess=()=>{
   const old=req.result;
   if(done){old.close();return}
   try{
    const t=old.transaction('profiles','readonly');
    const q=t.objectStore('profiles').get('current');
    t.oncomplete=()=>{old.close();finish(null,q.result)};
    t.onabort=()=>{old.close();finish(Error('storage'))}
   }catch(err){old.close();finish(err)}
  }
 })
}
function transferFrom(name){
 if(!canTransfer())return;
 run(async()=>{
  const start=revision,target=profile;
  try{
   alertState('Читаем прежнюю запись…',false);
   const raw=await readLegacy(name);
   if(revision!==start||profile!==target||!canTransfer()){
    alertState('Перенос остановлен: текущий профиль изменился. Он не заменён.',false);return
   }
   if(raw===undefined){
    alertState('Записи этой версии здесь нет. Откройте файл профиля или проверьте браузер и адрес, где работали раньше.',false);return
   }
   if(typeof raw!=='string'||new Blob([raw]).size>25000000)throw Error('format');
   const model=validate(raw);
   checkedData(model);
   replaceProfile(model);dirty=true;
   alertState('Копия открыта только в этой вкладке. Исходная запись осталась в браузере отдельно. Чтобы сохранить копию 2.0, '+(db?'включите сохранение в этом браузере или ':'')+'скачайте файл профиля.',false)
  }catch{
   alertState('Перенести запись не удалось. Прежние данные не изменялись. Можно открыть сохранённый файл профиля, если он есть.',false)
  }
 })
}
$('fromOld').onclick=()=>transferFrom('cv-web-profile-v1');
$('fromBeta').onclick=()=>transferFrom('cv-service-editor2-beta-v2');