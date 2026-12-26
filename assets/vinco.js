/* Vinco Hub: movimentos e partes interativas. JavaScript puro, sem bibliotecas. */
(function(){
'use strict';
var raiz = document.documentElement, parado = raiz.classList.contains('parado'), leve = raiz.classList.contains('leve');
var $ = function(s, c){ return (c || document).querySelector(s) }, $$ = function(s, c){ return [].slice.call((c || document).querySelectorAll(s)) };
var lim = function(v, a, b){ return v < a ? a : v > b ? b : v }, faixa = function(p, a, b){ return lim((p - a) / (b - a), 0, 1) };
var suave = function(t){ return t * t * (3 - 2 * t) }, sai = function(t){ return 1 - Math.pow(1 - t, 3) };
var mix = function(a, b, t){ return a + (b - a) * t };
var W = innerWidth, H = innerHeight, celular = W <= 900, mouseFino = matchMedia('(hover:hover) and (pointer:fine)').matches;
var WA = '5527999408858', zap = function(m){ return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m) };
var foto = function(id, w){ return 'https://images.pexels.com/photos/' + id + '/pexels-photo-' + id + '.jpeg?auto=compress&cs=tinysrgb&fm=webp&w=' + w };
/* só escreve no estilo quando o valor muda de verdade */
var st = function(e, k, v){ var m = e.__e || (e.__e = {}); if(m[k] !== v){ m[k] = v; e.style[k] = v } };
$$('[data-wa]').forEach(function(a){ a.href = zap(a.dataset.wa) });

/* ---------- tecido dobrado (WebGL) ---------- */
var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FS = [
'precision highp float;uniform vec2 R,M;uniform float T,A,K,P;uniform vec3 C;',
'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}',
/* prega: sobe devagar e quebra num vinco seco */
'float prega(float x){float f=fract(x);float s=smoothstep(0.,.80,f)*(1.-smoothstep(.80,1.,f));return s;}',
'float alt(vec2 p){',
' float n=ns(p*.75+vec2(T*.035,-T*.028));float n2=ns(p*1.7-vec2(T*.03,T*.02));',
' vec2 o=vec2(2.6,-2.9);vec2 d=p-o;float ang=atan(d.y,d.x);',
' float w=ang*7.2+n*1.35+n2*.28+T*.018;',
' float a=prega(w);float b=prega(w*2.+n*1.8)*.20;',
' vec2 q=p-M;float t=exp(-dot(q,q)*3.2)*P;',
' float calma=smoothstep(C.z-.9,C.z+.7,dot(p,C.xy));',
' return (a+b)*(1.-.72*t)*mix(.16,1.,calma)*A;}',
'void main(){vec2 p=(gl_FragCoord.xy-.5*R)/R.y*2.;float e=.006;',
' float h=alt(p),hx=alt(p+vec2(e,0.)),hy=alt(p+vec2(0.,e));',
' vec3 n=normalize(vec3((h-hx)/e*.34,(h-hy)/e*.34,1.));',
' vec3 l=normalize(vec3(-.55+M.x*.25,.62+M.y*.18,.62));',
' float dif=dot(n,l);float esp=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),18.);',
' float borda=pow(1.-n.z,1.6);',
' vec3 f0=vec3(.62,.085,.02),f1=vec3(1.,.31,.07),f2=vec3(1.,.62,.36),li=vec3(.79,.72,1.);',
' vec3 fogo=mix(f0,f1,smoothstep(.02,.60,dif));fogo=mix(fogo,f2,smoothstep(.66,1.,dif)*.75);fogo+=li*borda*.20*smoothstep(.5,.0,dif)+esp*.10;',
' vec3 t0=vec3(.045,.015,.030),t1=vec3(.135,.062,.092),t2=vec3(.36,.15,.17);',
' vec3 tin=mix(t0,t1,smoothstep(.05,.62,dif));tin=mix(tin,t2,smoothstep(.72,1.,dif)*.6);tin+=f1*esp*.10+li*borda*.07;',
' vec3 c=mix(fogo,tin,K);c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.018;gl_FragColor=vec4(c,1.);}'
].join('\n');
function Pano(tela, calma, aoFicar){
  if(leve || parado) return null; /* aqui o tecido é foto, já está no CSS */
  var gl = tela.getContext('webgl', {antialias:false, alpha:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:true});
  if(!gl) return null;
  var par = gl.getExtension('KHR_parallel_shader_compile'), mk = function(t, s){ var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o };
  var pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  var u = {};
  var o = {tela:tela, gl:gl, A:1, morto:true, pronto:false, K:0, P:0, mx:.4, my:.1, tx:.4, ty:.1, visto:true, escala:.6, ult:0};
  /* o tecido é liso: dá para desenhar menor e ampliar sem ninguém notar */
  o.mede = function(){ var d = Math.min(devicePixelRatio || 1, 1.25) * o.escala, w = Math.max(2, tela.clientWidth * d | 0), h = Math.max(2, tela.clientHeight * d | 0); if(tela.width === w && tela.height === h) return false; tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); return true };
  o.pinta = function(t){
    o.mx += (o.tx - o.mx) * .06; o.my += (o.ty - o.my) * .06;
    var c = calma(); gl.uniform2f(u.R, tela.width, tela.height); gl.uniform2f(u.M, o.mx, o.my); gl.uniform1f(u.T, t); gl.uniform1f(u.A, o.A); gl.uniform1f(u.K, o.K); gl.uniform1f(u.P, o.P); gl.uniform3f(u.C, c[0], c[1], c[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  (function espera(){
    if(par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return setTimeout(espera, 60);
    if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    'R M T A K P C'.split(' ').forEach(function(k){ u[k] = gl.getUniformLocation(pr, k) });
    setTimeout(function(){ if(leve) return; o.mede(); o.morto = false; o.pronto = true; aoFicar() }, 0);
  })();
  tela.addEventListener('webglcontextlost', function(e){ solta(o) });
  new IntersectionObserver(function(es){ o.visto = es[0].isIntersecting }).observe(tela);
  return o;
}
var cena = 0; /* avanço da abertura, 0 a 1 */
var pano = null, pano2 = null;
function teceAbertura(){ if(!pano) pano = Pano($('#pano'), function(){ var aberto = faixa(cena, .1, .2) - faixa(cena, .9, .96); return celular ? [0, -1, mix(-.35, -2.4, aberto)] : [1, .12, mix(.42, -2.4, aberto)] }, function(){ var c = $('#pano'); if(cena > .05) c.style.transition = 'none'; encena(); pano.pinta(6); c.classList.add('viva') }) }
function teceFinal(){ if(!pano2) pano2 = Pano($('#pano2'), function(){ return celular ? [0, 1, 2.2] : [1, .1, .5] }, function(){ pano2.pinta(46); $('#pano2').classList.add('viva') }) }
/* sem placa de vídeo, no modo leve ou se o contexto cair, entram as fotos do tecido: a troca de cor vira só transparência */
var noite = $('#noite'), semTecido = function(){ return !pano || pano.morto };
function solta(p){ if(!p || !p.pronto) return; p.morto = true; p.pronto = false; p.visto = false; var limpo = p.tela.cloneNode(false); limpo.classList.remove('viva'); p.tela.replaceWith(limpo); sujo = true; var x = p.gl.getExtension('WEBGL_lose_context'); if(x) x.loseContext() }
function ficaLeve(){ if(leve) return; leve = true; raiz.classList.add('leve'); try{ sessionStorage.setItem('leve', '1') }catch(e){} solta(pano); solta(pano2); encena() }
addEventListener('pointermove', function(e){
  if(!geo.contato) return; [pano, pano2].forEach(function(p, i){ if(!p || p.morto) return; var r = i ? {top:geo.contato.y - scrollY, height:geo.contato.h} : {top:0, height:H}; p.tx = (e.clientX - W / 2) / r.height * 2; p.ty = -((e.clientY - r.top) - r.height / 2) / r.height * 2; p.P = mouseFino ? 1 : 0 });
  rx = (e.clientX / W - .5); ry = (e.clientY / H - .5);
}, {passive:true});
var rx = 0, ry = 0, sx = 0, sy = 0;

/* ---------- palco: abertura e caminho do cliente ---------- */
var palco = $('#inicio'), oSite = $('#oSite'), oChat = $('#oChat'), oCrm = $('#oCrm'), abre = $('#abre'), fila = $('#cFila'), log = $('#cLog');
/* cada quadro: avanço, x, y (fração da tela), escala, giro x, y, z, opacidade */
var GRANDE = {
  site:[[0,.165,.035,1,5,-20,-6,1],[.09,.165,.035,1,5,-20,-6,1],[.19,.17,0,1.12,0,-12,0,1],[.34,.17,0,1.12,0,-5,0,1],[.43,.015,0,.86,0,18,0,1],[.60,.015,0,.86,0,18,0,1],[.67,-.24,0,.7,0,34,0,0],[.91,-.2,0,.6,0,24,0,0],[.96,-.045,.0,.76,0,12,-2,1],[1,-.045,0,.76,0,12,-2,1]],
  chat:[[0,.345,-.12,.86,4,-26,6,1],[.09,.345,-.12,.86,4,-26,6,1],[.18,.62,-.08,.8,0,-40,10,0],[.34,.6,0,.8,0,-40,0,0],[.43,.285,0,1.1,0,-9,0,1],[.60,.285,0,1.1,0,-9,0,1],[.67,.02,0,.94,0,15,0,1],[.78,.02,0,.94,0,15,0,1],[.84,-.24,0,.8,0,34,0,0],[.91,-.1,0,.6,0,20,0,0],[.96,.142,0,.76,0,2,0,1],[1,.142,0,.76,0,2,0,1]],
  crm:[[0,.345,.27,.80,8,-20,-4,1],[.09,.345,.27,.80,8,-20,-4,1],[.18,.64,.34,.7,0,-36,6,0],[.60,.64,0,.8,0,-40,0,0],[.67,.305,0,1.04,0,-10,0,1],[.78,.305,0,1.04,0,-10,0,1],[.84,.18,0,1.28,0,0,0,1],[.91,.18,0,1.28,0,0,0,1],[.96,.364,0,.71,0,-8,1,1],[1,.364,0,.71,0,-8,1,1]]
};
var PEQ = {
  site:[[0,-.2,.36,.66,6,16,-8,1],[.09,-.2,.36,.66,6,16,-8,1],[.19,0,-.12,1,0,-8,0,1],[.34,0,-.12,1,0,4,0,1],[.43,-.62,-.12,.8,0,40,0,0],[.91,-.6,-.12,.6,0,30,0,0],[.96,-.28,.17,.47,0,14,-4,1],[1,-.28,.17,.47,0,14,-4,1]],
  chat:[[0,.24,.31,.62,4,-18,7,1],[.09,.24,.31,.62,4,-18,7,1],[.18,.9,.2,.7,0,-40,10,0],[.34,.9,-.12,.8,0,-40,0,0],[.43,0,-.12,1,0,-4,0,1],[.60,0,-.12,1,0,-4,0,1],[.67,-.02,-.27,.62,0,0,-2,1],[.78,-.02,-.27,.62,0,0,-2,1],[.84,-.7,-.2,.6,0,30,0,0],[.91,-.5,-.12,.5,0,20,0,0],[.96,.02,.13,.47,0,0,0,1],[1,.02,.13,.47,0,0,0,1]],
  crm:[[0,.06,.53,.6,8,-8,-3,1],[.09,.06,.53,.6,8,-8,-3,1],[.18,.5,.8,.6,0,0,6,0],[.60,0,.5,.7,0,0,0,0],[.67,.0,-.055,.8,0,0,0,1],[.78,.0,-.055,.8,0,0,0,1],[.84,0,-.11,.86,0,0,0,1],[.91,0,-.11,.86,0,0,0,1],[.96,.28,.23,.41,0,-10,3,1],[1,.28,.23,.41,0,-10,3,1]]
};
function quadro(l, p){
  var i = 0; while(i < l.length - 2 && p > l[i + 1][0]) i++;
  var a = l[i], b = l[i + 1], t = suave(faixa(p, a[0], b[0])), r = []; for(var k = 1; k < 8; k++) r.push(mix(a[k], b[k], t)); return r;
}
var K = 1, marcas = $$('#cFila mark'), vagas = {}, voos = [], falas = $$('#falas li'), msgs = $$('#cFila .m'), base = [];
$$('.o-crm [data-v]').forEach(function(e){ vagas[e.dataset.v] = e });
marcas.forEach(function(m){ var b = document.createElement('b'); b.textContent = m.dataset.k === 'carga' ? 'Soja' : m.textContent; $('#voadores').appendChild(b); voos.push({de:m, ate:vagas[m.dataset.k], el:b, w:0, h:0}) });
function poe(el, q, ordem){
  if(q[6] < .01){ st(el, 'visibility', 'hidden'); return }
  var amp = 1 - faixa(cena, .08, .2) * .72;
  st(el, 'visibility', 'visible'); st(el, 'opacity', q[6].toFixed(3));
  st(el, 'transform', 'translate3d(' + (q[0] * W + sx * 34 * ordem * amp).toFixed(1) + 'px,' + (q[1] * H + sy * 26 * ordem * amp).toFixed(1) + 'px,0) rotateX(' + (q[3] - sy * 8 * amp).toFixed(2) + 'deg) rotateY(' + (q[4] + sx * 12 * amp).toFixed(2) + 'deg) rotateZ(' + q[5].toFixed(2) + 'deg) scale(' + (q[2] * K).toFixed(4) + ')');
}
var meio = function(e){ var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] };
var fios = [0,1,2].map(function(i){ return {p:$('#fio' + i), c:$('#pulso' + i), op:0} });
/* a e b podem vir vazios: fio invisível não mede nada */
function liga(i, a, b, quanto, op){
  var f = fios[i]; if(quanto < .004 || !a) op = 0; f.op = op; st(f.p, 'opacity', op.toFixed(2)); if(op < .01){ st(f.c, 'opacity', 0); return }
  var dx = Math.max(60, Math.abs(b[0] - a[0]) * .55), cai = i ? 0 : 40, n = function(v){ return +v.toFixed(1) };
  f.k = [a[0], a[1], a[0] + dx, a[1] - cai, b[0] - dx, b[1] + cai, b[0], b[1]].map(n); f.cheio = quanto > .98;
  f.p.setAttribute('d', 'M' + f.k[0] + ' ' + f.k[1] + 'C' + f.k.slice(2).join(' ')); st(f.p, 'strokeDashoffset', (1 - quanto).toFixed(4));
}
function pulsos(t){ fios.forEach(function(f, i){
  var v = f.op > .5 && f.cheio; st(f.c, 'opacity', v ? 1 : 0); if(!v) return;
  var u = (t * .42 + i * .3) % 1, w = 1 - u, k = f.k, a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u;
  f.c.setAttribute('cx', (a * k[0] + b * k[2] + c * k[4] + d * k[6]).toFixed(1)); f.c.setAttribute('cy', (a * k[1] + b * k[3] + c * k[5] + d * k[7]).toFixed(1));
}) }
var abertura = parado ? 1 : 0, letras = [], valorEl = $('#rValor'), trilho = $('#rTrilho'), topo = $('#topo'), tela = $('.palco-tela'), abreResto = [], portas = $$('.porta'), aviso = $('#avisoSim'), sBtn = $('#sBtn'), oi = $('#oi'), pSite = $('#pSite'), pChatE = $('#pChatE'), pChatD = $('#pChatD'), pCrm = $('#pCrm'), sFoto = $('.o-site .s-foto'), valorTxt = '';
var am = function(f){ return 1 - Math.pow(1 - f, passo / 16.7) }, passo = 16.7; /* mesma sensação em 30, 60 ou 120 quadros */
function encena(){
  var p = cena, M = celular ? PEQ : GRANDE, tudo = abertura >= 1;
  var qa = quadro(M.site, p), qb = quadro(M.chat, p), qc = quadro(M.crm, p), ch = 1 - sai(abertura);
  if(ch > .001){ qa[1] += ch * .9; qb[1] += ch * 1.2; qc[1] += ch * .8; qa[5] += ch * 20; qb[5] -= ch * 24 }
  poe(oSite, qa, 1); poe(oChat, qb, -1.3); poe(oCrm, qc, 1.8);
  /* título: as letras dobram e somem */
  var s = faixa(p, .035, .15); st(abre, 'visibility', s >= 1 ? 'hidden' : 'visible');
  if(s < 1){
    letras.forEach(function(l, i){
      var e = leve ? 1 : suave(faixa(abertura, .05 + i * .035, .45 + i * .035)), f = suave(faixa(s, i / letras.length * .45, i / letras.length * .45 + .5));
      st(l, 'transform', e === 1 && f === 0 ? 'none' : 'translateY(' + ((1 - e) * 60 - f * 70).toFixed(1) + '%) rotateX(' + ((1 - e) * -92 + f * 88).toFixed(1) + 'deg)');
      st(l, 'opacity', Math.min(e * 1.6, 1 - f, 1).toFixed(2)); if(!leve) st(l, 'filter', f > .02 ? 'blur(' + (f * 9).toFixed(1) + 'px)' : 'none');
    });
    abreResto.forEach(function(el, i){ var e = leve ? 1 : suave(faixa(abertura, .4 + i * .1, .7 + i * .1)); st(el, 'opacity', Math.min(e, 1 - faixa(s, 0, .55)).toFixed(2)); st(el, 'transform', 'translateY(' + ((1 - e) * 24 - s * 50).toFixed(1) + 'px)') });
  }
  st(abre, 'pointerEvents', s > .3 ? 'none' : '');
  /* cor do palco */
  var escuro = suave(faixa(p, .10, .19)) - suave(faixa(p, .905, .955));
  if(semTecido()) st(noite, 'opacity', escuro.toFixed(3)); else { st(noite, 'opacity', '0'); pano.K = escuro }
  palco.dataset.tom = escuro > .5 ? 'osso' : 'tinta'; st(aviso, 'opacity', faixa(p, .16, .2).toFixed(2)); st(aviso, 'color', escuro > .5 ? '#f5f3f8' : '#1a0c12');
  /* toque no botão do site */
  sBtn.style.setProperty('--toque', p > .255 && p < .335 ? sai(faixa(p, .265, .325)).toFixed(3) : 0);
  st(sBtn, 'transform', 'scale(' + (1 - Math.sin(Math.PI * faixa(p, .255, .285)) * .07).toFixed(3) + ')');
  /* conversa */
  var n = p < .12 ? 4 : p < .36 ? 0 : Math.round(mix(0, msgs.length, faixa(p, .375, .56)));
  msgs.forEach(function(m, i){ m.classList.toggle('on', i < n) });
  var alvo = Math.min(0, logH - (n ? base[n - 1] : base[0]) - 16); filaY += (alvo - filaY) * am(.14); if(Math.abs(alvo - filaY) < .3) filaY = alvo; filaViva = filaY !== alvo; st(fila, 'transform', 'translateY(' + filaY.toFixed(1) + 'px)');
  oChat.classList.toggle('brilha', p > .635 && p < .9);
  /* etapas e valor: a proposta nasce junto com o número */
  var et = p < .12 ? 0 : p < .845 ? 1 : p < .885 ? 2 : 3; trilho.style.setProperty('--et', et); trilho.classList.toggle('fechou', et === 3);
  var vv = faixa(p, .845, .872), tx = vv > 0 ? 'R$ ' + Math.round(7400 * sai(vv)).toLocaleString('pt-BR') : 'A definir'; if(tx !== valorTxt) valorEl.textContent = valorTxt = tx;
  /* falas */
  falas.forEach(function(l, i){
    var e = suave(faixa(p, J[i][0], J[i][0] + .028)), f = suave(faixa(p, J[i][1], J[i][1] + .025)), o = Math.min(e, 1 - f);
    st(l, 'visibility', o < .02 ? 'hidden' : 'visible'); if(o < .02) return; st(l, 'opacity', o.toFixed(3)); if(!leve) st(l, 'filter', o < .98 ? 'blur(' + ((1 - o) * 12).toFixed(1) + 'px)' : 'none');
    st(l, 'transform', 'translateY(calc(' + (celular ? '0%' : '-50%') + ' + ' + ((1 - e) * 46 - f * 46).toFixed(1) + 'px))');
  });
  /* contas do fio e dos dados que voam: primeiro lê tudo, depois escreve tudo */
  var hero = p < .12, soHero = 1 - faixa(p, .03, .1), puxa = sai(faixa(abertura, .55, 1)), junto = faixa(p, .935, .97), fino = !celular || p > .9;
  var o0 = celular ? 0 : hero ? soHero : 0, o1 = !fino ? 0 : hero ? soHero : p < .63 ? faixa(p, .345, .36) * (1 - faixa(p, .60, .63)) : p < .9 ? 0 : junto, o2 = !fino ? 0 : hero ? soHero : p < .8 ? faixa(p, .64, .66) * (1 - faixa(p, .77, .8)) : p < .9 ? 0 : junto;
  var a0 = o0 && (function(){ var r = oi.getBoundingClientRect(); return [r.right - 4, r.top + r.height * .5] })(), b0 = o0 && meio(oSite), a1 = o1 && meio(pSite), b1 = o1 && meio(pChatE), a2 = o2 && meio(pChatD), b2 = o2 && meio(pCrm);
  var lidos = voos.map(function(v, i){ var f = hero ? 2 : (p - (.675 + i * .011)) / .05; if(f <= 0 || f >= 1) return [f]; var r = v.ate.getBoundingClientRect(); return [f, meio(v.de), [r.left + v.w / 2, r.top + r.height / 2]] });
  liga(0, a0, b0, puxa, o0); liga(1, a1, b1, hero ? puxa : p < .63 ? sai(faixa(p, .35, .43)) : sai(faixa(p, .94, .985)), o1); liga(2, a2, b2, hero ? puxa : p < .8 ? sai(faixa(p, .645, .69)) : sai(faixa(p, .955, 1)), o2);
  if(leve) fios.forEach(function(f){ st(f.c, 'opacity', 0) });
  portas.forEach(function(x){ st(x, 'opacity', fino ? 1 : 0) });
  voos.forEach(function(v, i){
    var l = lidos[i], f = l[0]; v.ate.classList.toggle('on', f >= 1); if(!l[1]){ st(v.el, 'opacity', 0); return }
    var e = suave(f), arco = Math.sin(Math.PI * e); st(v.el, 'opacity', Math.min(1, f * 8, (1 - f) * 8).toFixed(2));
    st(v.el, 'transform', 'translate3d(' + (mix(l[1][0], l[2][0], e) - v.w / 2).toFixed(1) + 'px,' + (mix(l[1][1], l[2][1], e) - arco * 90 - v.h / 2).toFixed(1) + 'px,0) rotate(' + (arco * (i % 2 ? 9 : -9)).toFixed(1) + 'deg)');
  });
}
var J = [[.175,.345],[.40,.605],[.65,.785],[.82,.90],[.945,2]], filaViva = false, logH = 0;
var filaY = 0;
/* letras do título, mantendo "oi" como balão inteiro */
if(!parado) (function(){
  var h = $('.abre h1'); h.setAttribute('aria-label', 'Do oi ao fechado.');
  $$('.linha', h).forEach(function(l){ [].slice.call(l.childNodes).forEach(function(n){
    if(n.nodeType === 3){ var f = document.createDocumentFragment(); n.textContent.split('').forEach(function(c){ if(c === ' '){ f.appendChild(document.createTextNode(' ')); return } var s = document.createElement('span'); s.className = 'l'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); f.appendChild(s) }); l.replaceChild(f, n) } else { n.classList.add('l'); n.setAttribute('aria-hidden', 'true') } }) });
  letras = $$('.l', h); abreResto = [].slice.call(abre.children, 1);
})();

/* ---------- títulos que desdobram ---------- */
var vigia = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('visto'); vigia.unobserve(e.target) } }) }, {threshold:.35});
if(!parado) $$('.dobra').forEach(function(h){
  var t = h.textContent; h.textContent = '';
  t.split(' ').forEach(function(p, i){ if(i) h.appendChild(document.createTextNode(' ')); var a = document.createElement('span'), b = document.createElement('span'); a.className = 'p'; b.textContent = p; b.style.setProperty('--i', i); a.appendChild(b); h.appendChild(a) });
  vigia.observe(h);
});

