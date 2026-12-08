"""Bundle the same playable source into one offline HTML file."""
import base64,json,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'dist'/'Ferma-Puzyrey-5.html'
TYPES={'webp':'image/webp','svg':'image/svg+xml'}
assets={}
for a in sorted((ROOT/'assets').iterdir()):
 if a.suffix[1:] in TYPES:
  assets[a.name]=f"data:{TYPES[a.suffix[1:]]};base64,"+base64.b64encode(a.read_bytes()).decode()
def embed(text):return re.sub(r'assets/([a-z0-9-]+\.(?:webp|svg))',lambda m:assets[m[1]],text)
js=subprocess.run(['npx','--yes','esbuild@0.25.0','src/main.mjs','--bundle','--platform=browser','--format=iife'],cwd=ROOT,capture_output=True,check=True,text=True).stdout
h=embed((ROOT/'index.html').read_text()).replace('<link rel="stylesheet" href="style.css">','<style>'+embed((ROOT/'style.css').read_text())+'</style>')
h=h.replace('<script type="module" src="src/main.mjs"></script>','<script>globalThis.__FARM_PACK__='+json.dumps(assets,separators=(',',':'))+';\n'+js.replace('</script','<\\/script')+'</script>')
OUT.parent.mkdir(exist_ok=True,parents=True);OUT.write_text(h,encoding='utf-8');print(OUT,OUT.stat().st_size)
