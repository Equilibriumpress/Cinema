"""Prepare licensed source clips only. Final edit, score and MP4 export remain browser-side."""
import hashlib, json, pathlib, shutil, subprocess, tempfile, urllib.parse, urllib.request, time, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
DEST=ROOT/('dist' if '--dist' in sys.argv else 'public')/'city-symphony'
CACHE=ROOT/'.cache'/'city-symphony'
# Fail before downloading anything if publication prerequisites are missing.
for tool in ('ffmpeg','ffprobe'):
    if not shutil.which(tool):
        raise SystemExit('City Symphony requires '+tool+' on PATH; install FFmpeg before preparing media.')
CACHE.mkdir(parents=True,exist_ok=True)
incomplete=[]
USER_AGENT='CinemaStudio/1.0 (licensed media preparation; https://github.com/Equilibriumpress/Cinema)'
def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
    return h.hexdigest()
def download(name,target):
    key=name.replace(' ','_'); m=hashlib.md5(key.encode()).hexdigest()
    url='https://upload.wikimedia.org/wikipedia/commons/'+m[0]+'/'+m[:2]+'/'+urllib.parse.quote(key)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':USER_AGENT}),timeout=90) as response,target.open('wb') as out:
                total=0
                while True:
                    data=response.read(1024*1024)
                    if not data: break
                    total+=len(data)
                    if total>300*1024*1024: raise ValueError('source exceeds 300 MiB')
                    out.write(data)
            if total<1000: raise ValueError('empty source')
            return url
        except Exception:
            target.unlink(missing_ok=True)
            if attempt==2: raise
            time.sleep(2*(attempt+1))
def probe(p):
    result=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name,duration','-of','json',str(p)],timeout=30)
    streams=json.loads(result)['streams']
    if not streams or not streams[0].get('width'): raise ValueError('no video or image')
    return streams[0]
for manifest in sorted((ROOT/'productions').glob('*/sources.json')):
    plan=json.loads(manifest.read_text())
    if plan.get('source')!='Wikimedia Commons' or plan.get('schemaVersion')!=1 or not plan.get('assets'): continue
    dest=DEST/manifest.parent.name; dest.mkdir(parents=True,exist_ok=True)
    records=[]
    with tempfile.TemporaryDirectory() as work:
        work=pathlib.Path(work)
        for a in plan['assets']:
            if not isinstance(a.get('speed'),(int,float)):
                records.append({'id':a['id'],'status':'missing','error':'invalid speed in source manifest','source':a['page']})
                continue
            ext='.jpg' if a['kind']=='image' else '.mp4'; output=dest/(a['id']+ext)
            spec=hashlib.sha256(json.dumps(a,sort_keys=True).encode()+b'city-symphony-prep-v1').hexdigest()
            cached=CACHE/(spec+ext); receipt=CACHE/(spec+'.json')
            try:
                if cached.exists() and receipt.exists():
                    row=json.loads(receipt.read_text())
                    if row.get('id')!=a['id'] or row.get('status')!='ready' or row.get('sha256')!=digest(cached): raise ValueError('cache receipt mismatch')
                    info=probe(cached)
                    if a['kind']=='video' and (info.get('codec_name')!='h264' or abs(float(info.get('duration',0))-a['seconds']/a['speed'])>.5): raise ValueError('cached video mismatch')
                else:
                    raw=work/a['file'].replace('/','_')
                    url=download(a['file'],raw) if not raw.exists() else 'Wikimedia Commons: '+a['file']
                    probe(raw)
                    tmp=work/(a['id']+ext)
                    if a['kind']=='image': shutil.copyfile(raw,tmp)
                    else:
                        # Keep archive aspect ratio and original cadence unless normalizing frame timestamps.
                        # At 4x, blend four adjacent 30fps source frames before decimation.
                        vf='scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=30'
                        if a['speed']==4: vf+=',tmix=frames=4:weights=1 1 1 1,setpts=PTS/4,fps=30'
                        elif a['speed']!=1: raise ValueError('unsupported retime')
                        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(a['from']),'-t',str(a['seconds']),'-i',str(raw),'-map','0:v:0','-an','-vf',vf,'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-g','6','-keyint_min','6','-sc_threshold','0','-movflags','+faststart',str(tmp)],check=True,timeout=300)
                    info=probe(tmp)
                    if a['kind']=='video' and (info.get('codec_name')!='h264' or abs(float(info.get('duration',0))-a['seconds']/a['speed'])>.5): raise ValueError('unexpected clip format or duration: '+str(info))
                    shutil.copyfile(tmp,cached)
                    row={'id':a['id'],'status':'ready','source':a['page'],'sourceSha256':digest(raw),'sha256':digest(cached),'width':info['width'],'height':info['height'],'duration':info.get('duration'),'bytes':cached.stat().st_size}
                    receipt.write_text(json.dumps(row,indent=2))
                shutil.copyfile(cached,output);records.append(row);print('CITY SYMPHONY ready',a['id'],flush=True)
            except Exception as e:
                output.unlink(missing_ok=True);cached.unlink(missing_ok=True);receipt.unlink(missing_ok=True)
                records.append({'id':a['id'],'status':'missing','error':str(e),'source':a['page']});print('CITY SYMPHONY missing',a['id'],str(e),flush=True)
    (dest/'asset-status.json').write_text(json.dumps({'scope':'Source media only; browser playback/export not tested','assets':records},indent=2))
    print('CITY SYMPHONY SUMMARY',manifest.parent.name,sum(x['status']=='ready' for x in records),'/',len(plan['assets']),flush=True)

    if len(records)!=len(plan['assets']) or any(row['status']!='ready' for row in records):
        incomplete.append(manifest.parent.name+': '+', '.join(row['id'] for row in records if row['status']!='ready'))
if incomplete and '--dist' in sys.argv:
    print('City Symphony drafts awaiting source media: '+'; '.join(incomplete), flush=True)
elif incomplete:
    raise SystemExit('City Symphony publication blocked: incomplete source clips: '+'; '.join(incomplete))
