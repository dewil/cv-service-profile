let incoming=null;
const keys=[['owner','ФИО'],['position','Желаемая должность'],['contacts','Контакты'],['about','О себе'],['education','Образование'],['skills','Навыки из резюме, по одному в строке']];
function box(label,value,long=false){
 const l=elem('label',label),f=document.createElement(long?'textarea':'input');f.value=value;f.autocomplete='off';l.append(f);return l
}
function allowImport(){
 const empty=!profile.owner&&!profile.photo&&!profile.rows.length&&!profile.views.length&&!bioKeys.some(k=>profile[k])&&!profile.skills?.length;
 return empty&&!dirty&&!hasWork()
}
let choices=[];function draft({p,images,raw,hint}){
 $('sourceResume').value=raw;$('sourceBlock').open=!!hint;
 $('parseNote').textContent=hint;$('parseNote').hidden=!hint;
 $('hhStatus').textContent='';choices=images;offerPhotos(images);
 incoming=p;const area=$('reviewFields');area.replaceChildren();
 for(const [k,l] of keys){
  const node=box(l,k==='skills'?p.skills.join('\n'):p[k],!['position','owner'].includes(k));
  node.lastChild.dataset.bio=k;area.append(node)
 }
 const items=$('reviewJobs');items.replaceChildren();
 for(const [i,r] of p.rows.entries())appendJob(i,r);
 function appendJob(i,r){
  const wrap=elem('details',''),title=elem('summary',(i+1)+'. '+r.name+' · '+r.when);
  const label=elem('label','Включить в черновик '),pick=document.createElement('input');pick.type='checkbox';pick.checked=true;label.prepend(pick);
  wrap.append(title,elem('small',r.role||'Должность не определена'),label);
  if(r.name==='Разобрать резюме')wrap.open=true;
  for(const [k,l] of [['name','Работодатель'],['when','Период'],['role','Должность'],['decision','Описание из резюме']]){
   const field=box(l,r[k],k==='decision');field.lastChild.dataset.field=k;wrap.append(field)
  }
  items.append(wrap);
  return wrap
 }
 function counts(){$('reviewInfo').textContent='Карточек в черновике: '+p.rows.length+' · Навыков: '+p.skills.length}
 counts();
 $('newJob').onclick=()=>{
  const textBox=$('sourceResume'),part=textBox.value.slice(textBox.selectionStart,textBox.selectionEnd).trim();
  const r={name:'Новая запись',when:'',role:'',problem:'',decision:part,result:'',proof:'Импорт из файла. Проверьте личный вклад.',check:true,private:false,views:[],tags:[]};
  const d=appendJob(p.rows.length,r);
  if(part&&p.rows.length===1&&p.rows[0].name==='Разобрать резюме')items.firstChild.querySelector('input').checked=false;
  p.rows.push(r);counts();d.open=true;d.querySelector('[data-field]').select()
 };
 $('applyHH').disabled=false;
 $('applyHH').textContent=allowImport()?'Перенести в профиль':'Заменить профиль';
 $('hhWarning').textContent=allowImport()?'После переноса проверьте способ хранения.':'Открыт другой профиль. Можно скачать черновик отдельно. Замена удалит текущие записи, объединения не будет.';
 $('reviewError').textContent='';$('reviewHH').showModal();$('reviewHH').scrollTop=0
}
function collect(){
 const selectedPhoto=$('photoChoices').querySelector('input:checked');
 if(choices.length&&!selectedPhoto)throw Error('photoChoice');
 const p={...incoming,rows:[]};
 delete p.photo;
 if(selectedPhoto && selectedPhoto.value!=='0')p.photo=choices[Number(selectedPhoto.value)-1];
 for(const f of $('reviewFields').querySelectorAll('[data-bio]'))p[f.dataset.bio]=f.dataset.bio==='skills'?f.value.split('\n').map(s=>s.trim()).filter(Boolean):f.value.trim();
 for(const [i,d] of Array.from($('reviewJobs').children).entries()){
  if(!d.querySelector('input').checked)continue;
  const r={...incoming.rows[i]};
  for(const f of d.querySelectorAll('[data-field]'))r[f.dataset.field]=f.value.trim();
  if(!r.name||r.name==='Новая запись'){d.open=true;d.querySelector('[data-field]').focus();throw Error('name')}
  p.rows.push(r)
 }
 if(!p.rows.length)throw Error('rows');
 const raw=JSON.stringify({format:'cv-profile',version:1,profile:p},null,2);
 if(new Blob([raw]).size>25000000)throw Error('size');
 return validate(raw)
}
async function acceptDraft(download){
 try{
  const p=collect();
  if(download){
   const a=document.createElement('a');a.download='hh-draft-'+copyId().slice(0,8)+'.json';
   a.href=URL.createObjectURL(new Blob([checkedData(p)],{type:'application/json'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   $('reviewError').textContent='Проверьте файл в загрузках. Профиль в редакторе не менялся.';return
  }
  if(fileTarget||busy)return;
  if(!allowImport()&&!await askInside('Заменить все записи текущего профиля черновиком? Для сохранения прежних данных отмените замену и скачайте копию профиля.'+(localMode?' Сохраненная копия в браузере тоже будет заменена.':''),'Заменить профиль'))return;
  if(localMode){
   try{await saveRecord(checkedData(p))}catch{$('reviewError').textContent='Не удалось сохранить черновик. Проверьте другие вкладки и скачайте черновик на устройство.';return}
  }
  replaceProfile(p);$('reviewHH').close();dirty=!localMode;
  alertState((localMode?'Черновик сохранен в браузере.':'Черновик во вкладке. Сохраните профиль на устройство.')+(p.photo?' Фото добавлено в профиль.':'')+' Проверьте каждую карточку и снимите пометку "Требует уточнения", когда она будет готова.',!localMode);
  window.scrollTo(0,0)
 }catch(e){
  if(e.message==='photoChoice'){
   const message='Выберите фотографию или отметьте "Без фото".';
   $('photoStatus').textContent=message;
   $('reviewError').textContent=message;
   $('photoChoices').scrollIntoView({block:'center'});
   $('photoChoices').querySelector('input').focus({preventScroll:true});
   return
  }
  $('reviewError').textContent=e.message==='rows'?'Оставьте хотя бы одно место работы.':'Проверьте названия компаний и объем данных.'}
}
$('reviewHH').onclose=()=>{incoming=null;$('sourceResume').value='';$('newJob').onclick=null;choices=[];$('photoChoices').replaceChildren();$('reviewFields').replaceChildren();$('reviewJobs').replaceChildren();$('hhStatus').textContent=''};
$('cancelHH').onclick=()=>$('reviewHH').close();
$('applyHH').onclick=()=>acceptDraft(false);$('downloadHH').onclick=()=>acceptDraft(true);
$('importHH').onclick=()=>$('hhFile').click();
$('hhFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file||busy||fileTarget)return;
 await openResume(file)
};
async function openResume(file){
 if(fileTarget)return;
 await run(async()=>{
  $('hhStatus').textContent='Разбираю файл на этом устройстве…';
  try{draft(await extract(file))}
  catch(err){
   if(err.name==='PasswordException'){$('hhStatus').textContent='PDF требует пароль. Выберите копию без пароля или вставьте текст.';return}
   $('hhStatus').textContent=({template:'Не удалось распознать структуру резюме hh.ru. Попробуйте другую выгрузку.',size:'Выберите файл до 12,5 МБ. В PDF должно быть не больше 35 страниц.',empty:'Текст не найден. Сканы без текстового слоя пока не поддерживаются.',unknown:'Формат не поддерживается. Попробуйте PDF с текстом, RTF или вставьте текст резюме.'})[err.message]||'Файл не прочитан. Откройте его на устройстве, скопируйте текст и выберите «Вставить текст».'
  }
 })
};

$('pasteResume').onclick=()=>{$('pasteInput').value='';$('pasteDialog').showModal();$('pasteInput').focus()};
$('pasteCancel').onclick=()=>$('pasteDialog').close();
$('pasteDialog').onclose=()=>{$('pasteInput').value=''};
$('pasteApply').onclick=()=>{
 const rows=$('pasteInput').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(str=>[{str,size:10}]);
 if(!rows.length){$('pasteInput').focus();return}
 $('pasteDialog').close();draft({...readableDraft(rows),images:[]})
};

function askInside(message,label){
 return new Promise(resolve=>{
  const dlg=$('askStorage');
  $('askText').textContent=message;
  $('yesStorage').textContent=label;
  dlg.returnValue='';dlg.onclose=()=>resolve(dlg.returnValue==='yes');
  $('noStorage').onclick=()=>dlg.close('no');$('yesStorage').onclick=()=>dlg.close('yes');
  dlg.showModal();$('noStorage').focus()
 })
}
