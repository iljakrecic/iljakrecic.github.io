"""Generate static source pages, Learning cards, geographic and thematic references, and People cross-links from data/sources.json."""
from pathlib import Path
import html, json, re
ROOT=Path(__file__).resolve().parents[1]
records=json.loads((ROOT/'data/sources.json').read_text())
e=html.escape
def write(p,s):
 p.parent.mkdir(parents=True,exist_ok=True); p.write_text(s)
def patch(s,marker,content):
 pattern=rf'(<!-- {marker}:START -->).*?(<!-- {marker}:END -->)'
 s,n=re.subn(pattern,lambda m:m.group(1)+'\n'+content+'\n          '+m.group(2),s,flags=re.S)
 assert n==1,marker
 return s
def person_name(slug):
 p=ROOT/'people'/slug/'index.html'
 return html.unescape(re.search(r'<h1>(.*?)</h1>',p.read_text()).group(1))
def display_title(r):
 return r['title']+(' ('+r['title_translation']+')' if r.get('title_translation') else '')
def linked_people(text,people,prefix):
 names={person_name(slug):slug for slug in people}
 if not names:return e(text)
 pattern=re.compile(r'(?<![\w])('+'|'.join(re.escape(n) for n in sorted(names,key=len,reverse=True))+r')(?![\w])')
 parts=pattern.split(text)
 return ''.join(f'<a class="profile-name-link" href="{prefix}people/{names[part]}/">{e(part)}</a>' if i%2 else e(part) for i,part in enumerate(parts))
GEOGRAPHIES={'China': 'china', 'Iran': 'iran', 'Russia': 'russia', 'Switzerland': 'switzerland', 'Ukraine': 'ukraine', 'United Kingdom': 'uk', 'United States': 'us', 'European Union': 'eu/eu-affairs', 'Croatia': 'eu/croatia', 'France': 'eu/france', 'Germany': 'eu/germany', 'Italy': 'eu/italy', 'Netherlands': 'eu/netherlands', 'Slovenia': 'eu/slovenia', 'Spain': 'eu/spain'}
def geography_link(name,prefix):
 return f'<a href="{prefix}topics/geographies/{GEOGRAPHIES[name]}/">{e(name)}</a>' if name in GEOGRAPHIES else e(name)
def card(r,prefix='../'):
 return f'''            <article class="favorite-item nonfiction-item" id="source-{e(r['id'])}">
              <h2><i><a class="profile-name-link" href="{prefix}sources/{e(r['id'])}/">{e(display_title(r))}</a></i></h2>
              <p class="favorite-meta">{linked_people(r['display_meta'],r['people'],prefix)}</p>
              <p class="favorite-description">{e(r['description'])}</p>
              <a class="collection-link" href="{e(r['url'],quote=True)}">{e(r['link_label'])} <span aria-hidden="true">↗</span></a>
            </article>'''
# Re-render existing Learning categories, respecting curated source order in JSON.
p=ROOT/'learning/index.html';s=p.read_text()
categories=re.findall(r'<!-- SOURCES:([^:]+):START -->',s)
empty={'articles-essays':'Articles and essays worth reading.','interviews':'Selected interviews and conversations.','lectures':'Lectures and talks worth revisiting.'}
for cat in categories:
 rows=[card(r) for r in records if r['learning_category']==cat]
 content='          <div class="favorite-list nonfiction-list">\n'+'\n'.join(rows)+'\n          </div>' if rows else '          <p class="empty-favorites">'+e(empty.get(cat,'Selected resources.'))+'</p>'
 s=patch(s,f'SOURCES:{cat}',content)
write(p,s)
# Use the existing directory frame, preserving styling, footer, analytics and navigation.
template=(ROOT/'people/index.html').read_text()
def frame(title,description,depth,main,slug='',directory=False):
 s=re.sub(r'  <script src="[^"]*people-directory.js[^"]*" defer></script>\n', '',template)
 old='https://iljakrecic.com/people/'
 s=s.replace(old,'https://iljakrecic.com/sources/'+(slug+'/' if slug else ''))
 s=s.replace('<title>People | Ilja Krecic</title>',f'<title>{e(title)} | Ilja Krecic</title>')
 s=re.sub(r'<meta name="description" content="[^"]*">',lambda _:f'<meta name="description" content="{e(description,quote=True)}">',s)
 s=s.replace('href="../people/" aria-current="page"','href="../people/"').replace('href="../sources/">Sources','href="../sources/" aria-current="'+('page' if directory else 'location')+'">Sources')
 if depth==2:
  s=re.sub(r'(href|src)="\.\./',r'\1="../../',s)
 if not directory:
  s=re.sub(r'  <script src="[^"]*directory-return.js[^"]*" defer></script>\n','',s)
  s=re.sub(r'  <button type="button" class="accordion-return" id="directory-return".*?</button>\n','',s)
 s=re.sub(r'  <main id="main".*?</main>',lambda _:main,s,flags=re.S)
 return s
