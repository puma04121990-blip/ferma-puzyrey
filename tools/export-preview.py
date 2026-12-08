"""Bundle the same playable source into one offline HTML file."""
import base64, json, re, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'dist'/'Babyl-Farms-5.html'
TYPES={'webp':'image/webp','svg':'image/svg+xml'}
assets={}
for asset in sorted((ROOT/'assets').iterdir()):
    if asset.suffix[1:] in TYPES:
        assets[asset.name]=f"data:{TYPES[asset.suffix[1:]]};base64,"+base64.b64encode(asset.read_bytes()).decode()
def static(text):
    return re.sub(r'assets/([a-z0-9-]+\.(?:webp|svg))',lambda m:assets[m[1]],text)
mods=[]
for name in ['engine','levels','profile','app']:
    source=(ROOT/'src'/f'{name}.mjs').read_text()
    source=re.sub(r'^import .+;\n','',source,flags=re.M)
    source=re.sub(r'\bexport (?=(?:const|function)\b)','',source)
    if name=='app':
        source=source.replace("'assets/'+name+'.webp'","packed[name+'.webp']").replace("'assets/'+k+'.svg'","packed[k+'.svg']")
    mods.append(static(source))
html=static((ROOT/'index.html').read_text()).replace('<link rel="stylesheet" href="style.css">','<style>'+static((ROOT/'style.css').read_text())+'</style>')
html=html.replace('<script type="module" src="src/app.mjs"></script>','<script>"use strict";\nconst packed='+json.dumps(assets,separators=(',',':'))+';\n'+'\n'.join(mods).replace('</script','<\\/script')+'</script>')
OUT.parent.mkdir(exist_ok=True,parents=True)
OUT.write_text(html,encoding='utf-8')
print(OUT,OUT.stat().st_size)
