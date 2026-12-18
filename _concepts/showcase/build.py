"""Build three self-contained homepage previews from the site's current content."""
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0,str(HERE.parents[1]))
from _concepts.worlds import build as shared

OUT = shared.ROOT/'local'/'showcase'
ASSETS = HERE/'assets'
slugs = ['about','publications','blog','cv','news','contact']


def render():
    files = shared.content()
    fonts,licenses = [],[]
    for directory,key,family,weight in (
        (shared.OLD/'assets','dm-sans','DM','100 900'),
        (shared.HERE/'assets','script','Sign','400'),
        (ASSETS,'pixel','Pixel','400'),
        (shared.OLD/'assets','caveat','Note','400 700')
    ):
        url=shared.data(directory/(key+'.woff2'))
        fonts.append(f'@font-face{{font-family:{family};font-weight:{weight};src:url("{url}");font-display:swap}}')
        license_text=(directory/(key+'-LICENSE.txt')).read_text().replace('--','—')
        licenses.append(f'\n<!--\n{license_text}\n-->')
    files['fonts']='\n'.join(fonts)
    files['icons']=(shared.OLD/'symbols.svg').read_text()+(shared.HERE/'icons.svg').read_text().split('<symbol id="fruit0"')[0]+'</svg>'
    files['display']=files['name'].title()
    files['selector']=''.join(
        f'<button data-world="{code}">[icon:{icon}]<span>{label}</span></button>'
        for code,icon,label in [('station','can','Station'),('silicon','tech-0','Silicon'),('pocket','pad','Pocket')])
    controls = list(zip(slugs,shared.names))
    files['products']='\n'.join(
        f'<button data-open="{slug}" aria-label="{title}" class="can tint{i}"><span class="drink"></span>'
        f'<span class="key"><i></i>{title if i!=3 else "CV"}</span></button>'
        for i,(slug,title) in enumerate(controls))
    files['menu']=''.join(
        f'<button data-open="{slug}"><i></i>{title}</button>' for slug,title in controls)
    short=['About','Publications','Blog','CV','News','Contact']
    files['links']=''.join(
        f'<button data-open="{slug}">{label}</button>' for slug,label in zip(slugs,short))
    files['chapters']=''.join(
        f'<section data-chapter="{slug}"><div class="count">0{i+1} / 06</div><h2>{title}</h2>'
        f'<div class="body"></div></section>' for i,(slug,title) in enumerate(controls))
    files['css']='\n'.join((HERE/(name+'.css')).read_text() for name in ('shared','station','silicon','pocket'))
    files['js']=(HERE/'app.js').read_text()
    files['sound']=(shared.HERE/'sound.js').read_text().replace("querySelector('.vinyl')","querySelector('.pocket')")
    html=re.sub(r'@@([a-z]+)@@',lambda m:files[m[1]],(HERE/'index.html').read_text())
    html=html.replace('@@avatar@@',files['avatar'])
    for key in ('coast','die','pixel'):
        html=html.replace('@@'+key+'.jpg@@',shared.data(ASSETS/(key+'.jpg')))
    html=html.replace('@@can.png@@',shared.data(HERE.parent/'atelier/assets/juice.png'))
    html=re.sub(r'\[icon:([\w-]+)\]',lambda m:shared.icon(m[1]),html)
    assert '@@' not in html and html.count('<template id="content-')==6
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'index.html').write_text(html+''.join(licenses))
    print(OUT/'index.html',len(html),'characters')


if __name__=='__main__':
    render()