/* ---------- passagens com fio ---------- */
var passas = $$('.passa').map(function(e){ return {e:e, p:$('path', e), c:$('circle', e), L:0} });
function tracaPassas(){
  passas.forEach(function(o){ var w = o.e.clientWidth, h = o.e.clientHeight, a = o.e.dataset.de * w, b = o.e.dataset.ate * w, g = h * .5;
    o.p.setAttribute('d', 'M' + a + ' -30C' + a + ' ' + g + ' ' + b + ' ' + g + ' ' + b + ' ' + (h - 16)); o.L = o.p.getTotalLength(); o.f = -1 });
  var ps = $('#passos'), sv = $('svg', ps), bs = $$('.passo b').map(function(b){ var r = b.getBoundingClientRect(), q = ps.getBoundingClientRect(); return [r.left - q.left + r.width / 2, r.top - q.top + r.height / 2] }), d = 'M' + bs[0];
  for(var i = 1; i < bs.length; i++){ var a = bs[i - 1], b = bs[i], m = (a[0] + b[0]) / 2; d += celular ? 'L' + b : 'C' + [m, a[1], m, b[1], b[0], b[1]] }
  $$('path', sv).forEach(function(p){ p.setAttribute('d', d) }); var luz = $('.luz', sv); passos = {e:ps, p:luz, c:$('circle', sv), L:luz.getTotalLength(), l:$$('.passo'), f:-1};
}
var passos;

