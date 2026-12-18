"""Build Juice Pocket and Juice Station for file:// and HTTP previews."""
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[1]))
from _concepts.worlds import build as site
from _concepts.arcade.library import sections

OUT = site.ROOT / 'local' / 'arcade'
SHOW = HERE.parent / 'showcase'
SLUGS = ('about','publications','blog','cv','news','contact')
FLAVORS = ('Orange','Blueberry','Cherry','Melon','Grape','Lemon')


def fonts():
    types, licenses = [], []
    for directory, key, family, weight in (
        (site.OLD/'assets','dm-sans','DM','100 900'),
        (SHOW/'assets','pixel','Pixel','400'),
        (site.HERE/'assets','script','Sign','400'),
    ):
        url=site.data(directory/(key+'.woff2'))
        types.append(f'@font-face{{font-family:{family};font-weight:{weight};src:url("{url}");font-display:swap}}')
        license_text=(directory/(key+'-LICENSE.txt')).read_text().replace('--','—')
        licenses.append(f'\n<!--\n{license_text}\n-->')
    return '\n'.join(types), ''.join(licenses)


def render():
    data=sections(SLUGS)
    data['fonts'], licenses=fonts()
    data['icons']=(site.OLD/'symbols.svg').read_text()+(site.HERE/'icons.svg').read_text().split('<symbol id="fruit0"')[0]+'</svg>'
    data['icons']+=(HERE/'icons.svg').read_text()
    data['menu']=''.join(f'<button data-section="{slug}"><i></i>{title}</button>'
                         for slug,title in zip(SLUGS,site.names))
    data['rack']=''.join(
        f'<button class="product flavor{i}" data-slot="{i}" aria-label="{title}">'
        f'<span class="bay"><span class="tin" aria-hidden="true"><b>Juice</b>[icon:fruit{i}]<small>{flavor}</small></span></span>'
        f'<span class="key"><i></i>{title if i!=3 else "CV"}</span></button>'
        for i,(title,flavor) in enumerate(zip(site.names,FLAVORS)))
    data['css']='\n'.join((HERE/(name+'.css')).read_text() for name in ('base','pocket','station','camera','reading'))
    data['js']='\n'.join((HERE/(name+'.js')).read_text() for name in ('audio','camera','app'))
    html=re.sub(r'@@([a-z]+)@@',lambda m:data[m[1]],(HERE/'index.html').read_text())
    html=html.replace('@@avatar@@',data['avatar'])
    html=html.replace('@@pixel.jpg@@',site.data(SHOW/'assets/pixel.jpg'))
    html=html.replace('@@bay.jpg@@',site.data(HERE/'assets/bay.jpg'))
    html=re.sub(r'\[icon:([\w-]+)\]',lambda m:site.icon(m[1]),html)
    assert '@@' not in html and html.count('data-group="section"')==len(SLUGS)
    assert all(f'id="{symbol}"' in html for symbol in re.findall(r'<use href="#([^"]+)"',html))
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'index.html').write_text(html+licenses)
    print(OUT/'index.html',len(html),'characters')


if __name__=='__main__':
    render()
