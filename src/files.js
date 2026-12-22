// A file is an explicit write target. Plain imports never create a binding.
const direct=window.isSecureContext && typeof showOpenFilePicker==='function' && typeof showSaveFilePicker==='function';
const picker={types:[{description:'Сохраненный профиль',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true};
let fileTarget=null,fileSnapshot=null,rememberedFile=null;
async function remember(handle){
 if(!db)return;
 await new Promise((ok,fail)=>{
  const tx=db.transaction('profiles','readwrite'),st=tx.objectStore('profiles');
  if(handle)st.put(handle,'lastFile');else st.delete('lastFile');
  tx.oncomplete=ok;tx.onabort=()=>fail(Error('storage'))
 });
 rememberedFile=handle
}
async function offerLastFile(){
 if(!direct||!db||localMode)return;
 rememberedFile=await new Promise((ok,fail)=>{
  const request=db.transaction('profiles').objectStore('profiles').get('lastFile');
  request.onsuccess=()=>ok(request.result||null);request.onerror=()=>fail(Error('storage'))
 });
 if(rememberedFile){
  $('fileTools').open=true;
  $('resumeFile').textContent='Подключить '+rememberedFile.name;
  alertState('Для продолжения подтвердите доступ к предыдущему файлу. Данные еще не загружены.',false)
 }
}
$('rememberFile').onchange=()=>run(async()=>{
 if(fileTarget){
  await remember($('rememberFile').checked?fileTarget:null);
  alertState(rememberedFile?'При следующем открытии можно снова подключить этот файл.':'Связь действует только до закрытия вкладки.',dirty)
 }
});
async function readFile(handle){
 const f=await handle.getFile();
 if(!/\.json$/i.test(f.name)||f.size>25000000)throw Error('format');
 return f.text()
}
async function writeFile(handle,expected){
 const next=checkedData(profile);
 if(handle.queryPermission&&await handle.queryPermission({mode:'readwrite'})!=='granted'){
  if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('permission')
 }
 if(await readFile(handle)!==expected)throw Error('diskConflict');
 if(expected&&!isFormat2(expected)){explainV1();throw Error('v1File')}
 const stream=await handle.createWritable({mode:'exclusive'});
 try{
  if(await readFile(handle)!==expected)throw Error('diskConflict');
  await stream.write(next);
  await stream.close()
 }catch(err){try{await stream.abort()}catch{}throw err}
 if(await readFile(handle)!==next)throw Error('diskConflict');
 const switched=handle!==fileTarget;
 fileTarget=handle;fileSnapshot=next;dirty=false;
 if(switched&&rememberedFile)await remember(handle);
 alertState('Изменения записаны в '+handle.name+'.',false)
}
async function connect(handle){
 if(!direct||localMode||fileTarget)return;
 if(handle.requestPermission&&await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('permission');
 const raw=await readFile(handle),data=validate(raw);
 if(!isFormat2(raw)){explainV1();return}
 if(!await askInside('Открыть '+handle.name+' вместо текущего профиля? Сохраненные правки будут записываться в этот файл.','Открыть и обновлять'))return;
 replaceProfile(data);fileTarget=handle;fileSnapshot=raw;
 alertState('Сохранение карточки обновит файл '+handle.name+'.',false)
}
$('bindFile').onclick=()=>run(async()=>connect((await showOpenFilePicker(picker))[0]));
$('resumeFile').onclick=()=>run(async()=>{if(rememberedFile)await connect(rememberedFile)});
$('saveData').onclick=()=>run(async()=>{
 if(!direct||localMode)return;
 const handle=await showSaveFilePicker({...picker,suggestedName:'Мой профиль.json'});
 if(fileTarget&&await handle.isSameEntry(fileTarget))return writeFile(handle,fileSnapshot);
 const raw=await readFile(handle);
 if(raw){
  validate(raw);
 if(!isFormat2(raw)){explainV1();return}
  if(!await askInside('Заменить содержимое '+handle.name+' текущим профилем?','Заменить'))return
 }
 await writeFile(handle,raw)
});
$('disconnect').onclick=()=>run(async()=>{
 if(rememberedFile)await remember(null);
 fileTarget=null;fileSnapshot=null;
 alertState('Файл отключен. Записи остались во вкладке. Для дальнейших изменений выберите способ сохранения.',dirty)
});
$('retry').onclick=()=>{if(fileTarget&&dirty)persist()};

;function isFormat2(raw){
 const data=JSON.parse(raw);return data.format==='cv-profile'&&data.version===2
}
function explainV1(){
 alertState('Этот файл не подключен и не изменен: требуется формат 2. Для файла версии 1 используйте «Открыть файл профиля», чтобы импортировать его в копию.',dirty)
}
