const resumeCredit='Подготовлено на cv-service.ru',editorTitle=document.title;
function setPrintTitle(){
 if($('builder').hidden)return;
 const d=new Date(),two=x=>String(x).padStart(2,'0');
 document.title='CV '+d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+' '+two(d.getHours())+'-'+two(d.getMinutes())
}
window.addEventListener('beforeprint',setPrintTitle);
$('editBio').onclick=()=>edit(null);
function previewCVBody(){
 const page=$('pageCV');page.replaceChildren();
 $('showPhoto').hidden=!profile.photo;
 if(profile.photo&&$('cvPhoto').checked){const img=new Image();img.className='cvPortrait';img.src=profile.photo;img.alt='Фото';page.append(img)}
 const v=active(),picked=new Set(v.picks);
 const [name,role,contact,about,edu]=[profile.owner,v.position,profile.contacts,v.about,profile.education].map(x=>(x||'').trim());
 function line(tag,txt,c='',parent=page){if(txt){let el=elem(tag,txt);el.className=c;parent.append(el)}}
 line('h1',name);line('p',role,'targetCV');line('p',contact,'metaCV');
 if(about){line('h2','О себе');line('p',about)}
 const rows=resumeRows();const detailed=[];
 if(rows.length)line('h2','Опыт работы и проекты');
 for(const r of rows){
  const block=elem('div','');block.className='entry';page.append(block);
  const items=examples(r).filter(a=>picked.has(a.id));
  if(!items.length){
   block.classList.add('brief');
   block.append(elem('strong',r.name));for(const t of [periodText(r),r.role])if(t.trim())block.append(document.createTextNode(' · '+t));
   continue
  }
  line('h3',r.name,'',block);line('p',[r.role,periodText(r)].filter(Boolean).join(' · '),'metaCV',block);
  detailed.push(r);for(const item of items)line('p',item.text,'',block)
 }
 const skills=[...new Set(detailed.flatMap(r=>r.tags))];
 $('cvTags').parentElement.hidden=!skills.length;
 if($('cvTags').checked&&skills.length){line('h2','Навыки');line('p',skills.join(' · '))}
 if(edu){line('h2','Образование');line('p',edu)}
 const credit=elem('div',resumeCredit);
 credit.className='resume-credit';
 page.append(credit);
 if(page.children.length>1)credit.previousElementSibling.style.breakAfter='avoid';
 const ok=!!name&&rows.length>0;
 $('builder').classList.toggle('ready',ok);$('cvPrint').disabled=!ok;
 $('cvStatus').textContent=!name?'Укажите ФИО в разделе "Мои данные".':!rows.length?'Нужна хотя бы одна запись без пометок.':'Мест работы: '+rows.length+' · Примеров: '+picked.size;
}
function compose(){
 const v=active(),box=$('cvChoices');box.replaceChildren();
 variantOptions($('printVariant'));
 $('cvPhoto').checked=v.photo&&!!profile.photo;$('cvTags').checked=v.tags;
 for(const r of resumeRows()){
  const section=elem('section','');
  section.append(elem('b',[r.name,periodText(r)].filter(Boolean).join(' · ')),achievementChoices(r,true));
  if(!examples(r).length)section.append(elem('small','Место работы, период и должность, если указаны'));
  box.append(section)
 }
 document.querySelector('main').hidden=true;$('builder').hidden=false;setPrintTitle();previewCV()
}
$('compose').onclick=()=>{if(!busy){compose();window.scrollTo(0,0)}};
for(const [id,field] of [['cvPhoto','photo'],['cvTags','tags']])$(id).onchange=()=>{
 if(!busy){active()[field]=$(id).checked;previewCV();mark()}
};
$('backCV').onclick=()=>{document.title=editorTitle;render();$('builder').hidden=true;$('pageCV').replaceChildren();$('cvChoices').replaceChildren();document.querySelector('main').hidden=false;$('compose').focus()};
$('cvPrint').onclick=async()=>{previewCV();if(!busy&&!$('cvPrint').disabled){await document.fonts.ready;const img=$('pageCV').querySelector('img');if(img)try{await img.decode()}catch{$('cvStatus').textContent='Фото не читается. Замените его или отключите показ.';return}if(!$('builder').hidden&&!busy){setPrintTitle();window.print()}}};


const copyId=()=>crypto.randomUUID?.()||Date.now().toString(36);

;function previewCV(...args){
 const sync=()=>{$('cvDownload').disabled=$('cvPrint').disabled};
 let result;
 try{result=previewCVBody.apply(this,args)}catch(err){sync();throw err}
 if(result&&typeof result.then==='function')return result.finally(sync);
 sync();
 return result
}
