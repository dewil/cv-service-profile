const ym='(?:янв[а-я]*|фев[а-я]*|мар[а-я]*|апр[а-я]*|ма[йя]|июн[а-я]*|июл[а-я]*|авг[а-я]*|сен[а-я]*|окт[а-я]*|ноя[а-я]*|дек[а-я]*)\\.?\\s+(?:19|20)\\d{2}';
const startDate=new RegExp('^'+ym+'\\s*[-–—]','i');
const fullDate=new RegExp('^('+ym+')\\s*[-–—]\\s*('+ym+'|сейчас|(?:по\\s+)?настоящее время|н\\.?\\s*в\\.?)','i');
const norm=x=>x.replace(/\s+/g,' ').replace(/\s+([.,:;)%!?])/g,'$1').replace(/\(\s+/g,'(').replace(/([a-zа-яё])\s*-\s*([a-zа-яё])/gi,'$1-$2').trim();
function text(parts){let s='',prev;for(const p of parts){s+=(prev&&p.x!=null&&p.x-prev.end<=0?'':' ')+p.str;prev=p}return norm(s)}
function parseHH(input){
 const lines=input.map(parts=>({parts,t:text(parts),first:parts[0]})).filter(l=>l.t&&!/резюме обновлено|^\d+\s*\/\s*\d+$/i.test(l.t));
 const pdfMode=lines.some(l=>l.first.x!=null);
 let exp=lines.findIndex(l=>/^Опыт работы(?:\s|:|$)/i.test(l.t));
 if(exp<1&&!pdfMode){
  const firstJob=lines.findIndex(l=>startDate.test(l.t));
  if(firstJob>=0){lines.splice(firstJob,0,{t:'Опыт работы',parts:[],first:{}});exp=firstJob}
 }
 if(exp<0)throw Error('template');
 const header=lines.slice(0,exp);
 const name=!header.length||header[0].t.length>100?'':header.filter((l,i)=>i===0||(i===1&&l.first.size>15)).map(l=>l.t).join(' ');
 const head=header.map(x=>x.t).join('\n');
 const email=(head.match(/[\w.+-]+@[a-z\d.-]+\.[a-z]{2,}/i)||[])[0];
 const phone=(head.match(/(?:\+7|8)(?:[ ()-]*\d){10}(?!\d)/)||[])[0];
 const job=header.findIndex(l=>/^Желаемая должность/i.test(l.t));
 const spec=header.findIndex(l=>/^Специализаци|^Тип занятости/i.test(l.t));
 const position=job>=0?header[job+1]?.t:spec>1?header[spec-1].t:'';
 const p={owner:name,contacts:[email,phone].filter(Boolean).join('\n'),position:position||'',education:'',about:'',skills:[],views:[],rows:[]};
 const stop=lines.findIndex((l,i)=>i>exp&&/^(Образование|(?:Ключевые )?Навыки|Дополнительная информация|Обо мне)$/i.test(l.t));
 const limit=stop<0?lines.length:stop;
 const starts=[];
 for(let i=exp+1;i<limit;i++)if(startDate.test(lines[i].t)&&(!pdfMode||lines[i].first.x<90))starts.push(i);
 if(!starts.length)throw Error('template');
 for(let n=0;n<starts.length;n++){
  let chunk=lines.slice(starts[n],starts[n+1]??limit);
  const a=chunk[0],old=a.first.size===8&&pdfMode;
  let date='',company='',role='',roleIndex=-1;
  if(pdfMode){
   const left=l=>text(l.parts.filter(x=>x.x<125&&x.size<=a.first.size));
   const matched=norm(left(a)+' '+(chunk[1]?left(chunk[1]):'')).match(fullDate);
   date=matched?.[0]||left(a);
   company=text(a.parts.filter(x=>x.x>=125||x.size>a.first.size));
   for(let j=1;j<chunk.length;j++){
    const right=chunk[j].parts.filter(x=>x.x>=100);
    if(!right.length)continue;
    if(old&&right[0].size>=11&&j<=2&&!chunk.slice(1,j+1).some(l=>/^[0-9]+ (год|лет|мес)/.test(l.t))){company+=' '+text(right);continue}
    if(old?right[0].size>=11:right[0].x<135&&(right[0].font===lines[exp].first.font||right[0].str.match(/^(team lead|cto|ceo)/i))){
     role=text(right);roleIndex=j;break
    }
   }
  }else{
   const m=a.t.match(fullDate);date=m?.[0]||norm(a.t+' '+(chunk[1]?.t||'')).match(fullDate)?.[0]||a.parts[0].str;company=m?norm(a.t.slice(m[0].length)):'';
   const org=chunk.findIndex((l,j)=>j>0&&j<=3&&l.first.bold&&!/^\d/.test(l.t));
   if(!company&&org>0&&a.first.size<=9){
    company=chunk[org].t;
    const pos=chunk.findIndex((l,j)=>j>org&&l.first.size>=11&&!/^[•-]/.test(l.t));
    if(pos>0){role=chunk[pos].t;roleIndex=pos}
   }
   if(!company)company=chunk[1]?.t||'';
   for(let j=1;j<chunk.length&&roleIndex<0;j++){
    const part=chunk[j].parts.find(v=>v.bold&&!/^\d/.test(v.str));
    if(part&&part.str!==company){role=norm(part.str);roleIndex=j;break}
   }
  }
  const body=chunk.slice(roleIndex<0?0:roleIndex+1).map(l=>l.t).join('\n');
  p.rows.push({name:company||'Уточнить название',role,when:date,decision:body,proof:'Импорт из hh.ru. Проверьте исходное описание и выделите личный вклад.',result:'',problem:'',check:true,private:false,views:[],tags:[]})
 }
 function section(head,end,include=false){
  const k=lines.findIndex((l,i)=>i>=limit&&head.test(l.t));if(k<0)return [];
  let j=k+1;while(j<lines.length&&!end.test(lines[j].t))j++;
  return lines.slice(include?k:k+1,j)
 }
 p.education=section(/^Образование$/i,/^(Знание языков|Повышение квалификации|Ключевые навыки|Навыки|Тесты|Электронные сертификаты|Дополнительная информация)/i).map(x=>x.t).filter(x=>x!=='Уровень').join('\n');
 p.about=section(/^Обо мне(?:\s|$)/i,/^(Образование|Знание языков|Повышение квалификации|Ключевые навыки|Навыки|Портфолио|Рекомендации|Дополнительная информация|История общения)/i,true).map(x=>x.t).join('\n').replace(/^Обо мне\s*/i,'');
 for(const line of section(/^Навыки(?:\s|$)/i,/^(Обо мне|Образование|Знание языков|Дополнительная информация|Опыт вождения|Портфолио)/i,true)){
  if(/^(Продвинутый|Средний|Базовый) уровень$/i.test(line.t))continue;
  let group=[];
  function append(){const s=text(group).replace(/^Навыки\s*/i,'');if(s)p.skills.push(s);group=[]}
  for(const part of line.parts){
   if(pdfMode){if(group.length&&part.x-group.at(-1).end>6)append();group.push(part)}
   else for(const val of part.str.split(/\s{2,}|;|\t/)){group=[{str:val}];append()}
  }append()
 }
 p.skills=[...new Set(p.skills)];
 return p
}

function readableDraft(rows) {
 const lines=rows.map(parts=>({parts,first:parts[0],t:text(parts)})).filter(l=>l.t&&!/резюме обновлено|^\d+\s*\/\s*\d+$/i.test(l.t));
 const raw=lines.map(l=>l.t).join('\n');
 if(!raw.trim())throw Error('empty');
 if(raw.length>500000)throw Error('size');
 const doc=!lines[0].first.x&&lines[0].first.x!==0;
 const dates=lines.filter(l=>startDate.test(l.t));
 const oldDoc=doc&&dates.length>0&&dates.some(l=>l.parts.length===1&&l.first.size<=9);
 const pdfModeGeneric=ls=>ls.some(l=>l.first.x!=null)&&!ls.some(l=>/^Желаемая должность|^Специализации?\s*:/i.test(l.t));
 const hh=oldDoc||lines.some(l=>/^Желаемая должность|^Специализации?\s*:|^Опыт работы\s*[:—–-]\s*\d/i.test(l.t))||lines.some(l=>l.first.x<90&&startDate.test(l.t)&&l.parts.some(x=>x.x>=120&&x.size>l.first.size));
 let p=null;
 try{if(hh)p=parseHH(rows)}catch(e){if(e.message!=='template')throw e}
 const warning=[];
 if(p&&p.rows.some(r=>r.name==='Уточнить название')&&pdfModeGeneric(lines))p=null;
 if(!p){
  let k=lines.findIndex(l=>/^(?:профессиональный )?опыт(?: работы)?(?:\s*[:—–-].*)?$|^work experience$|^employment history$/i.test(l.t));
  const stop=lines.findIndex((l,i)=>i>k&&/^(образование|навыки|ключевые навыки|обо мне|курсы|дополнительная информация|education|skills)$/i.test(l.t));
  const jobs=lines.slice(k+1,stop>k&&k>=0?stop:undefined);
  const starts=[];
  const range=new RegExp('(?:'+ym+'|(?:0?[1-9]|1[0-2])[./](?:19|20)\\d{2})\\s*[-–—]\\s*(?:'+ym+'|(?:0?[1-9]|1[0-2])[./](?:19|20)\\d{2}|по настоящее время|настоящее время|сейчас|н\\.?\\s*в\\.?)','i');
  for(const [idx,l] of jobs.entries()){
   const found=l.t.match(range);
   if(found&&found.index<120&&l.t.length<185&&k>=0)starts.push([idx,found[0]])
  }
  const header=lines.slice(0,k<0?8:k).map(l=>l.t);
  const first=header.find(v=>/^[а-яёa-z-]+(?:\s+[а-яёa-z-]+){1,2}$/i.test(v)&&!/^резюме|^контакты|^опыт|^город|^должность/i.test(v));
  const head=header.join('\n');
  p={owner:first||'',contacts:[head.match(/[\w.+-]+@[a-z\d.-]+\.[a-z]{2,}/i)?.[0],head.match(/(?:\+7|8)(?:[ ()-]*\d){10}(?!\d)/)?.[0]].filter(Boolean).join('\n'),position:'',education:'',about:'',skills:[],views:[],rows:[]};
  if(starts.length>60)starts.length=0;
  if(starts.length){
   starts.forEach(([j,when],i)=>{
    const segment=jobs.slice(i?j:0,starts[i+1]?.[0]??jobs.length);
    const rest=jobs[j].t.replace(when,'').replace(/^[\s·|,.-]+|[\s·|,.-]+$/g,'');
    const name=rest&&!/^\d/.test(rest)&&rest.length<90?rest:'Уточнить название';
    p.rows.push({name,when,role:'',problem:'',decision:segment.map(l=>l.t).join('\n'),result:'',proof:'Импорт из файла. Проверьте разделение по периодам и личный вклад.',check:true,private:false,views:[],tags:[]})
   });
   warning.push('Нестандартное резюме. Текст предварительно разделен по датам. Проверьте границы записей, названия и должности по оригиналу.')
  }else{
   p.rows.push({name:'Разобрать резюме',when:'',role:'',problem:'',decision:raw,result:'',proof:'Исходный текст из файла. Разделите его на проекты перед использованием.',check:true,private:true,views:[],tags:[]});
   warning.push('Текст извлечен, но границы мест работы не определены. Он сохранен одной внутренней записью. Выделите в исходнике фрагмент для каждой карточки.')
  }
 }else{
  if(p.rows.some(x=>!x.role||!x.when||x.name==='Уточнить название'))warning.push('Часть полей не распознана. Сверьте периоды, названия и должности.');
  if(!p.owner||!p.contacts)warning.push('Проверьте имя и контакты.');
 }
 return {p,raw,hint:warning.join(' ')}
}

