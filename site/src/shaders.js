const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const NOISE = `
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
`;
const GL = {};
GL.full = HEAD + `out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`;

// 天空：极光、银河、远山（湖面以下画成镜像，给倒影用）
GL.sky = HEAD + NOISE + `float pv(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,P),b=mod(i.x+1.,P);return mix(mix(h2(vec2(a,i.y)),h2(vec2(b,i.y)),f.x),mix(h2(vec2(a,i.y+1.)),h2(vec2(b,i.y+1.)),f.x),f.y);}
float pf(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*pv(p,P);p=p*2.+vec2(0,9.2);P*=2.;a*=.5;}return s;}
in vec2 uv;out vec4 o;uniform mat4 uIV;uniform vec2 uTan;uniform vec2 uShift;uniform float uT,uAur;
void main(){vec3 d=normalize((uIV*vec4((uv*2.-1.-uShift)*uTan,-1,0)).xyz);float el=abs(d.y),az=atan(d.x,-d.z),A=az/6.2831853+.5;
 vec3 c=mix(vec3(.014,.034,.078),vec3(.0016,.0046,.017),smoothstep(0.,.5,el));
 c+=vec3(.020,.044,.070)*exp(-el*9.)+vec3(.075,.060,.050)*exp(-el*60.);
 float mw=el*1.5-sin(az)*.62-.12;float cl=pf(vec2(A*19.,el*5.),19.);
 c+=(vec3(.012,.022,.052)*cl+vec3(.022,.030,.052)*cl*cl)*exp(-mw*mw*9.);
 for(int i=0;i<3;i++){float f=float(i);
  float n=11.+f*4.;float w=pf(vec2(A*n+uT*.018*(1.+f*.4),f*5.+uT*.012),n);
  float base=.13+f*.085+.20*(w-.5)+.035*sin(az*(5.+f*2.)+uT*.09+f);
  float y=el-base;float cur=smoothstep(-.012,.030,y)*exp(-max(y,0.)*(8.2-f*1.1));
  float ray=.32+.95*pow(pv(vec2(A*(n*21.)+w*7.,uT*.13+f*9.),n*21.),1.7)*(.55+.45*pv(vec2(A*n*70.,uT*.25),n*70.));
  float patchy=smoothstep(.28,.72,pv(vec2(A*n*1.0-uT*.021,f*11.3+uT*.017),n));
  vec3 lo=mix(vec3(.08,.85,.50),vec3(.06,.70,.68),f*.5),hi=mix(vec3(.05,.42,.62),vec3(.22,.26,.66),f*.5);
  c+=mix(lo,hi,smoothstep(.0,.26,y))*cur*ray*patchy*(.235-.045*f)*uAur;}

 {vec3 md=normalize(vec3(sin(-.30)*cos(.315),sin(.315),-cos(-.30)*cos(.315)));vec3 e=vec3(d.x,el,d.z);float ca=dot(e,md);float an=acos(clamp(ca,-1.,1.));float mr=.038;vec3 mu=normalize(cross(vec3(0,1,0),md)),mv2=cross(md,mu);vec2 mp=vec2(dot(e,mu),dot(e,mv2))/mr;
  float cr=vn(mp*1.7+4.)*.6+vn(mp*4.1+9.)*.3;float dk=smoothstep(mr,mr*.965,an);c=mix(c,vec3(.62,.52,.33)*(.42+.75*smoothstep(.25,.62,cr)),dk);c+=vec3(.30,.25,.15)*exp(-max(an-mr,0.)*22.)*.26*(1.-dk)+vec3(.030,.045,.070)*exp(-an*5.)*.55;}
 float m1=.018+.062*pf(vec2(A*20.,1.),20.)+.018*pv(vec2(A*132.,2.),132.);
 float m2=.002+.026*pf(vec2(A*33.,4.),33.);
 for(int k=0;k<2;k++){float cnt=k==0?210.:148.;float u=A*cnt,ci=mod(floor(u),cnt),fx=abs(fract(u)-.5)*2.;float hh=h2(vec2(ci,3.+float(k)));float pk=(.012+.026*hh*hh)*(k==0?1.:1.25)*step(.12,hh);float sw=1.-fx;float jag=.86+.14*abs(fract(sw*5.)*2.-1.);m2=max(m2,.004+.010*pv(vec2(A*33.,8.),33.)+pk*sw*jag);}
 c=mix(c,vec3(.009,.015,.038)+vec3(.022,.032,.055)*smoothstep(m1-.022,m1,el),smoothstep(m1+.0022,m1-.0012,el));
 c=mix(c,vec3(.0025,.0075,.014),smoothstep(m2+.0014,m2-.0008,el));
 {float u=A*760.;float ci=mod(floor(u),760.);float grp=smoothstep(.50,.72,pv(vec2(A*26.,31.),26.));float hv=h2(vec2(ci,17.));if(hv<.34*grp){float y0=.0030+.0120*pow(h2(vec2(ci,5.)),1.6);vec2 q=vec2((fract(u)-.5)*3.2,(el-y0)/.0017);float bx=smoothstep(1.,.55,max(abs(q.x),abs(q.y)));float fl=.85+.15*sin(uT*1.7+ci);c+=vec3(1.,.50,.16)*(bx*(.45+.75*h2(vec2(ci,9.)))+.07*exp(-dot(q,q)*.20))*fl;}}
 o=vec4(c,1);}`;

