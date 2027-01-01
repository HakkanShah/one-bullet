// The film look: glow, speed blur, shockwaves, focus blur, colour and grain, all in one final pass.
import * as THREE from '../vendor/three.module.min.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
export class Post {
  constructor(gl) {
    this.gl = gl; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(tri, null); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.level = 2; const t = { value: null };
    this.bright = pass('uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=(texture2D(t,u+p*vec2(-1.,-1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p).rgb)*.25;c=c.r<1e4&&c.g<1e4&&c.b<1e4&&c.r>=0.&&c.g>=0.&&c.b>=0.?min(c,vec3(12.)):vec3(0.);gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.blur = pass('uniform sampler2D t;uniform vec2 d;uniform float k;varying vec2 u;vec3 f(vec2 o){vec3 c=texture2D(t,u+o).rgb;if(k>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(k,k+.9,m);}return c;}void main(){vec3 c=f(vec2(0.))*.227;c+=(f(d*1.385)+f(-d*1.385))*.316;c+=(f(d*3.231)+f(-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.u = { px: { value: new THREE.Vector2() }, t: { value: null }, b0: { value: null }, b1: { value: null }, soft: { value: null }, asp: { value: 1 }, c: { value: new THREE.Vector2(.5, .5) }, sp: { value: 0 }, dof: { value: 0 }, foc: { value: new THREE.Vector2(.5, .5) }, rip: { value: [0, 1, 2].map(() => new THREE.Vector4(.5, .5, 9, 0)) }, tint: { value: new THREE.Color('#fff') }, sat: { value: 1 }, bl: { value: .5 }, vig: { value: .5 }, time: { value: 0 }, ex: { value: 1.15 }, ca: { value: 0 } };
    this.final = pass(`uniform sampler2D t,b0,b1,soft;uniform vec2 px;uniform float asp,sp,dof,sat,bl,vig,time,ex,ca;uniform vec2 c,foc;uniform vec4 rip[3];uniform vec3 tint;varying vec2 u;
float Y(vec3 c){float g=dot(min(c,vec3(8.)),vec3(.3,.59,.11));return g/(1.+g);}
#ifdef SOFT
vec3 S(vec2 q){vec3 m=texture2D(t,q).rgb,a=texture2D(t,q+px*vec2(-.9,-.9)).rgb,b=texture2D(t,q+px*vec2(.9,-.9)).rgb,c=texture2D(t,q+px*vec2(-.9,.9)).rgb,d=texture2D(t,q+px*.9).rgb;float M=Y(m),A=Y(a),B=Y(b),C=Y(c),D=Y(d),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));if(hi-lo<max(.02,hi*.1))return m;vec2 g=vec2((C+D)-(A+B),(A+C)-(B+D));g=clamp(g/(min(abs(g.x),abs(g.y))+.02),-6.,6.)*px;vec3 e=.5*(texture2D(t,q-g*.1667).rgb+texture2D(t,q+g*.1667).rgb),f=e*.5+.25*(texture2D(t,q-g*.5).rgb+texture2D(t,q+g*.5).rgb);float F=Y(f);return F<lo||F>hi?e:f;}
#else
vec3 S(vec2 q){return texture2D(t,q).rgb;}
#endif
vec3 aces(vec3 v){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v*=ex/.6;v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(B*v,0.,1.);}
void main(){vec2 q=u;for(int i=0;i<3;i++){vec2 d=(q-rip[i].xy)*vec2(asp,1.);float r=length(d)+1e-4,a=rip[i].z;if(a<1.){float e=(r-a*.75)*14.;q+=d/r*exp(-e*e)*rip[i].w*(1.-a)*.05/vec2(asp,1.);}}
vec2 v=q-c;float l=length(v*vec2(asp>1.?1.:asp*1.5,1.));vec3 k=vec3(0.);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+time)*43758.5);
float m=sp*smoothstep(.12,.75,l);if(m>.0015){for(int i=0;i<N;i++){k+=texture2D(t,q-v*m*((float(i)+n)/float(N))).rgb;}k/=float(N);}else k=S(q);
if(ca>.0005){k.r=mix(k.r,texture2D(t,q-v*ca).r,.8);k.b=mix(k.b,texture2D(t,q+v*ca).b,.8);}
if(dof>.01){float f=smoothstep(.16,.62,length((q-foc)*vec2(asp,1.)))*dof;k=mix(k,texture2D(soft,q).rgb,f);}
if(!(k.r<1e4&&k.g<1e4&&k.b<1e4))k=vec3(0.);k+=(texture2D(b0,q).rgb*.6+texture2D(b1,q).rgb)*bl;k=aces(k*tint);float g=dot(k,vec3(.3,.59,.11));k=mix(vec3(g),k,sat);k*=1.-vig*smoothstep(.35,1.05,length((u-.5)*vec2(1.,1.15)));k=pow(max(k,0.),vec3(1./2.2));k+=(n-.5)*.028;gl_FragColor=vec4(k,1.);}`, this.u); this.final.defines = { N: 7 }; this.ri = 0;
  }
  size(w, h) { const o = (x, y, s = 0) => new THREE.WebGLRenderTarget(Math.max(1, x | 0), Math.max(1, y | 0), { type: THREE.HalfFloatType, samples: s, depthBuffer: s >= 0 }); this.free(); if (!this.level) return; this.main = o(w, h, this.level > 1 ? 4 : 0); this.a = [o(w / 4, h / 4, -1), o(w / 4, h / 4, -1)]; this.s = [o(w / 4, h / 4, -1), o(w / 4, h / 4, -1)]; this.d = [o(w / 12, h / 12, -1), o(w / 12, h / 12, -1)]; this.u.asp.value = w / h; this.u.px.value.set(1 / w, 1 / h); const D = this.level > 1 ? { N: 7 } : { N: 5, SOFT: 1 }; if (D.N !== this.final.defines.N) { this.final.defines = D; this.final.needsUpdate = true; } }
  free() { [this.main, ...(this.a || []), ...(this.s || []), ...(this.d || [])].forEach(x => x?.dispose()); this.main = null; }
  ripple(x, y, k = 1) { this.u.rip.value[this.ri++ % 3].set(x, y, 0, k); }
  tick(dt) { for (const r of this.u.rip.value) if (r.z < 1) r.z = Math.min(1, r.z + dt * 1.9); this.u.time.value = (this.u.time.value + dt) % 10; }
  run(m, to) { this.q.material = m; this.gl.setRenderTarget(to); this.gl.render(this.sc, this.cam); }
  render(scene, cam) {
    const gl = this.gl; if (!this.level || !this.main) { gl.setRenderTarget(null); return gl.render(scene, cam); } gl.setRenderTarget(this.main); gl.clear(); gl.render(scene, cam); const auto = gl.autoClear, B = (src, a, b, k) => { const w = a.width, h = a.height; this.blur.uniforms.t.value = src.texture; this.blur.uniforms.d.value.set(1 / w, 0); this.blur.uniforms.k.value = k; this.run(this.blur, a); this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(0, 1 / h); this.blur.uniforms.k.value = 0; this.run(this.blur, b); };
    gl.autoClear = false; this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.p.value.set(1 / this.main.width, 1 / this.main.height); this.run(this.bright, this.s[0]); B(this.s[0], this.a[0], this.a[1], .85); B(this.a[1], this.d[0], this.d[1], 0); B(this.d[1], this.d[0], this.d[1], 0); if (this.u.dof.value > .01) { B(this.s[0], this.a[0], this.s[1], 0); B(this.s[1], this.a[0], this.s[1], 0); }
    this.u.t.value = this.main.texture; this.u.b0.value = this.a[1].texture; this.u.b1.value = this.d[1].texture; this.u.soft.value = this.s[1].texture; this.run(this.final, null); gl.autoClear = auto;
  }
}