/* ---------- pilha de sites ---------- */
var projs = $$('.proj').map(function(e){ return {e:e, d:$('.proj-in', e), n:$('.nav-fr', e), c:$('.cel-fr', e), ni:$('.nav-fr img', e), ci:$('.cel-fr img', e), v:0} });
projs.forEach(function(o, i){ if(i < projs.length - 1){ o.s = document.createElement('div'); o.s.className = 'sombra'; o.d.appendChild(o.s) } });
function empilha(y){
  var vivo = false;
  projs.forEach(function(o, i){
    var top = o.g.y - y; if(top + o.g.h < -50 || top > H * 1.15) return;
    var curso = o.g.h - H, alvo = -top / curso, entra = faixa(top, H, 0), cobre = o.s ? faixa(-top, curso - H, curso) : 0;
    o.v += (alvo - o.v) * am(.14); if(Math.abs(alvo - o.v) < .0004) o.v = alvo; else vivo = true;
    var pan = faixa(o.v, -.25, 1), e = sai(entra);
    st(o.ni, 'transform', 'translate3d(0,' + (-Math.min(o.sn, H * 1.9) * pan).toFixed(1) + 'px,0)'); st(o.ci, 'transform', 'translate3d(0,' + (-o.sc * pan).toFixed(1) + 'px,0)');
    st(o.n, 'transform', 'rotateY(' + ((1 - e) * -58 - sx * 5).toFixed(2) + 'deg) rotateX(' + (sy * 4).toFixed(2) + 'deg)');
    st(o.c, 'transform', 'translate3d(' + (sx * 26).toFixed(1) + 'px,' + ((1 - e) * 60 + sy * 18).toFixed(1) + '%,90px) rotateY(' + ((1 - e) * 40 + 8 + sx * 8).toFixed(2) + 'deg)');
    st(o.d, 'transform', 'scale(' + (1 - cobre * .1).toFixed(4) + ')'); if(o.s) st(o.s, 'opacity', (cobre * .55).toFixed(3));
  });
  return vivo;
}

