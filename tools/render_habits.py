"""Generate static, locally viewable habit entries from data/habits.json."""
from pathlib import Path
import json
from html import escape
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
START, END = "<!-- HABITS:START -->", "<!-- HABITS:END -->"
RECORDS = json.loads((ROOT / "data/habits.json").read_text(encoding="utf-8"))
PROFILES = {p.parent.name: p for p in (ROOT / "people").glob("*/index.html")}

def token(value):
    if not isinstance(value, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value):
        raise ValueError(f"Invalid record ID or profile slug: {value!r}")
    return value

ids = set()
for record in RECORDS:
    key = token(record["id"])
    if key in ids:
        raise ValueError(f"Duplicate habit ID: {key}")
    ids.add(key)
    slug = token(record["person_slug"])
    if slug not in PROFILES:
        raise ValueError(f"No profile for {slug}")
    for source in record["sources"]:
        parsed = urlsplit(source["url"])
        if parsed.scheme not in ("https", "http") or not parsed.netloc:
            raise ValueError(f"Invalid source URL for {key}")

def render_entry(record, profile=False, indent="      "):
    tag = "h3" if profile else "h2"
    id_ = token(record["id"])
    slug = token(record["person_slug"])
    lines = [f'<article class="habit-entry" id="{id_}">',
             f'  <{tag}>{escape(record["title"])}</{tag}>']
    if not profile:
        lines.append(f'  <p class="habit-person"><a href="../../people/{slug}/#{id_}">{escape(record["person"])}</a></p>')
    lines.extend([f'  <p class="habit-description">{escape(record["description"])}</p>',
                  '  <div class="habit-sources">',
                  '    <p class="habit-source-label">Sources</p>',
                  '    <ul>'])
    for source in record["sources"]:
        lines.append(f'      <li><a href="{escape(source["url"], quote=True)}">{escape(source["title"])}</a></li>')
    lines += ['    </ul>', '  </div>']
    if profile:
        lines.append(f'  <a class="collection-link" href="../../principles/habits-routines/#{id_}">Habits &amp; Routines <span aria-hidden="true">→</span></a>')
    lines.append('</article>')
    return "\n".join(indent + line for line in lines)

def replace_block(text, content, indent):
    start = indent + START
    end = indent + END
    block = start + "\n" + (content + "\n" if content else "") + end
    pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    if len(pattern.findall(text)) != 1:
        raise ValueError("Missing or repeated generated-content markers.")
    return pattern.sub(lambda _: block, text, count=1)

def write_if_changed(path, old, new):
    if new != old:
        path.write_text(new, encoding="utf-8")

# The topic and person pages both get generated from the same records.
routine = ROOT / "principles/habits-routines/index.html"
old = routine.read_text(encoding="utf-8")
content = "\n".join(render_entry(record) for record in RECORDS)
write_if_changed(routine, old, replace_block(old, content, "      "))

for slug, path in PROFILES.items():
    records = [r for r in RECORDS if r["person_slug"] == slug]
    old = path.read_text(encoding="utf-8")
    new = old
    if START not in old:
        if not records:
            continue
        # The existing profile content is the last nested div of the main page.
        insertion = '      </div>\n    </div>\n  </main>'
        if new.count(insertion) != 1:
            raise ValueError(f"Cannot locate profile content: {slug}")
        new = new.replace(insertion, "        " + START + "\n        " + END + "\n" + insertion)
    content = ""
    if records:
        content = '        <section class="profile-section profile-habits">\n          <h2>Habits &amp; Routines</h2>\n'
        content += "\n".join(render_entry(r, profile=True, indent="          ") for r in records)
        content += "\n        </section>"
    new = replace_block(new, content, "        ")
    write_if_changed(path, old, new)

print(f"Rendered {len(RECORDS)} habit record(s) across the routines page and matching people profiles.")
