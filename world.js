// The city behind the glass. One fragment shader draws an evening, from golden
// hour to sunrise, and every page picks its hour. Outside the lens the city is
// out of focus; the canvas inside the lens draws the same view, sharp.
{
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // sky top, sky middle, horizon, sun | sun height, stars, neon, rain, snow, lit windows, cloud, wet street
  const HOURS = [
    ['#31499a', '#e0697c', '#ffb45e', '#ffe0a6', .15, 0, 0, 0, 0, .22, .9, .25],   // 0 golden hour
    ['#1f2c70', '#94509a', '#ff8758', '#ffbf86', .03, .1, .05, 0, 0, .45, .8, .3], // 1 dusk, walking
    ['#111c4c', '#4d347a', '#d9624a', '#ff9a62', -.1, .3, .15, 0, 0, .8, .5, .3],  // 2 dinner
    ['#071433', '#12405c', '#2a8f92', '#7fe9d6', -.3, 0, .7, 1, 0, .6, .5, 1],     // 3 rain in another city
    ['#0d0830', '#3d1260', '#c9258a', '#ff6fc0', -.3, .1, 1, 0, 0, .55, .3, 1],    // 4 neon
    ['#02040f', '#0a1644', '#1c5590', '#6fb7ff', -.3, 1, 0, 0, 0, .12, 0, .5],     // 5 deep night
    ['#0a1430', '#1d3a6b', '#5c86bd', '#cfe2ff', -.3, .3, .05, 0, 1, .55, .4, .4], // 6 snow
    ['#2a3f86', '#a06a9c', '#ffa978', '#ffe2b8', .12, .1, 0, 0, 0, .2, .9, .2],    // 7 sunrise
  ].map((r) => [...r.slice(0, 4).flatMap(hex), ...r.slice(4)]);

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
uniform vec2 full,off,mid,eye;uniform float px,t,blur,mag;uniform vec3 c0,c1,c2,sun;uniform vec4 A,B;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 hue(float h){return .55+.45*cos(6.283*(h+vec3(0.,.33,.67)));}
vec3 neonc(float r){return r<.35?vec3(1.,.18,.55):r<.6?vec3(.1,.85,1.):r<.8?vec3(1.,.55,.15):vec3(.6,.3,1.);}
void towers(inout vec3 col,vec2 p,float s,float base,float amp,float depth,float seed){
  float x=p.x*s+seed*17.+eye.x*depth*.5;float id=floor(x),fx=fract(x);float r=h1(id+seed*91.);
  float w=.36+.13*h1(id*3.1+seed);float ht=base+amp*r*r;
  if(h1(id*7.7+seed)>.7){ht+=amp*.35*step(abs(fx-.5),w*.5);}
  float e=.0022+blur*.011;float body=smoothstep(e,-e,p.y-ht)*smoothstep(e*s,-e*s,abs(fx-.5)-w);
  vec3 wall=mix(c2*.34+c1*.18,c0*.35+.008,depth);
  vec2 g=vec2((fx-.5)*s*(3.6+3.*(1.-depth)),p.y*(58.-26.*depth));vec2 gi=floor(g),gf=fract(g)-.5;
  float lit=step(1.-B.y*.72,h2(gi+id*13.7+seed*5.));lit*=.55+.45*h2(gi+3.3);
  lit*=.86+.14*sin(t*.7+h2(gi)*40.);
  float soft=.04+blur*.3;float win=(1.-smoothstep(.24-soft*.3,.24+soft,abs(gf.x)))*(1.-smoothstep(.2-soft*.3,.2+soft,abs(gf.y)));
  vec3 wc=mix(vec3(1.,.72,.38),vec3(.75,.88,1.),step(.8,h2(gi+9.)));
  wall+=wc*win*lit*(.28+.55*depth)*(1.-.45*blur)*smoothstep(-.02,.03,p.y);
  wall+=sun*.10*smoothstep(.1,-.02,p.y)*(1.-depth*.5);
  col=mix(col,wall,body);
  float nr=h1(id*5.3+seed*2.);
  if(A.z>.01&&nr>.45){vec2 q=vec2((fx-.5)/s-(nr-.72)*.05,p.y-ht*(.42+.2*r));vec2 b=vec2(.0045+.004*r,.035+.05*r);
    float d=length(max(abs(q)-b,0.));float on=.75+.25*step(.04,fract(t*.13+nr*9.));
    vec3 n=neonc(h1(id+4.4*seed));float bars=.55+.45*step(.35,fract(q.y*46.));
    col+=n*A.z*on*((1.-smoothstep(0.,.002+blur*.012,d))*bars*.95+exp(-d*(46.-18.*blur))*.30);}
}
vec3 view(vec2 p){
  float y=p.y;vec3 col=mix(c2,c1,smoothstep(-.02,.30,y));col=mix(col,c0,smoothstep(.20,.68,y));
  float cl=fbm(vec2(p.x*1.6+t*.008,y*6.-t*.004)+eye*.05);cl=smoothstep(.46,.85,cl)*B.z*smoothstep(-.02,.12,y)*(1.-smoothstep(.45,.75,y));
  vec2 sp=p-vec2(.25,A.x);float sd=length(sp);
  col+=sun*(exp(-sd*4.6)*.55+exp(-sd*14.)*.35)*smoothstep(-.32,.02,A.x);
  col+=sun*(1.-smoothstep(.052,.056+blur*.02,sd))*smoothstep(-.06,.0,A.x)*.8;
  col=mix(col,col*.55+sun*.5*exp(-sd*2.2)+c2*.2,cl*.75);
  if(A.y>.01){vec2 g=p*vec2(46.);g.x+=t*.02;vec2 i=floor(g);float r=h2(i);vec2 f=fract(g)-.5-.35*(vec2(h2(i+1.7),h2(i+8.1))-.5)*2.;
    float st=step(.80,r)*(1.-smoothstep(.02,.07+.10*r*r+blur*.12,length(f)));st*=.5+.5*sin(t*(.6+2.*r)+r*60.)*.6+.2;
    col+=mix(vec3(.75,.85,1.),vec3(1.,.85,.7),h2(i+5.))*st*A.y*smoothstep(.06,.4,y)*1.1;
    vec2 m=mat2(.82,.57,-.57,.82)*(p-vec2(.1,.5));float band=exp(-m.y*m.y*26.);float d=fbm(m*vec2(3.,7.)+3.);
    col+=(vec3(.25,.35,.75)*d+vec3(.8,.45,.5)*pow(d,4.)*1.6)*band*A.y*.55;
    float k=floor(t/5.),ft=fract(t/5.)*3.2;vec2 a=vec2(h1(k)*1.6-.9,.72+.2*h1(k+3.)),dir=normalize(vec2(1.,-.42));vec2 q=p-a-dir*ft*.55;
    float al=dot(q,dir),pr=abs(dot(q,vec2(-dir.y,dir.x)));col+=vec3(.8,.92,1.)*A.y*step(ft,1.6)*smoothstep(-.24,0.,al)*step(al,0.)*exp(-pr*(700.-450.*blur))*.9;}
  towers(col,p,7.,.05,.20,.15,1.);col=mix(col,c2*.7+sun*.05,.16*smoothstep(.22,0.,y));
  towers(col,p,4.6,.02,.21,.5,2.);towers(col,p,2.9,-.03,.24,.95,3.);
  return col;
}
void main(){
  vec2 fc=gl_FragCoord.xy*px+off;fc=mid+(fc-mid)*mag;float H=full.y;
  vec2 p=vec2((fc.x-.5*full.x)/H,fc.y/H-.21);p+=eye*vec2(.012,.006);
  float g=1.-smoothstep(-.03-.05*blur,.0,p.y);vec2 q=p;
  if(p.y<0.){float dy=-p.y;q.y=dy*1.15;q.x+=(ns(vec2(p.x*9.,dy*70.-t*.6))-.5)*.05*B.w*(dy*6.+.15);}
  vec3 col=view(q);
  if(p.y<0.){float dy=-p.y;col=mix(col,col*(.26+.5*B.w)*(1.-dy*1.4)+c0*.10,g);}
  for(int l=0;l<2;l++){float fl=float(l);float s=7.-3.*fl;vec2 b=vec2(p.x+t*.0035*(fl*2.-1.)+eye.x*.03*(fl+1.),p.y)*s+fl*31.;vec2 i=floor(b);
    for(int o=0;o<2;o++){vec2 ii=i+vec2(float(o),0.);float r=h2(ii+fl*7.);vec2 c=ii+.3+.4*vec2(h2(ii+2.),h2(ii+4.));float yy=(c.y-fl*31.)/s;
      float d=length(b-c);float R=mix(.028,.17+.16*r,blur);float disc=1.-smoothstep(R*(1.-.12*blur),R,d);disc*=mix(1.,.55+.6*smoothstep(R*.6,R,d),blur);
      vec3 k=mix(vec3(1.,.66,.32),neonc(h2(ii+11.)),clamp(A.z*1.1,0.,.9));k=mix(k,vec3(1.,.95,.85),step(.86,r));
      col+=k*disc*step(.42,r)*exp(-pow((yy+.015)*9.,2.))*(.10+.24*max(B.y,A.z))*mix(2.2,1.,blur);}}
  if(A.w>.01){for(int l=0;l<2;l++){float fl=float(l);float s=60.+50.*fl;vec2 r=vec2(p.x*s+p.y*s*.07,p.y*2.2+t*(2.6+fl));float id=floor(r.x);r.y+=h1(id)*9.;float k=h2(vec2(id,floor(r.y)));
    float fy=fract(r.y);col+=vec3(.6,.85,.95)*A.w*step(.72,k)*smoothstep(.0,.25,fy)*smoothstep(.55,.25,fy)*(1.-smoothstep(.05,.22+blur*.2,abs(fract(r.x)-.5)))*.17;}}
  if(B.x>.01){for(int l=0;l<4;l++){float fl=float(l);float s=26.-6.*fl;vec2 r=p*s;r.y+=t*(.9+.35*fl);r.x+=sin(t*.35+fl*2.+r.y*.35)*.6+fl*9.;vec2 i=floor(r);float k=h2(i+fl*3.);
    float R=.05+.09*k+blur*.10;float d=length(fract(r)-.5-.25*(vec2(h2(i+1.),h2(i+6.))-.5));col+=vec3(.86,.93,1.)*B.x*step(.55,k)*(1.-smoothstep(R*.35,R,d))*(.55-.25*blur);}}
  col*=1.-.12*blur;col=col/(1.+col*.28)*1.16;
  col+=(h2(gl_FragCoord.xy+fract(t))-.5)*.022;
  gl_FragColor=vec4(max(col,0.),1.);
}`;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const views = [];
  let hour = 0, want = 0, eye = [0, 0], look = [0, 0], raf = 0, last = 0, clock = 12;

  class View {
    constructor(canvas, lens) {
      this.c = canvas; this.lens = lens;
      const gl = this.gl = canvas.getContext('webgl', {antialias: false, alpha: false, powerPreference: 'low-power'});
      if (!gl) { canvas.remove(); return; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('world shader', gl.getProgramInfoLog(p)); canvas.remove(); return; }
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
      this.u = new Proxy({}, {get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)))});
      canvas.addEventListener('webglcontextlost', () => { canvas.style.display = 'none'; this.gl = null; });
      views.push(this);
      canvas.classList.add('on');
    }
    draw(v) {
      const gl = this.gl; if (!gl) return;
      const r = this.c.getBoundingClientRect();
      if (this.lens && (r.bottom < 0 || r.top > innerHeight || !r.width)) return;
      const scale = this.lens ? Math.min(devicePixelRatio || 1, 1.25) : .5;
      const w = Math.max(2, Math.round(r.width * scale)), h = Math.max(2, Math.round(r.height * scale));
      if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
      gl.viewport(0, 0, w, h);
      const u = this.u, H = innerHeight, x = r.left, y = H - r.bottom;
      gl.uniform2f(u.full, innerWidth, H); gl.uniform2f(u.off, x, y); gl.uniform2f(u.mid, x + r.width / 2, y + r.height / 2); gl.uniform2f(u.eye, ...eye);
      gl.uniform1f(u.px, r.width / w); gl.uniform1f(u.t, clock); gl.uniform1f(u.blur, this.lens ? 0 : 1); gl.uniform1f(u.mag, this.lens ? .9 : 1);
      ['c0', 'c1', 'c2', 'sun'].forEach((k, i) => gl.uniform3f(u[k], ...v.slice(i * 3, i * 3 + 3)));
      gl.uniform4f(u.A, ...v.slice(12, 16)); gl.uniform4f(u.B, ...v.slice(16, 20));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  const mix = () => {
    const i = Math.max(0, Math.min(HOURS.length - 1, Math.floor(hour))), j = Math.min(HOURS.length - 1, i + 1), f = hour - i;
    return HOURS[i].map((a, k) => a + (HOURS[j][k] - a) * f);
  };
  const paint = () => { const v = mix(); for (const w of views) w.draw(v); };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 32) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    hour += (want - hour) * (1 - Math.exp(-dt * 3.2));
    eye = eye.map((e, i) => e + (look[i] - e) * (1 - Math.exp(-dt * 3)));
    paint();
  };
  const run = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (document.hidden) return;
    if (still.matches) { hour = want; paint(); } else raf = requestAnimationFrame(frame);
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') look = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; }, {passive: true});
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  addEventListener('resize', () => still.matches && paint());
  addEventListener('scroll', () => still.matches && paint(), {passive: true});

  // hour: 0 golden hour … 7 sunrise, fractions blend. jump skips the drift there.
  window.World = {
    get hour() { return want; },
    set(h, jump) { want = h; if (jump) hour = h; if (still.matches) { hour = h; paint(); } },
  };
  const c = document.createElement('canvas');
  c.className = 'world'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  World.set(Number(document.body.dataset.hour || 0), true);
  new View(c, false);
  document.querySelectorAll('.pv-world').forEach((el) => { const k = document.createElement('canvas'); el.append(k); new View(k, true); });
  run();
}
