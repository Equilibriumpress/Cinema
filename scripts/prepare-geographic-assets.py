#!/usr/bin/env python3
"""Prepare bounded, film-specific geographic surfaces. No live tile service."""
import argparse, concurrent.futures, hashlib, io, json, math, os, pathlib, tempfile, time, urllib.request
from PIL import Image, ImageEnhance
import numpy as np

ROOT=pathlib.Path(__file__).resolve().parents[1]
def merc(lon,lat,z):
    n=256*2**z
    return ((lon+180)/360*n, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def get(url):
    error=None
    for attempt in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"CinemaStudio geographic film preparation/1.0"}),timeout=15) as response:
                data=response.read(4_000_001)
            if not data or len(data)>4_000_000: raise ValueError("Invalid tile size")
            with Image.open(io.BytesIO(data)) as img:
                if img.size!=(256,256): raise ValueError("Tile not 256x256")
                return img.convert("RGB")
        except Exception as exc:
            error=exc
            if attempt==0: time.sleep(.2)
    raise RuntimeError(f"{url}: {error}")
def mosaic(template,z,box):
    x0,y0,x1,y1=box
    a,b,c,d=math.floor(x0/256),math.floor(y0/256),math.ceil(x1/256)-1,math.ceil(y1/256)-1
    jobs=[(x,y) for y in range(b,d+1) for x in range(a,c+1)]
    if not jobs or len(jobs)>64: raise ValueError("Invalid bounded tile count")
    result=Image.new("RGB",((c-a+1)*256,(d-b+1)*256))
    def tile(pos):
        x,y=pos
        return x,y,get(template.format(z=z,x=x,y=y))
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        for x,y,img in pool.map(tile,jobs): result.paste(img,((x-a)*256,(y-b)*256))
    crop=(x0-a*256,y0-b*256,x1-a*256,y1-b*256)
    return result,crop,len(jobs)
def image_size(width,box): return width,max(2,round(width*(box[3]-box[1])/(box[2]-box[0])))
def prepare_map(spec,config,folder):
    west,south,east,north=spec["bounds"];z=spec["zoom"];n=spec["grid"]
    x0,y0=merc(west,north,z);x1,y1=merc(east,south,z);box=(x0,y0,x1,y1)
    if n<3 or n>513: raise ValueError("Invalid grid")
    dem,crop,count=mosaic(config["terrain"]["url"],z,box)
    rgb=np.asarray(dem,dtype=np.float32);height=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
    # Sample actual decoded float elevations, not interpolated RGB encoding.
    float_image=Image.fromarray(height.astype("float32"))
    grid=np.asarray(float_image.transform((n,n),Image.Transform.EXTENT,crop,Image.Resampling.BILINEAR),dtype="<f4")
    if not np.all(np.isfinite(grid)) or grid.min()<-12000 or grid.max()>10000: raise ValueError("Invalid elevation grid")
    size=image_size(spec["textureWidth"],box)
    # Derivative map surface: hillshade, restrained grade, no source tiles published.
    relief=np.asarray(float_image.transform(size,Image.Transform.EXTENT,crop,Image.Resampling.BILINEAR),dtype=np.float32)
    ygrad,xgrad=np.gradient(np.maximum(relief,0))
    shade=np.clip(1+(-xgrad+ygrad)*.012,.72,1.22)
    image_source="terrain-only";photo_error=None
    try:
        # Regional imagery at z9; local imagery at z12. Elevation source is unchanged.
        iz=max(z,9)
        ix0,iy0=merc(west,north,iz);ix1,iy1=merc(east,south,iz)
        im,icrop,icount=mosaic(config["imagery"]["url"],iz,(ix0,iy0,ix1,iy1))
        im=im.transform(size,Image.Transform.EXTENT,icrop,Image.Resampling.BICUBIC)
        im=ImageEnhance.Color(im).enhance(.76)
        col=np.asarray(im,dtype=np.float32)
        col=col*.91+np.array([10,14,18],dtype=np.float32)
        image_source="sentinel-2-cloudless-2016-graded"
    except Exception as exc:
        # Real elevation-only fallback, not invented imagery or coastline data.
        photo_error=str(exc);icount=0
        h=np.clip(np.maximum(relief,0)/350,0,1)[...,None]
        low=np.array([77,105,91],dtype=np.float32);high=np.array([173,174,137],dtype=np.float32)
        col=low*(1-h)+high*h
        col[relief<=0]=[25,69,91]
    col=np.clip(col*shade[...,None],0,255).astype("uint8")
    folder.mkdir(parents=True,exist_ok=True)
    (folder/"height.bin").write_bytes(grid.tobytes(order="C"))
    Image.fromarray(col,"RGB").save(folder/"surface.jpg",quality=92,subsampling=0,optimize=True)
    meta={"id":spec["id"],"bounds":spec["bounds"],"zoom":z,"mercator":list(box),"grid":n,"textureSize":list(size),"verticalExaggeration":config["terrain"]["verticalExaggeration"],"heightMin":float(grid.min()),"heightMax":float(grid.max()),"imageSource":image_source,"imageError":photo_error,"terrainTiles":count,"imageryTiles":icount,"sha256":{f:hashlib.sha256((folder/f).read_bytes()).hexdigest() for f in ("height.bin","surface.jpg")}}
    (folder/"meta.json").write_text(json.dumps(meta,indent=2)+"\n")
    return meta
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--dist",action="store_true");args=parser.parse_args()
    config=json.loads((ROOT/"productions/bosporus-explainer/sources.json").read_text())
    root=ROOT/("dist" if args.dist else "public")/"geographic/bosporus-explainer";root.mkdir(parents=True,exist_ok=True)
    results=[]
    for spec in config["maps"]:
        try:
            with tempfile.TemporaryDirectory() as tmp:
                folder=pathlib.Path(tmp)
                meta=prepare_map(spec,config,folder)
                out=root/spec["id"];out.mkdir(parents=True,exist_ok=True)
                for f in ("height.bin","surface.jpg","meta.json"): os.replace(folder/f,out/f)
            results.append({"id":spec["id"],"status":"ready","imageSource":meta["imageSource"],"heightRange":[meta["heightMin"],meta["heightMax"]],"imageryError":meta["imageError"]})
            print("GEOGRAPHIC READY",spec["id"],meta["imageSource"],flush=True)
        except Exception as exc:
            for f in ("height.bin","surface.jpg","meta.json"): (root/spec["id"]/f).unlink(missing_ok=True)
            results.append({"id":spec["id"],"status":"missing","error":str(exc)})
            print("GEOGRAPHIC MISSING",spec["id"],str(exc),flush=True)
    report={"complete":all(x["status"]=="ready" for x in results),"maps":results}
    (root/"asset-status.json").write_text(json.dumps(report,indent=2)+"\n")
    print("GEOGRAPHIC SUMMARY",json.dumps(report),flush=True)
if __name__=="__main__": main()
