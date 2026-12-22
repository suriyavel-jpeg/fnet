// Shared conventions for small textbook drawings. Coordinates are in diagram units.
import {C,deg} from './kit.js';
const {sin,cos,PI,sqrt,atan}=Math;
const dashed={c:C.dim,dash:[5,5]}, red={c:C.red,w:1.8};
const ctl=(k,label,min,max,step,v,unit='')=>({k,label,min,max,step,v,unit});
const figure=(title,controls,draw,note,T)=>({title,controls,draw,note,w:560,h:300,T});
const pts=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const dec=x=>x.toFixed(2);
const ratio=ctl('r','Mass ratio $m_2/m_1$',.25,4,.25,1.5);
const restitution=ctl('e','Restitution $e$',0,1,.05,.85);
function collision(cm){
  return figure(cm?'The same impact seen from the centre of mass':'A collision on a level track',[ratio,restitution],(g,{r,e},s,t)=>{
    // Incoming speed 90 px/s, impact at 1.8 s. Both diagrams use the same boost.
    const u=t-1.8,v=90/(1+r),boost=cm?v*u:0;
    const x=241+u*(u<0?90:v*(1-e*r))-boost,y=289+u*(u<0?0:v*(1+e))-boost;
    const center=(x+r*y)/(1+r);
    g.ground(24,536,192);g.block(x,169,48,46,'m_1',{c:C.ink});g.block(y,169,48,46,'m_2',{c:C.ink});
    g.line(center,82,center,145,dashed);g.dot(center,82,4,C.red);g.tex('x_{cm}',center,60,red);
    for(const [a,b] of [[x,(u<0?90:v*(1-e*r))-(cm?v:0)],[y,(u<0?0:v*(1+e))-(cm?v:0)]]){
      if(Math.abs(b)>3)g.arrow(a,125,a+b*.48,125,red);
    }
  },({r,e})=>cm?`Before impact the momenta cancel. Afterwards the relative speed is $${dec(e)}u$, and the centre stays put.`:
    `For incoming speed $u$, $v_1'=${dec((1-e*r)/(1+r))}u$ and $v_2'=${dec((1+e)/(1+r))}u$. The red dot tracks the centre of mass.`,()=>3.25);
}
export const mom=[collision(false),figure('An impulse is the area under a force curve',[ctl('h','Peak force',1,8,.5,6,'N'),ctl('d','Duration',1,4,.25,3,'s')],(g,{h,d},s,t)=>{
  g.axes(70,244,432,204,{x:'t',y:'F'});const curve=u=>[70+100*d*u,244-23*h*sin(PI*u)];
  g.path([[70,244],...pts(70,u=>curve(u*t/d)),[70+100*t,244]],{close:true,fill:'#461b1c',c:'transparent'});
  g.path(pts(70,curve));g.dot(...curve(t/d),4,C.red);g.tex('J',70+50*d,244-12*h,{size:h<1.5?11:14});
},({h,d})=>`For a half-sine pulse, $J=\\dfrac{2F_{\\max}T}{\\pi}=${dec(2*h*d/PI)}\\,\\mathrm{N\\,s}$.`,p=>p.d)];
export const cm=[collision(true),figure('Recoil from a compressed spring',[ratio],(g,{r},s,t)=>{
  const u=Math.min(t,1),dist=100+120*(1-cos(PI*u/2))+60*PI*Math.max(0,t-1);
  const x=280-r*dist/(1+r),y=280+dist/(1+r);
  g.ground(12,548,190);g.line(280,65,280,205,dashed);g.tex('x_{cm}',280,47,red);
  g.block(x,169,42,42,'m_1');g.block(y,169,42,42,'m_2');
  if(t<=1)g.spring(x+21,169,y-21,169,{c:C.red});
  g.dot(280,206,4,C.red);
},({r})=>`With no horizontal external force, $m_1\\Delta x_1=-m_2\\Delta x_2$. The first block travels $${dec(r)}$ times as far as the second.`,()=>1.4)];

