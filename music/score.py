# 配乐：平安夜、铃儿响叮当、祝你圣诞快乐、普世欢腾（都是公有领域的老歌，自己编配）
import json,random
random.seed(24)
ch={'D':(38,[62,66,69]),'G':(43,[62,67,71]),'A':(45,[61,64,69]),'E':(40,[64,68,71]),'Em':(40,[64,67,71]),'Bm':(35,[62,66,71]),'D/F#':(42,[62,66,69])}
T={k:[] for k in('pn','vl','vc','box','ld','chr','harp','bells','jing')}
def add(l,t,d,n,v): T[l].append([max(0,t+random.uniform(-.006,.006)),d,n,int(max(1,min(122,v+random.randint(-4,4))))])
def deg(s):  # 简谱：1-7，' 高八度，, 低八度
    n={'1':74,'2':76,'3':78,'4':79,'5':81,'6':83,'7':85,'0':0}[s[0]]
    return n and n+12*s.count("'")-12*s.count(',')
def tune(s): return [[(deg(x.split(':')[0]),float(x.split(':')[1])) for x in b.split()] for b in s.split('|')]
def section(t0,bpm,beats,chords,mel,kind):
    B=60/bpm
    for i,(c,m) in enumerate(zip(chords,mel)):
        t=t0+i*beats*B; bass,tri=ch[c]; k=i/max(1,len(chords)-1)
        full=kind=='full'; v={'open':34+22*k,'full':68,'soft':46,'mid':58}[kind]; L=beats*B
        if kind!='open' or i>=4:
            add('pn',t,L,bass,v+4)
            if full: add('pn',t,L,bass+12 if bass<43 else bass-12,v-6)
        if beats==3: seq=[(1,tri[0]),(1.5,tri[1]),(2,tri[2]),(2.5,tri[1])] if kind!='mid' else [(1,tri[1]),(1,tri[2]),(2,tri[1]),(2,tri[2])]
        else: seq=[(b+.5,x) for b in range(4) for x in tri[1:]]+[(b,tri[0]) for b in range(1,4)] if full else [(j*.5,tri[[0,1,2,1][j%4]]) for j in range(1,8)]
        if kind!='open' or i>=4:
            for b,n in seq: add('pn',t+b*B,B*(.45 if full else 1.4),n-(12 if n>66 and not full else 0),v-15)
        if kind!='open' or i>=6:
            sv={'open':22+28*k,'full':70,'soft':44,'mid':56}[kind]
            for n in tri: add('vl',t,L+.1,n,sv-8)
            add('vc',t,L+.05,bass if bass>=36 else bass+12,sv)
            if full or (kind=='open' and i>=8) or kind=='soft': 
                for n in tri: add('chr',t,L+.05,n,56 if full else 34)
        p=t
        for n,d in m:
            if n:
                if kind=='open': add('box',p,d*B+.5,n,84)
                elif kind=='soft': add('box',p,d*B+.4,n,72); add('pn',p,d*B+.2,n-12,50); add('vl',p,d*B+.05,n,30)
                elif full: add('pn',p,d*B+.1,n,86); add('pn',p,d*B,n-12,60); add('ld',p,d*B+.05,n,68); add('box',p,d*B,n,66)
                else: add('pn',p,d*B+.1,n,76); add('box',p,d*B,n,64); add('ld',p,d*B+.05,n-12,50)
            p+=d*B
        if full or kind=='mid':
            for j in range(int(beats*2)): add('jing',t+j*.5*B,.3,83,(76 if j%2==0 else 50)-(0 if full else 14))
    return t0+len(chords)*beats*B
