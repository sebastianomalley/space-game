// The five Near Earth skies (World 1): ChatGPT's shader, kept as delivered
// (with its Nightfall update and the new paintings' centers) except for two things: it draws only the moving top of the picture (fading
// into the painting below), and `detail` lowers the curtain and storm sample
// counts on slower phones.
//   scene 1 Nightfall, 2 First Light, 3 Polar Veil, 4 Stormfront, 5 Eye of the Storm.
export const TOP = 0.62;   // How much of the picture's height moves.
export const NEAR_EARTH = `#version 300 es
precision highp float;
uniform float t;
uniform int scene;
uniform vec2 resolution;
uniform sampler2D art;
uniform float top, detail;
out vec4 color;
float sq(float a){return a*a;}
float bell(float a){return exp(-a*a);}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 a=vec3(1,0,0),b=a.zxy,c=a.yzx;
 return mix(mix(mix(hash(i),hash(i+a),f.x),mix(hash(i+b),hash(i+b+a),f.x),f.y),mix(mix(hash(i+c),hash(i+a+c),f.x),mix(hash(i+b+c),hash(i+b+a+c),f.x),f.y),f.z);
}
float fb(vec3 p){float r=0.,w=.56;for(int i=0;i<4;i++){r+=n(p)*w;p=p.yzx*2.06+2.1;w*=.49;}return r;}
float curtain(vec2 p,float h,float z){
 float a=p.x*9.+z*.23+t*.68;
 float foot=h+.012*sin(a)+.008*cos(2.43*a-t*.27);
 float v=foot-p.y;
 float beam=fb(vec3(42.*p.x+2.*sin(a)-v*5.,z,t*.46));
 return (exp(-max(0.,v)*16.)*smoothstep(-.009,.012,v)+.33*bell(v*78.))*beam*beam;
}
float pulse(float dt){return .24*bell(dt*4.)+.65*bell(dt*14.)+.44*bell((dt-.21)*10.);}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/resolution.x,(1.-gl_FragCoord.y/resolution.y)*top);
 vec2 p=uv*vec2(1.,1.8);
 vec3 a=texture(art,uv).rgb, col=a;
 float x=p.x,y=p.y;
 if(y<1.08){
 float warm=smoothstep(.05,.28,a.r-a.b);
 if(scene==1){
   float mint=smoothstep(.015,.16,a.g-max(a.r,.74*a.b));
   float wave=sin(13.*x-1.05*t+5.*y);
   float fold=sin(75.*x+2.3*wave+19.*y-.8*t);
   float light=.17+.26*wave+.13*fold;
   col+=mint*light*(a+vec3(.01,.16,.09));
   col+=a*warm*(.55*sin(10.*x+7.*y-t*1.27)+.25*sin(36.*y-t*2.));
   float h=.38+.10*x+.36*x*x;
   if(y>h+.018){
     float v=fb(vec3(x*10.+t*.22,y*25.,t*.11));
     col+=vec3(.34,.53,.81)*smoothstep(.47,.85,v)*min(.25,a.b)*bell((y-h-.18)*5.)*smoothstep(.018,.07,y-h)*(1.-smoothstep(.94,1.08,y));
   }
 }
 if(scene==2){
 vec2 d=p-vec2(.680,.324);float r=length(d),theta=atan(d.y,d.x);
 float sun=.58+.36*sin(t*1.12-.9)+.1*sin(2.4*t);
 float rays=pow(abs(sin(theta*9.+.075*t)),12.)*.45+pow(abs(sin(theta*6.-.14*t)),36.);
 col+=vec3(1.,.58,.15)*sun*(.46*bell(r*8.)+.28*bell(r*4.6)*rays);
 if(y>.20){float g=fb(vec3((x+.34*y)*13.+t*.32,(y-x*.43)*25.,t*.09));
 col+=warm*vec3(1.,.68,.31)*(.48*g-.23+.13*sun);
 col+=vec3(.62,.65,.82)*min(.19,a.b)*smoothstep(.47,.79,g)*bell((y-.52)*4.);}
 }
 if(scene==3){
 float h=.73-.526*x+.156*x*x;
 float green=smoothstep(.04,.26,a.g-a.r);
 col*=1.+green*(.38*sin(t*1.5+12.*x-3.*y)+.24*sin(33.*x-t*2.)-.16);
 if(y<h){float s=0.;
 int K=detail>.5?10:6;float u=10./float(K);
 for(int k=0;k<10;k++){
 if(k>=K)break;
 float z=float(k)*u*.1;
 float bend=.13*sin(4.*x+z*2.+t*.56)+.054*sin(x*7.-t*.45+z*4.);
 s+=u*curtain(p,h-.174+bend-.058*z,z*3.);
 }
 col+=vec3(.02,.14,.108)*s*smoothstep(.0,.09,h-y);
 }else col+=vec3(.0,.12,.09)*bell((y-h-.074)*13.)*bell((x-.46-.17*sin(t*.89))*7.);
 }
 if(scene>=4){
 float purple=smoothstep(.02,.18,min(a.r-a.g,a.b-a.g));
 float L=0.;
 for(int k=0;k<4;k++){
 float u=float(k);vec2 ctr=scene==4?vec2(.23+.2*u,.31+.05*cos(u*2.+.6)):vec2(.23+.17*u,.34+.135*u);
 float dt=mod(t+u*1.74,5.7)-.92;
 L+=pulse(dt)*exp(-dot(p-ctr,p-ctr)*28.);
 }
 col+=purple*(a*vec3(.65,.53,.67)+vec3(.22,.11,.22))*(2.25*L+.19*sin(4.*t+17.*x)-.32);
 if(scene==4&&y>.135&&y<.74){
 float f=fb(vec3(x*15.+t*.46,y*25.,t*.24));
 col+=vec3(.59,.35,.87)*(.18+L)*smoothstep(.35,.85,f)*bell((y-.327)*6.)*(1.-warm);
 }
 if(scene==5){
 vec2 d=p-vec2(.732,.344); d.y=(d.y-.185*d.x)*1.75;
 float r=length(d),ang=atan(d.y,d.x);
 float mask=smoothstep(.031,.07,r)*(1.-smoothstep(.27,.6,r))*smoothstep(.01,.11,a.b-a.r);
 if(mask>.001){
 float v=0.;
 int J=detail>.5?4:2;float u=4./float(J);
 for(int j=0;j<4;j++){
 if(j>=J)break;
 float z=float(j)*u*.16,phase=ang+log(r+.028)*1.73-t*(.61-.41*r)+z*.45;
 vec3 q=vec3(cos(phase)*4.,sin(phase)*4.,r*13.+z+t*.35);
 float f=fb(q);v+=.25*u*smoothstep(.24,.77,f+.045*sin(phase*6.));
 }
 col=mix(col,col*(.72+.51*v)+vec3(.29,.78,1.)*(v-.42)*.32,mask);
 }
 }}
 }
 float f=1.-smoothstep(top*.955,top*.995,uv.y);
 color=vec4(clamp(col,0.,1.)*f,f);
}`;
