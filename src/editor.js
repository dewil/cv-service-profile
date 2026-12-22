'use strict';
const $=id=>document.getElementById(id),seed=$('data'),original=seed.textContent;
const seedProfile=JSON.parse(original),blankSeed=Object.keys(seedProfile).length===7&&
 ['owner','position','contacts','about','education'].every(k=>seedProfile[k]==='')&&
 ['views','rows'].every(k=>Array.isArray(seedProfile[k])&&!seedProfile[k].length);
let profile=blankSeed?upgrade(seedProfile):seedProfile.profile,selected=0,mode='',editing=null,dirty=false,baseline='',revision=0;
const emptyProfile={owner:'',position:'',contacts:'',about:'',education:'',views:[],rows:[]};
seed.textContent='__PROFILE_JSON__';
@@PORTABLE@@
function elem(tag,text){let e=document.createElement(tag);e.textContent=text;return e}
function button(text,action){let b=elem('button',text);b.type='button';b.onclick=action;return b}
function alertState(t,changed){$('saveCV').textContent=t;$('notice').textContent=t;$('notice').classList.toggle('changed',!!changed)}
function mark(){dirty=true;revision++;return persist()}
function resetFilters(){mode='';$('query').value=$('filter').value=$('skill').value=''}
const flagTitles={check:'Требует уточнения',private:'Только для себя'};
function flagIcon(key){
 const icon=elem('span','');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('aria-hidden','true');
 const path=(d,fill,stroke,width)=>{
  const part=document.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({d,fill,stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}))part.setAttribute(k,v);
  svg.append(part)
 };
 if(key==='check'){
  path('M12 2 L23 21 H1 Z','#ffce45','#895400',1.25);
  path('M12 9 V13 M12 17 v.2','none','#352708',2.4)
 }else{
  path('M7 10 V7 a5 5 0 0 1 10 0 V10 M5 10 H19 V21 H5 Z M12 14 V17','none','currentColor',2.2)
 }
 icon.append(svg);
 icon.dataset.flag=key;
 icon.title=flagTitles[key];
 icon.setAttribute('role','img');
 icon.setAttribute('aria-label',icon.title);
 return icon
}
function statusText(r){
 if(r.check&&r.private)return 'Не входит в PDF. Нужна проверка, и запись оставлена только для себя.';
 if(r.private)return 'Только для себя. Эта запись не попадет в PDF.';
 if(r.check)return 'Не входит в PDF. Проверьте поля и снимите пометку, если все верно.';
 return 'Можно выбрать для резюме в PDF.'
}
function changeFlag(i,r,key,value){
 if(busy||profile.rows[i]!==r||selected!==i)return;
 const list=$('list'),pos=[...list.children].findIndex(x=>+x.dataset.index===i);
 r[key]=value;
 prune(r);
 render(i,pos);
 const same=selected===i;
 if(!same){
  // Filtering can put another record under the second tap.
  const next=$('detail').querySelector('.rowFlags');
  if(next){
   const until=performance.now()+700;
   next.addEventListener('click',event=>{
    if(event.isTrusted&&event.detail>0&&(event.detail>1||performance.now()<until)){
     event.preventDefault();
     event.stopImmediatePropagation()
    }
   },true)
  }
 }
 const focus=same?$('detail').querySelector('input[data-flag="'+key+'"]'):
  list.querySelector('[aria-pressed=true]')||$('filter');
 const restore=()=>{
  if(focus.isConnected&&!busy&&document.activeElement===document.body)focus.focus({preventScroll:same})
 };
 const saving=mark();
 if(saving)saving.then(restore);else restore();
}
function detailFields(heading,entries){
 const block=elem('section','');block.className='factGroup';
 const fields=elem('dl','');
 for(const [key,label,value] of entries){
  const cell=elem('dd','');cell.dataset.field=key;
  if(Array.isArray(value)&&value.length){
   if(key==='tags'){
    cell.className='tools';
    for(const tag of value)cell.append(button(tag,()=>{resetFilters();$('skill').value=tag;render(selected)}))
   }else cell.textContent=value.join(', ')
  }else if(typeof value==='string'&&value.trim())cell.textContent=value;
  else{cell.className='missing';cell.textContent='Не заполнено'}
  fields.append(elem('dt',label),cell)
 }
 block.append(elem('h3',heading),fields);return block
}
function showDetail(i){
 selected=i;
 const dest=$('detail');dest.replaceChildren();
 for(const b of $('list').children)b.setAttribute('aria-pressed',+b.dataset.index===i);
 if(i<0){dest.append(elem('h2',profile.rows.length?'Совпадений нет':'Добавьте первое место работы'),elem('p',profile.rows.length?'Снимите фильтры или измените запрос.':'Нажмите «+ Место работы», чтобы добавить работу, учебный проект или практику. Или загрузите резюме с hh.ru.'));return}
 const r=profile.rows[i],bar=elem('div',''),name=elem('h2',r.name);
 name.dataset.field='name';bar.className='bar';bar.append(name,button('Редактировать',()=>edit(i)));bar.lastChild.id='edit';
 const switches=elem('fieldset','');switches.className='rowFlags';
 switches.append(elem('legend','Пометки карточки'));
 for(const key of ['check','private']){
  const label=elem('label',''),input=document.createElement('input');
  input.type='checkbox';input.dataset.flag=key;input.checked=r[key];
  input.onchange=()=>changeFlag(i,r,key,input.checked);
  label.append(input,document.createTextNode(flagTitles[key]));switches.append(label)
 }
 const status=elem('p',statusText(r));status.className='rowStatus';status.setAttribute('role','status');
 dest.append(bar,orderPanel(i),switches,status,achievementPanel(r),
  detailFields('Место работы',[
   ['when','Период',periodText(r)],['role','Моя роль',r.role],
   ['decision','Мой вклад',r.decision],['result','Результат',r.result],
   ['tags','Компетенции (по выбору)',r.tags]
  ]),
  detailFields('Только в профиле',[
   ['problem','Задача',r.problem],['proof','Чем подтверждается',r.proof],['views','Подборки',r.views]
  ]))
}
function render(prefer=selected,fallback=0,listTop=0,previousIndex=-1){
 overview();
 $('who').textContent=profile.owner||'Ваше имя';$('owner').textContent='Мои данные';
 let v=$('skill').value;
 let tags=[...new Set(profile.rows.flatMap(r=>r.tags))].sort((a,b)=>a.localeCompare(b,'ru'));
 $('skill').replaceChildren(new Option('Все компетенции',''),...tags.map(t=>new Option(t,t)));$('skill').value=tags.includes(v)?v:'';
 const nav=$('views');nav.replaceChildren();nav.hidden=!profile.views.length;
 for(let t of ['',...profile.views]){let b=button(t||'Весь опыт',()=>{resetFilters();mode=t;render()});b.setAttribute('aria-pressed',mode===t);nav.append(b)}
 const query=$('query').value.toLowerCase().trim(),filter=$('filter').value;
 let ids=orderedIds().filter(i=>{let r=profile.rows[i];return (!mode||r.views.includes(mode))&&(!$('skill').value||r.tags.includes($('skill').value))&&(!filter||(filter==='Уточнить'?r.check:filter==='Внутренний'?r.private:!r.private&&!r.check))&&[r.name,r.when,r.role,r.problem,r.decision,r.result,r.proof,...r.achievements.map(a=>a.text),...r.tags].join(' ').toLowerCase().includes(query)});

 $('count').textContent=profile.rows.length?'Показано '+ids.length+' из '+profile.rows.length:'';
 let list=$('list');list.replaceChildren();
 for(const i of ids){
  const r=profile.rows[i],b=button('',()=>{
   showDetail(i);
   if(innerWidth<721)$('detail').scrollIntoView({block:'nearest'})
  });
  b.dataset.index=i;
  const title=elem('b',r.name);
  b.append(title,elem('span',[r.role,periodText(r)].filter(Boolean).join(' · ')));
  for(const key of ['check','private'])if(r[key])title.append(flagIcon(key));
  list.append(b)
 }
 showDetail(ids.includes(prefer)?prefer:(ids[Math.min(fallback,ids.length-1)]??-1));
 list.scrollTop=listTop;
 const picked=list.querySelector('[aria-pressed=true]');
 if(picked&&ids.indexOf(selected)!==previousIndex){
  const rect=picked.getBoundingClientRect(),box=list.getBoundingClientRect();
  if(rect.top<box.top)list.scrollTop+=rect.top-box.top;
  else if(rect.bottom>box.bottom)list.scrollTop+=rect.bottom-box.bottom
 }
 ;refreshTransfer()
}
const fields=['name','role','problem','decision','result','proof','tags','fullname'];
function values(){return (editPhoto||'')+JSON.stringify([...$('form').querySelectorAll('input,textarea,select')].map(e=>e.type==='checkbox'?e.checked:e.value))}
const bioKeys=['position','contacts','about','education'];
let editOrigin;
function edit(n){
 const trigger=$(n===null?'owner':n===-1?'add':'edit');
 editOrigin={y:scrollY,top:trigger?.getBoundingClientRect().top,list:$('list').scrollTop,index:n===-1?-1:[...$('list').children].findIndex(b=>b.getAttribute('aria-pressed')==='true')};
 $('form').reset();for(const k of bioKeys)$(k).value=n===null?(profile[k]??''):'';
 if(n===null)startPhoto();editing=n;$('skillLabel').hidden=!profile.skills?.length;$('hhSkills').value=(profile.skills||[]).join('\n');$('error').textContent='';let row=profile.rows[n]||{};
 if(n!==null)fillPeriod(row);
 $('person').hidden=n!==null;$('project').hidden=n===null;$('dialogTitle').textContent=n===null?'Мой профиль':n===-1?'Новый проект':'Редактировать проект';
 for(let k of fields)$(k).value=k==='fullname'?profile.owner:k==='tags'?(row.tags||[]).join(', '):row[k]||'';
 $('private').checked=!!row.private;$('check').checked=!!row.check;
 let groups=$('groups');groups.hidden=!profile.views.length;groups.replaceChildren(elem('legend','Включить в подборку'));
 for(let title of profile.views){let label=elem('label',''),e=elem('input','');e.type='checkbox';e.value=title;e.checked=row.views?.includes(title)??(mode===title);label.append(e,document.createTextNode(title));groups.append(label)}
 baseline=values();$('modal').showModal();$('modal').scrollTop=0;$(n===null?'fullname':'name').focus()
}
async function cancel(){if(values()===baseline||await askInside('Закрыть без сохранения правок?','Закрыть без сохранения'))$('modal').close()}
$('modal').oncancel=e=>{e.preventDefault();cancel()};$('cancel').onclick=cancel;
function tags(s){return [...new Set(s.split(',').map(t=>t.trim()).filter(Boolean))]}
$('form').onsubmit=e=>{
 e.preventDefault();
 if(editing===null){savePhoto();drawAvatar();if(profile.skills)profile.skills=$('hhSkills').value.split('\n').map(x=>x.trim()).filter(Boolean);profile.owner=$('fullname').value.trim();for(const k of ['contacts','education'])profile[k]=$(k).value.trim()}
 else{
  if(!$('name').value.trim()){$('error').textContent='Укажите название проекта или компании.';$('name').focus();return}
  let row={...(profile.rows[editing]||{})};
  if(!applyPeriod(row,editing===-1))return;
  for(let k of fields)if(k!=='fullname')row[k]=k==='tags'?tags($(k).value):$(k).value.trim();
  row.check=$('check').checked;row.private=$('private').checked;
  const groups=[...$('groups').querySelectorAll('input:checked')].map(t=>t.value);
  const old=row.views||[];
  row.views=old.filter(v=>!profile.views.includes(v)||groups.includes(v))
    .concat(groups.filter(v=>!old.includes(v)));
  if(editing===-1){
   row.uid=uid();row.achievements=[];for(const v of profile.variants)if(v.order?.length)v.order.push(row.uid);profile.rows.unshift(row);selected=0
  }else{
   profile.rows[editing]=row;selected=editing;prune(row)
  }
  resetFilters()
 }
 $('modal').close();
 render(selected,0,editOrigin.list,editOrigin.index);mark();
 if(!$('builder').hidden){previewCV();return}
 const trigger=$(editing===null?'owner':editing===-1?'add':'edit');
 trigger?.focus({preventScroll:true});
 const y=editing!==null&&editing>=0&&trigger&&Number.isFinite(editOrigin.top)
  ?scrollY+trigger.getBoundingClientRect().top-editOrigin.top:editOrigin.y;
 window.scrollTo({top:y,behavior:'instant'})
};
$('add').onclick=()=>edit(-1);$('owner').onclick=()=>edit(null);
$('query').oninput=$('filter').onchange=$('skill').onchange=()=>render();
window.onbeforeunload=e=>{if(dirty||busy||$('variantDialog').open||$('achievementDialog').open||($('modal').open&&values()!==baseline)){e.preventDefault();e.returnValue=''}};

