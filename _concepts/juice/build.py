"""Build an offline comparison of three homepage treatments from the Jekyll sources."""
from base64 import b64encode
from html import escape
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUTPUT = ROOT / "local/juice"
ASSETS = HERE / "assets"


def data_url(path):
    mime = {".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg"}[path.suffix]
    return f"data:{mime};base64," + b64encode(path.read_bytes()).decode()


def read(path):
    return path.read_text(encoding="utf-8")


def get(pattern, source):
    match = re.search(pattern, source, flags=re.S | re.M)
    if not match:
        raise ValueError(f"Missing site content for {pattern}")
    return match.group(1).strip()


def render():
    home = read(ROOT / "_pages/about.md")
    profile = read(ROOT / "_includes/profile-left.html")
    nav = read(ROOT / "_data/navigation.yml")
    config = read(ROOT / "_config.yml")
    author = config.split("\nauthor:", 1)[1]

    def field(key):
        return escape(get(r'^  ' + key + r' +: +"([^"]+)"', author))

    site = get(r'^url\s*:\s*(https://\S+)', config)
    name, chinese = field("name").rsplit(" ", 1)
    links = re.findall(r'^\s*- title: "([^"]+)"\s+url: (/\S+)', nav, re.M)
    tags = re.findall(r'<li [^>]+>([^<]+)</li>', profile)
    schools = re.findall(r'<span class="home-2d-education__time">(.*?)</span>\s*<span><strong>(.*?)</strong>, (.*?)</span>', home)
    news = re.findall(r'<li>(<time .*?</time>)<span>(.*?)</span></li>', home)
    if not (links and tags and schools and news):
        raise ValueError("Check navigation, research interests, education and news in the Jekyll sources")

    papers = {}
    for source in (ROOT / "_publications").glob("*.md"):
        paper = read(source)
        title = get(r'^title: "(.+?)"$', paper)
        papers[title] = site + get(r"^permalink: (\S+)", paper)

    def item(date, body):
        for title, url in papers.items():
            body = body.replace(f"<strong>{title}</strong>", f'<a href="{url}">{title}</a>')
        return f'<li>{date}<span>{body}</span></li>'

    values = {
        "avatar": data_url(ROOT / "images" / field("avatar")),
        "name": name,
        "chinese": chinese,
        "profile": get(r'<p class="home-2d-profile-note">(.*?)</p>', profile)
                   .replace("<br>", '<span class="sep" aria-hidden="true"></span>'),
        "email": field("email"),
        "scholar": field("googlescholar"),
        "github": field("github"),
        "links": "\n".join(f'<a href="{site}{url}">{title}</a>' for title, url in links),
        "tags": "\n".join(f'<li><svg class="ico" aria-hidden="true"><use href="#tech-{i}"/></svg>{tag}</li>'
                          for i, tag in enumerate(tags)),
        "intro": get(r'<p>(.*?)</p>', home),
        "education": "\n".join(f'<li><span class="date">{year}</span><span class="degree"><strong>{degree}</strong><span class="school">{school}</span></span></li>'
                               for year, degree, school in schools),
        "news": "\n".join(item(date, body) for date, body in news),
        "art": read(HERE / "doodle.svg"),
        "board": read(HERE / "board.svg"),
        "symbols": read(HERE / "symbols.svg"),
        "styles": "\n".join(read(HERE / file) for file in ("base.css", "glass.css", "doodle.css", "silicon.css", "preview.css")),
        "scripts": read(HERE / "preview.js"),
    }
    page = re.sub(r"{{(\w+)}}", lambda match: values[match[1]], read(HERE / "page.html"))
    page = re.sub(r'url\(assets/([\w.-]+)\)', lambda match: f'url("{data_url(ASSETS / match[1])}")', page)
    for path in sorted(ASSETS.glob("*-LICENSE.txt")):
        page += "\n<!--\n" + read(path).replace("--", "—") + "\n-->"
    OUTPUT.mkdir(exist_ok=True, parents=True)
    (OUTPUT / "index.html").write_text(page, encoding="utf-8")
    print(f"{OUTPUT / 'index.html'} ({len(links)} links, {len(tags)} interests, {len(schools)} degrees, {len(news)} news items)")


if __name__ == "__main__":
    render()

