"""Make the two devices share the site's original articles and CV."""
from datetime import date
from html import escape
import re

from _concepts.worlds import build as site


def link(route, body, style=''):
    return f'<a class="{style}" data-route="{route}" href="#pocket/{route}">{body}</a>'


def entry(route, meta, title, description, icon):
    return link(route, f'''<span class="stamp">[icon:{icon}]</span>
        <span class="listing"><small>{meta}</small><b>{title}</b><span>{description}</span></span>
        [icon:right]''', 'record')


def document(route, label, title, body, group=''):
    return (f'<template data-path="{route}" data-label="{escape(label)}" '
            f'data-title="{escape(title)}" data-group="{group}">{body}</template>')


def details(kind, records):
    result = []
    for i, (path, label, title, body) in enumerate(records):
        other = records[(i+1) % len(records)]
        if len(records)>1:
            body += link(other[0], f'<span>Next {kind}<b>{escape(other[2])}</b></span>[icon:right]', 'related')
        result.append(document(path, label, title, body, kind))
    return ''.join(result)


def actions(primary, url, canonical, title):
    return f'''<div class="actions">
        <a class="out primary" href="{escape(url)}">{primary} [icon:arrow]</a>
        <button class="out" data-copy="{escape(title)}&#10;{escape(canonical)}">[icon:copy] Copy link</button>
        <output class="feedback"></output></div>'''


def long_date(text):
    return date.fromisoformat(site.field('date',text)).strftime('%b %d, %Y')


def sections(slugs):
    profile = site.content()
    profile['display'] = profile['name'].title()
    website = site.field('url',(site.ROOT/'_config.yml').read_text())
    panels = re.findall(r'<template id="content-\d+">(.*?)</template>',profile['pages'],re.S)
    panels = [s.split('<a class="out" href="'+website)[0] for s in panels]
    panels[0] += link('cv', 'Education &amp; CV [icon:right]', 'out shortcut')
    papers, reviews, tags = [], [], {}
    panels[1] = panels[2] = ''
    for path in sorted((site.ROOT/'_publications').glob('*.md'),reverse=True):
        src = path.read_text()
        title = site.field('title',src)
        canonical = website + site.field('permalink',src)
        slug = re.sub('[^a-z0-9-]', '', title.split(':')[0].lower())
        route = 'publications/'+slug
        authors = site.rich(site.field('Authors',src))
        meta = escape(site.field('venue',src))+' &nbsp;·&nbsp; '+long_date(src)
        abstract = re.sub(r'<!--.*?-->','',src.split('## Abstract',1)[1],flags=re.S).strip()
        panels[1] += entry(route,meta,escape(title),authors,'tech-0')
        panels[4] = panels[4].replace(f'<a href="{canonical}">{title}</a>',link(route,escape(title)))
        content = f'''<small class="meta">{meta}</small><h3 class="headline">{escape(title)}</h3>
        <p class="byline">{authors}</p>
        {actions("View DOI",site.field("doiurl",src),canonical,title)}
        <h3>Abstract</h3><p class="abstract">{escape(abstract)}</p>'''
        papers.append((route,'Paper',title,content))

    for path in sorted((site.ROOT/'_posts').glob('*.md'),reverse=True):
        src = path.read_text()
        title = site.field('title',src)
        canonical = website + site.field('permalink',src)
        route = 'blog/'+site.field('date',src)
        summary = escape(site.field('excerpt',src))
        meta = long_date(src)
        target = re.search(r'\[Blog Link\]\((https://[^)\s]+)\)',src)
        row = entry(route,meta,escape(title),summary,'pen')
        panels[2] += row
        chips = []
        for tag in re.findall(r'^  - (.+)$',src.split('---')[1],re.M):
            tagroute = 'blog/tag-'+re.sub('[^a-z0-9]+','-',tag.lower())
            tags.setdefault(tagroute,(tag,[]))[1].append(row)
            chips.append(link(tagroute,escape(tag),'chip'))
        body = src.split('---',2)[2].strip()
        if target:
            body = body.replace('in this '+target[0], 'on Feishu')
        content = f'''<small class="meta">{meta}</small><h3 class="headline">{escape(title)}</h3>
        <p class="dek">{summary}</p><nav class="tags" aria-label="Topics">{"".join(chips)}</nav>
        <p>{escape(body)}</p>'''
        if target:
            content += actions('Read on Feishu',target[1],canonical,title)
        reviews.append((route,'Blog post',title,content))

    cv = panels[3]
    panels[3] = cv.split('<h3>',1)[0] + link('cv/full','View full CV [icon:right]','out primary')
    extras = document('cv/full','Full CV','Curriculum vitae','<h3>Education</h3>'+cv)
    for route,(tag,rows) in tags.items():
        extras += document(route,'Topic',tag,'<h3 class="headline">'+escape(tag)+'</h3>'+''.join(rows))
    extras += details('paper',papers)+details('post',reviews)
    profile['pages'] = '\n'.join(document(slug,label,label,body,'section')
        for slug,label,body in zip(slugs,site.names,panels)) + extras
    assert len(panels)==len(slugs) and papers and reviews
    routes = re.findall('data-path="([^"]+)"',profile['pages'])
    assert len(routes)==len(set(routes)) and set(re.findall('data-route="([^"]+)"',profile['pages']))<=set(routes)
    assert 'href="'+website not in profile['pages']
    return profile