GL.bg = HEAD + NOISE + `in vec2 uv;out vec4 o;uniform sampler2D uSky,uRef;uniform mat4 uIV;uniform vec2 uTan,uShift,uRes;uniform vec3 uCam;uniform float uT,uLit;uniform vec4 uRing[5];
void main(){vec3 d=normalize((uIV*vec4((uv*2.-1.-uShift)*uTan,-1,0)).xyz);
 if(d.y>0.){vec3 c=texture(uSky,uv).rgb;float az=atan(d.x,-d.z);
  for(int k=0;k<2;k++){float s=k==0?74.:150.;vec2 g=vec2(az*s,d.y*s);vec2 i=floor(g);float r=h2(i+float(k)*31.);
   if(r>.925){vec2 p=fract(g)-.5-(vec2(h2(i+3.),h2(i+5.))-.5)*.7;float q=dot(p,p)*(k==0?160.:70.);
    float tw=.55+.45*sin(uT*(1.+4.*h2(i+9.))+r*400.);
    c+=mix(vec3(.75,.85,1.),vec3(1.,.82,.72),h2(i+7.))*exp(-q)*tw*(r-.92)*(k==0?17.:7.)*smoothstep(.045,.16,d.y);}}
  o=vec4(c,1);return;}
 float t=-uCam.y/min(d.y,-1e-4);vec3 P=uCam+d*t;float fd=1./(1.+t*.045);
 vec2 q=P.xz*1.7;float e=.08;float n0=vn(q+uT*.22)+.5*vn(q*2.3-uT*.31);
 vec2 n=vec2(vn(q+vec2(e,0)+uT*.22)+.5*vn((q+vec2(e,0))*2.3-uT*.31)-n0,vn(q+vec2(0,e)+uT*.22)+.5*vn((q+vec2(0,e))*2.3-uT*.31)-n0)/e*.055;
 vec3 glow=vec3(0);
 for(int i=0;i<5;i++){float a=uRing[i].z;if(a<0.||a>7.)continue;vec2 v=P.xz-uRing[i].xy;float D=length(v),s=uRing[i].w;
  float R=a*(s>1.5?6.2:2.2);float x=D-R;float w=exp(-x*x*(s>1.5?1.3:9.))*exp(-a*(s>1.5?.55:1.3))*smoothstep(0.,.2,a);
  n+=normalize(v+1e-4)*cos(x*(s>1.5?5.:13.))*w*.35*s;
  float ln=exp(-abs(x)*(s>1.5?7.:16.))+.45*exp(-abs(x+1.1)*9.)*step(1.5,s);
  glow+=mix(vec3(.35,.75,1.),vec3(1.,.62,.55),.5+.5*sin(a*1.3+D*.2))*ln*exp(-a*(s>1.5?.62:1.6))*s*.55;}
 float fr=.36+.64*pow(1.-clamp(-d.y,0.,1.),5.);
 vec2 off=vec2(n.x*.055,n.y*.13)*(.35+.65*fd);
 vec3 sk=texture(uSky,clamp(uv+off*.6,.002,.998)).rgb;vec3 rf=vec3(0);
 for(int i=0;i<6;i++){float f=float(i)-2.5;rf+=texture(uRef,uv+off*(1.+f*.13)+vec2(0,f*.0058)).rgb;}rf/=6.;
 float ds=length(P.xz);
 vec3 c=sk*fr*.80+vec3(.004,.010,.026)+rf*(.50+.4*fr);
 c+=vec3(.34,.17,.09)*exp(-ds*.52)*uLit*.5*(.7+.6*n0);
 c+=glow;o=vec4(c,1);}`;

