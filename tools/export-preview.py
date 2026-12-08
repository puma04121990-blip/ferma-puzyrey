"""Bundle the same playable source into one offline HTML file."""
import base64,json,os,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'dist'/'Ferma-Puzyrey-5.html'
def build_id():
 sha=os.getenv('GITHUB_SHA','')
 if re.fullmatch(r'[0-9a-f]{40}',sha):return sha[:12]
 try:
  run=lambda *a:subprocess.check_output(['git',*a],cwd=ROOT,text=True,stderr=subprocess.DEVNULL).strip()
  sha=run('rev-parse','HEAD')
  if not run('status','--porcelain','--untracked-files=all') and re.fullmatch(r'[0-9a-f]{40}',sha):return sha[:12]
 except (OSError,subprocess.CalledProcessError):pass
 return 'local'
TYPES={'webp':'image/webp','svg':'image/svg+xml'}
assets={}
for a in sorted((ROOT/'assets').iterdir()):
 if a.suffix[1:] in TYPES:
  assets[a.name]=f"data:{TYPES[a.suffix[1:]]};base64,"+base64.b64encode(a.read_bytes()).decode()
def embed(text):return re.sub(r'assets/([a-z0-9-]+\.(?:webp|svg))',lambda m:assets[m[1]],text)
js=subprocess.run(['npx','--yes','esbuild@0.25.0','src/main.mjs','--bundle','--platform=browser','--format=iife'],cwd=ROOT,capture_output=True,check=True,text=True).stdout
h=embed((ROOT/'index.html').read_text()).replace('<link rel="stylesheet" href="style.css">','<style>'+embed((ROOT/'style.css').read_text())+'</style>')
h=h.replace('</head>','<meta name="farm-build" content="'+build_id()+'"></head>',1)
h=h.replace('<script type="module" src="src/main.mjs"></script>','<script>globalThis.__FARM_PACK__='+json.dumps(assets,separators=(',',':'))+';\n'+js.replace('</script','<\\/script')+'</script>')
OUT.parent.mkdir(exist_ok=True,parents=True);OUT.write_text(h,encoding='utf-8');print(OUT,OUT.stat().st_size)
