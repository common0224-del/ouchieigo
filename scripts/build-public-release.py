#!/usr/bin/env python3
"""Build only the reviewed allowlist. Never deletes files or reads browser storage."""
from pathlib import Path
import argparse,json,hashlib,shutil
R=Path(__file__).resolve().parent.parent
ap=argparse.ArgumentParser();ap.add_argument('--output',required=True);args=ap.parse_args();D=Path(args.output).resolve()
if D==R or D in R.parents:raise SystemExit('Refusing repository/root output')
m=json.loads((R/'deploy-allowlist.json').read_text());files=m['files'];sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name,v in files.items():
 p=R/name
 if name.startswith('/')or '..'in Path(name).parts or p.is_symlink()or not p.is_file():raise SystemExit('Invalid source '+name)
 if sha(p)!=v['sha256']:raise SystemExit('Reviewed source changed: '+name)
# Refuse unknown files, never clean an output directory containing user work.
if D.exists():
 unknown=[str(p.relative_to(D))for p in D.rglob('*')if p.is_file()and str(p.relative_to(D))not in files and str(p.relative_to(D))!='.nojekyll']
 if unknown:raise SystemExit('Output contains unlisted files; use a new empty directory: '+str(unknown[:5]))
for name,v in files.items():
 p=D/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(R/name,p);assert sha(p)==v['sha256']
(D/'.nojekyll').write_text('')
print(json.dumps({'output':str(D),'files':len(files)+1,'bytes':sum(v['bytes']for v in files.values()),'nojekyll':True,'networkOrDeployment':False}))
