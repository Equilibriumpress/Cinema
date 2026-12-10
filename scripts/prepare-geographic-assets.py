#!/usr/bin/env python3
"""Prepare bounded, film-specific geographic surfaces. No live tile service."""
import argparse, concurrent.futures, hashlib, io, json, math, os, pathlib, tempfile, time, urllib.request, urllib.parse, re, shutil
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
def mosaic(template,z,box,max_tiles=64):
    x0,y0,x1,y1=box
    a,b,c,d=math.floor(x0/256),math.floor(y0/256),math.ceil(x1/256)-1,math.ceil(y1/256)-1
    jobs=[(x,y) for y in range(b,d+1) for x in range(a,c+1)]
    if not jobs or len(jobs)>max_tiles: raise ValueError("Invalid bounded tile count")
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

def http_bytes(url,limit,timeout=22,data=None):
    req=urllib.request.Request(url,data=data,headers={"User-Agent":"CinemaStudio/2.0 (https://github.com/Equilibriumpress/Cinema; static licensed travel film preparation)","Accept":"*/*"})
    with urllib.request.urlopen(req,timeout=timeout) as response:
        b=response.read(limit+1)
    if not b or len(b)>limit: raise ValueError("Invalid response size")
    return b
def original_url(url):
    u=urllib.parse.urlparse(url)
    if u.hostname not in ("upload.wikimedia.org","thumb.wikimedia.org"): raise ValueError("Unapproved photo host")
    p=u.path
    if "/wikipedia/commons/thumb/" in p:
        p=p.replace("/wikipedia/commons/thumb/","/wikipedia/commons/",1).rsplit("/",1)[0]
    return "https://upload.wikimedia.org"+p
def prepare_photo(stop,root):
    errors=[]
    for photo in [stop["photo"]]+stop.get("alternatives",[]):
        for url in dict.fromkeys([photo["url"],original_url(photo["url"])]):
            for attempt in range(2):
                try:
                    b=http_bytes(url,45_000_000)
                    with Image.open(io.BytesIO(b)) as img:
                        img.load()
                        if min(img.size)<650 or max(img.size)<1100: raise ValueError("Insufficient photo resolution "+str(img.size))
                        from PIL import ImageOps
                        img=ImageOps.exif_transpose(img).convert("RGB")
                        original_size=img.size
                        # Preserve the selected original photo, not an AI-expanded crop.
                        img.thumbnail((3000,3000),Image.Resampling.LANCZOS)
                        out=root/"photos"/(stop["id"]+".jpg");out.parent.mkdir(parents=True,exist_ok=True)
                        img.save(out,quality=94,subsampling=0,optimize=True)
                    return {"id":stop["id"],"status":"ready","file":"photos/"+stop["id"]+".jpg","author":photo["author"],"license":photo["license"],"source":photo["source"],"url":url,"focus":photo["focus"],"originalSize":list(original_size),"size":list(img.size),"sha256":hashlib.sha256(out.read_bytes()).hexdigest()}
                except Exception as exc:
                    errors.append(str(exc))
    (root/"photos"/(stop["id"]+".jpg")).unlink(missing_ok=True)
    return {"id":stop["id"],"status":"missing","errors":errors[-5:]}