/* ---------- frase que acende ---------- */
var ac = $('#acende'), palavras = [];
if(!parado){ var tx = ac.textContent; ac.textContent = ''; tx.split(' ').forEach(function(p, i){ if(i) ac.appendChild(document.createTextNode(' ')); var s = document.createElement('span'); s.textContent = p; ac.appendChild(s); palavras.push(s) }) }

/* ---------- laço único ---------- */
var tons = $$('[data-tom]').map(function(e){ return {e:e} }), mesa = $('#mesa'), planoE = $('.plano:first-child'), planoD = $('.plano:last-child'), planosG = $('.planos-g'), fab = $('#fab'), abas = $$('.aba').map(function(e){ return {e:e} }), abaManual = false, ultimoY = scrollY, nome = $('#peNome'), contato = $('#contato'), ini = performance.now(), antes = 0, lentos = 0, sujo = true, yAntes = -1, geo = {}, pilhaViva = false;
/* a página é medida uma vez e de novo só quando algo muda de tamanho; durante a rolagem ninguém pergunta nada ao navegador */
function lugar(e){ var y = 0, h = e.offsetHeight; for(var n = e; n; n = n.offsetParent) y += n.offsetTop; return {y:y, h:h} }
function geometria(){
  geo.palco = lugar(palco); geo.mesa = lugar(mesa); geo.planos = lugar(planosG); geo.ac = lugar(ac); geo.nome = lugar(nome); geo.contato = lugar(contato); geo.passos = lugar(passos ? passos.e : $('#passos'));
  passas.forEach(function(o){ o.g = lugar(o.e); o.f = -1 }); tons.forEach(function(o){ o.g = lugar(o.e) }); abas.forEach(function(o){ o.g = lugar(o.e) });
  projs.forEach(function(o){ o.g = lugar(o.e); o.sn = Math.max(0, o.ni.offsetHeight - o.n.clientHeight); o.sc = Math.max(0, Math.min(o.ci.offsetHeight - o.c.clientHeight, H * 1.5)) }); if(passos) passos.f = -1;
  sujo = true;
}
function volta(agora){
  requestAnimationFrame(volta);
  if(document.hidden){ antes = agora; return }
  var t = (agora - ini) / 1000, dt = agora - antes, y = scrollY, moveu = y !== yAntes || sujo; antes = agora; yAntes = y; passo = Math.min(dt, 100);
  if(abertura < 1) abertura = Math.min(1, abertura + Math.min(dt, 60) / (leve ? 900 : 1700));
  /* aparelho sofrendo: primeiro o tecido perde definição, depois entra o modo leve, sem recarregar nada */
  if(!leve && t > 3 && (moveu || y < geo.palco.h)){ if(dt > 30 && dt < 500) lentos += dt > 55 ? 2 : 1; else if(lentos > 0) lentos -= .35;
    if(lentos > 16){ lentos = 0; if(!semTecido() && pano.escala > .5){ [pano, pano2].forEach(function(p){ if(p){ p.escala = .38; p.mede() } }) } else ficaLeve() } }
  sx += (rx - sx) * am(.07); sy += (ry - sy) * am(.07); var olho = Math.abs(rx - sx) + Math.abs(ry - sy) > .003;
  var noPalco = y < geo.palco.y + geo.palco.h, alvo = faixa(y, geo.palco.y, geo.palco.y + geo.palco.h - H), anda = cena !== alvo;
  if(anda){ cena += (alvo - cena) * am(.13); if(Math.abs(alvo - cena) < .0003) cena = alvo }
  if(noPalco){
    if(moveu || anda || olho || filaViva || abertura < 1) encena();
    if(!leve){ pulsos(t); if(pano && pano.visto && !pano.morto && agora - pano.ult > 30){ pano.ult = agora; pano.pinta(t) } }
  }
  if(!leve && pano2 && pano2.visto && !pano2.morto && agora - pano2.ult > 30){ pano2.ult = agora; pano2.pinta(t + 40) }
  if(!solto){ if(y > 40) libera(); else { sujo = false; return } }
  if(moveu || pilhaViva || (olho && y > projs[0].g.y - H && y < projs[3].g.y + projs[3].g.h)) pilhaViva = empilha(y);
  if(moveu){ rola(y); sujo = false }
  if(cur && (cur.on || cur.x !== cur.tx)){ cur.x += (cur.tx - cur.x) * am(.2); cur.y += (cur.ty - cur.y) * am(.2); if(cur.on) st(cur.e, 'transform', 'translate3d(' + cur.x.toFixed(1) + 'px,' + cur.y.toFixed(1) + 'px,0)'); else cur.x = cur.tx }
}
function rola(y){
  var na = function(g){ return g.y - y < H * 1.1 && g.y + g.h - y > -60 }, g, f, k;
  passas.forEach(function(o){ if(!na(o.g)) return; f = +faixa(H * .72 - (o.g.y - y), 0, o.g.h + H * .06).toFixed(3); if(f === o.f) return; o.f = f; st(o.p, 'strokeDashoffset', 1 - f); k = o.p.getPointAtLength(o.L * f); o.c.setAttribute('cx', k.x); o.c.setAttribute('cy', k.y); st(o.c, 'opacity', f > .01 ? 1 : 0) });
  g = geo.passos; if(passos && na(g)){ f = +faixa(H * .7 - (g.y - y), 0, g.h * (celular ? .9 : .8)).toFixed(3); if(f !== passos.f){ passos.f = f; st(passos.p, 'strokeDashoffset', 1 - f); k = passos.p.getPointAtLength(passos.L * f); passos.c.setAttribute('cx', k.x); passos.c.setAttribute('cy', k.y); passos.l.forEach(function(x, i){ x.classList.toggle('on', f >= [.02, .49, .98][i]) }) } }
  g = geo.mesa; if(na(g)){ f = 1 - sai(faixa(H - (g.y - y), 0, H * .62)); st(mesa, 'transform', f < .002 ? 'none' : 'perspective(1600px) rotateX(' + (f * 26).toFixed(2) + 'deg) scale(' + (1 - f * .08).toFixed(4) + ')') }
  g = geo.planos; if(na(g) && !celular){ f = 1 - sai(faixa(H - (g.y - y), H * .12, H * .72)); st(planoE, 'transform', 'rotateY(' + (f * 62).toFixed(2) + 'deg)'); st(planoD, 'transform', 'rotateY(' + (f * -62).toFixed(2) + 'deg)') }
  g = geo.ac; if(na(g)){ f = faixa(H * .82 - (g.y - y), 0, g.h + H * .22) * (palavras.length + 3); palavras.forEach(function(s, i){ st(s, 'opacity', (.16 + .84 * lim((f - i) / 3, 0, 1)).toFixed(2)) }) }
  if(!abaManual) abas.forEach(function(x){ if(!na(x.g)) return; var v = x.g.y + x.g.h / 2 - y < H * .52; if(x.e.classList.contains('vira') !== v){ x.e.classList.toggle('vira', v); chaves() } });
  g = geo.nome; if(na(g)){ f = sai(faixa(H - (g.y - y), 0, g.h * 1.3)); if(leve) st(nome, 'transform', 'scaleX(' + mix(.62, 1, f).toFixed(3) + ')'); else st(nome, 'fontStretch', Math.round(mix(75, 125, f)) + '%') }
  cabecalho(y);
}
function cabecalho(y){
  var g = geo.contato;
  /* cabeçalho acompanha a cor da seção */
  var tom = 'tinta'; tons.forEach(function(o){ if(o.g.y - y <= 40 && o.g.y + o.g.h - y > 40) tom = o.e.dataset.tom });
  topo.classList.toggle('osso', tom === 'osso' && !raiz.classList.contains('aberto'));
  topo.classList.toggle('solido', y > geo.palco.y + geo.palco.h - 60);
  if(Math.abs(y - ultimoY) > 6){ topo.classList.toggle('some', y > ultimoY && y > 200 && !raiz.classList.contains('aberto')); ultimoY = y }
  fab.classList.toggle('some', geo.palco.y + geo.palco.h - y > H * .5 || (g.y - y < H * .7 && g.y + g.h - y > 0));
}
function mede(){
  W = innerWidth; celular = W <= 900; H = parado ? innerHeight : tela.clientHeight || innerHeight; K = celular ? Math.min(H * .56 / 580, (W - 40) / 350) : Math.min(H / 830, W / 1420);
  base = msgs.map(function(m){ return m.offsetTop + m.offsetHeight }); logH = log.clientHeight; voos.forEach(function(v){ v.w = v.el.offsetWidth; v.h = v.el.offsetHeight });
  geo.palco = lugar(palco); sujo = true; [pano, pano2].forEach(function(p){ if(p && p.pronto) p.mede() });
  if(solto) medeResto();
}
function medeResto(){ tracaPassas(); lequeMede(); fiosAuto(); geometria() }
/* a abertura monta só a primeira tela. O resto da página entra em fatias, nos momentos de folga, ou na hora se a pessoa tiver pressa */
var solto = false, adiadas = $$('main > :not(#inicio), .pe'), folga = window.requestIdleCallback ? function(f){ requestIdleCallback(f, {timeout:700}) } : function(f){ setTimeout(f, 60) };
function libera(){
  if(solto) return; solto = true; adiadas.forEach(function(e){ e.style.contentVisibility = 'visible' }); adiadas = [];
  ramo(0); $('.mz-log').scrollTop = 1e6; medeResto();
  if(window.ResizeObserver){ var mg; new ResizeObserver(function(){ cancelAnimationFrame(mg); mg = requestAnimationFrame(function(){ tracaPassas(); geometria() }) }).observe($('main')) }
  if(!parado && !leve) new IntersectionObserver(function(es, o){ if(es[0].isIntersecting){ o.disconnect(); teceFinal() } }, {rootMargin:'900px'}).observe(contato);
}
function fatia(){ if(solto) return; if(abertura < 1) return setTimeout(fatia, 200); if(!adiadas.length) return libera(); adiadas.shift().style.contentVisibility = 'visible'; setTimeout(function(){ folga(fatia) }, 30) }

