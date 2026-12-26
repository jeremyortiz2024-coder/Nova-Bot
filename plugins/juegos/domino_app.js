import fs from 'fs';
import path from 'path';

const HTML_DOMINO = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dominó Nova-Bot</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:10px;background:#0b1018;color:#f8fafc;font-family:sans-serif}
  .wrap{max-width:920px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
  .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#131b29;padding:10px;border-radius:12px}
  .bar h1{margin:0;font-size:16px;margin-right:auto}
  select,button{border:0;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer}
  .g{background:#16a34a;color:#fff}
  .s{background:#334155;color:#fff}
  .w{background:#eab308;color:#0f172a}
  button:disabled{opacity:.45;cursor:not-allowed}
  .info{background:#131b29;border-left:4px solid #facc15;padding:9px 12px;border-radius:8px;font-size:14px}
  .madera{background:#4d2911;padding:10px;border-radius:18px}
  .mesa{background:#12542b;border-radius:12px;padding:12px;min-height:260px;display:flex;flex-direction:column;gap:12px}
  .bots{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
  .bot{background:rgba(0,0,0,.28);padding:7px 9px;border-radius:10px;text-align:center;border:1px solid rgba(255,255,255,.12)}
  .bot.on{border-color:#facc15;box-shadow:0 0 10px rgba(250,204,21,.45)}
  .dorsos{display:flex;gap:3px;justify-content:center;margin-top:5px;flex-wrap:wrap}
  .dorso{width:13px;height:22px;background:#7f1d1d;border:1px solid #fca5a5;border-radius:3px}
  .cadena{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;min-height:115px;background:rgba(0,0,0,.18);padding:10px;border-radius:10px}
  .ficha{display:inline-flex;flex-direction:column;align-items:center;justify-content:space-between;width:40px;height:76px;background:#fcfaf2;border:2px solid #cbd5e1;border-radius:7px;padding:3px;box-shadow:0 3px 0 #94a3b8;cursor:pointer}
  .ficha.h{flex-direction:row;width:76px;height:40px;cursor:default}
  .ficha.ok{border-color:#facc15;box-shadow:0 3px 0 #ca8a04,0 0 10px rgba(250,204,21,.6)}
  .mitad{position:relative;width:100%;height:46%}
  .ficha.h .mitad{width:46%;height:100%}
  .sep{width:76%;height:2px;background:#475569}
  .ficha.h .sep{width:2px;height:76%}
  .pip{position:absolute;width:6px;height:6px;border-radius:50%;background:#0f172a;transform:translate(-50%,-50%)}
  .pip.r{background:#dc2626}
  .mano-box{background:#131b29;padding:12px;border-radius:12px}
  .mano-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;color:#cbd5e1;margin-bottom:8px}
  .mano{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .lado-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.72);align-items:center;justify-content:center;z-index:20}
  .lado-card{background:#131b29;padding:16px;border-radius:12px;display:flex;flex-direction:column;gap:10px;min-width:240px;text-align:center}
  .lado-btns{display:flex;gap:10px;justify-content:center}
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <h1>Dominó Nova-Bot</h1>
    <select id="modo">
      <option value="2">2 Jugadores</option>
      <option value="4" selected>4 Jugadores</option>
    </select>
    <button class="g" id="btnNueva">Nueva mesa</button>
    <button class="w" id="btnPasar">Robar / Pasar</button>
  </div>
  <div class="info" id="info">Iniciando...</div>
  <div class="madera">
    <div class="mesa">
      <div class="bots" id="bots"></div>
      <div class="cadena" id="cadena"></div>
    </div>
  </div>
  <div class="mano-box">
    <div class="mano-top">
      <span id="mLbl">Tus fichas</span>
      <span id="pLbl">Pozo: 0</span>
    </div>
    <div class="mano" id="mano"></div>
  </div>
</div>

<div class="lado-modal" id="modal">
  <div class="lado-card">
    <div id="modalTxt">¿Dónde pones la ficha?</div>
    <div class="lado-btns">
      <button class="g" id="btnIzq">Izquierda</button>
      <button class="g" id="btnDer">Derecha</button>
      <button class="s" id="btnCancel">Cancelar</button>
    </div>
  </div>
</div>

<script>
try {
  var PIPS = {
    0:[],1:[[50,50]],2:[[28,28],[72,72]],3:[[25,25],[50,50],[75,75]],
    4:[[28,28],[72,28],[28,72],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],
    6:[[28,22],[72,22],[28,50],[72,50],[28,78],[72,78]]
  };
  var NOM = ["Tú","Bot 1","Bot 2","Bot 3"];
  var pozo=[], cadena=[], manos=[], turno=0, modo=4, pases=0, fin=false, timer=null, pendIdx=null;

  function barajar(a){
    for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}
    return a;
  }
  function ext(){return cadena.length ? [cadena[0][0], cadena[cadena.length-1][1]] : null;}
  function puede(f,e){return !e || f[0]===e[0] || f[1]===e[0] || f[0]===e[1] || f[1]===e[1];}
  function pts(m){return m.reduce(function(s,f){return s+f[0]+f[1];},0);}

  function elMitad(n){
    var d=document.createElement("div"); d.className="mitad";
    var list=PIPS[n]||[]; var rojo=(n===1||n===4);
    for(var i=0;i<list.length;i++){
      var p=document.createElement("span");
      p.className="pip"+(rojo?" r":"");
      p.style.left=list[i][0]+"%"; p.style.top=list[i][1]+"%";
      d.appendChild(p);
    }
    return d;
  }
  function elFicha(f, horiz, ok){
    var d=document.createElement("div");
    d.className="ficha"+(horiz?" h":"")+(ok?" ok":"");
    d.appendChild(elMitad(f[0]));
    var s=document.createElement("div"); s.className="sep"; d.appendChild(s);
    d.appendChild(elMitad(f[1]));
    return d;
  }

  function buscarSalidaDobleSeis(){
    for(var j=0;j<modo;j++){
      for(var i=0;i<manos[j].length;i++){
        if(manos[j][i][0]===6 && manos[j][i][1]===6){
          return {j:j, i:i, exacto:true};
        }
      }
    }
    var mejor={j:0, i:0, val:-1, exacto:false};
    for(var j2=0;j2<modo;j2++){
      for(var i2=0;i2<manos[j2].length;i2++){
        var f=manos[j2][i2];
        var score=((f[0]===f[1])?100:0)+(f[0]+f[1]);
        if(score>mejor.val){mejor={j:j2,i:i2,val:score,exacto:false};}
      }
    }
    return mejor;
  }

  function nueva(){
    if(timer) clearTimeout(timer);
    modo=parseInt(document.getElementById("modo").value,10)||4;
    fin=false; pases=0; pendIdx=null;
    var b=[]; for(var i=0;i<=6;i++) for(var j=i;j<=6;j++) b.push([i,j]);
    pozo=barajar(b); manos=[];
    for(var k=0;k<modo;k++) manos.push(pozo.splice(0,7));

    var salida=buscarSalidaDobleSeis();
    var fichaSalida=manos[salida.j].splice(salida.i,1)[0];
    cadena=[fichaSalida];
    turno=(salida.j+1)%modo;

    var msgSalida = salida.exacto
      ? (NOM[salida.j]+" salió con [6·6].")
      : (NOM[salida.j]+" abrió con ["+fichaSalida[0]+"·"+fichaSalida[1]+"].");
    render(msgSalida);
    botStep();
  }

  function colocar(jIdx, fIdx, lado){
    var m=manos[jIdx], f=m[fIdx], e=ext();
    var okIzq=(f[0]===e[0]||f[1]===e[0]), okDer=(f[0]===e[1]||f[1]===e[1]);
    var usar=lado||(okIzq?"izq":"der");
    var pieza;
    if(usar==="izq" && okIzq){
      pieza=(f[1]===e[0])?[f[0],f[1]]:[f[1],f[0]];
      cadena.unshift(pieza);
    } else if(usar==="der" && okDer){
      pieza=(f[0]===e[1])?[f[0],f[1]]:[f[1],f[0]];
      cadena.push(pieza);
    } else return false;
    m.splice(fIdx,1); pases=0;
    if(m.length===0){ fin=true; render("Ganó "+NOM[jIdx]+" por cierre."); return true; }
    return true;
  }

  function tocarFicha(idx){
    if(fin || turno!==0) return;
    var f=manos[0][idx], e=ext();
    if(!puede(f,e)){ render("Esa ficha no pega en los extremos."); return; }
    var okIzq=(f[0]===e[0]||f[1]===e[0]), okDer=(f[0]===e[1]||f[1]===e[1]);
    if(okIzq && okDer && e[0]!==e[1]){
      pendIdx=idx;
      document.getElementById("modalTxt").textContent="Pega en ambos lados ("+e[0]+" y "+e[1]+").";
      document.getElementById("modal").style.display="flex";
      return;
    }
    colocar(0,idx,okIzq?"izq":"der");
    if(fin) return;
    turno=(turno+1)%modo;
    render("Tiraste.");
    botStep();
  }

  function robarPasar(){
    if(fin || turno!==0) return;
    var e=ext();
    if(manos[0].some(function(f){return puede(f,e);})){ render("Tienes ficha jugable."); return; }
    if(pozo.length>0){
      manos[0].push(pozo.pop());
      pases=0;
      render("Robaste del pozo.");
      return;
    }
    pases++;
    if(pases>=modo){ tranca(); return; }
    turno=(turno+1)%modo;
    render("Pasaste sin jugada.");
    botStep();
  }

  function tranca(){
    fin=true;
    var arr=manos.map(function(m,i){return {i:i,p:pts(m)};}).sort(function(a,b){return a.p-b.p;});
    render("Tranca. Ganó "+NOM[arr[0].i]+" ("+arr.map(function(x){return NOM[x.i]+":"+x.p;}).join(" · ")+").");
  }

  function botStep(){
    if(fin || turno===0) return;
    timer=setTimeout(function(){
      if(fin || turno===0) return;
      var j=turno, m=manos[j], e=ext(), idx=-1, msg="";
      for(var i=0;i<m.length;i++) if(puede(m[i],e)){idx=i;break;}
      if(idx!==-1){
        var f=m[idx];
        colocar(j,idx,null);
        if(fin) return;
        msg=NOM[j]+" tiró ["+f[0]+"·"+f[1]+"].";
      } else if(pozo.length>0){
        m.push(pozo.pop()); pases=0; msg=NOM[j]+" robó.";
      } else {
        pases++;
        if(pases>=modo){ tranca(); return; }
        msg=NOM[j]+" pasó.";
      }
      turno=(j+1)%modo;
      render(msg);
      botStep();
    }, 650);
  }

  function render(msg){
    var e=ext();
    document.getElementById("info").textContent=msg+(e&&!fin?" · Extremos: "+e[0]+" y "+e[1]+" · Turno: "+NOM[turno]:"");
    document.getElementById("pLbl").textContent="Pozo: "+pozo.length;
    document.getElementById("mLbl").textContent="Tus fichas ("+(manos[0]?manos[0].length:0)+")"+(!fin&&turno===0?" — TU TURNO":"");

    var bots=document.getElementById("bots"); bots.innerHTML="";
    for(var i=1;i<modo;i++){
      var cant=(manos[i]||[]).length, b=document.createElement("div");
      b.className="bot"+(!fin&&turno===i?" on":"");
      var d=""; for(var k=0;k<cant;k++) d+='<span class="dorso"></span>';
      b.innerHTML='<small>'+NOM[i]+' ('+cant+')</small><div class="dorsos">'+d+'</div>';
      bots.appendChild(b);
    }

    var cad=document.getElementById("cadena"); cad.innerHTML="";
    for(var c=0;c<cadena.length;c++){
      var f=cadena[c];
      cad.appendChild(elFicha(f, f[0]!==f[1], false));
    }

    var mano=document.getElementById("mano"); mano.innerHTML="";
    var m0=manos[0]||[];
    for(var x=0;x<m0.length;x++){
      (function(idx){
        var ok=!fin&&turno===0&&puede(m0[idx],e);
        var el=elFicha(m0[idx], false, ok);
        el.onclick=function(){tocarFicha(idx);};
        mano.appendChild(el);
      })(x);
    }

    var btn=document.getElementById("btnPasar");
    var hay=!fin && turno===0 && m0.some(function(f){return puede(f,e);});
    btn.textContent=pozo.length>0?"Robar del pozo":"Pasar";
    btn.disabled=fin || turno!==0 || hay;
  }

  document.getElementById("btnNueva").onclick=nueva;
  document.getElementById("btnPasar").onclick=robarPasar;
  document.getElementById("modo").onchange=nueva;
  document.getElementById("btnCancel").onclick=function(){pendIdx=null;document.getElementById("modal").style.display="none";};
  document.getElementById("btnIzq").onclick=function(){
    var idx=pendIdx; pendIdx=null; document.getElementById("modal").style.display="none";
    if(idx===null)return; colocar(0,idx,"izq"); if(fin)return; turno=(turno+1)%modo; render("Tiraste a la izquierda."); botStep();
  };
  document.getElementById("btnDer").onclick=function(){
    var idx=pendIdx; pendIdx=null; document.getElementById("modal").style.display="none";
    if(idx===null)return; colocar(0,idx,"der"); if(fin)return; turno=(turno+1)%modo; render("Tiraste a la derecha."); botStep();
  };

  nueva();
} catch(err) {
  document.getElementById("info").textContent="Error en el juego: "+err.message;
}
</script>
</body>
</html>`;

export default {
  name: ['domino'],
  category: 'juegos',
  desc: 'Envía el juego de dominó descargable con cierre por tranca y pase limpio',
  async run(arg1, arg2 = {}) {
    const isCtxFirst = arg1 && typeof arg1 === 'object' && (arg1.sock || arg1.from || arg1.msg);
    const ctx = isCtxFirst ? arg1 : arg2;
    const m = isCtxFirst ? (arg1.msg || arg1.m || {}) : (arg1 || {});

    const sock = ctx?.sock || arg2?.sock || m?.conn || null;
    const from = ctx?.from || ctx?.chat || m?.chat || m?.key?.remoteJid || m?.from;
    const reply = typeof ctx?.reply === 'function'
      ? ctx.reply
      : typeof arg2?.reply === 'function'
        ? arg2.reply
        : (msg) => m?.reply?.(msg);

    const outPath = path.join(process.cwd(), 'media', 'domino.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, HTML_DOMINO, 'utf8');

    const quoted = ctx?.msg || m;

    if (sock?.sendMessage && from) {
      await sock.sendMessage(from, {
        document: fs.readFileSync(outPath),
        mimetype: 'text/html',
        fileName: 'domino.html',
        caption: '🁣 *Dominó Nova-Bot* — Salida por doble 6 · 2 o 4 jugadores.'
      }, { quoted });
      return;
    }

    return reply?.('No se pudo obtener sock/from del enrutador.');
  }
};