SN="5,:1.5 6,:.5 5,:1|3,:3|5,:1.5 6,:.5 5,:1|3,:3|2:2 2:1|7,:3|1:2 1:1|5,:3|6,:2 6,:1|1:1.5 7,:.5 6,:1|5,:1.5 6,:.5 5,:1|3,:3"
SN2="|6,:2 6,:1|1:1.5 7,:.5 6,:1|5,:1.5 6,:.5 5,:1|3,:3|2:2 2:1|4:1.5 2:.5 7,:1|1:3|3:3|1:1 5,:1 3,:1|5,:1.5 4,:.5 2,:1|1,:3|0:3"
C1='D D D D A A D D G G D D'.split(); C2='G G D D A A D D D A D D'.split()
up=lambda m:[[(n+12 if n else 0,d) for n,d in b] for b in m]
t=section(0,90,3,C1,up(tune(SN)),'open'); assert abs(t-24)<1e-6
for i,n in enumerate([69,73,76,81,85,88,93,97,100]): add('harp',22.35+i*.18,1.2,n,60+4*i)
JB="3:1 3:1 3:2|3:1 3:1 3:2|3:1 5:1 1:1.5 2:.5|3:4|4:1 4:1 4:1.5 4:.5|4:1 3:1 3:1 3:.5 3:.5|3:1 2:1 2:1 3:1|2:2 5:2|3:1 3:1 3:2|3:1 3:1 3:2|3:1 5:1 1:1.5 2:.5|3:4|4:1 4:1 4:1.5 4:.5|4:1 3:1 3:1 3:.5 3:.5|5:1 5:1 4:1 2:1|1:4"
t=section(24,120,4,'D D D D G D E A D D D D G D A D'.split(),tune(JB),'full'); print('soft loop start',t)
for b in(0,4,8,12): 
    for n in(74,81): add('bells',24+b*2,2.5,n,86)
t=section(t,90,3,C1+C2,tune(SN+SN2),'soft')
WW="5,:3|1:1 1:.5 2:.5 1:.5 7,:.5|6,:1 6,:1 6,:1|2:1 2:.5 3:.5 2:.5 1:.5|7,:1 5,:1 5,:1|3:1 3:.5 4:.5 3:.5 2:.5|1:1 6,:1 5,:.5 5,:.5|6,:1 2:1 7,:1|1:2 5,:1"
W2="|1:1 1:1 1:1|7,:2 7,:1|1:1 7,:1 6,:1|5,:2 2:1|3:1 2:.5 2:.5 1:.5 1:.5|5:1 5,:1 5,:.5 5,:.5|6,:1 2:1 7,:1|1:3"
t=section(t,138,3,'D D G E A D/F# Bm A D D A Bm A D/F# D A D'.split(),tune(WW+W2),'mid')
JW="1':1 7:.75 6:.25 5:1.5 4:.5|3:1 2:1 1:1.5 5:.5|6:1.5 6:.5 7:1.5 7:.5|1':1.5 1':.5 1':.5 7:.5 6:.5 5:.5|5:.75 4:.25 3:.5 1':.5 1':.5 7:.5 6:.5 5:.5|5:.75 4:.25 3:.5 3:.5 3:.5 3:.5 3:.5 3:.25 4:.25|5:1.5 4:.25 3:.25 2:.5 2:.5 2:.5 2:.25 3:.25|4:1.5 3:.25 2:.25 1:.5 1':1 6:.5|5:.75 4:.25 3:.5 4:.5 3:1 2:1|1:4"
t=section(t,104,4,'D D G D D D A D A D'.split(),tune(JW),'full')
for i,n in enumerate([50,57,62,66,69,74,78,86]): add('pn',t+i*.16,4,n,46-i*2)
print('end',t)
G=dict(pn=(0,1.0,0),vl=(48,.55,-.25),vc=(42,.5,.3),box=(10,.95,.12),ld=(49,.5,.1),chr=(52,.42,-.1),harp=(46,.8,.3),bells=(14,.45,-.3),jing=(128,.5,.2))
json.dump([dict(program=p,gain=g,pan=q,ev=T[k]) for k,(p,g,q) in G.items()],open('score.json','w'))
open('len.txt','w').write(str(t))