// 主粒子：在两个形状之间变形
GL.partV = HEAD + NOISE + `uniform sampler2D uPA,uCA,uPB,uCB;uniform mat4 uV,uP;uniform vec2 uShift;uniform float uMix,uT,uPx,uSwirl,uFit,uLit,uArc,uBeat,uDist,uSpread,uWave,uGain;uniform vec4 uXA,uXB;uniform int uTW;out vec4 vC;
vec3 place(vec4 s,float ph,vec4 X){float k=floor(s.w);vec3 p=s.xyz;
 if(k>4.5){float co=cos(X.x),si=sin(X.x);p.xy=mat2(co,si,-si,co)*p.xy;p*=uFit*(1.+uBeat*.085);p.xy+=X.yz;p.y+=5.3;}
 else if(k>3.5){float r=length(p.xz);float a=uT*.55/(1.+r*.32);float c=cos(a),n=sin(a);p.xz=mat2(c,n,-n,c)*p.xz;p.y+=.10*sin(uT*.8+ph*40.);}
 else if(k<.5)p.xz+=vec2(sin(uT*.7+p.y*1.7+ph*6.),cos(uT*.6+p.y*1.3))*.012*length(p.xz);
 return p;}
void main(){int id=gl_VertexID;ivec2 ij=ivec2(id%uTW,id/uTW);
 vec4 a=texelFetch(uPA,ij,0),b=texelFetch(uPB,ij,0),ca=texelFetch(uCA,ij,0),cb=texelFetch(uCB,ij,0);
 float r=h1(float(id)+.5),r2=h1(float(id)*1.7+3.1),r3=h1(float(id)*.37+11.);
 bool tree=floor(b.w)<4.5&&uSwirl>.1;
 float dl=tree?clamp(b.y/10.,0.,1.)*.56+r*.12:r*.45,du=tree?.32:.55;
 float k=clamp((uMix-dl)/du,0.,1.);k=k*k*(3.-2.*k);
 vec3 A=place(a,r,uXA),B=place(b,r,uXB),p=mix(A,B,k);float s=sin(3.14159*k);
 float an=(1.-k)*uSwirl;float co=cos(an),si=sin(an);p.xz=mat2(co,si,-si,co)*p.xz*(1.+s*uSpread*.55*(.4+r2));
 p+=vec3(sin(r*60.+uT),cos(r2*50.+uT*.8)*.8,sin(r3*70.))*s*uSpread*(.35+1.3*r3*r3);
 vec4 S=k<.5?a:b;float kd=floor(S.w),f=fract(S.w);vec4 c=mix(ca,cb,k);
 vec4 mv=uV*vec4(p,1);float z=-mv.z;
 float tw=.72+.28*sin(uT*(1.+3.*r)+r2*40.),I=tw,occ=0.;
 if(kd<4.5){float dp=(z-uDist)/3.6;float sh=mix(1.45,.26,smoothstep(-1.,1.,dp));
  I*=mix(1.,sh,k)*uLit;
  if(kd<.5){occ=(c.a>.2?.90:.55)*k;float w=fract(f-uT*.05);I*=1.;float wv=abs(p.y-uWave);I*=1.+5.*exp(-wv*wv*2.2);}
  else if(kd<2.5){float q=fract(f*3.-uT*.16*(kd<1.5?1.:.86));I*=.62+2.4*pow(q,9.)+.6*pow(fract(f*7.+uT*.11),16.);}
  else if(kd<3.5){I*=.30+1.25*pow(.5+.5*sin(uT*(.8+2.4*r)+r2*50.),3.);}
  else I*=.55;}
 else if(kd>5.5){float x=uArc-f;I*=.10+step(0.,x)*(.55+4.5*exp(-x*13.));}
 I*=mix(floor(a.w)>4.5?uGain:1.,floor(b.w)>4.5?uGain:1.,k)*(1.+s*.5);
 gl_Position=uP*mv;gl_Position.xy+=uShift*gl_Position.w;
 float ps=c.a*uPx/z*(1.+s*.5);float al=1.;if(ps<1.7){al=ps*ps/2.89;ps=1.7;}
 gl_PointSize=min(ps,64.);vC=vec4(c.rgb*I*al,occ*al);}`;
