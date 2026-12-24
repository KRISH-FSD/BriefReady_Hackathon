if(!customElements.get('brief-robot')) customElements.define('brief-robot',class extends HTMLElement {
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML=`<style>:host{display:block;width:200px;background:transparent}button{appearance:none;display:block;width:100%;border:0;padding:0;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:focus-visible{outline:2px solid #da796b;border-radius:20%}svg{width:100%;height:auto;display:block;background:transparent;pointer-events:none}</style><button type="button" aria-label="Make the robot jump"><svg xmlns="http://www.w3.org/2000/svg" viewBox="52 1 318 318" width="540" height="540" role="img" aria-label="A small graphite robot glances up, blinks and waves">

<defs>
<linearGradient id="body"><stop stop-color="#121d22"/><stop offset=".16" stop-color="#38484d"/><stop offset=".66" stop-color="#303b40"/><stop offset=".93" stop-color="#454d4e"/><stop offset="1" stop-color="#232e31"/></linearGradient>
<linearGradient id="shade" x2="0" y2="1"><stop stop-color="#060c10"/><stop offset=".62" stop-color="#10171c" stop-opacity="0"/><stop offset="1" stop-color="#060a10" stop-opacity=".85"/></linearGradient>
<linearGradient id="shell" x1=".32" y1=".78" x2=".66" y2=".14"><stop stop-color="#536366"/><stop offset=".34" stop-color="#32434a"/><stop offset=".68" stop-color="#233038"/><stop offset=".87" stop-color="#606f73"/><stop offset="1" stop-color="#909995"/></linearGradient>
<radialGradient id="rim" cx=".58" cy=".48" r=".6"><stop offset=".55" stop-color="#192327"/><stop offset=".8" stop-color="#4c595b"/><stop offset=".92" stop-color="#808987"/><stop offset="1" stop-color="#444f52"/></radialGradient>
<linearGradient id="metal" x1=".15" y1=".72" x2=".55" y2="0"><stop stop-color="#455256"/><stop offset=".55" stop-color="#202c31"/><stop offset=".83" stop-color="#596465"/><stop offset="1" stop-color="#929a96"/></linearGradient>
<linearGradient id="glass" x1=".4" y1="0" x2=".65" y2="1"><stop stop-color="#121819"/><stop offset=".16" stop-color="#363c3d"/><stop offset=".55" stop-color="#252d30"/><stop offset=".92" stop-color="#343b3d"/><stop offset="1" stop-color="#101619"/></linearGradient>
<radialGradient id="limb" cx=".65" cy=".56" r=".67"><stop stop-color="#526165"/><stop offset=".63" stop-color="#2e3c42"/><stop offset="1" stop-color="#101a20"/></radialGradient>
<linearGradient id="shine"><stop stop-color="white" stop-opacity="0"/><stop offset=".55" stop-color="#f4fff8"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="2"/></filter>
<path id="torso" d="M165 210H239V246Q239 260 225 260H179Q165 260 165 246Z"/>
<path id="glint" d="M189 118Q203 82 274 90Q310 92 319 118" fill="none" stroke="url(#shine)"/>
<rect id="eye" width="25" height="30" rx="5" fill="#f6ffff"/>
</defs>
<g id="motion"><g id="left"><rect x="165" y="241" width="34" height="34" rx="13" fill="url(#body)"/></g><g id="right"><rect x="205" y="241" width="34" height="34" rx="13" fill="url(#body)"/></g><g id="far"><rect x="231" y="217" width="16" height="28" rx="8" fill="url(#limb)"/></g>
<use href="#torso" fill="url(#body)"/><use href="#torso" fill="url(#shade)"/>
<g class="head">
<path fill="url(#shell)" d="M102 103Q110 56 149 54Q187 51 210 59L288 85Q324 95 322 144L313 185Q299 228 239 225L181 221Q174 220 163 214L121 193Q87 178 102 103Z"/>
<path fill="none" stroke="#15252a" opacity=".5" d="M171 217C133 197 143 88 201 77"/>
<path fill="#0d161c" d="M116 126Q118 110 137 119Q146 122 144 138L142 162Q141 176 121 164Q113 160 116 126"/>
<path fill="url(#limb)" d="M114 129Q115 113 128 119Q141 121 140 135L138 158Q137 173 120 163Q111 161 114 129"/>
<path fill="url(#metal)" d="M157 146C163 89 186 71 233 76L288 85C322 91 327 120 321 167Q316 223 267 225L208 225C165 222 151 199 157 146"/>
<path fill="url(#rim)" d="M173 150Q179 88 238 88L277 90Q329 92 321 167Q316 224 263 225L210 224Q163 221 173 150"/>
<use href="#glint" stroke-width="4" filter="url(#soft)"/><use href="#glint" stroke-width="1.25"/>
<path fill="#0b1012" d="M179 152Q184 105 224 104L278 104Q321 105 314 163Q311 210 272 211L219 211Q172 211 179 152"/>
<path fill="url(#glass)" stroke="#05080a" d="M185 152Q189 108 229 108L277 108Q319 109 314 163Q310 208 272 209L222 209Q179 209 185 152"/>
<path fill="none" stroke="url(#shine)" opacity=".45" d="M194 142Q203 114 234 115L272 115Q301 114 308 136"/>
<path fill="#fff" opacity=".75" d="M193 139l2 -6 1 1zM204 123l3 -3 -1 2z"/>
<g class="look"><g class="eyes"><g transform="translate(227 165) skewX(-9)">
<g filter="url(#soft)" opacity=".28"><use href="#eye"/><use href="#eye" x="30"/></g>
<use href="#eye"/><use href="#eye" x="30"/>
</g></g></g>
</g>
<g class="arm"><path fill="url(#limb)" stroke="#152127" stroke-width=".6" d="M177 225Q175 214 166 220Q154 227 155 236Q156 242 172 240Q180 239 177 225"/></g>
</g></svg></button>`;
  const q=k=>root.querySelector(k), b=q('button');
  let x=0,y=0,tx=0,ty=0,hover=false,jump=-10000,wave=-10000,previous=0;
  const parts=['#motion','.head','.look','.eyes','.arm','#far','#left','#right'].map(q);
  const pose=(i,v)=>parts[i].setAttribute('transform',v);
  const clamp=v=>Math.min(1,Math.max(-1,v)), sin=Math.sin, pi=Math.PI;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  this.track=e=>{
   const a=b.getBoundingClientRect();
   tx=clamp((e.clientX-a.left-a.width/2)/Math.max(1,a.width*.6));
   ty=clamp((e.clientY-a.top-a.height*.45)/Math.max(1,a.height*.6));
  };
  this.reset=()=>{tx=ty=0;hover=false};
  b.onpointerenter=()=>{hover=true;wave=performance.now()};
  b.onpointerleave=()=>hover=false;
  b.onclick=()=>{jump=performance.now()};
  this.draw=now=>{
   const t=now/1000, ease=1-Math.exp(-Math.min(80,now-previous)/95);
   previous=now;x+=(tx-x)*ease;y+=(ty-y)*ease;
   const quiet=reduced.matches, k=quiet?0:1, j=Math.max(0,(now-jump)/1000);
   const up=k*sin(pi*Math.min(1,Math.max(0,(j-.14)/.54)));
   const bend=k*(Math.exp(-(((j-.11)/.065)**2))+0.7*Math.exp(-(((j-.72)/.075)**2)));
   const w=Math.min(1,(now-wave)/1350), greeting=k*sin(pi*w)**2;
   const bob=k*1.65*sin(2.35*t), step=k*sin(4*t)*Math.max(0,sin(1.1*t))**4;
   pose(0,'translate(0 '+(-27*up)+')');
   pose(1,'translate('+(3*x*k)+' '+(bob+6*bend-3*up)+') rotate('+(k*(3.7*x+1.6*sin(t*1.55))+4*greeting-5*up)+' 202 218)');
   pose(2,'translate('+(-3+14*x*k)+' '+(-10+12*y*k-5*up)+')');
   const blink=Math.min(1,Math.abs(t%3.9-2.2)*10), happy=j<1;
   pose(3,'translate(252 180) scale(1 '+(happy?.32:quiet?1:.06+.94*blink*blink*(3-2*blink))+') translate(-252 -180)');
   pose(4,'rotate('+(k*(5*sin(2.35*t)+(hover?14:0))+greeting*(83+23*sin(5*pi*w))+94*up)+' 174 224)');
   pose(5,'rotate('+(-8-6*k*sin(2.35*t)-88*up-16*greeting)+' 237 223)');
   pose(6,'translate(0 '+(-6*Math.max(0,step)-3*up)+') rotate('+(19*up)+' 183 249)');
   pose(7,'translate(0 '+(6*Math.min(0,step)-3*up)+') rotate('+(-19*up)+' 221 249)');
   this.frame=requestAnimationFrame(this.draw);
  };
 }
 connectedCallback(){
  window.addEventListener('pointermove',this.track,{passive:true});
  window.addEventListener('blur',this.reset);
  this.frame=requestAnimationFrame(this.draw);
 }
 disconnectedCallback(){
  cancelAnimationFrame(this.frame);
  window.removeEventListener('pointermove',this.track);
  window.removeEventListener('blur',this.reset);
 }
});
