"""Produce the self-contained, offline edition of the three interactive homepages."""
from base64 import b64encode
from pathlib import Path
from html import escape
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OLD = HERE.parent / 'juice'
OUT = ROOT / 'local' / 'worlds'
names = ['About Me','Publications','Blog Posts','Education & CV','News','Contact']
icons = ['person','scope','pen','scholar','radio','mail']
colors = ['#ff9634','#7cc5ff','#ff9693','#91dcab','#c3a5ff','#ffdb45']
flavors = ['Orange','Blueberry','Cherry','Melon','Grape','Lemon']


def data(path):
    mime = {'.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'}[path.suffix]
    asset=path.read_bytes()
    if asset.startswith(b'\xff\xd8'):
        mime='image/jpeg'
    return 'data:'+mime+';base64,'+b64encode(asset).decode()


def field(key, text):
    match = re.search(r'^ *'+key+r'\s*:\s*(.+)$', text, re.M)
    if not match:
        raise ValueError(key)
    return match[1].split(' #')[0].strip().strip('"').strip("'")


def rich(txt):
    return re.sub(r'\*\*(.*?)\*\*', r'<strong>\1</strong>',escape(txt))


def icon(name):
    return f'<svg class="i" aria-hidden="true"><use href="#{name}"/></svg>'


def content():
    config = (ROOT/'_config.yml').read_text()
    profile = (ROOT/'_includes/profile-left.html').read_text()
    author = config.split('\nauthor:',1)[1]
    home = (ROOT/'_pages/about.md').read_text()
    name, chinese = field('name', author).rsplit(' ',1)
    email = field('email',author)
    scholar = escape(field('googlescholar',author))
    github = 'https://github.com/'+field('github',author)
    website = field('url',config)
    socials = [('mail','Email','mailto:'+email),('scholar','Google Scholar',scholar),('git','GitHub',github)]
    social = ''.join(f'<a href="{url}" aria-label="{title}" title="{title}">{icon(symbol)}</a>' for symbol,title,url in socials)
    links = ''.join(f'<a href="{url}">{icon(symbol)}{email if symbol=="mail" else title}{icon("arrow")}</a>' for symbol,title,url in socials)
    role = re.search(r'<p class="home-2d-profile-note">(.*?)</p>',profile,re.S)[1].strip().replace('<br>',' · ')
    bio = re.search(r'<p>(.*?)</p>',home,re.S)[1].strip()
    interests = ''.join(f'<li>{i}</li>' for i in re.findall(r'<li [^>]+>([^<]+)</li>',profile))
    subjects = f'<p>{bio}</p><h3>Research interests</h3><ul class="interests">{interests}</ul>'
    schools = re.findall(r'<span class="home-2d-education__time">(.*?)</span>\s*<span><strong>(.*?)</strong>, (.*?)</span>',home)
    cv = (ROOT/'_pages/cv.md').read_text().split('<!--',1)[0]
    edu = ''
    for heading,lines in re.findall(r'\n([^\n]+)\n------\n(.*?)(?=\n[^\n* ]+\s*[a-zA-Z ]*\n------|\Z)',cv,re.S):
        if heading=='Education':
            degrees = [item[2:].split('**, ')[0].split(', **')[0] for item in lines.splitlines() if item.startswith('* ')]
            for (year, degree, school), full in zip(schools, degrees):
                edu += f'<div class="entry"><small>{year}</small><b>{rich(full) if " in " in full else degree}</b>{school}</div>'
            continue
        edu+=f'<h3>{escape(heading)}</h3>'
        for line in lines.splitlines():
            if line.startswith('* '): edu+=f'<p>{rich(line[2:])}</p>'
            if line.startswith('  * '): edu+=f'<p class="sub">{rich(line[4:])}</p>'

    news = ''.join(f'<div class="entry">{date}<div>{body}</div></div>' for date,body in re.findall(r'<li>(<time .*?</time>)<span>(.*?)</span></li>',home))
    papers = ''
    for path in sorted((ROOT/'_publications').glob('*.md'),reverse=True):
        paper = path.read_text()
        title = field('title',paper)
        url = website+field('permalink',paper)
        news = news.replace(f'<strong>{title}</strong>',f'<a href="{url}">{title}</a>')
        abstract = re.sub(r'<!--.*?-->','',paper.split('## Abstract')[1],flags=re.S).strip()
        papers+=f'''<article class="entry"><small>{field("venue",paper)} / {field("date",paper)[:4]}</small>
        <b><a href="{url}">{escape(title)}</a></b><p>{rich(field("Authors",paper))}</p>
        <a class="out" href="{field("doiurl",paper)}">DOI {icon('arrow')}</a>
        <details><summary>Abstract</summary><p>{escape(abstract)}</p></details></article>'''
    blog = ''
    for path in sorted((ROOT/'_posts').glob('*.md'), reverse=True):
        post = path.read_text()
        url = website+field('permalink',post)
        blog+=f'''<div class="entry"><small>{field('date',post)}</small><b><a href="{url}">{escape(field('title',post))}</a></b>
        <p>{escape(field("excerpt",post))}</p><a class="out" href="{url}">Read post {icon('arrow')}</a></div>'''

    def archive(url,title):
        return f'<a class="out" href="{website}{url}">{title} {icon("arrow")}</a>'

    contact = f'<div class="person"><img src="@@avatar@@" alt=""><div>{name} {chinese}<small>{role}</small></div></div><div class="addresses">{links}</div>'
    pages = [subjects,papers+archive('/publications/','All publications'),blog+archive('/year-archive/','Blog archive'),edu+archive('/cv/','View full CV'),news,contact]
    assert len(schools)==3 and 'Pony.ai' in edu and bio and papers and blog and news
    return {
        'avatar':data(ROOT/'images'/field('avatar',author)),
        'name':name, 'chinese':chinese, 'social':social, 'role':role,
        'pages':'\n'.join(f'<template id="content-{i}">{body}</template>' for i,body in enumerate(pages)),
    }


