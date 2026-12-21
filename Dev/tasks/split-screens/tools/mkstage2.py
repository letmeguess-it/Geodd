# mkstage2.py <out> <overlay>: a site copy made of symlinks, with real folders along every overlay path (never writes into the repo)
import os, sys, shutil
SITE='/home/user/Geodd/site'; out, ov = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True)
files=[os.path.relpath(os.path.join(r,f),ov) for r,_,fs in os.walk(ov) for f in fs]
need={os.path.dirname(f) for f in files}; dirs=set()
for d in need:
    while d: dirs.add(d); d=os.path.dirname(d)
def build(rel):
    o=os.path.join(out,rel); os.makedirs(o,exist_ok=True)
    for n in os.listdir(os.path.join(SITE,rel)):
        r=os.path.join(rel,n) if rel else n
        if r in dirs: build(r)
        elif r not in files: os.symlink(os.path.join(SITE,r),os.path.join(out,r))
build('')
for f in files:
    os.makedirs(os.path.dirname(os.path.join(out,f)) or out,exist_ok=True); shutil.copyfile(os.path.join(ov,f),os.path.join(out,f))
