"""Build the two glass editions as a single file for offline viewing."""
from pathlib import Path
import math
import re
import sys

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[1]))
from _concepts.worlds import build as source

OUT = source.ROOT / 'local' / 'atelier'
ASSETS = HERE / 'assets'


def fonts():
    styles, licenses = [], []
    for folder, file, family, weight in (
        (source.OLD/'assets', 'dm-sans', 'DM Sans', '100 900'),
        (source.HERE/'assets', 'serif', 'Display Italic', '400'),
        (ASSETS, 'regular', 'Display', '400'),
    ):
        url = source.data(folder/(file+'.woff2'))
        styles.append(f'@font-face{{font-family:"{family}";font-weight:{weight};'
                      f'src:url("{url}") format("woff2");font-display:swap}}')
        license_text = (folder/(file+'-LICENSE.txt')).read_text().replace('--','—')
        licenses.append(f'\n<!--\n{license_text}\n-->')
    return '\n'.join(styles), ''.join(licenses)


def render():
    files = source.content()
    files['fonts'], licenses = fonts()
    files['icons'] = (source.OLD/'symbols.svg').read_text() + (
        source.HERE/'icons.svg').read_text().split('<symbol id="fruit0"')[0] + '</svg>'
    files['display'] = files['name'].split()[0]+' <em>'+files['name'].split()[1].title()+'</em>'
    files['tracks'] = '\n'.join(
        f'<button data-page="{i}" style="--i:{i}"><span>0{i+1}</span>'
        f'{title}[icon:arrow]</button>' for i,title in enumerate(source.names))
    files['cans'] = '\n'.join(
        f'<button class="product c{i}" data-page="{i}" style="--i:{i}">'
        f'<span class="bottle" aria-hidden="true"></span>'
        f'<span class="key glass">{title}</span></button>' for i,title in enumerate(source.names))
    files['bars'] = ''.join(
        f'<i style="--h:{round(12 + 74 * abs(math.sin(i*.244)*math.cos(i*.59)))}%;'
        f'--j:{(i*83)%500}ms"></i>' for i in range(56))
    files['css'] = '\n'.join((HERE / (name+'.css')).read_text()
                             for name in ['base','station','records','reader'])
    files['js'] = (source.HERE/'sound.js').read_text() + '\n' + (HERE/'app.js').read_text()
    html = (HERE/'index.html').read_text()
    html = re.sub(r'@@([a-z]+)@@',lambda m:files[m[1]],html)
    for asset in ('day.jpg','night.jpg','juice.png'):
        html = html.replace('@@'+asset+'@@',source.data(ASSETS/asset))
    html = html.replace('@@avatar@@',files['avatar'])
    html = re.sub(r'\[icon:([\w-]+)\]',lambda m:source.icon(m[1]),html)
    assert '@@' not in html and html.count('<template id="content-')==6
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'index.html').write_text(html+licenses)
    print(OUT/'index.html',len(html),'characters')


if __name__=='__main__':
    render()
