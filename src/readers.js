const decoder=new TextDecoder('windows-1251');
function rtf(bytes){
 const codepage=bytes.slice(0,200);
 const t=/\\ansicpg65001/i.test(decoder.decode(codepage))?new TextDecoder().decode(bytes):decoder.decode(bytes);
 let state={skip:false,uc:1,bold:false,size:0},stack=[],fallback=0,rows=[],segments=[],word='',bold=false,size=0;
 function flush(){
  if(word.trim())segments.push({str:word.trim(),bold,size});word='';bold=false;size=0
 }
 function line(){
  flush();if(segments.length)rows.push(segments);segments=[]
 }
 function add(c){if(state.skip)return;if(fallback){fallback--;return}word+=c;if(c.trim()){bold||=state.bold;size=Math.max(size,state.size)}}
 const tokens=/\\(?:([a-zA-Z]+)(-?\d+)? ?|'([\da-fA-F]{2})|([^]))|([{}])|([^{}\\\r\n])/g;
 let m;
 while((m=tokens.exec(t))){
  let [,cmd,n,hex,mark,brace,letter]=m;
  if(brace==='{'){if(stack.length>300)throw Error('rtf');stack.push({...state});continue}
  if(brace==='}'){if(stack.length)state=stack.pop();continue}
  if(mark==='*'||/^(fonttbl|colortbl|stylesheet|info|pict|object|header[flr]?|footer[flr]?|fldinst|listtable|generator|filetbl|datastore)$/.test(cmd)){state.skip=true;continue}
  if(cmd==='bin')throw Error('rtf');
  if(state.skip)continue;
  if(letter)add(letter);
  else if(hex)add(decoder.decode(new Uint8Array([parseInt(hex,16)])));
  else if(mark&&'{}\\'.includes(mark))add(mark);
  else if(mark==='~')add(' ');
  else if(cmd==='b')state.bold=n!=='0';
  else if(cmd==='fs')state.size=Number(n)/2;
  else if(cmd==='plain'){state.size=0;state.bold=false}
  else if(cmd==='uc')state.uc=Number(n);
  else if(cmd==='u'){fallback=0;add(String.fromCharCode(Number(n)&65535));fallback=state.uc}
  else if(cmd==='endash'||cmd==='emdash')add('–');
  else if(cmd==='tab'||cmd==='cell')flush();
  else if(cmd==='par'||cmd==='line'||cmd==='row')line()
 }
 line();return rows
}
async function pdf(bytes,images){
 const module=await import(lib.pdf);
 module.GlobalWorkerOptions.workerSrc=lib.worker;
 const doc=await module.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,disableFontFace:true,enableXfa:false,maxImageSize:20000000}).promise;
 const rows=[];
 try{
 if(doc.numPages>35)throw Error('size');
 for(let i=1;i<=doc.numPages;i++){
  const page=await doc.getPage(i),items=(await page.getTextContent()).items;
  if(i===1)try{images.push(...await pdfPictures(page,module))}catch{}
  const lines=[];
  for(const a of items){
   if(!a.str?.trim())continue;
   const [,,,,x,y]=a.transform;
   let line=lines.find(l=>Math.abs(l.y-y)<2.1);
   if(!line){line={y,items:[]};lines.push(line)}
   line.items.push({str:a.str.trim(),font:a.fontName,x:Math.round(x),size:Math.round(a.height),end:Math.round(x+a.width)})
  }
  for(const l of lines.sort((a,b)=>b.y-a.y))rows.push(l.items.sort((a,b)=>a.x-b.x))
 }
 }finally{await doc.destroy()}
 return rows
}
async function docx(bytes,images){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let pos=bytes.length-22;
 while(pos>=0&&pos>bytes.length-65560&&u32(pos)!==0x06054b50)pos--;
 if(pos<0||u32(pos)!==0x06054b50||u16(pos+10)>3000)throw Error('zip');
 const count=u16(pos+10);pos=u32(pos+16);
 let paragraphs=null;let media=0;
 for(let i=0;i<count;i++){
  if(u32(pos)!==0x02014b50)throw Error('zip');
  const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+u16(pos+28)));
  const picture=/^word\/media\/[^/]+\.(?:png|jpe?g|webp)$/i.test(name);
  if(name==='word/document.xml'||(picture&&++media<=5&&u32(pos+24)<4000000)){
   const at=u32(pos+42),n=u32(pos+20),len=u32(pos+24),method=u16(pos+10);
   if(u32(at)!==0x04034b50||len>4000000||u16(pos+8)&1||![0,8].includes(method))throw Error('zip');
   const from=at+30+u16(at+26)+u16(at+28);
   if(from+n>bytes.length)throw Error('zip');
   let stream=new Blob([bytes.subarray(from,from+n)]).stream();
   if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
   const reader=stream.getReader(),out=new Uint8Array(len);let offset=0;
   for(;;){
    const {value,done}=await reader.read();if(done)break;
    if(offset+value.length>len){await reader.cancel();throw Error('zip')}
    out.set(value,offset);offset+=value.length
   }
   if(offset!==len)throw Error('zip');
   if(picture){
    try{const img=await fromBytesPhoto(out);if(img&&!images.includes(img))images.push(img)}catch{}
    pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);continue
   }
   const xml=new TextDecoder().decode(out);
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('zip');
   const dom=new DOMParser().parseFromString(xml,'application/xml');
   if(dom.querySelector('parsererror'))throw Error('zip');
   const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
   paragraphs=Array.from(dom.getElementsByTagNameNS(ns,'p'),p=>[{str:Array.from(p.getElementsByTagNameNS(ns,'t'),e=>e.textContent).join('').trim(),bold:!!p.getElementsByTagNameNS(ns,'b').length,size:10}]).filter(a=>a[0].str)
  }
  pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32)
 }
 if(paragraphs)return paragraphs;throw Error('zip')
}
async function extract(file){
 if(!file.size||file.size>12500000)throw Error('size');
 const b=new Uint8Array(await file.arrayBuffer());
 const magic=new TextDecoder().decode(b.slice(0,512)).trimStart();
 let rows;const images=[];
 if(magic.includes('%PDF-'))rows=await pdf(b,images);
 else if(magic.toLowerCase().startsWith('{\\rtf')){rows=rtf(b);images.push(...await rtfPictures(b))}
 else if(magic.startsWith('PK'))rows=await docx(b,images);
 else throw Error('unknown');
 if(!rows.length||rows.length>30000)throw Error(rows.length?'size':'empty');
 return {...readableDraft(rows),images}
}

