import os,sqlite3,io,re
from pathlib import Path
from flask import Flask,request,render_template,abort,send_file
app=Flask(__name__)
path=Path(os.getenv('DATA_DIR','data'))
path.mkdir(exist_ok=True)
db=sqlite3.connect(path/'ferati.db',check_same_thread=False)
db.row_factory=sqlite3.Row
db.executescript('''
create table if not exists covers(slot integer primary key, version text, photo blob);
create table if not exists items(id integer primary key autoincrement,name,kind,sq,en,photo);
create table if not exists info(id integer primary key,tel,wa,address,hours);
insert or ignore into info values(1,'','','Tiranë','');
''')
def number(n):
    return '355'+n[-9:] if re.fullmatch('0?6[0-9]{8}',n) else n
def page():
    en=request.args.get('lang')=='en'
    covers=['/static/'+name+'.webp' for name in ('0','1','2','hero','wide0','wide1')]
    for slot,version in db.execute('select slot,version from covers'):
        covers[slot]=f'/cover/{slot}/{version}' if version else None
    slides=[url for url in covers[3:] if url]
    return render_template('index.html',covers=covers,slides=slides,en=en,t=lambda a,b:b if en else a,
        cats=['Security doors','Interior doors','Lock repairs'] if en else ['Dyer të blinduara','Dyer të brendshme','Riparim bravash'],
        info={k:number(os.getenv(k.upper(),v)) if k in ('tel','wa') else os.getenv('FERATI_'+k.upper(),v) for k,v in dict(db.execute('select * from info').fetchone()).items()},items=db.execute('select id,name,kind,sq,en from items order by id desc').fetchall())
@app.get('/')
def home():return page()
@app.get('/foto/<int:i>')
def photo(i):
    row=db.execute('select photo from items where id=?',(i,)).fetchone()
    if not row:abort(404)
    return send_file(io.BytesIO(row[0]),mimetype='image/webp')

@app.get('/cover/<int:slot>/<version>')
def cover(slot,version):
    row=db.execute('select photo from covers where slot=? and version=?',(slot,version)).fetchone()
    if not row or not row[0]:abort(404)
    return send_file(io.BytesIO(row[0]),mimetype='image/webp')

@app.after_request
def avoid_stale_photos(response):
    if request.endpoint in ('cover','photo','home'):
        response.headers['Cache-Control']='no-store'
    return response