GL.partF = HEAD + `in vec4 vC;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float a=(exp(-r*3.8)-.0224)*1.02;o=vec4(vC.rgb*a,vC.a*a);}`;

// 小火花、流星、指尖星尘
GL.sparkV = HEAD + `layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform mat4 uV,uP;uniform vec2 uShift;uniform float uPx;out vec4 vC;void main(){vec4 m=uV*vec4(aP.xyz,1);gl_Position=uP*m;gl_Position.xy+=uShift*gl_Position.w;gl_PointSize=clamp(aP.w*uPx/-m.z,1.,80.);vC=vec4(aC.rgb*aC.a,0);}`;

// 雪
GL.snowV = HEAD + NOISE + `uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uCam;uniform float uT,uPx,uSnow;out vec4 vC;out float vS;out float vR;
void main(){float i=float(gl_VertexID);float a=h1(i+.3),b=h1(i*1.3+5.),c=h1(i*.7+9.),d=h1(i*2.1+2.);
 vec3 p=vec3(a*34.-17.,mod(b*17.-uT*(.45+.55*c),17.),c*34.-17.);p.x+=sin(uT*.5+a*40.)*.6;p.z+=cos(uT*.4+b*40.)*.6;
 vec4 m=uV*vec4(p,1);float z=-m.z;gl_Position=uP*m;gl_Position.xy+=uShift*gl_Position.w;
 float s=(.035+.10*d*d*d)*uPx/z;float al=min(1.,s*s/4.);gl_PointSize=clamp(s,2.,46.);vS=s;vR=uT*(.3+a)*(b>.5?1.:-1.)+a*6.;
 vC=vec4(mix(vec3(.75,.88,1.),vec3(1.,.86,.86),b),1)*al*uSnow*smoothstep(1.,5.,z)*(s>12.?.42:.62);}`;
GL.snowF = HEAD + `in vec4 vC;in float vS;in float vR;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d);if(r>1.)discard;float a;
 if(vS>11.){float an=atan(d.y,d.x)+vR;float k=1.0472;an=abs(mod(an,k)-k*.5);vec2 q=r*vec2(cos(an),sin(an));float w=1.6/vS+.012;
  a=smoothstep(w+.05,w*.4,q.y)*step(q.x,.92);for(int i=1;i<4;i++){float x=.24*float(i);vec2 e=q-vec2(x,0);float l=dot(e,vec2(.5,.866));vec2 pr=e-vec2(.5,.866)*clamp(l,0.,.30-.05*float(i));a=max(a,smoothstep(w+.05,w*.4,length(pr)));}a*=.9;}
 else a=exp(-r*r*3.5);o=vec4(vC.rgb*a,0);}`;

