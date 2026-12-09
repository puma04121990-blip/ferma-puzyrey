"""Isolate only individual visual assets from the user-supplied atlas sources."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import argparse
args=argparse.ArgumentParser()
args.add_argument('--menu',type=Path,required=True);args.add_argument('--battle',type=Path,required=True);args.add_argument('--victory',type=Path)
args=args.parse_args()
out=Path('assets');out.mkdir(exist_ok=True)
def extract(name,path,refWidth,points):
    src=Image.open(path).convert('RGBA'); scale=src.width/refWidth
    xy=[(round(x*scale),round(y*scale)) for x,y in points]
    l=max(0,min(i for i,j in xy)-3);t=max(0,min(j for i,j in xy)-3)
    r=min(src.width,max(i for i,j in xy)+4);b=min(src.height,max(j for i,j in xy)+4)
    a=Image.new('L',(r-l,b-t))
    ImageDraw.Draw(a).polygon([(x-l,y-t) for x,y in xy],fill=255)
    src=src.crop((l,t,r,b));src.putalpha(a.filter(ImageFilter.GaussianBlur(.64)))
    src.thumbnail((760,530),Image.Resampling.LANCZOS)
    src.save(out/(name+'.webp'),quality=92,method=6)
extract('logo',args.menu,332,[(68,97),(68,86),(74,77),(69,68),(75,64),(84,65),(77,57),(78,53),(91,48),(94,43),(106,40),(114,43),(131,39),(149,38),(161,36),(182,38),(191,42),(207,39),(224,44),(234,43),(247,46),(254,52),(247,60),(260,69),(256,75),(252,79),(263,84),(257,95),(263,106),(255,110),(242,109),(231,117),(203,116),(184,113),(168,118),(151,115),(132,121),(112,115),(94,117),(83,112),(72,108)])
extract('cow-basket',args.menu,332,[(45,236),(50,223),(60,220),(60,214),(70,210),(73,203),(79,201),(73,194),(84,190),(88,187),(84,181),(91,177),(106,175),(115,179),(124,175),(125,163),(119,162),(111,157),(103,149),(108,142),(114,140),(126,140),(128,130),(126,122),(133,122),(144,125),(152,122),(161,122),(168,119),(176,117),(179,124),(182,134),(197,127),(204,126),(198,141),(190,148),(197,160),(199,173),(194,183),(189,188),(197,191),(204,185),(218,189),(226,184),(237,188),(239,196),(233,204),(247,197),(252,204),(263,208),(264,218),(269,229),(276,239),(272,248),(55,247)])
# The runtime fruit sprites are standalone transparent artwork, not atlas crops.
extract('cannon-base',args.battle,390,[(126,553),(128,538),(131,526),(132,518),(136,511),(142,508),(150,505),(152,499),(162,497),(168,502),(183,501),(196,500),(211,499),(218,500),(222,504),(234,504),(240,512),(242,520),(247,527),(248,538),(246,550),(244,562),(233,567),(220,566),(208,566),(189,566),(176,568),(159,567),(146,567),(132,564)])

if args.victory:
    extract('cheer',args.victory,360,[(48,296),(51,282),(48,270),(54,255),(59,245),(68,236),(84,228),(101,228),(108,223),(121,229),(129,232),(132,225),(137,219),(134,213),(141,207),(156,209),(169,199),(183,199),(194,206),(206,211),(211,219),(218,214),(229,216),(235,223),(237,238),(246,247),(252,240),(263,234),(274,235),(284,232),(291,238),(293,247),(297,253),(300,265),(296,280),(301,289),(316,294),(312,304),(293,307),(273,303),(248,307),(228,305),(198,309),(179,304),(160,306),(136,303),(115,307),(102,304),(79,307),(57,304)])