const extraFields=new WeakMap();
function dataJSON(p=profile){return JSON.stringify({...extraFields.get(p),format:'cv-profile',version:2,profile:p},null,2)}
function validate(raw){
 const data=JSON.parse(raw);
 const string=x=>typeof x==='string';
 const strings=x=>Array.isArray(x)&&x.every(string);
 const p=data.profile;
 if(data.format!=='cv-profile'||![1,2].includes(data.version)||!p||!string(p.owner)||!strings(p.views)||!Array.isArray(p.rows))throw Error('format');
 for(const key of bioKeys){if(p[key]===undefined)p[key]='';if(!string(p[key]))throw Error('format')}
 if(p.photo!==undefined&&(typeof p.photo!=='string'||p.photo.length>1500000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p.photo)))throw Error('format');
 if(p.skills!==undefined&&!strings(p.skills))throw Error('format');for(let r of p.rows){
  if(!r||!['name','when','role','problem','decision','result','proof'].every(k=>string(r[k]))||!r.name.trim()||!strings(r.tags)||!strings(r.views)||typeof r.private!=='boolean'||typeof r.check!=='boolean')throw Error('format');
  if(r.rank!=null&&(typeof r.rank!=='object'||Array.isArray(r.rank)||Object.values(r.rank).some(x=>!Number.isSafeInteger(x))))throw Error('format');
 }
 const {format,version,profile:record,...extra}=data;
 if(data.version===1)upgrade(p);else validateVariants(p);
 extraFields.set(p,extra);
 return p
}
