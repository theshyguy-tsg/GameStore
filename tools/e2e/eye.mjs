/** Trình duyệt ẩn điều khiển qua HTTP: /size /go /js /tap /drag /shot /errs /quit. Dùng cho table.mjs, hoặc chạy riêng: node tools/e2e/eye.mjs <cổng> <thư mục tạm> */
import {spawn} from 'node:child_process';import http from 'node:http';import fs from 'node:fs';
const PORT=Number(process.argv[2]||8180);const S=(process.argv[3]||'.').replace(/\\/g,'/');const DBG=PORT+1260;
const exe=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
const ch=spawn(exe,['--headless=new','--remote-debugging-port='+DBG,`--user-data-dir=${S}/eye-prof`,'--no-first-run','--mute-audio','about:blank'],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,2500));
const t=(await (await fetch('http://127.0.0.1:'+DBG+'/json')).json()).find(x=>x.type==='page');
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const w=new Map();const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){w.get(m.id)?.(m.result||m.error);w.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
const c=(method,params={})=>new Promise(r=>{w.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))});
await c('Runtime.enable');await c('Page.enable');await c('Network.enable');await c('Network.setCacheDisabled',{cacheDisabled:true});await c('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(document,'hidden',{get:()=>false});Object.defineProperty(document,'visibilityState',{get:()=>'visible'})"});
const mouse=(type,x,y,b='left')=>c('Input.dispatchMouseEvent',{type,x,y,button:b,buttons:type==='mouseReleased'?0:1,clickCount:1});
const js=async s=>(await c('Runtime.evaluate',{expression:s,awaitPromise:true,returnByValue:true}));
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://x'),g=k=>u.searchParams.get(k);let o='ok';let body='';for await(const d of q)body+=d;
 try{switch(u.pathname){
 case '/size':await c('Emulation.setDeviceMetricsOverride',{width:+g('w'),height:+g('h'),deviceScaleFactor:+(g('s')||1),mobile:g('m')==='1'});break;
 case '/go':await c('Page.navigate',{url:g('u')});await new Promise(r=>setTimeout(r,+(g('t')||3000)));break;
 case '/js':{const r=await js(body);o=JSON.stringify(r.result?.value??r);break}
 case '/shot':{const p={format:'png'};if(g('x'))p.clip={x:+g('x'),y:+g('y'),width:+g('w'),height:+g('h'),scale:+(g('z')||1)};const r=await c('Page.captureScreenshot',p);fs.writeFileSync(`${S}/${g('f')}.png`,Buffer.from(r.data,'base64'));break}
 case '/drag':{const [x,y,X,Y]=['x','y','X','Y'].map(k=>+g(k));await mouse('mousePressed',x,y);for(let i=1;i<=12;i++){await mouse('mouseMoved',x+(X-x)*i/12,y+(Y-y)*i/12);await new Promise(r=>setTimeout(r,16))}await mouse('mouseReleased',X,Y);break}
 case '/move':await mouse('mouseMoved',+g('x'),+g('y'));break;
 case '/tap':await mouse('mousePressed',+g('x'),+g('y'));await mouse('mouseReleased',+g('x'),+g('y'));break;
 case '/errs':o=errs.splice(0).join('\n---\n')||'không lỗi';break;
 case '/quit':s.end('bye');await c('Browser.close');process.exit(0);
 }}catch(e){o=String(e)}s.end(String(o))}).listen(PORT);
