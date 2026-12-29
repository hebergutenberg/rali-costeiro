'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

const root=__dirname;
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||4173);
const capacity=4;
const maxBody=12000;
const rooms=new Map();
const tracks=new Set(['costa-pos-chuva','serra-do-mar','porto-azul','falésias-do-norte','baia-verde']);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.hdr':'application/octet-stream','.txt':'text/plain; charset=utf-8'};
const codeAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code(){let out='';for(let i=0;i<6;i++)out+=codeAlphabet[crypto.randomInt(codeAlphabet.length)];return out;}
function safeName(value){return String(value||'Piloto').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,20)||'Piloto';}
function reply(res,status,data){const body=JSON.stringify(data);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','content-length':Buffer.byteLength(body)});res.end(body);}
function publicRoom(room){return{code:room.code,track:room.track,phase:room.phase,hostId:room.hostId,players:[...room.players.values()].sort((a,b)=>a.seat-b.seat).map(p=>({id:p.id,name:p.name,seat:p.seat,host:p.id===room.hostId,state:p.state,connected:Date.now()-p.lastSeen<5000}))};}
function readJson(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>maxBody){reject(Object.assign(new Error('Corpo da requisição muito grande.'),{status:413}));req.destroy();}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch{reject(Object.assign(new Error('JSON inválido.'),{status:400}));}});req.on('error',reject);});}
function playerFor(room,body){const p=room?.players.get(String(body.playerId||''));if(!p)throw Object.assign(new Error('Jogador ou sala não encontrado. Reentre pelo convite.'),{status:404});p.lastSeen=Date.now();return p;}
function clampNumber(value,min,max,fallback=0){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;}
function handleRoom(req,res,url){const route=url.pathname.match(/^\/api\/rooms(?:\/([A-Z2-9]{6})(?:\/(join|poll|start|leave))?)?$/);if(!route)return reply(res,404,{error:'Rota não encontrada.'});
  readJson(req).then(body=>{
    if(req.method!=='POST')return reply(res,405,{error:'Use POST.'});
    const roomCode=route[1],action=route[2];
    if(!roomCode&&!action){
      const track=String(body.track||'costa-pos-chuva');if(!tracks.has(track))return reply(res,400,{error:'Pista inválida.'});
      let key=code();while(rooms.has(key))key=code();
      const playerId=crypto.randomUUID();const room={code:key,track,phase:'lobby',hostId:playerId,createdAt:Date.now(),startedAt:0,players:new Map()};
      room.players.set(playerId,{id:playerId,name:safeName(body.name),seat:0,lastSeen:Date.now(),state:{s:0,side:-3.225,speed:0,finished:false}});rooms.set(key,room);
      return reply(res,201,{...publicRoom(room),playerId,seat:0,isHost:true});
    }
    const room=rooms.get(roomCode);if(!room)return reply(res,404,{error:'Sala não existe ou expirou.'});
    if(action==='join'){
      if(room.phase!=='lobby')return reply(res,409,{error:'A corrida já começou.'});
      if(room.players.size>=capacity)return reply(res,409,{error:'A sala já tem quatro pilotos.'});
      const playerId=crypto.randomUUID(),used=new Set([...room.players.values()].map(p=>p.seat));let seat=0;while(used.has(seat))seat++;
      room.players.set(playerId,{id:playerId,name:safeName(body.name),seat,lastSeen:Date.now(),state:{s:0,side:(seat-1.5)*2.15,speed:0,finished:false}});
      return reply(res,201,{...publicRoom(room),playerId,seat,isHost:false});
    }
    const player=playerFor(room,body);
    if(action==='poll'){
      const incoming=body.state||{};player.state={s:clampNumber(incoming.s,0,100000,player.state.s),side:clampNumber(incoming.side,-15,15,player.state.side),speed:clampNumber(incoming.speed,0,100,player.state.speed),finished:!!incoming.finished};
      return reply(res,200,publicRoom(room));
    }
    if(action==='start'){
      if(player.id!==room.hostId)return reply(res,403,{error:'Somente o anfitrião pode iniciar.'});
      if(body.track&&body.track!==room.track)return reply(res,409,{error:'A pista da sala mudou.'});
      room.phase='racing';room.startedAt=Date.now();for(const p of room.players.values()){p.state.s=0;p.state.finished=false;}
      return reply(res,200,publicRoom(room));
    }
    if(action==='leave'){
      room.players.delete(player.id);
      if(room.players.size===0){rooms.delete(room.code);return reply(res,200,{ok:true,closed:true});}
      if(room.hostId===player.id){room.hostId=[...room.players.values()].sort((a,b)=>a.seat-b.seat)[0].id;}
      return reply(res,200,{ok:true,...publicRoom(room)});
    }
    return reply(res,404,{error:'Ação não encontrada.'});
  }).catch(error=>{if(!res.headersSent)reply(res,error.status||400,{error:error.message||'Requisição inválida.'});});
}
function serve(req,res){
  const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  if(url.pathname==='/favicon.ico'){res.writeHead(204).end();return;}
  if(url.pathname==='/api/health'){res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});return res.end(JSON.stringify({ok:true,rooms:rooms.size}));}
  if(url.pathname.startsWith('/api/rooms'))return handleRoom(req,res,url);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  let requested;try{requested=decodeURIComponent(url.pathname);}catch{res.writeHead(400).end();return;}
  const relative=requested==='/'?'index.html':requested.replace(/^\/+/,''),file=path.resolve(root,relative);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.stat(file,(error,stat)=>{
    if(error||!stat.isFile()){res.writeHead(404,{'content-type':'text/plain; charset=utf-8'}).end('Arquivo não encontrado.');return;}
    const headers={'content-type':types[path.extname(file).toLowerCase()]||'application/octet-stream','content-length':stat.size,'cache-control':'no-cache'};
    res.writeHead(200,headers);if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
  });
}
const server=http.createServer(serve);
server.listen(port,host,()=>console.log(`Rali local em http://${host}:${port}`));
setInterval(()=>{const now=Date.now();for(const [key,room]of rooms){for(const [id,p]of room.players){if(now-p.lastSeen>15000)room.players.delete(id);}if(room.players.size===0&&now-room.createdAt>15000){rooms.delete(key);continue;}if(room.hostId&&!room.players.has(room.hostId)&&room.players.size)room.hostId=[...room.players.values()].sort((a,b)=>a.seat-b.seat)[0].id;}},5000).unref();
