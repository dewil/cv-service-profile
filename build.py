"""Build the 2.0 web and portable editors."""
from pathlib import Path
import html,os,base64,hashlib,json,re,sys

ROOT=Path(__file__).resolve().parent
SRC=ROOT/'src'
META=json.loads((ROOT/'version.json').read_text(encoding='utf-8'))
VERSION=META['version']
MODULES=('variants','periods','editor','storage','files','resume','vendor','readers','parser','import','photos','pdf-export','migrate','theme')

def read(name):
    return (SRC/name).read_text(encoding='utf-8')

def encode(data):
    return base64.b64encode(data).decode('ascii')

def script_hash(code):
    return "'sha256-"+encode(hashlib.sha256(code.encode()).digest())+"'"

def build(target):
    if target not in ('web','offline'):
        raise ValueError(target)
    offline=target=='offline'
    nav=''
    if not offline:
        nav = ('<style id="cs-design">'+read('site.css')+'</style>'
               +read('web-nav.tmpl')+'<script>'+read('menu.js')+'</script>')
    css=read('editor.css')
    for f in sorted((SRC/'fonts').glob('*.woff2')):
        css=css.replace('fonts/'+f.name,'data:font/woff2;base64,'+encode(f.read_bytes()))
    code="'use strict';const offline="+('true' if offline else 'false')+";\n"
    code+="\n;\n".join(read(name+'.js') for name in MODULES)
    code=code.replace('@@PORTABLE@@', read('portable.js') if offline else '')
    if offline:
        code+='\n;\n'+read('updates.js').replace('@@BUILD@@',str(META['build']))
    code+='\n;if(!blankSeed)profile=validate(original);initPeriods();setupVariants();render();init();\n'
    template=read('page.tmpl').replace('@@NAV@@','').replace('@@CSS@@',css)
    if not offline:
        imprint = html.escape(os.environ.get('CV_SITE_FOOTER') or 'CV Service')
        footer = read('web-footer.tmpl').replace('@@SITE_FOOTER@@',imprint)
        template = template.replace('<body spellcheck="false">','<body class="cs-site cs-editor" spellcheck="false">'+nav)
        template = template.replace('</body>',footer+'</body>')
    template=template.replace('@@EXTRA@@',read('offline-controls.tmpl') if offline else '')
    template=template.replace('@@LABEL@@',('Версия для компьютера ' if offline else 'Веб-версия ')+VERSION)
    template=template.replace('@@ID@@','cv-service-profile-'+VERSION if offline else 'cv-web-preview')
    if offline:
        template=template.replace('href="/profile/', 'target="_blank" rel="noopener noreferrer" href="https://cv-service.ru/profile/',1)
        template=template.replace('href="/profile/help/"','href="https://cv-service.ru/profile/help/"')
    if template.count('@@CSP@@')!=1:
        raise ValueError('Expected one CSP marker')
    blocks=list(re.finditer(r'<script>\s*@@JS@@',template))
    if len(blocks)!=1:
        raise ValueError('Expected one JS block')
    head=template[:blocks[0].start()]
    tail=template[blocks[0].start():].replace('@@JS@@',code)
    app=head+tail
    if '@@CSP@@' not in head:
        raise ValueError('CSP must precede scripts')
    seed=json.loads(re.search(r'<script [^>]+id="data"[^>]*>(.*?)</script>',app,re.S)[1])
    if seed!=dict(owner='',position='',contacts='',about='',education='',views=[],rows=[]):
        raise ValueError('Nonempty editor')
    checked=app.replace('@@CSP@@','')
    if re.search(r'@@[A-Z]+@@|<script src=|/data/|/home/',checked) or (not offline and 'fetch(' in checked):
        raise ValueError('Unexpected resource or unresolved marker')
    libs=''
    for name in ('pdfmake.min.js','vfs_fonts.js'):
        lib=re.sub(r'(?i)</(script)',r'<\\/\1',read(name))
        if re.search(r'(?is)<!--(?:(?!-->).)*?<script[\s/>]',lib):
            raise ValueError('Unsafe inline library: '+name)
        libs+='<script>'+lib+'</script>\n'
    page=head+libs+tail
    hashes=' '.join(script_hash(js) for js in re.findall(r'<script>(.*?)</script>',page,re.S))
    connect='https://cv-service.ru/profile/releases/latest.json' if offline else "'none'"
    policy=f"default-src 'none'; script-src {hashes} blob:;worker-src blob:; style-src 'unsafe-inline';font-src data:;img-src data:;connect-src {connect};base-uri 'none';form-action 'none'"
    page=page.replace('@@CSP@@',policy,1)
    return page.encode()

if __name__=='__main__':
    dist=ROOT/'dist'
    outputs={'web/index.html':build('web'),'offline/cv-service-profile-'+VERSION+'.html':build('offline'),'latest.json':(json.dumps(META,indent=2)+chr(10)).encode()}
    outputs['SHA256SUMS']=''.join(hashlib.sha256(b).hexdigest()+'  '+p+'\n' for p,b in outputs.items()).encode()
    for path,b in outputs.items():
        dest=dist/path
        if sys.argv[1:]==['--check']:
            if dest.read_bytes()!=b:raise SystemExit('Mismatch: '+path)
        elif not sys.argv[1:]:
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(b)
        else:raise SystemExit('Usage: python3 build.py [--check]')
    print(outputs['SHA256SUMS'].decode(),end='')