sorted_records=sorted(records,key=lambda r:r['title'].casefold())
def directory_meta(r):
 return r['display_meta'] if r['type'] in r['display_meta'] else r['display_meta']+' · '+r['type']
rows='\n'.join(f'''      <li><a href="{e(r['id'])}/">{e(display_title(r))}<span class="source-directory-meta">{e(directory_meta(r))}</span></a></li>''' for r in sorted_records)
main=f'''  <main id="main" class="writing-page personal-page people-directory sources-directory">
    <div class="personal-heading">
      <h1 tabindex="-1">Sources</h1>
      <p class="vision-lead">A repository of books, podcasts, interviews, research, and other sources of knowledge.</p>
    </div>
    <ul class="people-directory-list source-directory-list" aria-label="Sources in alphabetical order">
{rows}
    </ul>
  </main>'''
write(ROOT/'sources/index.html',frame('Sources','An alphabetical repository of sources of knowledge.',1,main,directory=True))
for r in records:
 title=e(display_title(r))
 author=linked_people(r['author'] or r.get('platform',''),r['people'],'../../')
 date=r.get('publication_date')
 if date and len(date)==10:
  from datetime import date as Date
  d=Date.fromisoformat(date)
  date=f'{d:%B} {d.day}, {d.year}'
 metadata=f'<p class="favorite-meta">{author} · {e(r["type"])}'+(f' · {e(date)}' if date else '')+'</p>'
 details=''.join(f'<p><strong>{label}:</strong> {e(r[key])}</p>' for key,label in [('publisher','Publisher'),('isbn','ISBN'),('language','Language')] if r.get(key))
 topiclinks=' · '.join(f'<a href="../../topics/index.html#{x.lower().replace(" & ","-").replace(" ","-")}">{e(x)}</a>' for x in r['topics'])
 peoplelinks=' · '.join(f'<a href="../../people/{person}/">{e(person_name(person))}</a>' for person in r['people'])
 links=f'<p><a href="../../learning/index.html#source-{r["id"]}">Learning</a></p>'

 related=[x for x in records if x['id']!=r['id'] and (x['id'].startswith('principles-changing-world-order') and r['id'].startswith('principles-changing-world-order'))]
 if related:links+=''.join(f'<p><a href="../{x["id"]}/">{e(x["title"])} ({e(x["type"])})</a></p>' for x in related)
 thread_html=''
 if r.get('x_thread'):
  thread=r['x_thread']
  if thread.get('reader_url'):
   reader=e(thread['reader_url'],quote=True)
   fallback=e(thread['archive_url'],quote=True)
   summary=''.join(f'<li>{e(item)}</li>' for item in thread.get('reading_summary',[]))
   native_posts='\n'.join(f'            <li class="native-x-post" data-post-id="{e(pid,quote=True)}" data-post-number="{i+1}"><p class="native-x-placeholder" aria-hidden="true">Loading post…</p></li>' for i,pid in enumerate(thread['post_ids']))
   thread_html=f'''        <section class="profile-section x-thread" id="x-thread">
          <h2>Original thread</h2>
          <p class="x-thread-status" id="x-thread-status" role="status" hidden></p>
          <ol class="native-x-thread" id="native-x-thread" aria-label="Original X posts in thread order" hidden>
{native_posts}
          </ol>
          <details class="x-thread-alternative" id="x-thread-alternative" open>
            <summary>Full thread reader (alternative)</summary>
            <iframe class="thread-reader-frame" data-reader-src="{reader}" title="Naval Ravikant: How to Get Rich (without getting lucky) — complete original thread" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>
            <noscript><iframe class="thread-reader-frame" src="{reader}" title="Full Naval Ravikant thread" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></noscript>
            <p class="thread-reader-credit">Alternative reader: <a href="{reader}">{e(thread['reader_name'])}</a>. Another <a href="{fallback}">archive</a> is available if needed.</p>
          </details>
          <script src="../../x-thread.js?v=d7b2e2564b" defer></script>
        </section>
        <section class="profile-section">
          <h2>Key ideas</h2>
          <p class="thread-reader-credit">A brief paraphrased overview, not the original wording.</p>
          <ul class="thread-summary">{summary}</ul>
        </section>'''
  else:
   posts='\n'.join(f'          <blockquote class="twitter-tweet" data-conversation="none" data-dnt="true" data-align="center"><a href="https://twitter.com/naval/status/{e(pid)}">Post {i+1} on X</a></blockquote>' for i,pid in enumerate(thread['post_ids']))
   thread_html=f'''        <section class="profile-section x-thread">
           <h2>Original thread</h2>
           <p>Read the posts below in order, or <a href="{e(thread['archive_url'],quote=True)}">read the complete thread in one page</a> if X embeds are unavailable.</p>
           <div class="x-thread-posts">
 {posts}
           </div>
           <script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>
         </section>'''
 main=f'''  <main id="main" class="writing-page personal-page individual-page source-detail-page">
    <nav class="topic-breadcrumb" aria-label="Breadcrumb"><a href="../">Sources</a><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
    <div class="personal-heading"><h1>{title}</h1>{metadata}</div>
    <div class="individual-profile">
      <div class="individual-profile-content">
        <section class="profile-section">
          <h2>Overview</h2>
          <p>{e(r['description'])}</p>
          {details}
          <p><a class="collection-link" href="{e(r['url'],quote=True)}">{e(r['link_label'])} <span aria-hidden="true">↗</span></a></p>
        </section>
        {thread_html}
        <section class="profile-section">
          <h2>Related Knowledge</h2>
          <p><strong>Topics:</strong> {topiclinks}</p>
          {('<p><strong>Fields:</strong> '+e(' · '.join(r['fields']))+'</p>') if r.get('fields') else ''}
          {('<p><strong>Geographies:</strong> '+' · '.join(geography_link(g,'../../') for g in r['geography'])+'</p>') if r.get('geography') else ''}
          {('<p><strong>Tags:</strong> '+e(' · '.join(r['tags']))+'</p>') if r.get('tags') else ''}
          {('<p>'+peoplelinks+'</p>') if peoplelinks else ''}
          {links}
        </section>
      </div>
    </div>
  </main>'''
 write(ROOT/'sources'/r['id']/'index.html',frame(display_title(r),r['description'],2,main,r['id']))
