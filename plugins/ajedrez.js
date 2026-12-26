import crypto from 'crypto';
import { Chess } from 'chess.js';

function getHtml(lvl) {
  return '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    'body{margin:0;background:#121418;color:#fff;font-family:sans-serif;padding:8px;display:flex;justify-content:center}' +
    '.box{position:relative;width:100%;max-width:420px;background:#1c1f26;border-radius:12px;padding:10px}' +
    '.top{display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:6px}' +
    '.grid{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:100%;height:320px;border:2px solid #374151;border-radius:6px;overflow:hidden}' +
    '.c{display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;cursor:pointer;overflow:hidden;transition:transform .22s ease,background-color .2s ease}' +
    '.l{background:#dce2ec;color:#111}.d{background:#667892;color:#111}' +
    '.sel{outline:3px solid #22c55e;outline-offset:-3px}' +
    '.hint{box-shadow:inset 0 0 0 3px rgba(34,197,94,.7)}' +
    '.last{box-shadow:inset 0 0 0 3px rgba(250,204,21,.85)}' +
    '.chk{background:#dc2626 !important;color:#fff !important;outline:3px solid #fca5a5;outline-offset:-3px}' +
    '.pop{animation:popMove .28s ease}' +
    '@keyframes popMove{0%{transform:scale(.65);opacity:.5}100%{transform:scale(1);opacity:1}}' +
    '.lvls{display:flex;gap:3px;margin:6px 0 8px}.lvls b{flex:1;text-align:center;padding:5px 0;background:#2b303c;border-radius:5px;font-size:12px;cursor:pointer}' +
    '.lvls b.on{background:#f59e0b;color:#111}' +
    '.st{margin-top:8px;text-align:center;font-size:12px;font-weight:bold}' +
    '.endBox{display:none;margin-top:8px;padding:10px;border-radius:8px;background:#111827;border:1px solid #f59e0b;text-align:center}' +
    '.endTitle{font-size:14px;font-weight:bold;color:#fbbf24;margin-bottom:8px}' +
    '.promo{display:none;justify-content:center;gap:6px;margin-top:8px}.promo button{padding:6px 10px;border:0;border-radius:6px;background:#f59e0b;color:#111;font-weight:bold;font-size:16px;cursor:pointer}' +
    '.btn{margin-top:8px;width:100%;padding:9px;border:0;border-radius:8px;background:#16a34a;color:#fff;font-size:13px;font-weight:bold;cursor:pointer}' +
    '.btnNext{width:100%;padding:9px;border:0;border-radius:8px;background:#f59e0b;color:#111;font-size:13px;font-weight:bold;cursor:pointer}' +
    '</style></head><body><div class="box">' +
    '<div class="top"><div><b>NOVA CHESS</b> <span style="color:#fbbf24">LVL <span id="lv">' + lvl + '</span>/9</span></div><div>W:<span id="w">0</span> L:<span id="l">0</span> D:<span id="d">0</span></div></div>' +
    '<div class="lvls" id="lvls"></div>' +
    '<div class="grid" id="g"></div>' +
    '<div class="promo" id="promo"><button onclick="pickPromo(\'q\')">♕</button><button onclick="pickPromo(\'r\')">♖</button><button onclick="pickPromo(\'b\')">♗</button><button onclick="pickPromo(\'n\')">♘</button></div>' +
    '<div class="endBox" id="endBox"><div class="endTitle" id="endTitle"></div><button class="btnNext" onclick="resetG()">SEGUIR JUGANDO</button></div>' +
    '<div class="st" id="st">Tu turno (Blancas)</div>' +
    '<button class="btn" onclick="resetG()">NUEVA PARTIDA</button>' +
    '</div><script>' +
    'var G={wp:"♙",wn:"♘",wb:"♗",wr:"♖",wq:"♕",wk:"♔",bp:"♟",bn:"♞",bb:"♝",br:"♜",bq:"♛",bk:"♚"};' +
    'var V={p:100,n:320,b:330,r:500,q:900,k:0};' +
    'var START=[["br","bn","bb","bq","bk","bb","bn","br"],["bp","bp","bp","bp","bp","bp","bp","bp"],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0],["wp","wp","wp","wp","wp","wp","wp","wp"],["wr","wn","wb","wq","wk","wb","wn","wr"]];' +
    'var B=[],sel=null,hints=[],lastMove=null,animDest=null,turn="w",lvl=' + lvl + ',w=0,l=0,d=0,over=false,pendingPromo=null;' +
    'var cast={wk:true,wq:true,bk:true,bq:true},ep=null;' +
    'function cp(m){return m.map(function(r){return r.slice();});}' +
    'function cpC(c){return{wk:c.wk,wq:c.wq,bk:c.bk,bq:c.bq};}' +
    'var lb=document.getElementById("lvls");' +
    'for(var i=1;i<=9;i++){(function(n){var x=document.createElement("b");x.textContent=n;if(n===lvl)x.className="on";x.onclick=function(){lvl=n;document.getElementById("lv").textContent=n;var all=lb.children;for(var k=0;k<all.length;k++)all[k].className=(k+1===lvl?"on":"");};lb.appendChild(x);})(i);}' +
    'function sqAttacked(bd,tr,tc,byCol){for(var r=0;r<8;r++)for(var c=0;c<8;c++){var p=bd[r][c];if(!p||p[0]!==byCol)continue;var t=p[1];if(t==="p"){var dir=(byCol==="w"?-1:1);if(r+dir===tr&&(c-1===tc||c+1===tc))return true;}else if(t==="n"){var ks=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];for(var k=0;k<8;k++)if(r+ks[k][0]===tr&&c+ks[k][1]===tc)return true;}else if(t==="k"){if(Math.abs(r-tr)<=1&&Math.abs(c-tc)<=1&&(r!==tr||c!==tc))return true;}else{var dirs=[];if(t==="b"||t==="q")dirs=dirs.concat([[-1,-1],[-1,1],[1,-1],[1,1]]);if(t==="r"||t==="q")dirs=dirs.concat([[-1,0],[1,0],[0,-1],[0,1]]);for(var d0=0;d0<dirs.length;d0++)for(var s=1;s<8;s++){var nr=r+dirs[d0][0]*s,nc=c+dirs[d0][1]*s;if(nr<0||nr>7||nc<0||nc>7)break;if(nr===tr&&nc===tc)return true;if(bd[nr][nc])break;}}}return false;}' +
    'function findKing(bd,col){for(var r=0;r<8;r++)for(var c=0;c<8;c++)if(bd[r][c]===col+"k")return[r,c];return null;}' +
    'function inCheck(bd,col){var kp=findKing(bd,col);if(!kp)return false;return sqAttacked(bd,kp[0],kp[1],col==="w"?"b":"w");}' +
    'function applyMove(state,m,promoPiece){var bd=cp(state.bd),nc=cpC(state.cast),nep=null,col=state.turn,en=col==="w"?"b":"w";var r1=m[0],c1=m[1],r2=m[2],c2=m[3],p=bd[r1][c1];if(!p||(bd[r2][c2]&&bd[r2][c2][1]==="k"))return null;if(p[1]==="p"&&state.ep&&state.ep[0]===r2&&state.ep[1]===c2){bd[r1][c2]=0;}if(p[1]==="k"&&Math.abs(c2-c1)===2){if(inCheck(bd,col))return null;var midC=(c1+c2)/2;if(sqAttacked(bd,r1,midC,en)||sqAttacked(bd,r1,c2,en))return null;if(c2===6){if(bd[r1][7]!==col+"r"||bd[r1][5]||bd[r1][6])return null;bd[r1][5]=bd[r1][7];bd[r1][7]=0;}if(c2===2){if(bd[r1][0]!==col+"r"||bd[r1][1]||bd[r1][2]||bd[r1][3])return null;bd[r1][3]=bd[r1][0];bd[r1][0]=0;}}bd[r2][c2]=p;bd[r1][c1]=0;if(p[1]==="p"&&Math.abs(r2-r1)===2){nep=[(r1+r2)/2,c1];}if(p[1]==="p"&&(r2===0||r2===7)){bd[r2][c2]=col+(promoPiece||"q");}if(p==="wk"){nc.wk=false;nc.wq=false;}if(p==="bk"){nc.bk=false;nc.bq=false;}if(r1===7&&c1===7||r2===7&&c2===7)nc.wk=false;if(r1===7&&c1===0||r2===7&&c2===0)nc.wq=false;if(r1===0&&c1===7||r2===0&&c2===7)nc.bk=false;if(r1===0&&c1===0||r2===0&&c2===0)nc.bq=false;if(inCheck(bd,col))return null;return{bd:bd,cast:nc,ep:nep,turn:en};}' +
    'function genPseudo(state,col){var bd=state.bd,out=[];for(var r=0;r<8;r++)for(var c=0;c<8;c++){var p=bd[r][c];if(!p||p[0]!==col)continue;var t=p[1];if(t==="p"){var dir=(col==="w"?-1:1),st=(col==="w"?6:1);if(bd[r+dir]&&!bd[r+dir][c]){out.push([r,c,r+dir,c]);if(r===st&&bd[r+2*dir]&&!bd[r+2*dir][c])out.push([r,c,r+2*dir,c]);}for(var dc=-1;dc<=1;dc+=2){if(bd[r+dir]&&c+dc>=0&&c+dc<8){var q=bd[r+dir][c+dc];if(q&&q[0]!==col&&q[1]!=="k")out.push([r,c,r+dir,c+dc]);if(state.ep&&state.ep[0]===r+dir&&state.ep[1]===c+dc)out.push([r,c,r+dir,c+dc]);}}}else if(t==="n"){var ks=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];for(var k=0;k<8;k++){var nr=r+ks[k][0],nc=c+ks[k][1];if(nr>=0&&nr<8&&nc>=0&&nc<8&&(!bd[nr][nc]||(bd[nr][nc][0]!==col&&bd[nr][nc][1]!=="k")))out.push([r,c,nr,nc]);}}else if(t==="k"){for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++)if(dr||dc){var nr=r+dr,nc=c+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8&&(!bd[nr][nc]||(bd[nr][nc][0]!==col&&bd[nr][nc][1]!=="k")))out.push([r,c,nr,nc]);}var row=(col==="w"?7:0);if(r===row&&c===4){if((col==="w"?state.cast.wk:state.cast.bk)&&!bd[row][5]&&!bd[row][6]&&bd[row][7]===col+"r")out.push([row,4,row,6]);if((col==="w"?state.cast.wq:state.cast.bq)&&!bd[row][3]&&!bd[row][2]&&!bd[row][1]&&bd[row][0]===col+"r")out.push([row,4,row,2]);}}else{var dirs=[];if(t==="b"||t==="q")dirs=dirs.concat([[-1,-1],[-1,1],[1,-1],[1,1]]);if(t==="r"||t==="q")dirs=dirs.concat([[-1,0],[1,0],[0,-1],[0,1]]);for(var d0=0;d0<dirs.length;d0++)for(var s=1;s<8;s++){var nr=r+dirs[d0][0]*s,nc=c+dirs[d0][1]*s;if(nr<0||nr>7||nc<0||nc>7)break;if(!bd[nr][nc])out.push([r,c,nr,nc]);else{if(bd[nr][nc][0]!==col&&bd[nr][nc][1]!=="k")out.push([r,c,nr,nc]);break;}}}}return out;}' +
    'function getLegal(state,col){var st0={bd:state.bd,cast:state.cast,ep:state.ep,turn:col};return genPseudo(st0,col).filter(function(m){return !!applyMove(st0,m);});}' +
    'function evalPos(bd){var s=0;for(var r=0;r<8;r++)for(var c=0;c<8;c++){var p=bd[r][c];if(p)s+=(p[0]==="b"?1:-1)*(V[p[1]]||0);}return s;}' +
    'function showEnd(msg){over=true;document.getElementById("endTitle").textContent=msg;document.getElementById("endBox").style.display="block";}' +
    'function checkGameState(){var ms=getLegal({bd:B,cast:cast,ep:ep,turn:turn},turn);var chk=inCheck(B,turn);var st=document.getElementById("st");if(!ms.length){if(chk){if(turn==="b"){w++;document.getElementById("w").textContent=w;st.textContent="Jaque mate: has ganado";if(lvl<9){lvl++;document.getElementById("lv").textContent=lvl;var all=lb.children;for(var k=0;k<all.length;k++)all[k].className=(k+1===lvl?"on":"");}showEnd("JAQUE MATE: HAS GANADO");}else{l++;document.getElementById("l").textContent=l;st.textContent="Jaque mate: has perdido";showEnd("JAQUE MATE: HAS PERDIDO");}}else{d++;document.getElementById("d").textContent=d;st.textContent="Tabla por ahogado";showEnd("TABLA");}return true;}st.textContent=(chk?"¡JAQUE! ":"")+(turn==="w"?"Tu turno (Blancas)":"Bot pensando...");return false;}' +
    'function botPlay(){if(over||turn!=="b")return;var cur={bd:B,cast:cast,ep:ep,turn:"b"};var ms=getLegal(cur,"b");if(checkGameState())return;var pick=ms[Math.floor(Math.random()*ms.length)];if(lvl>=2){var best=-1e9;for(var i=0;i<ms.length;i++){var nxt=applyMove(cur,ms[i],"q");if(!nxt)continue;var sc=evalPos(nxt.bd);var cap=B[ms[i][2]][ms[i][3]];if(cap)sc+=(V[cap[1]]||0)*1.2;if(inCheck(nxt.bd,"w"))sc+=120;if(lvl<8)sc+=(Math.random()*(10-lvl))*45;if(sc>best){best=sc;pick=ms[i];}}}var res=applyMove(cur,pick,"q");if(res){B=res.bd;cast=res.cast;ep=res.ep;lastMove=pick;animDest=[pick[2],pick[3]];turn="w";}checkGameState();draw();animDest=null;}' +
    'function commitWhite(m,promo){var cur={bd:B,cast:cast,ep:ep,turn:"w"};var res=applyMove(cur,m,promo);if(!res)return;B=res.bd;cast=res.cast;ep=res.ep;lastMove=m;animDest=[m[2],m[3]];turn="b";sel=null;hints=[];pendingPromo=null;document.getElementById("promo").style.display="none";draw();animDest=null;if(!checkGameState())setTimeout(botPlay,550);}' +
    'window.pickPromo=function(piece){if(!pendingPromo)return;commitWhite(pendingPromo,piece);};' +
    'window.resetG=function(){B=cp(START);cast={wk:true,wq:true,bk:true,bq:true};ep=null;sel=null;hints=[];lastMove=null;animDest=null;turn="w";over=false;pendingPromo=null;document.getElementById("promo").style.display="none";document.getElementById("endBox").style.display="none";document.getElementById("st").textContent="Tu turno (Blancas)";draw();};' +
    'function draw(){var g=document.getElementById("g");g.innerHTML="";var wChk=inCheck(B,"w"),bChk=inCheck(B,"b"),wk=findKing(B,"w"),bk=findKing(B,"b");for(var r=0;r<8;r++)for(var c=0;c<8;c++){(function(rr,cc){var d0=document.createElement("div");d0.className="c "+(((rr+cc)%2===0)?"l":"d");if((wChk&&wk&&wk[0]===rr&&wk[1]===cc)||(bChk&&bk&&bk[0]===rr&&bk[1]===cc))d0.className+=" chk";if(sel&&sel[0]===rr&&sel[1]===cc)d0.className+=" sel";if(hints.some(function(h){return h[2]===rr&&h[3]===cc;}))d0.className+=" hint";if(lastMove&&((lastMove[0]===rr&&lastMove[1]===cc)||(lastMove[2]===rr&&lastMove[3]===cc)))d0.className+=" last";if(animDest&&animDest[0]===rr&&animDest[1]===cc)d0.className+=" pop";var p=B[rr][cc];if(p)d0.textContent=G[p];d0.onclick=function(){if(over||turn!=="w"||pendingPromo)return;if(sel){if(sel[0]!==rr||sel[1]!==cc){var hit=hints.find(function(h){return h[2]===rr&&h[3]===cc;});if(hit){var piece=B[sel[0]][sel[1]];if(piece==="wp"&&rr===0){pendingPromo=hit;document.getElementById("promo").style.display="flex";return;}commitWhite(hit);return;}}sel=null;hints=[];draw();return;}if(p&&p[0]==="w"){sel=[rr,cc];hints=getLegal({bd:B,cast:cast,ep:ep,turn:"w"},turn).filter(function(m){return m[0]===rr&&m[1]===cc;});draw();}};g.appendChild(d0);})(r,c);}}resetG();</script></body></html>';
}

export default {
  name: ['ajedrez', 'chess', 'mover', 'move'],
  async run({ sock, from, msg, args, text, reply }) {
    const jid = from || msg?.key?.remoteJid;
    if (!jid || !sock?.relayMessage) return reply?.('No se pudo iniciar el juego.');
    const engine = new Chess();
    const rawArgs = Array.isArray(args) && args.length ? args.map(String) : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);
    let lvl = 1;
    if ((rawArgs[0] || '').toLowerCase() === 'nivel') {
      const n = Number(rawArgs[1]);
      if (n >= 1 && n <= 9) lvl = n;
    }
    const startFen = engine.fen();
    void startFen;
    await sock.relayMessage(jid, {
      messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
      botForwardedMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          richResponseMessage: {
            messageType: 1,
            submessages: [{ messageType: 2, messageText: 'NOVA CHESS LVL ' + lvl + '/9' }],
            unifiedResponse: {
              data: Buffer.from(JSON.stringify({
                response_id: crypto.randomUUID(),
                sections: [{
                  view_model: {
                    primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', payload: getHtml(lvl), trusted_sources: [] },
                    __typename: 'GenAISingleLayoutViewModel',
                  },
                }],
              })).toString('base64'),
            },
            contextInfo: { forwardingScore: 1, isForwarded: true, forwardOrigin: 4 },
          },
        },
      },
    }, {});
  },
};
