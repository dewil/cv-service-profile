(()=>{
 const root=document.querySelector('.cs-top'), btn=root.querySelector('button'), nav=root.querySelector('nav');
 const show=open=>{btn.setAttribute('aria-expanded',String(open));nav.classList.toggle('cs-open',open)};
 root.classList.add('cs-ready');
 btn.addEventListener('click',()=>show(btn.getAttribute('aria-expanded')!=='true'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('cs-open')){show(false);btn.focus()}});
 document.addEventListener('click',e=>{if(!root.contains(e.target)||e.target.closest('a'))show(false)});
 root.addEventListener('focusout',e=>{if(e.relatedTarget&&!root.contains(e.relatedTarget))show(false)});
 matchMedia('(max-width: 979px)').addEventListener('change',()=>show(false));
 window.addEventListener('pageshow',()=>show(false));
})();