# Every explicitly tagged geography receives the same canonical source cards.
for name,slug in GEOGRAPHIES.items():
 p=ROOT/'topics/geographies'/slug/'index.html'
 if not p.exists():continue
 prefix='../'*(3+slug.count('/'))
 selected=[r for r in sorted_records if name in r.get('geography',[])]
 content=('      <section class="profile-section">\n        <h2>Books &amp; Resources</h2>\n        <div class="favorite-list nonfiction-list">\n'+'\n'.join(card(r,prefix) for r in selected)+'\n        </div>\n      </section>') if selected else ''
 write(p,patch(p.read_text(),f'GEO-SOURCES:{name}',content))
# Themes link to the same records independently of their geographical classification.
p=ROOT/'topics/index.html';s=p.read_text()
for key in re.findall(r'<!-- TOPIC-SOURCES:([^:]+):START -->',s):
 selected=[r for r in sorted_records if any(t.lower().replace(" & ","-").replace(" ","-")==key for t in r['topics'])]
 content=('        <div class="topic-children">\n'+'\n'.join(f'          <a class="topic-subitem-link" href="../sources/{e(r["id"])}/">{e(display_title(r))}<span aria-hidden="true">→</span></a>' for r in selected)+'\n        </div>') if selected else ''
 s=patch(s,f'TOPIC-SOURCES:{key}',content)
write(p,s)
# Add canonical source links to every existing related person without duplicating source metadata.
for p in (ROOT/'people').glob('*/index.html'):
 slug=p.parent.name
 s=p.read_text()
 related=[r for r in sorted_records if slug in r['people']]
 if '<!-- PERSON-SOURCES:START -->' in s:
  s=re.sub(r'\s*<!-- PERSON-SOURCES:START -->.*?<!-- PERSON-SOURCES:END -->','',s,flags=re.S)
 if related:
  items='\n'.join(f'          <p><a class="collection-link" href="../../sources/{r["id"]}/">{e(display_title(r))} <span aria-hidden="true">→</span></a></p>' for r in related)
  block=f'''        <!-- PERSON-SOURCES:START -->
        <section class="profile-section">
          <h2>Sources</h2>
{items}
        </section>
        <!-- PERSON-SOURCES:END -->
'''
  target='      </div>\n    </div>\n  </main>'
  assert target in s,p
  s=s.replace(target,block+target,1)
 write(p,s)