/* ---------- menu ---------- */
addEventListener('click', function(e){ if(e.target.closest && e.target.closest('a[href^="#"]')) libera() }, true);
var burger = $('.burger'), gaveta = $('#gaveta');
function menu(v){ raiz.classList.toggle('aberto', v); burger.setAttribute('aria-expanded', v); burger.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); gaveta.inert = !v; document.body.style.overflow = v ? 'hidden' : '' }
burger.onclick = function(){ menu(!raiz.classList.contains('aberto')) };
$$('a', gaveta).forEach(function(a){ a.addEventListener('click', function(){ menu(false) }) });
addEventListener('keydown', function(e){ if(e.key === 'Escape' && raiz.classList.contains('aberto')){ menu(false); burger.focus() } });

/* ---------- demonstração dentro da página ---------- */
var demo = $('#demo');
$('#mesaBtn').onclick = function(e){ if(celular || e.metaKey || e.ctrlKey) return; e.preventDefault(); var b = this; if(!demo.src){ b.firstChild.textContent = 'Abrindo… '; demo.onload = function(){ mesa.classList.add('solta'); demo.tabIndex = 0; demo.focus({preventScroll:true}) }; demo.src = demo.dataset.src } mesa.scrollIntoView({block:'center', behavior:parado ? 'auto' : 'smooth'}) };