// 彩球
GL.ballV = HEAD + `layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;layout(location=2)in vec4 aC;uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uR,uU;out vec2 q;flat out vec4 I;flat out vec4 C;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*1.75;vec3 p=aP.xyz+(uR*q.x+uU*q.y)*aP.w;I=aI;C=aC;gl_Position=uP*uV*vec4(p,1);gl_Position.xy+=uShift*gl_Position.w;}`;
GL.ballF = HEAD + NOISE + `in vec2 q;flat in vec4 I;flat in vec4 C;out vec4 o;uniform sampler2D uAt;uniform vec3 uR,uU,uF;uniform float uT,uLit;
void main(){float r=length(q),aa=fwidth(r)*1.2;float sh=C.a;vec3 gold=vec3(1.,.72,.42);
 vec3 c=vec3(0);float al=0.;
 float cap=step(abs(q.x),.17)*step(.93,q.y)*step(q.y,1.19);float lp=length(q-vec2(0,1.27));cap=max(cap,smoothstep(.13,.11,lp)*smoothstep(.06,.08,lp));
 if(cap>0.){float m=.35+.8*pow(max(0.,1.-abs(q.x+.05)*6.),2.);c=gold*m*sh*.8;al=1.;}
 float body=smoothstep(1.,1.-aa,r);
 if(body>0.){float rr=min(r,.9995);vec3 n=vec3(q,sqrt(1.-rr*rr));vec3 N=uR*n.x+uU*n.y+uF*n.z;vec3 R=reflect(-uF,N);
  float fr=pow(1.-n.z,2.6);
  vec3 env=mix(vec3(.04,.10,.22),vec3(.08,.48,.44),smoothstep(-.1,.5,R.y))+vec3(.75,.24,.42)*pow(max(0.,sin(R.x*2.6+R.y*3.+1.)),4.)*smoothstep(0.,.7,R.y)+vec3(.8,.42,.2)*smoothstep(-.1,-.8,R.y)*.35;
  float key=pow(max(0.,dot(n,normalize(vec3(-.52,.62,.60)))),90.)*2.6+pow(max(0.,dot(n,normalize(vec3(-.45,.55,.7)))),9.)*.16;
  float k2=pow(max(0.,dot(n,normalize(vec3(.60,-.55,.45)))),22.)*.32;vec3 b;
  if(I.x>=0.){float tl=I.x;vec2 g=vec2(mod(tl,5.),floor(tl/5.));vec2 u=q*(.80+.17*rr*rr);u=clamp(u,-.985,.985)*.5+.5;u.y=1.-u.y;
   vec3 px=texture(uAt,(g+u)/vec2(5.,4.)).rgb;px=pow(px,vec3(2.35));
   float in_=1.-.72*smoothstep(.62,1.,rr);b=px*in_*(I.y>.5?.50:.60+.30*I.z)*mix(.35,1.,uLit);
   b+=env*fr*.75;b+=gold*smoothstep(.90,.955,rr)*smoothstep(1.,.97,rr)*(.5+.55*I.z)*1.1;}
  else{float df=.24+.76*max(0.,dot(n,normalize(vec3(-.4,.6,.7))));b=C.rgb*df*.55+env*(.18+.9*fr)*mix(vec3(1),C.rgb*1.6,.6);}
  b+=vec3(1.,.95,.88)*(key+k2);b*=sh;c=mix(c,b,body);al=max(al,body);}
 float hl=I.z*exp(-max(r-1.,0.)*4.6)*smoothstep(1.75,1.1,r)*(1.-body)*(1.-cap);
 c+=C.rgb*hl*.55*sh;o=vec4(c,al);}`;