def render():
    files = {
        **content(),
        'icons':(OLD/'symbols.svg').read_text()+(HERE/'icons.svg').read_text(),
        'controls':''.join(f'<button data-mode="{mode}">{icon(symbol)}{label}</button>' for mode,label,symbol in [('island','Island','palm'),('soda','Soda','can'),('vinyl','Vinyl','disc')]),
        'tracks':'\n'.join(f'<button data-page="{i}"><small>0{i+1}</small>{title}<span>{icon("right")}</span></button>' for i,title in enumerate(names)),
        'pins':'\n'.join(f'<button data-page="{i}" class="pin pin{i}"><span>{icon(icons[i])}{title}</span></button>' for i,title in enumerate(names) if i!=4),
        'cans':'\n'.join(f'''<button class="product" data-page="{i}" style="--flavor:{colors[i]}" title="{flavors[i]}">
          <span class="can can{i}" aria-hidden="true"><em>Juice</em><svg><use href="#fruit{i}"/></svg>
          <small>{flavors[i]}</small></span><span class="key">{title}</span></button>''' for i,title in enumerate(names)),
        'css':'\n'.join((HERE/f'{f}.css').read_text() for f in ('base','island','soda','vinyl','reader')),
        'js':'\n'.join((HERE/f'{f}.js').read_text() for f in ('sound','app')),
    }
    fonts = ['fredoka','dm-sans','space-grotesk','serif','script']
    fonts_css, licenses = '', ''
    for font in fonts:
        path = (OLD if font in fonts[:3] else HERE)/'assets'
        w = '300 700' if font in fonts[:3] else '400'
        family = 'Press' if font == 'serif' else font
        fonts_css += '@font-face{font-family:'+family+';font-weight:'+w+';src:url("'+data(path/(font+'.woff2'))+'");font-display:swap}\n'
        licenses += '\n<!--\n'+(path/(font+'-LICENSE.txt')).read_text().replace('--','—')+'\n-->'
    files['fonts'] = fonts_css
    files['island'] = data(HERE/'assets/island.jpg')
    html = (HERE/'index.html').read_text()
    html = re.sub(r'@@([a-z]+)@@',lambda m:files[m[1]],html)
    html = html.replace('@@avatar@@',files['avatar'])
    html = re.sub(r'\[icon:([\w-]+)\]',lambda m:icon(m[1]),html)
    assert '@@' not in html
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'index.html').write_text(html+licenses)
    print(OUT/'index.html',len(html),'characters')


if __name__=='__main__':
    render()