/* ---------- leque de soluções ---------- */
var leque = $('#leque'), folhas = $$('.folha', leque);
function lequeMede(){ if(celular) leque.style.removeProperty('--lg'); else leque.style.setProperty('--lg', Math.round((leque.clientWidth - 30) * .7) + 'px') }
folhas.forEach(function(f){ $('.folha-t', f).onclick = function(){
  var fecha = celular && f.classList.contains('ativa');
  folhas.forEach(function(g){ var on = g === f && !fecha; g.classList.toggle('ativa', on); $('.folha-t', g).setAttribute('aria-expanded', on) }); setTimeout(fiosAuto, 60); setTimeout(fiosAuto, 900); if(f.contains($('#miniSite'))) vesteSite();
} });

/* assistente que responde */
(function(){
  var z = $('#miniZap'), l = $('.mz-log', z), R = {'Vocês abrem sábado?':'Abrimos sábado, das 8h às 13h. Quer que eu reserve um horário?', 'Quanto custa a revisão?':'A revisão completa sai por R$ 180. Posso marcar para sábado às 9h?', 'Quero falar com alguém':'Claro! Já chamei a equipe e passei o resumo da nossa conversa.'}, vez = 0;
  var add = function(t, c){ var p = document.createElement('p'); p.className = 'm ' + (c || ''); if(c === 'digita') p.innerHTML = '<i></i><i></i><i></i>'; else p.textContent = t; l.appendChild(p); while(l.children.length > 9) l.firstChild.remove(); l.scrollTo({top:1e6, behavior:parado ? 'auto' : 'smooth'}); return p };
  $$('button', z).forEach(function(b){ b.onclick = function(){ var q = b.textContent, eu = ++vez; $$('.digita', l).forEach(function(d){ d.remove() }); add(q, 'eu'); var d = setTimeout(function(){ if(eu !== vez) return; var g = add('', 'digita'); setTimeout(function(){ g.remove(); add(R[q]) }, 850) }, 350) } });
})();