const length=ctl('l','Length $L$',.4,1.8,.05,1.3,'m');
const angle=ctl('a','Initial angle',3,15,1,12,'°');
function pendulum(g,l,a,x=280,y=46){
  const X=x+l*sin(a),Y=y+l*cos(a);
  g.ground(x-44,x+44,y);g.line(x,y,x,y+l+10,dashed);
  g.path(pts(50,u=>[x+l*sin((u-.5)*.9),y+l*cos((u-.5)*.9)]),dashed);
  g.line(x,y,X,Y);g.dot(x,y,3);g.circle(X,Y,12,{fill:C.fill2});g.dot(X,Y,3,C.red);
}
export const osc=[
figure('Spring motion and its phase circle',[ctl('a','Amplitude',.05,.4,.01,.3,'m'),ctl('k','Spring constant',2,20,1,5,'N/m')],(g,{a,k},s,t)=>{
 const phi=t*sqrt(k),A=191*a,x=176+A*cos(phi);
 g.wall(38,112,205);g.ground(38,310,185);g.line(176,78,176,206,dashed);
 g.spring(38,163,x-22,163);g.block(x,163,44,44,'m');g.dot(x,136,3,C.red);g.tex('0',176,222);
 g.line(332,150,526,150,dashed);g.line(429,54,429,246,dashed);
 g.circle(429,150,A);g.line(429,150,429+A*cos(phi),150+A*sin(phi),red);g.dot(429+A*cos(phi),150+A*sin(phi),4,C.red);
 g.tex('x',528,167);g.tex('v/\\omega',429,36);
},({k})=>`For a 1 kg mass the period is $${dec(2*PI/sqrt(k))}\\,\\mathrm{s}$. Changing amplitude changes the radius, but leaves the period fixed.`),
figure('Pendulums of unequal length',[length,angle],(g,{a,l},s,t)=>{
 for(const [x,L] of [[154,1],[405,l]]){pendulum(g,112*L,a*deg*cos(t*sqrt(9.81/L)),x);g.tex(x===154?'1 m':'L',x,276);}
},({l})=>`In the small-angle model, $T=2\\pi\\sqrt{\\dfrac{L}{g}}=${dec(2*PI*sqrt(l/9.81))}\\,\\mathrm{s}$.`)
];
export const fluid=[
figure('Continuity in a narrowing pipe',[ctl('r','Area ratio $A_2/A_1$',.25,1,.05,.45)],(g,{r},s,t)=>{
  // Constant depth. Invert the integrated cross section for equal-volume tracer spacing.
  const area=x=>x<145?1:x<315?1-(x-145)*(1-r)/170:r;
  for(const sign of [-1,1])g.path(pts(100,u=>[50+460*u,150+sign*82*area(460*u)]),{w:1.6});
  const mid=85*(1+r),total=145+mid+145*r;
  const position=v=>v<145?v:v<145+mid?145+2*(v-145)/(1+sqrt(1-2*(1-r)*(v-145)/170)):315+(v-145-mid)/r;
  for(let j=-2;j<=2;j++){
    g.path(pts(80,u=>[50+460*u,150+j*30*area(460*u)]),{...dashed,c:C.faint});
    for(let i=0;i<8;i++){const x=position(((i+.17*j+8)*total/8+50*t)%total);g.dot(x+50,150+j*30*area(x),j?2.4:3,j?C.soft:C.red);}
  }
  g.tex('A_1',106,48);g.tex('A_2',450,48);
},({r})=>`For steady incompressible flow $A_1v_1=A_2v_2$. The outlet speed is $${dec(1/r)}$ times the inlet speed.`),
figure('A floating block released near equilibrium',[ctl('r','Density ratio',.2,.8,.05,.6)],(g,{r},s,t)=>{
 const y=142-108*(1-r)+16*cos(t*sqrt(9.81/r));g.path([[98,45],[98,262],[462,262],[462,45]]);
 g.rect(99,142,362,119,{fill:'#1d1c20',c:'none'});g.block(280,y+54,126,108,'m');g.line(99,142,461,142,red);
 g.line(209,142+108*r,351,142+108*r,dashed);g.tex('\\rho_f',145,208);
},({r})=>`At rest $${Math.round(r*100)}\\%$ of the volume is submerged. A small downward displacement increases buoyancy. The block is 1 m tall and drag is neglected.`)
];