def km(a,b):
    lon1,lat1=map(math.radians,a);lon2,lat2=map(math.radians,b)
    q=math.sin((lat2-lat1)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin((lon2-lon1)/2)**2
    return 12742*math.asin(math.sqrt(min(1,q)))
def prepare_route(travel,root,bounds):
    if travel["routeMode"]!="driving": return {"status":"not-requested"}
    stops=travel["stops"];segments=[];errors=[]
    servers=["https://router.project-osrm.org/route/v1/driving/","https://routing.openstreetmap.de/routed-car/route/v1/driving/"]
    for i,(a,b) in enumerate(zip(stops,stops[1:])):
        waypoints=[[a["lon"],a["lat"]]]+[[v["lon"],v["lat"]] for v in travel["vias"][i]]+[[b["lon"],b["lat"]]]
        coord=";".join(f"{p[0]:.6f},{p[1]:.6f}" for p in waypoints)
        success=None
        for server in servers:
            try:
                url=server+coord+"?overview=full&geometries=geojson&steps=false"
                doc=json.loads(http_bytes(url,8_000_000,30))
                if doc.get("code")!="Ok" or not doc.get("routes"): raise ValueError("No OSRM road route")
                route=doc["routes"][0];points=route["geometry"]["coordinates"]
                if len(points)<2 or len(points)>40000 or route["distance"]<=0 or route["distance"]>1_000_000: raise ValueError("Invalid route size or distance")
                if any(len(p)!=2 or not all(math.isfinite(v) for v in p) or not(bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]) for p in points): raise ValueError("Route outside prepared map")
                snapped=doc.get("waypoints",[])
                if len(snapped)!=len(waypoints) or any(km(p,w["location"])>1.5 for p,w in zip(waypoints,snapped)): raise ValueError("Waypoint snap exceeds 1.5km")
                if km(waypoints[0],points[0])>1.5 or km(waypoints[-1],points[-1])>1.5: raise ValueError("Route endpoint mismatch")
                if any(km(p,q)>2 for p,q in zip(points,points[1:])): raise ValueError("Discontinuous route")
                success={"from":a["id"],"to":b["id"],"coordinates":points,"distanceMeters":route["distance"],"source":url}
                break
            except Exception as exc: errors.append(server+": "+str(exc))
        if not success:
            (root/"route.json").unlink(missing_ok=True)
            return {"status":"missing","errors":errors[-6:],"failedSegment":i+1}
        segments.append(success)
    result={"segments":segments,"distanceMeters":sum(s["distanceMeters"] for s in segments),"attribution":"© OpenStreetMap contributors · ODbL · OSRM","routeType":"road-matched, publication-time snapshot"}
    (root/"route.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
    return {"status":"ready","segments":len(segments),"distanceMeters":result["distanceMeters"],"sha256":hashlib.sha256((root/"route.json").read_bytes()).hexdigest()}
def prepare_buildings(travel,root,small=False):
    spec=travel.get("buildings")
    if not spec:return {"status":"not-requested"}
    w,s,e,n=spec["bounds"]
    if small:w,s,e,n=-9.139,38.705,-9.125,38.716
    query=f'[out:json][timeout:25];way["building"]({s},{w},{n},{e});out tags geom;'
    errors=[]
    for endpoint in ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]:
        try:
            doc=json.loads(http_bytes(endpoint+"?"+urllib.parse.urlencode({"data":query}),18_000_000,35) if small else http_bytes(endpoint,18_000_000,40,urllib.parse.urlencode({"data":query}).encode()))
            if doc.get("remark") and not doc.get("elements"):raise ValueError(doc["remark"])
            features=[]
            for item in doc.get("elements",[]):
                if item.get("type")!="way":continue
                ring=[[p["lon"],p["lat"]] for p in item.get("geometry",[])]
                if len(ring)<4 or len(ring)>200 or ring[0]!=ring[-1]:continue
                if any(not all(math.isfinite(v) for v in p) or not(w-.005<=p[0]<=e+.005 and s-.005<=p[1]<=n+.005) for p in ring):continue
                tags=item.get("tags",{})
                if tags.get("building") in ("no","roof","ruins","construction"):continue
                h=tags.get("height","");level=tags.get("building:levels","")
                estimated=True
                if re.fullmatch(r"\d+(?:\.\d+)?\s*(?:m)?",h.strip()):height=float(h.strip().removesuffix("m").strip());estimated=False
                elif re.fullmatch(r"\d+(?:\.\d+)?",level.strip()):height=float(level)*3.1
                else:height=8
                if not 2<=height<=95:continue
                cx=sum(p[0] for p in ring[:-1])/(len(ring)-1);cy=sum(p[1] for p in ring[:-1])/(len(ring)-1)
                features.append({"id":item["id"],"ring":ring,"height":height,"estimated":estimated,"center":[cx,cy]})
            if len(features)<20:raise ValueError("Insufficient real building footprints")
            features.sort(key=lambda f:km(f["center"],spec.get("focus",[-9.1335,38.712])))
            features=features[:spec["maxFeatures"]]
            result={"source":endpoint,"bounds":spec["bounds"],"attribution":"© OpenStreetMap contributors · ODbL","features":features}
            (root/"buildings.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
            return {"status":"ready","features":len(features),"estimatedHeights":sum(f["estimated"] for f in features),"sha256":hashlib.sha256((root/"buildings.json").read_bytes()).hexdigest()}
        except Exception as exc:errors.append(str(exc))
    (root/"buildings.json").unlink(missing_ok=True)
    return {"status":"missing","errors":errors}
def prepare_production(config,root,production):
    root.mkdir(parents=True,exist_ok=True);results=[]
    for spec in config["maps"]:
        try:
            with tempfile.TemporaryDirectory() as tmp:
                folder=pathlib.Path(tmp);meta=prepare_map(spec,config,folder)
                out=root/spec["id"];out.mkdir(parents=True,exist_ok=True)
                for f in ("height.bin","surface.jpg","meta.json"): os.replace(folder/f,out/f)
            results.append({"id":spec["id"],"status":"ready","imageSource":meta["imageSource"],"heightRange":[meta["heightMin"],meta["heightMax"]],"imageryError":meta["imageError"]})
            print("GEOGRAPHIC READY",production,spec["id"],meta["imageSource"],flush=True)
        except Exception as exc:
            for f in ("height.bin","surface.jpg","meta.json"): (root/spec["id"]/f).unlink(missing_ok=True)
            results.append({"id":spec["id"],"status":"missing","error":str(exc)})
            print("GEOGRAPHIC MISSING",production,spec["id"],str(exc),flush=True)
    report={"complete":all(x["status"]=="ready" for x in results),"maps":results}
    if "travel" in config:
        travel=config["travel"]
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            photos=list(pool.map(lambda stop:prepare_photo(stop,root),travel["stops"]+travel.get("editorialPhotos",[])))
        report["photos"]=photos;report["complete"]=report["complete"] and all(p["status"]=="ready" for p in photos)
        report["route"]=prepare_route(travel,root,config["maps"][0]["bounds"])
        report["buildings"]=prepare_buildings(travel,root)
        print("TRAVEL MEDIA",production,"photos",sum(p["status"]=="ready" for p in photos),"/",len(photos),"route",report["route"],"buildings",report["buildings"],flush=True)
    (root/"asset-status.json").write_text(json.dumps(report,indent=2)+"\n")
    print("GEOGRAPHIC SUMMARY",production,json.dumps(report),flush=True)

def fidelity_surface(spec,config,folder):
    """Native source-resolution surface, bounded tile budget, stable directional terrain shadows."""
    west,south,east,north=spec["bounds"];z=spec["zoom"];n=spec["grid"]
    x0,y0=merc(west,north,z);x1,y1=merc(east,south,z);box=(x0,y0,x1,y1)
    dem,crop,count=mosaic(config["terrain"]["url"],z,box,160)
    rgb=np.asarray(dem,dtype=np.float32);height=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
    del rgb,dem
    f=Image.fromarray(height.astype("float32"))
    grid=np.asarray(f.transform((n,n),Image.Transform.EXTENT,crop,Image.Resampling.BILINEAR),dtype="<f4")
    if not np.all(np.isfinite(grid)) or grid.min()<-12000 or grid.max()>10000:raise ValueError("Invalid elevation grid")
    err=None;native=None;actual_zoom=None
    for iz in range(spec["imageryZoom"],max(8,spec["imageryZoom"]-3),-1):
        try:
            a,b=merc(west,north,iz);c,d=merc(east,south,iz)
            im,icrop,icount=mosaic(config["imagery"]["url"],iz,(a,b,c,d),160)
            native=(c-a,d-b);actual_zoom=iz
            break
        except Exception as exc:err=str(exc)
    if actual_zoom is None:raise RuntimeError("No licensed source imagery: "+str(err))
    lat=(south+north)*.5
    width_m=(east-west)*111319.49079327358*math.cos(math.radians(lat))
    # Never enlarge imagery above native sampled source pixels or Sentinel-2's nominal 10 m.
    width=max(2,min(spec["textureWidth"],math.floor(native[0]),math.floor(width_m/10)))
    size=image_size(width,box)
    if size[1]>4096:
        width=math.floor(width*4096/size[1]);size=image_size(width,box)
    im=im.transform(size,Image.Transform.EXTENT,icrop,Image.Resampling.BICUBIC)
    albedo=np.asarray(ImageEnhance.Color(im).enhance(.88),dtype=np.float32)/255
    del im
    relief=np.asarray(f.transform(size,Image.Transform.EXTENT,crop,Image.Resampling.BILINEAR),dtype=np.float32)
    # A bounded, deterministic horizon shadow from the northwest. Compute on the
    # terrain grid, resample to image pixels. No animated runtime shadow maps.
    land=np.maximum(grid,0)*config["terrain"]["verticalExaggeration"]
    cell=width_m/max(1,n-1);dz=cell*(y1-y0)/(x1-x0)
    gy,gx=np.gradient(land,dz,cell)
    sun=np.array([-.61,.66,-.44],dtype=np.float32);sun/=np.linalg.norm(sun)
    incidence=np.clip((-gx*sun[0]+sun[1]-gy*sun[2])/np.sqrt(1+gx*gx+gy*gy),0,1)
    occlusion=np.zeros_like(land)
    for k in (1,2,3,5,8,12,18,26,38,54):
        sx=k;sy=max(1,round(k*.72*cell/max(dz,1e-6)))
        if sx>=n or sy>=n:continue
        rise=land[:-sy,:-sx]-land[sy:,sx:]
        threshold=math.hypot(sx*cell,sy*dz)*sun[1]/math.hypot(sun[0],sun[2])
        occlusion[sy:,sx:]=np.maximum(occlusion[sy:,sx:],np.clip((rise-threshold)/max(cell*2,1),0,1))
    shade=(.76+.32*incidence)*(1-.29*occlusion)
    shade=np.asarray(Image.fromarray(shade.astype("float32")).resize(size,Image.Resampling.BILINEAR))
    # Conservative spectral water candidate; city additionally uses negative elevation.
    r,g,b=albedo[:,:,0],albedo[:,:,1],albedo[:,:,2]
    lum=.2126*r+.7152*g+.0722*b
    water=(b>r+.025)&(g>r+.008)&(lum<.36)&(relief<max(2,relief.max())+1)
    if config["travel"]["mode"]=="city":water&=(relief<4)
    else:water&=(b>g*.88)&(lum<.26)
    # Mask is inferred, not a survey: only use subtle tonal change, do not flatten terrain.
    mask=Image.fromarray(water.astype("uint8")*255)
    shadow=Image.fromarray(np.clip(shade*220,0,255).astype("uint8"))
    tint=np.array([.055,.16,.22],dtype=np.float32)
    color=np.clip(albedo*.96+.018,0,1)
    color*=shade[...,None]
    color[water]=color[water]*.73+tint*.27
    folder.mkdir(parents=True,exist_ok=True)
    (folder/"height.bin").write_bytes(grid.tobytes(order="C"))
    Image.fromarray(np.clip(color*255,0,255).astype("uint8")).save(folder/"surface.jpg",quality=95,subsampling=0,optimize=True)
    mask.save(folder/"water.png",optimize=True);shadow.save(folder/"shadow.png",optimize=True)
    names=("height.bin","surface.jpg","water.png","shadow.png")
    meta={"id":spec["id"],"stopId":spec.get("stopId"),"bounds":spec["bounds"],"zoom":z,"mercator":list(box),"grid":n,"textureSize":list(size),"verticalExaggeration":config["terrain"]["verticalExaggeration"],"heightMin":float(grid.min()),"heightMax":float(grid.max()),"imageSource":"sentinel-2-cloudless-2016-fidelity","imageryZoom":actual_zoom,"requestedImageryZoom":spec["imageryZoom"],"nativeSourcePixels":[round(v,1) for v in native],"effectiveMetersPerPixel":round(width_m/width,2),"terrainTiles":count,"imageryTiles":icount,"waterMask":"inferred spectral candidate","lighting":"bounded baked northwest horizon shadows","sha256":{name:hashlib.sha256((folder/name).read_bytes()).hexdigest() for name in names}}
    (folder/"meta.json").write_text(json.dumps(meta,indent=2)+"\n")
    return meta

def prepare_fidelity(config,root,production,baseline):
    root.mkdir(parents=True,exist_ok=True)
    report={"fidelityVersion":2,"baseline":config["fidelity"]["baselineId"],"maps":[],"patches":[]}
    for spec in config["maps"]+config["fidelity"]["patches"]:
        entry={"id":spec["id"],"stopId":spec.get("stopId")}
        target=report["patches"] if spec.get("stopId") else report["maps"]
        try:
            with tempfile.TemporaryDirectory() as tmp:
                folder=pathlib.Path(tmp);meta=fidelity_surface(spec,config,folder)
                out=root/spec["id"];out.mkdir(parents=True,exist_ok=True)
                for name in ("height.bin","surface.jpg","water.png","shadow.png","meta.json"):os.replace(folder/name,out/name)
            entry.update(meta);entry["status"]="ready"
        except Exception as exc:
            shutil.rmtree(root/spec["id"],ignore_errors=True)
            entry.update(status="missing",error=str(exc))
        target.append(entry)
        print("FIDELITY MAP",production,entry["id"],entry["status"],entry.get("textureSize"),entry.get("effectiveMetersPerPixel"),entry.get("error",""),flush=True)
    # R1 and R2 use exactly the same prepared photos and route within this deployment.
    prior=json.loads((baseline/"asset-status.json").read_text())
    for name in ("photos","route.json","buildings.json"):
        src=baseline/name;dst=root/name
        if dst.is_dir():shutil.rmtree(dst)
        elif dst.exists():dst.unlink()
        if src.is_dir():shutil.copytree(src,dst)
        elif src.is_file():shutil.copy2(src,dst)
    for name in ("photos","route","buildings"):report[name]=prior.get(name,{"status":"not-requested"})
    expected=config["fidelity"].get("expectedRouteSha256")
    report["routeMatchesPreviousPublished"]=report["route"].get("sha256")==expected if expected else None
    # Retry a smaller OSM footprint request using GET if baseline endpoint failed.
    if config["travel"]["mode"]=="city" and report["buildings"].get("status")!="ready":
        report["buildings"]=prepare_buildings(config["travel"],root,small=True)
    report["complete"]=all(m["status"]=="ready" for m in report["maps"]) and all(p["status"]=="ready" for p in report["photos"])
    (root/"asset-status.json").write_text(json.dumps(report,indent=2)+"\n")
    print("FIDELITY SUMMARY",production,json.dumps({"maps":[(m["id"],m["status"],m.get("textureSize")) for m in report["maps"]],"patches":[(m["id"],m["status"]) for m in report["patches"]],"routeMatchesPreviousPublished":report["routeMatchesPreviousPublished"],"buildings":report["buildings"],"complete":report["complete"]}),flush=True)

def prepare_cinematography(config,root,production):
    """Reuse R2 photography and maps; prepare bounded, native DEM detail and extra OSM districts."""
    root.mkdir(parents=True,exist_ok=True)
    report={"version":3,"reuseAssets":config["reuseAssets"],"details":[]}
    for spec in config.get("details",[]):
        entry={"id":spec["id"]}
        folder=root/spec["id"]
        try:
            w,s,e,n=spec["bounds"];z=spec["zoom"]
            a,b=merc(w,n,z);c,d=merc(e,s,z)
            dem,crop,count=mosaic(config["terrain"]["url"],z,(a,b,c,d),64)
            native=max(3,math.floor(min(c-a,d-b)))
            grid=min(spec["grid"],native)
            rgb=np.asarray(dem,dtype=np.float32);h=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
            values=np.asarray(Image.fromarray(h.astype("float32")).transform((grid,grid),Image.Transform.EXTENT,crop,Image.Resampling.BILINEAR),dtype="<f4")
            if not np.all(np.isfinite(values)) or values.min()<-12000 or values.max()>10000:raise ValueError("Invalid native DEM")
            folder.mkdir(parents=True,exist_ok=True)
            (folder/"height.bin").write_bytes(values.tobytes(order="C"))
            meta={"id":spec["id"],"bounds":spec["bounds"],"zoom":z,"grid":grid,"nativeSourcePixels":[round(c-a,1),round(d-b,1)],"sha256":hashlib.sha256((folder/"height.bin").read_bytes()).hexdigest()}
            (folder/"meta.json").write_text(json.dumps(meta,indent=2)+"\n")
            entry.update(meta,status="ready")
        except Exception as exc:
            shutil.rmtree(folder,ignore_errors=True)
            entry.update(status="missing",error=str(exc))
        report["details"].append(entry)
        print("R3 DEM",production,entry,flush=True)
    features={};districts=[]
    for spec in config.get("buildingDistricts",[]):
        with tempfile.TemporaryDirectory() as tmp:
            out=pathlib.Path(tmp)
            result=prepare_buildings({"buildings":spec},out)
            districts.append({"id":spec["id"],**result})
            if result["status"]=="ready":
                for f in json.loads((out/"buildings.json").read_text())["features"]:features[f["id"]]=f
    if features:
        (root/"buildings.json").write_text(json.dumps({"features":list(features.values()),"attribution":"© OpenStreetMap contributors · ODbL"},separators=(",",":"))+"\n")
    else:(root/"buildings.json").unlink(missing_ok=True)
    report["buildings"]={"status":"ready" if features else "not-requested" if not districts else "missing","features":len(features),"districts":districts}
    (root/"asset-status.json").write_text(json.dumps(report,indent=2)+"\n")
    print("R3 SUPPLEMENTS",production,report,flush=True)

def main():
    parser=argparse.ArgumentParser();parser.add_argument("--dist",action="store_true");args=parser.parse_args()
    for source in sorted((ROOT/"productions").glob("*/sources.json")):
        config=json.loads(source.read_text())
        if config.get("reuseAssets"):
            root=ROOT/("dist" if args.dist else "public")/"geographic"/source.parent.name
            prepare_cinematography(config,root,source.parent.name)
            continue
        if not all(k in config for k in ("world","terrain","imagery","maps")):continue
        root=ROOT/("dist" if args.dist else "public")/"geographic"/source.parent.name
        if "fidelity" in config:
            prepare_fidelity(config,root,source.parent.name,root.parent/config["fidelity"]["baselineId"])
        else:prepare_production(config,root,source.parent.name)
if __name__=="__main__": main()