/* mini CRM: toque avança, com deslize de um lugar para o outro */
(function(){
  var m = $('#miniCrm'), C = ['Novos','Conversa','Fechado'], L = [{n:'Marina',i:'WhatsApp',v:320,c:0},{n:'João',i:'Instagram',v:180,c:0},{n:'Carla',i:'Orçamento',v:560,c:1},{n:'Pedro',i:'Site',v:420,c:2}], els = {}, tot = 0;
  C.forEach(function(c, i){ var d = document.createElement('div'); d.className = 'mk-col'; d.innerHTML = '<h4>' + c + '<span></span></h4>' + (i === 2 ? '<p class="mk-tot"></p>' : ''); m.appendChild(d) });
  L.forEach(function(x){ var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>' + x.n + '</b>' + x.i + '<br>R$ ' + x.v; b.onclick = function(){ var a = {}; L.forEach(function(y){ a[y.n] = els[y.n].getBoundingClientRect() }); x.c = (x.c + 1) % 3; arruma(); L.forEach(function(y){ var r = els[y.n].getBoundingClientRect(), dx = a[y.n].left - r.left, dy = a[y.n].top - r.top; if((dx || dy) && !parado) els[y.n].animate([{transform:'translate(' + dx + 'px,' + dy + 'px)' + (y === x ? ' rotate(-5deg)' : '')},{transform:'none'}], {duration:620, easing:'cubic-bezier(.16,1,.3,1)'}) }); b.focus({preventScroll:true}) }; els[x.n] = b });
  function arruma(){ $$('.mk-col', m).forEach(function(d, i){ var l = L.filter(function(x){ return x.c === i }); $('h4 span', d).textContent = l.length; l.forEach(function(x){ d.insertBefore(els[x.n], $('.mk-tot', d)); els[x.n].setAttribute('aria-label', x.n + ', R$ ' + x.v + ', em ' + C[i] + '. Avançar etapa') }) });
    var novo = L.filter(function(x){ return x.c === 2 }).reduce(function(s, x){ return s + x.v }, 0), e = $('.mk-tot', m), de = tot, t0 = performance.now(); tot = novo; (function sobe(n){ var f = parado || !solto ? 1 : lim((n - t0) / 600, 0, 1); e.textContent = 'R$ ' + Math.round(mix(de, novo, sai(f))).toLocaleString('pt-BR'); if(f < 1 && tot === novo) requestAnimationFrame(sobe) })(t0) }
  arruma();
})();

/* automações: fios que ligam e desligam */
var ma = $('#miniAuto'), maB = $$('button', ma), maS = $('svg', ma);
function fiosAuto(){
  var q = ma.getBoundingClientRect(); if(!q.width) return; var n = $('.ma-nucleo', ma).getBoundingClientRect(), a = [n.right - q.left, n.top - q.top + n.height / 2], h = '';
  maB.forEach(function(b){ var r = b.getBoundingClientRect(), e = [r.left - q.left, r.top - q.top + r.height / 2], m = (a[0] + e[0]) / 2, on = b.getAttribute('aria-pressed') === 'true', d = 'M' + a + 'C' + [m, a[1], m, e[1], e[0], e[1]]; h += '<path d="' + d + '"' + (on ? ' class="on"' : '') + '/>' + (on && !parado ? '<circle r="6" class="on"><animateMotion dur="1.5s" repeatCount="indefinite" path="' + d + '"/></circle>' : '') });
  maS.innerHTML = h;
}
maB.forEach(function(b){ b.onclick = function(){ b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); fiosAuto() } });

/* site que troca de roupa: a foto só baixa quando alguém chega perto */
function vesteSite(){ $('#miniSite').style.setProperty('--foto', 'url("' + foto('3105409', celular || leve ? 640 : 860) + '")') }
folhas[3].addEventListener('pointerenter', vesteSite, {once:true});
(function(){ var s = $('#miniSite'), T = ['Corte, barba e boa conversa.','Seu horário, sem fila.','Barba feita. Moral alta.'];
  $$('.ms-cores button', s).forEach(function(b, i, l){ b.onclick = function(){ l.forEach(function(x){ x.setAttribute('aria-pressed', x === b) }); s.dataset.r = i; var t = $('.ms-tit', s); t.textContent = T[i]; if(!parado) $$('.ms-tit,.ms-btn', s).forEach(function(e, k){ e.animate([{transform:'perspective(500px) rotateX(-80deg)', opacity:0},{transform:'none', opacity:1}], {duration:600, delay:k * 70, easing:'cubic-bezier(.3,.9,.25,1)', fill:'backwards'}) }) } }) })();

/* ---------- ramos: a foto troca dobrando como sanfona ---------- */
var RAMOS = [
  {k:'Transportadoras e fretes', i:'2199293', d:'Quem pede cotação é respondido na hora e não esfria até o vendedor assumir.', u:['Origem, destino, carga e peso anotados antes de o vendedor entrar','Cliente consulta onde está a carga sem ligar','Proposta enviada e acompanhada até o fechamento'], demo:1},
  {k:'Clínicas e consultórios', i:'12745979', d:'Menos faltas, agenda cheia e paciente bem atendido desde a primeira mensagem.', u:['Paciente marca consulta pelo WhatsApp, a qualquer hora','Confirmação automática na véspera para reduzir faltas','Lembrete de retorno e de check-up no momento certo']},
  {k:'Salões e barbearias', i:'7755223', d:'O cliente agenda sozinho e você para de largar a tesoura para responder mensagem.', u:['Agendamento com horário, serviço e profissional','Aviso quando abre um horário vago na agenda','Mensagem automática para quem sumiu há 30 dias']},
  {k:'Restaurantes e padarias', i:'4913487', d:'Cardápio, horário e encomendas respondidos na hora, até no horário de pico.', u:['Cardápio e horário de funcionamento na hora','Reservas e encomendas organizadas numa lista só','Aviso de promoção do dia para clientes fiéis']},
  {k:'Oficinas e serviços', i:'8986040', d:'Orçamento rápido, cliente avisado e retorno garantido para a próxima revisão.', u:['Orçamento com fotos recebido e organizado','Aviso automático de que o serviço ficou pronto','Lembrete de revisão meses depois']},
  {k:'Lojas e comércio', i:'16344382', d:'Vender pelo WhatsApp sem se perder entre conversas, pedidos e trocas.', u:['Catálogo e preços enviados automaticamente','Aviso quando chega o produto que o cliente queria','Pós-venda e pedido de avaliação no Google']},
  {k:'Escritórios e advocacia', i:'8112178', d:'Triagem organizada e cliente informado, sem perder prazo nem documento.', u:['Triagem do caso antes da primeira reunião','Coleta de documentos pelo WhatsApp','Lembretes de reuniões e prazos importantes']},
  {k:'Academias e estúdios', i:'6111580', d:'Mais alunos entrando e menos alunos sumindo.', u:['Agendamento de aula experimental','Mensagem para reativar aluno que parou de vir','Aviso de mensalidade antes do vencimento']},
  {k:'Autônomos e prestadores', i:'3874620', d:'Parecer uma empresa grande, mesmo trabalhando sozinho.', u:['Atendimento profissional enquanto você trabalha','Propostas e cobranças enviadas no prazo','Todos os seus clientes organizados no celular']}
];
var ramos = $('#ramos'), sanfona = $('#sanfona'), ramoTx = $('#ramoTx'), sel = $('#montaRamo'), atual = -1;
RAMOS.forEach(function(r, i){
  var b = document.createElement('button'); b.type = 'button'; b.textContent = r.k; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'ramoPainel'); b.onclick = function(){ ramo(i, true) }; ramos.appendChild(b);
  var o = document.createElement('option'); o.textContent = o.value = r.k; sel.appendChild(o);
});
var tamFoto = function(){ return celular ? 640 : leve ? 760 : 960 }, pede = function(i){ new Image().src = foto(RAMOS[i].i, tamFoto()) };
[].forEach.call(ramos.children, function(b, i){ b.addEventListener('pointerenter', function(){ pede(i) }, {once:true}) });
function ramo(i, user){
  if(i === atual) return; atual = i; var r = RAMOS[i];
  $$('button', ramos).forEach(function(b, j){ b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1 });
  var N = leve ? 5 : 7, w = sanfona.clientWidth, h = sanfona.clientHeight, cam = document.createElement('div'); cam.className = 'cam'; var im = new Image();
  im.onload = function(){
    if(atual !== i) return;
    var s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s, ox = (w - iw) / 2, oy = (h - ih) / 2;
    for(var k = 0; k < N; k++){ var f = document.createElement('i'); f.style.cssText = 'background-image:url("' + im.src + '");background-size:' + iw + 'px ' + ih + 'px;background-position:' + (ox - k * w / N) + 'px ' + oy + 'px;transform-origin:' + (k % 2 ? '100%' : '0%') + ' 50%'; cam.appendChild(f) }
    sanfona.appendChild(cam); var velhas = $$('.cam', sanfona).slice(0, -1), limpa = function(){ velhas.forEach(function(v){ v.remove() }) };
    if(parado || !user) return limpa();
    [].forEach.call(cam.children, function(f, k){ var a = f.animate([{transform:'rotateY(' + (k % 2 ? 94 : -94) + 'deg)'},{transform:'none'}], {duration:760, delay:k * 48, easing:'cubic-bezier(.3,.9,.25,1)', fill:'backwards'}); if(k === N - 1) a.onfinish = limpa });
  }; im.src = foto(r.i, tamFoto());
  ramoTx.innerHTML = '<p>' + r.d + '</p><ul>' + r.u.map(function(x){ return '<li><svg aria-hidden="true"><use href="#i-ok"/></svg>' + x + '</li>' }).join('') + '</ul><div class="acoes">' + (r.demo ? '<a class="btn" href="#teste">Testar esse ramo</a>' : '') + '<a class="btn vazado" target="_blank" rel="noopener" href="' + zap('Olá! Tenho um negócio do ramo de ' + r.k.toLowerCase() + ' e quero saber o que dá para ligar.') + '">Quero no meu negócio</a></div>';
  if(user){ if(!parado) $$('p,li,.acoes', ramoTx).forEach(function(e, k){ e.animate([{opacity:0, transform:'translateY(14px)'},{opacity:1, transform:'none'}], {duration:520, delay:120 + k * 60, easing:'cubic-bezier(.16,1,.3,1)', fill:'backwards'}) });
    var b = ramos.children[i]; if(celular) ramos.scrollTo({left:b.offsetLeft - 20, behavior:'smooth'}); sel.value = r.k; escreve() }
}
ramos.addEventListener('keydown', function(e){ var d = {ArrowDown:1, ArrowRight:1, ArrowUp:-1, ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); var n = (atual + d + RAMOS.length) % RAMOS.length; ramo(n, true); ramos.children[n].focus() });

