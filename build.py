import re,base64,json,os,shutil,sys,subprocess
from fontTools import subset
from fontTools.ttLib import TTFont
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__)); S=R+'/site/'; B=R+'/assets/'
rd=lambda p:open(p,encoding='utf8').read()
story=rd(S+'src/story.js'); html=rd(S+'index.html'); css=rd(S+'src/style.css'); main=rd(S+'src/main.js')
chars=set(c for c in story+html+main if ord(c)>0x2000)|set(map(chr,range(32,127)))|set('’·—…›♥')
os.makedirs(B+'f',exist_ok=True)
FONTS={'mashan.ttf':'https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf','wenkai.ttf':'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Light.ttf','vibes.ttf':'https://raw.githubusercontent.com/google/fonts/main/ofl/greatvibes/GreatVibes-Regular.ttf'}
os.makedirs(R+'/fonts',exist_ok=True)
for n,u in FONTS.items():
    if not os.path.exists(R+'/fonts/'+n): print('download',n); subprocess.check_call(['curl','-fsSL','-o',R+'/fonts/'+n,u])
def sub(src,name,ch):
    f=TTFont(R+'/fonts/'+src); o=subset.Options(); o.flavor='woff2'; o.layout_features=['*']; o.notdef_outline=True
    s=subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in ch]); s.subset(f); f.flavor='woff2'; f.save(B+'f/'+name)
    miss=[c for c in ch if ord(c)>0x3000 and ord(c) not in TTFont(R+'/fonts/'+src).getBestCmap()]
    if miss: print(name,'missing',''.join(miss))
sub('mashan.ttf','hand.woff2',chars); sub('wenkai.ttf','kai.woff2',chars); sub('vibes.ttf','script.woff2',set(map(chr,range(32,127))))
for i in range(1,11):
    p=B+'art/%02d.webp'%i
    Image.open(B+'art/%02d.png'%i).convert('RGB').save(p,quality=84,method=6)
def uri(p,m): return 'data:%s;base64,%s'%(m,base64.b64encode(open(p,'rb').read()).decode())
def make(inline):
    if inline: a=lambda p,m:uri(B+p,m)
    else: a=lambda p,m:p
    c=css.replace('FONT_HAND',a('f/hand.woff2','font/woff2')).replace('FONT_KAI',a('f/kai.woff2','font/woff2')).replace('FONT_SCRIPT',a('f/script.woff2','font/woff2'))
    data='const ART=%s,MUSIC=%s;\n'%(json.dumps([a('art/%02d.webp'%i,'image/webp') for i in range(1,11)]),json.dumps(a('music.m4a','audio/mp4')))
    return html.replace('/*CSS*/',c).replace('/*JS*/',data+story+rd(S+'src/shaders.js')+main)
W=R+'/dist'; shutil.rmtree(W,ignore_errors=True); os.makedirs(W+'/art'); os.makedirs(W+'/f')
for i in range(1,11): shutil.copy(B+'art/%02d.webp'%i,W+'/art')
for f in os.listdir(B+'f'): shutil.copy(B+'f/'+f,W+'/f')
shutil.copy(B+'music.m4a',W); open(W+'/index.html','w',encoding='utf8').write(make(False)); open(R+'/圣诞快乐.html','w',encoding='utf8').write(make(True))
print('single %.1f MB'%(os.path.getsize(R+'/圣诞快乐.html')/1e6),'web',subprocess.check_output(['du','-sh',W]).decode().split()[0],{f:os.path.getsize(B+'f/'+f)//1024 for f in os.listdir(B+'f')})