// 树顶的星、光晕
GL.starV = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uC;uniform vec2 uA;uniform float uS;out vec3 n;out vec3 l;void main(){vec3 p=aP*uS,q=aN;p.xz=vec2(p.x*uA.x+p.z*uA.y,-p.x*uA.y+p.z*uA.x);q.xz=vec2(q.x*uA.x+q.z*uA.y,-q.x*uA.y+q.z*uA.x);n=q;l=aP;gl_Position=uP*uV*vec4(p+uC,1);gl_Position.xy+=uShift*gl_Position.w;}`;
GL.starF = HEAD + `in vec3 n;in vec3 l;out vec4 o;uniform vec3 uF;uniform float uOn;void main(){vec3 N=normalize(n);float d=max(0.,dot(N,normalize(uF+vec3(-.5,.7,0.))));float s=pow(max(0.,dot(N,normalize(uF*1.4+vec3(-.3,.5,0)))),14.);vec3 c=mix(vec3(.34,.13,.06),vec3(1.,.66,.30),d)*(.35+1.1*uOn)+vec3(1.,.9,.7)*s*(.4+1.6*uOn);o=vec4(c,1);}`;
GL.glowV = HEAD + `uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uC,uR,uU;uniform float uS;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=uP*uV*vec4(uC+(uR*q.x+uU*q.y)*uS,1);gl_Position.xy+=uShift*gl_Position.w;}`;
GL.glowF = HEAD + `in vec2 q;out vec4 o;uniform vec3 uCol;uniform float uT,uRay;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x);float f=smoothstep(1.,.0,r);
 float g=.030/(r*r+.012)*f*f+.35*pow(f,4.);float x=exp(-abs(q.y)*70.)*exp(-abs(q.x)*3.4)+exp(-abs(q.x)*70.)*exp(-abs(q.y)*3.4);vec2 e=vec2(q.x+q.y,q.x-q.y)*.7071;x+=.5*(exp(-abs(e.y)*90.)*exp(-abs(e.x)*6.)+exp(-abs(e.x)*90.)*exp(-abs(e.y)*6.));
 float ry=pow(.5+.5*sin(a*9.+uT*.35),6.)*.30*pow(f,3.)+pow(.5+.5*sin(a*14.-uT*.25+1.),8.)*.22*pow(f,3.);
 o=vec4(uCol*(g+(x*1.4+ry)*uRay*f),0);}`;

// 绕树飞舞的画
GL.cardV = HEAD + `layout(location=0)in vec4 aP;layout(location=1)in vec4 aI;uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uR,uU;out vec2 q;flat out vec4 I;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 c=(q*2.-1.)*vec2(.80,1.04)*aP.w;float s=sin(aI.y),k=cos(aI.y);c=mat2(k,s,-s,k)*c;c.x*=aI.w;vec3 p=aP.xyz+uR*c.x+uU*c.y;I=aI;gl_Position=uP*uV*vec4(p,1);gl_Position.xy+=uShift*gl_Position.w;}`;
GL.cardF = HEAD + `in vec2 q;flat in vec4 I;out vec4 o;uniform sampler2D uAt;void main(){vec2 p=(q*2.-1.)*vec2(.80,1.04);vec2 b=abs(p)-vec2(.78,1.02);float e=max(b.x,b.y);float a=smoothstep(.018,-.002,e);
 vec3 c=vec3(.44,.40,.34);vec2 u=p/vec2(.72,.96)*.5+.5;if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))){u.y=1.-u.y;vec2 g=vec2(mod(I.x,5.),floor(I.x/5.));c=texture(uAt,(g+clamp(u,.004,.996))/vec2(5.,3.)).rgb;c=pow(c,vec3(2.3))*.46;}
 o=vec4(c*I.z*a,a*step(.02,I.z)*min(1.,I.z*1.6));}`;

// 烟花
GL.fwV = HEAD + NOISE + `layout(location=0)in vec4 aD;uniform mat4 uV,uP;uniform vec2 uShift;uniform vec3 uO,uC1,uC2,uR,uU,uF;uniform float uA,uPx,uS,uFlat;out vec4 vC;
void main(){float g=float(gl_InstanceID);float r=aD.w;vec3 p;float I;vec3 c;
 if(uA<0.){float t=uA-g*.018-r*.16;p=uO+vec3(sin(t*30.+r*6.)*.03,t*7.5,cos(t*27.)*.03);I=(r<.10?1.:0.)*.8*smoothstep(-1.15,-.8,uA)*(1.-g*.15);c=vec3(1.,.7,.4);}
 else{float t=max(0.,uA-g*.034);vec3 d=uFlat>.5?uR*aD.x+uU*aD.y+uF*aD.z:aD.xyz;float e=1.-exp(-t*(uFlat>.5?3.2:2.5));p=uO+d*uS*e*(uFlat>.5?1.:.82+.18*r)+vec3(0,-.34*t*t*(uFlat>.5?.5:1.),0);
  float L=uFlat>.5?3.4:2.7;float f=clamp(1.-t/(L*(.65+.35*r)),0.,1.);I=f*f*(1.-g*.17)*(1.+3.*exp(-t*6.));I*=mix(1.,.35+1.3*step(.5,fract(r*50.+t*7.)),smoothstep(.9,1.8,t));c=mix(uC1,uC2,smoothstep(.2,1.5,t+r*.5));}
 vec4 m=uV*vec4(p,1);gl_Position=uP*m;gl_Position.xy+=uShift*gl_Position.w;gl_PointSize=clamp(.105*(1.-g*.1)*uPx/-m.z,1.6,20.);vC=vec4(c*I,0);}`;

// 彩球炸开，粒子拼成画
GL.swarmV = HEAD + NOISE + `uniform sampler2D uAt;uniform ivec2 uG;uniform float uK,uTile,uPx,uAl,uT;uniform mat4 uP;uniform vec4 uRect;uniform vec3 uO;out vec4 vC;
void main(){int id=gl_VertexID;ivec2 g=ivec2(id%uG.x,id/uG.x);vec2 u=(vec2(g)+.5)/vec2(uG);float i=float(id);float r=h1(i+.2),r2=h1(i*1.9+4.),r3=h1(i*.6+8.);
 vec3 B=vec3(mix(uRect.x,uRect.z,u.x),mix(uRect.y,uRect.w,u.y),-6.);
 float dl=.38*(.55*length(u-.5)*1.4+.45*r);float k=clamp((uK-dl)/.62,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);
 vec3 rd=normalize(vec3(r-.5,r2-.5,r3-.5)+1e-4);vec3 A=uO+rd*.10*(-uO.z)*.06;vec3 p=mix(A,B,k);float s=sin(3.14159*pow(k,.7));
 float a=(1.-k)*5.+r*1.6;p+=vec3(cos(a),sin(a),.35*sin(a*2.))*s*(.35+1.25*r2)*.62+rd*s*.38;p.z=min(p.z,-1.4);
 vec2 t=vec2(mod(uTile,5.),floor(uTile/5.));vec3 c=textureLod(uAt,(t+u)/vec2(5.,3.),0.).rgb;
 float w=1.-smoothstep(.6,1.,k);c=mix(c,mix(c*c*1.15,r<.5?vec3(1.,.70,.36):vec3(1.,.44,.54),step(.72,r2)),w);
 gl_Position=uP*vec4(p,1);float sz=(uRect.z-uRect.x)/float(uG.x)*1.75;gl_PointSize=max(1.5,sz*uPx/-p.z*mix(.30+r3*r3*.8,1.,smoothstep(.55,1.,k)));
 vC=vec4(c,uAl*smoothstep(0.,.06,uK)*mix(.9,1.,k));}`;
GL.swarmF = HEAD + `in vec4 vC;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float a=vC.a*smoothstep(1.,.45,r);o=vec4(vC.rgb*a,a);}`;

GL.down = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPxl;uniform float uTh;void main(){vec3 c=texture(uA,uv).rgb*4.;c+=texture(uA,uv+uPxl).rgb+texture(uA,uv-uPxl).rgb+texture(uA,uv+uPxl*vec2(1,-1)).rgb+texture(uA,uv+uPxl*vec2(-1,1)).rgb;c/=8.;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh*.4,uTh*1.8,l);c=min(c,vec3(14.));}o=vec4(c,1);}`;
GL.up = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPxl;uniform float uK;void main(){vec3 c=texture(uA,uv+uPxl*vec2(2,0)).rgb+texture(uA,uv-uPxl*vec2(2,0)).rgb+texture(uA,uv+uPxl*vec2(0,2)).rgb+texture(uA,uv-uPxl*vec2(0,2)).rgb;c+=2.*(texture(uA,uv+uPxl).rgb+texture(uA,uv-uPxl).rgb+texture(uA,uv+uPxl*vec2(1,-1)).rgb+texture(uA,uv+uPxl*vec2(-1,1)).rgb);o=vec4(c/12.*uK,1);}`;
GL.post = HEAD + NOISE + `in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform float uDim,uFlash,uT,uCA,uAsp;void main(){vec2 d=uv-.5;vec2 k=d*dot(d,d)*uCA;
 vec3 c=vec3(texture(uA,uv+k).r,texture(uA,uv).g,texture(uA,uv-k).b);vec3 b=vec3(texture(uB,uv+k*1.6).r,texture(uB,uv).g,texture(uB,uv-k*1.6).b);
 c+=b*.85;c=c*uDim+vec3(1.,.80,.62)*uFlash;c*=1.22;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.05));
 float v=dot(d*vec2(min(1.,uAsp),min(1.,1./uAsp)),d*vec2(min(1.,uAsp),min(1.,1./uAsp)));c*=1.-v*.95;c+=(h2(uv*917.+fract(uT))-.5)*.018;o=vec4(c,1);}`;