/* ---------- antes e depois ---------- */
function chaves(){ var n = abas.filter(function(a){ return a.e.classList.contains('vira') }).length; $$('.chave button').forEach(function(b){ b.setAttribute('aria-pressed', (b.dataset.m === '1') === (n >= abas.length / 2)) }); abas.forEach(function(a){ var v = a.e.classList.contains('vira'); $('.f', a.e).setAttribute('aria-hidden', v); $('.v', a.e).setAttribute('aria-hidden', !v) }) }
$$('.chave button').forEach(function(b){ b.onclick = function(){ abaManual = true; abas.forEach(function(a, i){ setTimeout(function(){ a.e.classList.toggle('vira', b.dataset.m === '1'); chaves() }, parado ? 0 : i * 90) }) } });
chaves();

/* ---------- monta a mensagem ---------- */
var previa = $('#previa'), montaBtn = $('#montaBtn');
function escreve(){
  var o = $$('#monta input:checked').map(function(i){ return i.value }), l = o.length > 1 ? o.slice(0, -1).join(', ') + ' e ' + o[o.length - 1] : o[0], r = sel.value;
  var t = 'Olá! ' + (o.length ? 'Quero ligar ' + l + ' no meu negócio' : 'Quero entender o que dá para ligar no meu negócio') + (r ? '. Meu ramo é ' + r.toLowerCase() : '') + '. Podemos conversar?';
  if(previa.textContent === t) return; previa.textContent = t; montaBtn.href = zap(t); if(solto && !parado) previa.animate([{opacity:0, transform:'translateY(16px) scale(.92)'},{opacity:1, transform:'none'}], {duration:450, easing:'cubic-bezier(.16,1,.3,1)'});
}
$('#monta').addEventListener('change', escreve); $('#monta').addEventListener('submit', function(e){ e.preventDefault() }); escreve();

/* ---------- cursor sobre os sites e transição entre páginas ---------- */
var cur = null;
if(mouseFino && !parado && !leve){ cur = {e:$('#cursor'), x:0, y:0, tx:0, ty:0};
  addEventListener('pointermove', function(e){ cur.tx = e.clientX; cur.ty = e.clientY; var on = !!e.target.closest && !!e.target.closest('.vitrine'); if(on && !cur.e.classList.contains('on')){ cur.x = cur.tx; cur.y = cur.ty } cur.on = on; cur.e.classList.toggle('on', on) }, {passive:true}) }
$$('.proj').forEach(function(p){ $$('a', p).forEach(function(a){ a.addEventListener('click', function(){ if(!parado) $('.nav-fr', p).style.viewTransitionName = 'vitrine' }) }) });
addEventListener('pageshow', function(){ $$('.nav-fr').forEach(function(n){ n.style.viewTransitionName = '' }) });

/* ---------- desligar e religar os efeitos ---------- */
function trocaEfeitos(){
  var v = parado ? '1' : '0', u = new URL(location.href), aqui = $$('main > section[id]').filter(function(s){ return s.getBoundingClientRect().top < innerHeight * .4 }).pop();
  u.hash = ''; u.searchParams.delete('movimento'); try{ localStorage.setItem('efeitos', v); sessionStorage.setItem('trecho', aqui ? aqui.id : 'inicio') }catch(e){ u.searchParams.set('movimento', v) }
  history.scrollRestoration = 'manual'; history.replaceState(null, '', u); location.reload();
}
$$('.efeitos').forEach(function(b){ b.setAttribute('aria-checked', !parado); b.title = parado ? 'Ligar os efeitos' : 'Desligar os efeitos'; b.onclick = function(){ b.setAttribute('aria-checked', parado); setTimeout(trocaEfeitos, 260) } });
/* a página recarrega e volta para o trecho em que a pessoa estava */
var trecho = null; try{ trecho = $('#' + (sessionStorage.getItem('trecho') || 'nada')); sessionStorage.removeItem('trecho') }catch(e){}
function voltaTrecho(){ if(trecho && trecho.id !== 'inicio') trecho.scrollIntoView({behavior:'instant', block:'start'}) }
addEventListener('load', function(){ voltaTrecho(); setTimeout(function(){ voltaTrecho(); trecho = null; history.scrollRestoration = 'auto' }, 350) });
['wheel', 'touchstart', 'keydown'].forEach(function(n){ addEventListener(n, function(){ trecho = null; indo = 0 }, {passive:true}) });

/* com as animações do aparelho desligadas o navegador pula seco até a seção: aqui o deslize é nosso */
var indo = 0;
function desliza(el){
  var de = scrollY, t0 = performance.now(), eu = indo = t0, dura = lim(500 + Math.abs(el.getBoundingClientRect().top) / 14, 600, 1300);
  requestAnimationFrame(function passo(n){
    if(indo !== eu) return; var f = lim((n - t0) / dura, 0, 1), ate = scrollY + el.getBoundingClientRect().top;
    scrollTo({top:mix(de, ate, f < .5 ? 4 * f * f * f : 1 - Math.pow(2 - 2 * f, 3) / 2), behavior:'instant'}); if(f < 1) requestAnimationFrame(passo); else indo = 0;
  });
}
if(!parado && matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('a[href^="#"]'), el = a && a.hash.length > 1 && $(a.hash); if(!el || a.className === 'pular' || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
  e.preventDefault(); history.pushState(null, '', a.hash); el.tabIndex = -1; el.focus({preventScroll:true}); desliza(el);
});

/* ---------- partida ---------- */
/* no celular a barra do navegador some e volta o tempo todo: só refaz a conta se a largura mudar */
var refaz, larg = innerWidth; addEventListener('resize', function(){ if(innerWidth === larg && innerWidth <= 900) return; clearTimeout(refaz); refaz = setTimeout(function(){ var w = innerWidth; mede(); if(solto && w !== larg && atual >= 0){ var a = atual; atual = -1; ramo(a) } larg = w }, 160) });
mede(); if(document.fonts) document.fonts.ready.then(mede);
raiz.classList.add('pronto');
if(parado){ addEventListener('scroll', function(){ libera(); cabecalho(scrollY) }, {passive:true}); trilho.classList.add('fechou'); valorEl.textContent = 'R$ 7.400' } else requestAnimationFrame(function(n){ antes = n; volta(n) });
if(location.hash.length > 1 || scrollY > 40 || trecho) libera(); voltaTrecho();
if(!solto) setTimeout(function(){ folga(fatia) }, parado ? 0 : leve ? 700 : 1500);
if(!parado && !leve) setTimeout(function(){ folga(teceAbertura) }, 250);
})();