const speed=ctl('v','Horizontal speed',1,6,.25,3,'m/s');
export const frames=[
figure('The apparent vertical in an accelerating car',[ctl('a','Acceleration to the right',0,10,.5,5,'m/s²')],(g,{a},s,t)=>{
 const phi=-atan(a/9.81);
 g.ground(30,530,248);for(let i=0;i<7;i++)g.line(40+((i*72+480-4*a*t*t)%504+504)%504,265,60+((i*72+480-4*a*t*t)%504+504)%504,265,{c:C.dim});
 g.path([[80,210],[94,83],[152,46],[380,46],[434,124],[476,144],[484,210],[80,210]]);
 for(const x of [152,409]){g.circle(x,228,19,{fill:C.fill});g.dot(x,228,3);}
 g.line(280,46,280,177,dashed);g.line(280,46,280+133*sin(phi),46+133*cos(phi));g.dot(280+133*sin(phi),46+133*cos(phi),10,C.red);
 g.tex('\\theta',297,100);
},({a})=>`The string aligns with effective gravity. Its equilibrium tilt is $\\tan^{-1}(a/g)=${dec(atan(a/9.81)/deg)}^\\circ$ to the left.`,()=>4),
figure('A vertical toss aboard a moving cart',[speed],(g,{v},s,t)=>{
 const x=90+29*v*t,h=204-29*4.905*t*(2-t);
 g.ground(20,540,236);g.path(pts(60,u=>[90+58*v*u,204-29*19.62*u*(1-u)]),dashed);
 g.line(x,204,x,h,dashed);g.block(x,216,110,10);for(const d of [-37,37])g.circle(x+d,228,7);
 g.dot(x,h,7,C.red);g.tex('v',x,264);
},({v})=>`In the ground frame the ball travels $${dec(2*v)}$ m horizontally in 2 s. In the cart frame it falls straight back into the same hand.`,()=>2)
];
const radius=ctl('r','Radius',.3,.7,.05,.5,'m');
export const icr=[
figure('Rolling without slipping',[radius],(g,{r},s,t)=>{
 const R=110*r,x=96+90*t,u=90*t/R,y=230-R;
 g.ground(20,540,230);
 const at=a=>[x-R*sin(a),y+R*cos(a)];
 g.path(pts(110,v=>[96+90*t*v-R*sin(u*v),y+R*cos(u*v)]),{c:C.red});
 for(let i=0;i<6;i++)g.line(x,y,...at(u+i*PI/3),{c:C.dim});
 g.circle(x,y,R,{w:2});g.dot(x,y,3);g.dot(...at(u),5,C.red);g.line(x,230,x,y-R,dashed);g.dot(x,230,4);g.tex('I',x,258);
},({r})=>`The contact point has zero instantaneous velocity. The hub moves at $v=0.82\\,\\mathrm{m/s}$ and $\\omega\\approx${dec(90/(110*r))}\\,\\mathrm{rad/s}$.`,()=>4),
figure('A ladder with sliding ends',[ctl('a','Starting inclination',35,78,1,67,'°')],(g,{a},s,t)=>{
 const b=(a-(a-16)*t/4)*deg,x=160+210*cos(b),y=245-210*sin(b);
 g.wall(160,28,245);g.ground(160,440,245);g.line(160,y,x,y,dashed);g.line(x,y,x,245,dashed);g.line(160,y,x,245,{w:4});
 g.dot(x,y,4,C.red);g.tex('I',x+14,y-12,red);g.dot(160,y,4);g.dot(x,245,4);
},({a},s,t)=>`The two normals meet at $I$. At this instant $\\left|\\dfrac{v_{\\mathrm{top}}}{v_{\\mathrm{foot}}}\\right|=\\cot\\theta=${dec(1/Math.tan((a-(a-16)*t/4)*deg))}$.`,()=>4)];
export const limits=[
figure('Two masses and one limiting acceleration',[ratio],(g,{r},s,t)=>{
 const a=(r-1)/(r+1),d=25*a*t*t;
 g.ground(200,360,35);g.line(280,35,280,90);g.pulley(280,90,48);
 for(const i of [-1,1]){
  const x=280+48*i,y=178+i*d;
  g.line(x,90,x,y-19);g.block(x,y,46,38,i<0?'m_1':'m_2',{c:i>0?C.red:C.ink});
 }
},({r})=>`Taking downward as positive for $m_2$, $a/g=(r-1)/(r+1)=${dec((r-1)/(r+1))}$. Try equal masses, then make one much heavier.`,()=>2.35),
figure('Linear drag and the terminal speed',[ctl('d','Time constant',.5,4,.1,1.8,'s')],(g,{d},s,t)=>{
 g.axes(64,244,438,208,{x:'t',y:'v'});g.line(64,244-47*d,490,244-47*d,dashed);
 const point=u=>[64+52*u,244-47*d*(1-Math.exp(-u/d))];
 g.path(pts(100,u=>point(u*8)));g.dot(...point(t),4,C.red);g.tex('g\\tau',510,244-47*d);
},({d})=>`At short times $v\\approx gt$. At long times $v\\to g\\tau=${dec(9.81*d)}\\,\\mathrm{m/s}$.`,()=>8)];
export const small=[
figure('Arc length versus vertical projection',[ctl('a','Peak angle',5,85,1,60,'°')],(g,{a},s,t)=>{
 const phi=(.56-.44*cos(1.5*t))*a*deg;
 const p=u=>[117+162*cos(u),249-162*sin(u)];
 g.line(117,249,294,249);g.line(117,249,...p(phi));g.path(pts(60,u=>p(phi*u)),red);
 g.line(...p(phi),p(phi)[0],249,dashed);
 for(const [x,y,c,l] of [[375,phi,C.red,'\\theta'],[466,sin(phi),C.ink,'\\mathrm{sin}\\theta']]){
 g.line(x,249,x,249-139*y,{c,w:4});g.tex(l,x,271,{c});}
 g.dot(...p(phi),4,C.red);
},({a},s,t)=>{const x=(.56-.44*cos(1.5*t))*a*deg;return `Here $\\theta=${dec(x)}$ rad and $\\sin\\theta=${dec(sin(x))}$. The linear estimate is $${dec(100*(x/sin(x)-1))}\\%$ high.`;}),
figure('Tangent approximation to a power law',[ctl('n','Exponent',-2,3,.5,-1)],(g,{n},s,t)=>{
 const p=(x,v)=>[275+620*x,256-89*v],x=.32*sin(t);
 g.line(55,256,501,256);g.line(275,32,275,260,dashed);
 g.path(pts(90,u=>{const x=.64*u-.32;return p(x,(1+x)**n);}));
 g.path([p(-.32,1-.32*n),p(.32,1+.32*n)],red);
 g.dot(...p(x,(1+x)**n),4);g.dot(...p(x,1+x*n),3,C.red);g.tex('x',515,254);
},({n},s,t)=>{const x=.32*sin(t);return `For $x=${dec(x)}$, the exact value is $${dec((1+x)**n)}$. The red tangent gives $1+nx=${dec(1+n*x)}$.`;})];
export const dim=[
figure('Linearizing pendulum data',[ctl('g','Gravity',5,15,.5,9.8,'m/s²')],(g,{g:a},s,t)=>{
 g.axes(74,246,410,205,{x:'L',y:'T^2'});
 const p=u=>[74+385*u,246-960*u/a];
 g.line(...p(0),...p(1),{c:C.soft});
 for(let i=1;i<=7;i++){const [x,y]=p(i/7);g.line(x,y-11,x,y+11);g.line(x-4,y-11,x+4,y-11);g.line(x-4,y+11,x+4,y+11);g.dot(x,y,3);}
 const [x,y]=p(t/4);g.line(x,246,x,y,dashed);g.line(74,y,x,y,dashed);g.dot(x,y,5,C.red);
},({g})=>`Plot $T^2$ against $L$. The slope $\\dfrac{4\\pi^2}{g}=${dec(4*PI*PI/g)}\\,\\mathrm{s^2/m}$ gives gravity directly by inversion.`,()=>4),
figure('How uncertainty in radius changes area',[ctl('u','Radius uncertainty',1,25,1,12,'%')],(g,{u},s,t)=>{
 for(const sign of [-1,1])g.circle(274,150,94*(1+sign*u/100),dashed);
 const r=94*(1+u/100*cos(t*2));g.circle(274,150,r,red);g.line(274,150,274+r,150);g.dot(274,150,3);g.tex('r',274+r/2,132);
},({u})=>`To first order, the area uncertainty is $${2*u}\\%$. The exact upper change is $${dec(2*u+u*u/100)}\\%$, including the quadratic term.`)];
