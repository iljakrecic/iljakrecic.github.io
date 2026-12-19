"""Generate the searchable People directory and synchronize nationality on individual profiles."""
from pathlib import Path
import html,json,re,unicodedata
ROOT=Path(__file__).resolve().parents[1]
def normalize(s):
 return ''.join(c for c in unicodedata.normalize('NFKD',s.casefold()) if not unicodedata.combining(c))
records=sorted(json.loads((ROOT/'data/people.json').read_text()),key=lambda r:normalize(r['sort_name']))
e=html.escape
assert len({r['id'] for r in records})==len(records)
assert all((ROOT/'people'/r['id']/'index.html').exists() for r in records)
# Keep displayed nationalities and directory filters in sync with the same metadata.
for r in records:
 profile=ROOT/'people'/r['id']/'index.html'
 page=profile.read_text()
 nationality=', '.join(r['nationalities']) if r['nationalities'] else 'Not verified'
 row=f'          <p class="person-dates person-nationality"><strong>Nationality:</strong> {e(nationality)}</p>'
 page=re.sub(r'^ *<p class="person-dates person-nationality">.*?</p>\n', '',page,flags=re.M)
 heading='          <h2>Background</h2>'
 assert page.count(heading)==1,profile
 updated=page.replace(heading, heading+'\n'+row,1)
 if updated!=profile.read_text():profile.write_text(updated)

def select(label,id,values):
 return f'<label for="{id}">{label}<select id="{id}"><option value="">All</option>'+''.join(f'<option value="{e(v,quote=True)}">{e(v)}</option>' for v in values)+'</select></label>'
topic=sorted({x for p in records for x in p['topics']},key=normalize)
fields=sorted({x for p in records for x in p['fields']},key=normalize)
nationalities=sorted({x for p in records for x in p['nationalities']},key=normalize)
if any(not p['nationalities'] for p in records):nationalities+=['Not recorded']
filters=select('Topic','people-topic',topic)+select('Field of expertise','people-field',fields)+select('Nationality','people-nationality',nationalities)+select('Status','people-status',['Living','Deceased','Unknown'])
headers=[('name','Name'),('birth','Born'),('death','Died'),('country','Country of origin'),('occupation','Occupation'),('known','Known for')]
th=''.join(f'<th scope="col" data-sort-column="{key}"'+(' aria-sort="ascending"' if key=='name' else '')+f'><button data-sort="{key}" type="button" class="people-sort-heading">{label}<span aria-hidden="true" class="people-sort-indicator">'+(' ↑' if key=='name' else '')+'</span></button></th>' for key,label in headers)
options=''.join(f'<option value="{key}:asc">{label}: '+('A–Z' if key not in ('birth','death') else 'earliest first')+'</option>'+f'<option value="{key}:desc">{label}: '+('Z–A' if key not in ('birth','death') else 'latest first')+'</option>' for key,label in headers)
rows=[]
for r in records:
 attrs={'person-name':r['name'],'sort-name':r['sort_name'],'birth':str(r['birth_year'] or ''),'death':str(r['death_year'] or ''),'country':r['country_of_origin'] or '', 'occupation':r['occupation'],'known':r['known_for'],'topics':'|'.join(r['topics']),'fields':'|'.join(r['fields']),'nationalities':'|'.join(r['nationalities'] or ['Not recorded']),'status':r['status']}
 atr=' '.join(f'data-{k}="{e(v,quote=True)}"' for k,v in attrs.items())
 birth=e(r.get('birth_year_display') or (('c. ' if r.get('birth_year_approximate') else '')+str(r['birth_year']) if r['birth_year'] else '—'))
 death=str(r['death_year']) if r['death_year'] else '—'
 death_aria=' aria-label="Living"' if r['status']=='Living' else (' aria-label="Death year not recorded"' if death=='—' else '')
 rows.append(f'''          <tr {atr}>
            <th scope="row"><a class="profile-name-link" href="{e(r['id'],quote=True)}/">{e(r['name'])}</a></th>
            <td data-label="Born">{birth}</td><td data-label="Died"{death_aria}>{death}</td>
            <td data-label="Country of origin">{e(r['country_of_origin'] or '—')}</td><td data-label="Occupation">{e(r['occupation'])}</td><td data-label="Known for">{e(r['known_for'])}</td>
          </tr>''')
main=f'''  <main id="main" class="writing-page personal-page people-directory people-catalog">
    <div class="personal-heading">
      <h1 tabindex="-1">People</h1>
      <p class="vision-lead">An evolving collection of individuals, their backgrounds, areas of expertise, ideas, and lessons.</p>
    </div>
    <div class="people-filter-panel" id="people-controls" hidden>
      <form class="people-filters" id="people-filters" role="search" aria-label="Search and filter people">
        <label class="people-search" for="people-search">Search by name<input type="search" id="people-search" placeholder="Search people" autocomplete="off"></label>
        <div class="people-filter-grid">{filters}</div>
        <div class="people-filter-actions">
          <label class="people-mobile-sort" for="people-sort-mobile">Sort by<select id="people-sort-mobile">{options}</select></label>
          <button type="reset" class="people-reset">Clear filters</button>
        </div>
      </form>
    </div>
    <p class="people-result-count" id="people-count" role="status" aria-live="polite">{len(records)} people</p>
    <div class="people-table-wrap">
      <table class="people-table" id="people-table" aria-label="People directory" aria-describedby="people-table-note">
        <colgroup><col class="people-col-name"><col class="people-col-year"><col class="people-col-year"><col class="people-col-origin"><col class="people-col-occupation"><col class="people-col-known"></colgroup>
        <thead><tr>{th}</tr></thead>
        <tbody>
{chr(10).join(rows)}
        </tbody>
      </table>
    </div>
    <p class="people-no-results" id="people-empty" hidden>No people match these filters. <button class="people-reset" type="button" id="people-empty-clear">Clear filters</button></p>
    <p class="people-table-note" id="people-table-note">Country of origin uses present-day geography or documented national background. Nationality reflects documented national affiliation, not a complete record of citizenship. A dash indicates missing or inapplicable information.</p>
  </main>'''
p=ROOT/'people/index.html'
s=p.read_text()
s=re.sub(r'  <main id="main".*?</main>',lambda _:main,s,flags=re.S)
if 'people-directory.js' not in s:s=s.replace('</head>','  <script src="../people-directory.js" defer></script>\n</head>',1)
p.write_text(s)
