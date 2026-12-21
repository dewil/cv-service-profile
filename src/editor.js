
'use strict';
const $=id=>document.getElementById(id),seed=$('data'),original=seed.textContent;
let profile=JSON.parse(original),selected=0,mode='',editing=null,dirty=false,baseline='',revision=0;
seed.textContent='__PROFILE_JSON__';
const template='<!doctype html>\n'+document.documentElement.outerHTML;
function elem(tag,text){let e=document.createElement(tag);e.textContent=text;return e}
function button(text,action){let b=elem('button',text);b.type='button';b.onclick=action;return b}
function alertState(t,changed){$('saveCV').textContent=t;$('notice').textContent=t;$('notice').classList.toggle('changed',!!changed)}
function mark(){dirty=true;revision++;persist()}
function resetFilters(){mode='';$('query').value=$('filter').value=$('skill').value=''}
function showDetail(i){
 selected=i;let dest=$('detail');dest.replaceChildren();
 for(const b of $('list').children)b.setAttribute('aria-pressed',+b.dataset.index===i);
 if(i<0){dest.append(elem('h2',profile.rows.length?'Совпадений нет':'Начните с одного проекта'),elem('p',profile.rows.length?'Снимите фильтры или измените запрос.':'Вспомните одну задачу, которую вы решили. Остальные поля можно заполнить позже.'),button(profile.rows.length?'Сбросить фильтры':'Добавить первый проект',()=>{if(profile.rows.length){resetFilters();render()}else edit(-1)}));return}
 let r=profile.rows[i],bar=elem('div','');bar.className='bar';bar.append(elem('h2',r.name),button('Редактировать',()=>edit(i)));dest.append(bar);
 let caption=[r.role,r.when].filter(Boolean).join(' · ');if(caption)dest.append(elem('small',caption));
 for(let [key,label] of [['problem','Задача'],['decision','Мой вклад'],['result','Результат и границы']])if(r[key])dest.append(elem('h3',label),elem('p',r[key]));
 if(r.tags.length){let bar=elem('div','');bar.className='tools';for(const t of r.tags)bar.append(button(t+' · '+profile.rows.filter(x=>x.tags.includes(t)).length,()=>{resetFilters();$('skill').value=t;render(i)}));dest.append(elem('h3','Компетенции'),bar)}
 if(r.proof)dest.append(elem('h3','Основание'),elem('small',r.proof.replace('#',' → ')));
 if(r.check||r.private)dest.append(elem('small',[r.check?'Уточнить':'',r.private?'Внутренний':''].filter(Boolean).join(' · ')));
}
function render(prefer=selected){
 $('who').textContent=profile.owner||'Ваше имя';$('owner').textContent=profile.owner?'Мой профиль':'Мой профиль';
 let v=$('skill').value;
 let tags=[...new Set(profile.rows.flatMap(r=>r.tags))].sort((a,b)=>a.localeCompare(b,'ru'));
 $('skill').replaceChildren(new Option('Все компетенции',''),...tags.map(t=>new Option(t,t)));$('skill').value=tags.includes(v)?v:'';
 const nav=$('views');nav.replaceChildren();nav.hidden=!profile.views.length;
 for(let t of ['',...profile.views]){let b=button(t||'Весь опыт',()=>{resetFilters();mode=t;render()});b.setAttribute('aria-pressed',mode===t);nav.append(b)}
 const query=$('query').value.toLowerCase().trim(),filter=$('filter').value;
 let ids=profile.rows.map((r,i)=>i).filter(i=>{let r=profile.rows[i];return (!mode||r.views.includes(mode))&&(!$('skill').value||r.tags.includes($('skill').value))&&(!filter||(filter==='Уточнить'?r.check:filter==='Внутренний'?r.private:!r.private&&!r.check))&&[r.name,r.when,r.role,r.problem,r.decision,r.result,r.proof,...r.tags].join(' ').toLowerCase().includes(query)});
 if(mode)ids.sort((a,b)=>(profile.rows[a].rank?.[mode]??99)-(profile.rows[b].rank?.[mode]??99));
 $('count').textContent='Показано '+ids.length+' из '+profile.rows.length;
 let list=$('list');list.replaceChildren();
 for(let i of ids){let r=profile.rows[i],b=button('',()=>{showDetail(i);if(innerWidth<721)$('detail').scrollIntoView({block:'nearest'})});b.dataset.index=i;b.append(elem('b',r.name),elem('span',[r.role,r.when].filter(Boolean).join(' · ')));list.append(b)}
 showDetail(ids.includes(prefer)?prefer:(ids[0]??-1));list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
const fields=['name','when','role','problem','decision','result','proof','tags','fullname'];
function values(){return JSON.stringify([...$('form').querySelectorAll('input,textarea')].map(e=>e.type==='checkbox'?e.checked:e.value))}
const bioKeys=['position','contacts','about','education'];
function edit(n){
 $('form').reset();for(const k of bioKeys)$(k).value=n===null?(profile[k]??''):'';
 editing=n;$('error').textContent='';let row=profile.rows[n]||{};
 $('person').hidden=n!==null;$('project').hidden=n===null;$('dialogTitle').textContent=n===null?'Мой профиль':n===-1?'Новый проект':'Редактировать проект';
 for(let k of fields)$(k).value=k==='fullname'?profile.owner:k==='tags'?(row.tags||[]).join(', '):row[k]||'';
 $('private').checked=!!row.private;$('check').checked=!!row.check;
 let groups=$('groups');groups.hidden=!profile.views.length;groups.replaceChildren(elem('legend','Включить в подборку'));
 for(let title of profile.views){let label=elem('label',''),e=elem('input','');e.type='checkbox';e.value=title;e.checked=row.views?.includes(title)??(mode===title);label.append(e,document.createTextNode(title));groups.append(label)}
 baseline=values();$('modal').showModal();$('modal').scrollTop=0;$(n===null?'fullname':'name').focus()
}
function cancel(){if(values()===baseline||confirm('Закрыть без сохранения правок?'))$('modal').close()}
$('modal').oncancel=e=>{e.preventDefault();cancel()};$('cancel').onclick=cancel;
function tags(s){return [...new Set(s.split(',').map(t=>t.trim()).filter(Boolean))]}
$('form').onsubmit=e=>{
 e.preventDefault();
 if(editing===null){profile.owner=$('fullname').value.trim();for(const k of bioKeys)profile[k]=$(k).value.trim()}
 else{
  if(!$('name').value.trim()){$('error').textContent='Укажите название проекта или компании.';$('name').focus();return}
  let row={...(profile.rows[editing]||{})};
  for(let k of fields)if(k!=='fullname')row[k]=k==='tags'?tags($(k).value):$(k).value.trim();
  row.check=$('check').checked;row.private=$('private').checked;
  row.views=[...$('groups').querySelectorAll('input:checked')].map(t=>t.value);
  if(editing===-1){profile.rows.unshift(row);selected=0}else{if(chosenCV.delete(profile.rows[editing])&&!row.private&&!row.check)chosenCV.add(row);profile.rows[editing]=row;selected=editing}
  resetFilters()
 }
 $('modal').close();render();mark();if(!$('builder').hidden){previewCV();return}window.scrollTo(0,0)
};
function portable(){
 const encoded=JSON.stringify(profile).replaceAll('<','\\u003c');
 return template.replace('__PROFILE_JSON__',()=>encoded).replace('data-copy="'+seed.dataset.copy+'"',()=> 'data-copy="'+copyId()+'"');
}
$('download').onclick=()=>{
 const link=elem('a','');link.href=URL.createObjectURL(new Blob([portable()],{type:'text/html;charset=utf-8'}));
 link.download='profile-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'-'+copyId().slice(0,8)+'.html';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 alertState('Проверьте загрузки. Копия HTML включает все записи. '+(dirty?'В основном хранилище остались несохраненные правки.':''),dirty)
};
$('add').onclick=()=>edit(-1);$('owner').onclick=()=>edit(null);
$('query').oninput=$('filter').onchange=$('skill').onchange=()=>render();
window.onbeforeunload=e=>{if(dirty||busy||($('modal').open&&values()!==baseline)){e.preventDefault();e.returnValue=''}};
render();
const direct=typeof showOpenFilePicker==='function'&&typeof showSaveFilePicker==='function'&&window.isSecureContext;
const pick={types:[{description:'Данные профиля',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true};
const key='profile:'+location.pathname+':'+$('data').dataset.copy;
let target=null,previous=null,remembered=null,busy=false,db=null,localMode=false;
const copyId=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function dataJSON(){return JSON.stringify({format:'cv-profile',version:1,profile},null,2)}
function validate(raw){
 const data=JSON.parse(raw);
 const string=x=>typeof x==='string';
 const strings=x=>Array.isArray(x)&&x.every(string);
 const p=data.profile;
 if(data.format!=='cv-profile'||data.version!==1||!p||!string(p.owner)||!strings(p.views)||!Array.isArray(p.rows))throw Error('format');
 for(const key of bioKeys){if(p[key]===undefined)p[key]='';if(!string(p[key]))throw Error('format')}
 for(let r of p.rows){
  if(!r||!['name','when','role','problem','decision','result','proof'].every(k=>string(r[k]))||!r.name.trim()||!strings(r.tags)||!strings(r.views)||typeof r.private!=='boolean'||typeof r.check!=='boolean')throw Error('format');
  if(r.rank!=null&&(typeof r.rank!=='object'||Array.isArray(r.rank)||Object.values(r.rank).some(x=>!Number.isSafeInteger(x))))throw Error('format');
 }
 return p
}
async function fromDisk(handle){
 const file=await handle.getFile();
 if(file.size>25000000||!file.name.toLowerCase().endsWith('.json'))throw Error('format');
 return file.text()
}
function store(op,value){
 return new Promise((ok,fail)=>{
  if(!db)return fail(Error('storage'));
  const tx=db.transaction('links',op==='get'?'readonly':'readwrite'),st=tx.objectStore('links');
  const req=op==='get'?st.get(key):op==='put'?st.put(value,key):st.delete(key);
  tx.oncomplete=()=>ok(req.result);tx.onabort=tx.onerror=()=>fail(Error('storage'))
 })
}
async function retain(value){
 try{await store('put',value);return true}catch{
  try{await store('delete')}catch{}
  return false
 }
}
function controls(){
 for(const id of ['editBio','compose','add','owner','download','openData','saveData','localData','retry','resume','disconnect','jsonCopy'])$(id).disabled=busy;
 $('list').inert=busy;$('detail').inert=busy;
 $('retry').hidden=!(dirty&&(target||localMode));
 $('resume').hidden=!remembered;
 $('disconnect').hidden=!(target||localMode||remembered);
 $('localData').hidden=!db||!!(target||localMode);
 $('saveData').hidden=!direct;
 $('openData').textContent=direct?'Открыть файл данных':'Загрузить JSON';
 $('saveData').textContent=target?'Сохранить как…':'Создать файл данных';
 $('binding').textContent=target?'Файл · '+target.name:localMode?'Только в этом браузере':'Хранение не настроено';
 $('download').textContent='Копия HTML ↓';
}
async function transact(fn){
 if(busy)return;
 busy=true;controls();
 const text=$('notice').textContent;
 try{await fn()}catch(err){
  if(err.name==='AbortError')alertState(text,dirty);
  else{
   let reason=err.message==='conflict'?'Файл изменился в другом месте. Запись остановлена.':err.message==='format'||err instanceof SyntaxError?'Неподходящий файл. Выберите JSON, созданный в этом редакторе.':err.name==='NotAllowedError'?'Нет разрешения на запись или чтение.':err.message==='storage'?'Браузер не смог сохранить данные.':'Не удалось выполнить операцию с файлом.';
   alertState(reason+(dirty?' Правки остались во вкладке. Скачайте резервную копию перед выходом.':' Профиль во вкладке не изменен.'),true)
  }
 }finally{busy=false;controls()}
}
async function permitted(h,mode){
 if(!h.queryPermission)return;
 if(await h.queryPermission({mode})!=='granted'&&await h.requestPermission({mode})!=='granted')throw new DOMException('Permission','NotAllowedError')
}
async function write(h,old){
 const next=dataJSON();
 if(new Blob([next]).size>25000000)throw Error('format');
 await permitted(h,'readwrite');
 if(await fromDisk(h)!==old)throw Error('conflict');
 const stream=await h.createWritable({mode:'exclusive'});
 try{
  if(await fromDisk(h)!==old)throw Error('conflict');
  await stream.write(next);await stream.close()
 }catch(e){try{await stream.abort()}catch{}throw e}
 if(await fromDisk(h)!==next)throw Error('conflict');
 target=h;previous=next;localMode=false;remembered=null;dirty=false;
 const saved=await retain({mode:'handle',handle:h});
 alertState('Сохранено в '+new Date().toLocaleTimeString('ru-RU')+' · '+h.name+'.'+(saved?'':' В следующий раз выберите этот файл через «Открыть файл данных».'),false)
}
async function localWrite(start=false){
 const next=dataJSON();
 if(new Blob([next]).size>25000000)throw Error('format');
 if(!db)throw Error('storage');
 await new Promise((ok,fail)=>{
  let tx=db.transaction('links','readwrite'),st=tx.objectStore('links'),conflict=false;
  st.get(key).onsuccess=e=>{
   let v=e.target.result;
   if(!start&&(v?.mode!=='local'||v.raw!==previous)){conflict=true;tx.abort();return}
   if(start&&v){conflict=true;tx.abort();return}
   st.put({mode:'local',raw:next},key)
  };
  tx.oncomplete=ok;tx.onabort=tx.onerror=()=>fail(Error(conflict?'conflict':'storage'))
 });
 previous=next;target=null;remembered=null;localMode=true;dirty=false;
 alertState('Сохранено в '+new Date().toLocaleTimeString('ru-RU')+' · в этом браузере. Для переноса или перед очисткой данных скачайте копию.',false)
}
function persist(){
 if(target||localMode){
  alertState('Сохраняю изменения…',true);
  return transact(()=>target?write(target,previous):localWrite())
 }
 alertState('Данные пока только в этой вкладке. '+(direct?'Нажмите «Создать файл данных» или выберите сохранение в браузере.':'Включите сохранение в браузере или скачайте копию.'),true);controls()
}
function replaceOK(){return !dirty||confirm('Заменить текущий профиль и потерять несохраненные изменения?')}
async function loadHandle(h,auto=false){
 if(!auto)await permitted(h,'read');
 const raw=await fromDisk(h),model=validate(raw);
 profile=model;target=h;previous=raw;remembered=null;localMode=false;dirty=false;
 resetFilters();render(0);
 let saved=await retain({mode:'handle',handle:h});
 alertState('Открыт '+h.name+'. После сохранения карточки файл обновится.'+(saved?'':' При следующем открытии выберите его заново.'),false)
}
$('saveData').onclick=()=>transact(async()=>{
 const h=await showSaveFilePicker({...pick,suggestedName:'Мой профиль.json'});
 if(!h.name.toLowerCase().endsWith('.json'))throw Error('format');
 if(target&&await h.isSameEntry(target))return write(target,previous);
 const old=await fromDisk(h);
 if(old!==''){validate(old);if(!confirm('Заменить профиль в выбранном файле текущими данными?'))return}
 await write(h,old)
});
$('openData').onclick=()=>{
 if(!replaceOK())return;
 if(localMode&&!confirm('Данные из файла заменят профиль в браузере. Вы сохранили резервную копию?'))return;
 if(!direct){$('jsonFile').click();return}
 transact(async()=>{let [h]=await showOpenFilePicker(pick);await loadHandle(h)})
};
$('jsonFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 await transact(async()=>{
  const text=await fromDisk({getFile:async()=>f}),model=validate(text);
  if(localMode||remembered)await store('delete');
  target=null;previous=null;localMode=false;remembered=null;profile=model;dirty=true;
  resetFilters();render(0);alertState('Файл прочитан. Включите сохранение в браузере или скачайте копию после правок.',true)
 });e.target.value=''
};
$('localData').onclick=()=>transact(async()=>{
 if(remembered){alertState('Сначала откройте предыдущий файл или отключите его.',true);return}
 await localWrite(true)
});
$('resume').onclick=()=>{if(replaceOK())transact(()=>loadHandle(remembered))};
$('retry').onclick=()=>persist();
$('disconnect').onclick=()=>transact(async()=>{
 if(!confirm('Отключить хранение в этом браузере? Данные останутся во вкладке, файл на диске не изменится.'))return;
 if(db)await store('delete');previous=null;localMode=false;target=null;remembered=null;dirty=true;
 alertState('Профиль остался во вкладке. Для сохранения выберите файл или скачайте копию.',true)
});
$('jsonCopy').onclick=()=>{
 let a=elem('a','');a.href=URL.createObjectURL(new Blob([dataJSON()],{type:'application/json'}));a.download='profile-'+copyId().slice(0,8)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
async function init(){
 alertState(''+(direct?'Если у вас еще нет профиля, нажмите «Создать файл данных». Если у вас уже есть JSON, откройте его.':'Здесь доступно сохранение в браузере. Для прямой записи JSON откройте HTML в настольном Chrome или Edge.'),false);
 await transact(async()=>{
  try{
   db=await new Promise((ok,fail)=>{
    let req=indexedDB.open('cv-experience-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('links');req.onerror=fail;req.onblocked=fail;req.onsuccess=()=>ok(req.result)
   })
  }catch{$('localData').hidden=true;alertState('Хранилище браузера недоступно. '+(direct?'Работайте с файлом JSON.':'Для переноса скачайте копию профиля.'),false);return}
  let v=await store('get');
  if(v?.mode==='local'){
   profile=validate(v.raw);previous=v.raw;localMode=true;resetFilters();render(0);
   alertState('Профиль восстановлен из этого браузера. Для переноса скачайте копию.',false)
  }else if(v?.mode==='handle'&&direct){
   remembered=v.handle;
   if(await remembered.queryPermission({mode:'read'})==='granted')await loadHandle(remembered,true);
   else alertState('Подтвердите доступ к предыдущему файлу. Пока отображается исходная версия HTML.',true)
  }
 })
}

let sourceCV=null,chosenCV=new Set(),availableCV=[];
$('editBio').onclick=()=>edit(null);
function previewCV(){
 const page=$('pageCV');page.replaceChildren();
 const [name,role,contact,about,edu]=['owner',...bioKeys].map(k=>(profile[k]??'').trim());
 function line(tag,txt,c='',parent=page){if(txt){let el=elem(tag,txt);el.className=c;parent.append(el)}}
 line('h1',name);line('p',role,'targetCV');line('p',contact,'metaCV');
 if(about){line('h2','О себе');line('p',about)}
 const rows=availableCV.filter(r=>chosenCV.has(r)&&!r.private&&!r.check);
 if(rows.length)line('h2','Опыт работы и проекты');
 for(const r of rows){
  const block=elem('div','');block.className='entry';page.append(block);
  line('h3',r.name,'',block);line('p',[r.role,r.when].filter(Boolean).join(' · '),'metaCV',block);
  for(const key of ['decision','result'])line('p',r[key],'',block)
 }
 const skills=[...new Set(rows.flatMap(r=>r.tags))];
 if($('cvTags').checked&&skills.length){line('h2','Навыки');line('p',skills.join(' · '))}
 if(edu){line('h2','Образование');line('p',edu)}
 const ok=!!name&&rows.length>0;
 $('builder').classList.toggle('ready',ok);$('cvPrint').disabled=!ok;
 $('cvStatus').textContent=!name?'Укажите ФИО в разделе "Мой профиль".':!rows.length?'Выберите хотя бы один проект.':'Выбрано проектов: '+rows.length;
}
$('compose').onclick=()=>{
 if(busy)return;
 if(sourceCV!==profile){chosenCV.clear();sourceCV=profile;$('cvTags').checked=true}
 availableCV=[...$('list').children].map(el=>profile.rows[+el.dataset.index]).filter(r=>r&&!r.private&&!r.check);
 const box=$('cvChoices');box.replaceChildren();
 $('cvHint').textContent=(availableCV.length?'Из текущей выборки. ':'Нет доступных карточек. Добавьте проект или измените фильтр. ')+'Внутренние записи, карточки с пометкой "Уточнить", задачи и источники исключены.';
 for(const r of availableCV){
  const label=elem('label','');label.className='pick';const cb=elem('input','');cb.type='checkbox';cb.checked=chosenCV.has(r);
  cb.onchange=()=>{if(cb.checked)chosenCV.add(r);else chosenCV.delete(r);previewCV()};
  label.append(cb,document.createTextNode([r.name,r.when].filter(Boolean).join(' · ')));box.append(label)
 }
 document.querySelector('main').hidden=true;$('builder').hidden=false;previewCV();window.scrollTo(0,0)
};
$('builder').oninput=previewCV;
$('backCV').onclick=()=>{$('builder').hidden=true;$('pageCV').replaceChildren();document.querySelector('main').hidden=false;$('compose').focus()};
$('cvPrint').onclick=async()=>{previewCV();if(!$('cvPrint').disabled){await document.fonts.ready;const title=document.title;try{document.title='Резюме';window.print()}finally{document.title=title}}};

init();
const editorBuild=2,versionURL='https://cv-service.ru/profile/releases/latest.json';
const prefKey='cv-update:'+location.pathname+':'+seed.dataset.copy;
let checking=false,updateRequest=null;
function pref(){
 try{const p=JSON.parse(localStorage.getItem(prefKey));return p?.enabled===true?p:null}catch{return null}
}
function validBuild(m){
 return m?.product==='cv-profile'&&m.channel==='stable'&&Number.isSafeInteger(m.build)&&m.build>0&&typeof m.version==='string'&&/^\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(m.version)
}
function badge(m){
 const b=$('newVersion');b.hidden=!(validBuild(m)&&m.build>editorBuild);
 b.textContent=b.hidden?'':'Доступна версия '+m.version+' ↗';
 if(!b.hidden)b.title='Сборка '+m.build+'. Сначала сохраните резервную копию JSON.'
}
function rememberUpdate(p){
 try{localStorage.setItem(prefKey,JSON.stringify(p));return true}catch{return false}
}
async function checkUpdate(manual=false){
 if(checking)return;
 const p=pref(),now=Date.now();
 if(!manual&&(!p||document.hidden||navigator.onLine===false||(now>=p.last&&now-p.last<86400000)))return;
 if(p)rememberUpdate({...p,last:now});
 checking=true;$('checkVersion').disabled=true;
 const state=$('updateStatus');state.textContent='Проверяю версию…';
 const controller=new AbortController();updateRequest=controller;
 const timer=setTimeout(()=>controller.abort(),6000);
 try{
  const res=await fetch(versionURL,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:controller.signal});
  if(!res.ok)throw Error();
  const m=await res.json();
  if(!validBuild(m)||controller.signal.aborted)throw Error();
  badge(m);
  if(pref())rememberUpdate({enabled:true,last:now,release:{product:m.product,channel:m.channel,build:m.build,version:m.version}});
  state.textContent=m.build>editorBuild?'Доступна версия '+m.version+' (сборка '+m.build+'). Перед обновлением сохраните копию JSON.':'Новых стабильных сборок нет.';
 }catch{
  if(updateRequest===controller)state.textContent='Проверить версию не удалось. Можно продолжать работу без интернета.';
 }finally{clearTimeout(timer);checking=false;updateRequest=null;$('checkVersion').disabled=false}
}
$('checkVersion').onclick=()=>checkUpdate(true);
$('autoVersion').onchange=e=>{
 const on=e.target.checked;
 if(!on){
  updateRequest?.abort();updateRequest=null;badge(null);
  try{localStorage.removeItem(prefKey)}catch{}
  $('updateStatus').textContent=pref()?'Не удалось сохранить настройку. Проверьте разрешения браузера.':'Автопроверка выключена.';
  return
 }
 if(!rememberUpdate({enabled:true,last:0})){e.target.checked=false;$('updateStatus').textContent='Настройки браузера недоступны. Используйте ручную проверку.';return}
 $('updateStatus').textContent='Проверка при подключении к интернету включена.';checkUpdate()
};
const previousUpdate=pref();
$('autoVersion').checked=!!previousUpdate;
if(previousUpdate){
 $('updateStatus').textContent='Автопроверка включена. При открытии редактор проверяет версию не чаще раза в сутки.';
 badge(previousUpdate.release);checkUpdate()
}
window.addEventListener('online',()=>checkUpdate());
document.addEventListener('visibilitychange',()=>checkUpdate());
