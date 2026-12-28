// Makes src/load.webp, the picture of the loading screen: run it in the page of the dev server, with ARGS replaced by
// [{"cam":[2,0.42,-3.7],"at":[-0.25,1,1.4],"back":140,"cops":[["moto",-0.9,-4.6],["car",0.2,-11],["moto",-3.8,-3.2]],"fov":46,"lean":0.42}]
(async()=>{ const T=await import('/node_modules/.vite/deps/three.js'); const g=game,v=g.view,A=ARGS,Wd=1600,Hd=900; g.mode='art'; const off=()=>document.querySelectorAll('#menu,#hud').forEach(e=>e.hidden=true);
 v.setLevel(6); v.film=[Wd*2,Hd*2]; v.resize(); v.touch=false; v.still=true;
 const mk=(w=Wd,h=Hd)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
 const [C,x]=mk(1600,900*Math.ceil(A.length/2)/2); let n=0,big; const cu=v.city.update.bind(v.city); let cur; v.city.update=(d,...r)=>cu(d-cur.back,...r); v.city.ahead=14;
 const R=v.renderer, grab=()=>{const [c,cx]=mk(); cx.imageSmoothingQuality='high'; cx.drawImage(R.domElement,0,0,Wd,Hd); return c;};
 const V=v.camera.position.constructor;
 for(const a of A){ cur=a; g.garage.land='jungle'; g.begin(); g.mode='art'; off(); const q=g.sim,p=q.p; q.traffic=[];
  for(let i=0;i<200;i++){ p.inv=1;p.armor=100;p.fuel=1;q.over=null; q.traffic=[]; q.things=[]; q.cops=[]; q.pickups=[]; q.step(1/60,{x:0,y:1}); q.events.length=0; }
  q.traffic=[]; q.things=[]; q.cops=[]; q.pickups=[]; p.x=a.x??0; p.vx=0; p.load=0; p.wheel=a.wheel||0; p.boosting=false;
  for(const [k,cx,cd] of a.cops){ q.addCop(k); const c=q.cops.at(-1); c.x=cx;c.d=p.d+cd;c.v=p.v;c.vx=0;c.state='chase'; }
  const f=v.smear.follow.bind(v.smear); v.smear.follow=()=>{ const c=v.camera; c.position.set(p.x+a.cam[0],a.cam[1],-p.d+a.cam[2]); c.up.set(a.roll||0,1,0).normalize(); c.lookAt(p.x+a.at[0],a.at[1],-p.d+a.at[2]); c.fov=a.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true);};
  for(let i=0;i<40;i++){ v.lean=a.lean||0; v.render(q,1/60,true);} 
  v.time=a.time??v.time; v.render(q,1/60,true);
  const full=grab(), scene=v.scene, cam=v.camera, kids=[...scene.children], cops=kids.filter(k=>k.userData?.key&&k!==v.player&&/^(moto|car|police|cop)/.test(k.userData.key)&&k.visible), vis=kids.map(k=>k.visible);
  const pos=(X,Y,D)=>{const u=new V(X,Y,D).project(cam);return [(u.x/2+.5)*Wd,(.5-u.y/2)*Hd]};
  const black=new v.camera.position.constructor; const matte=(set)=>{ kids.forEach((k,i)=>k.visible=vis[i]&&set.includes(k)); const bg=scene.background,fog=scene.fog; scene.background=null; scene.fog=null; scene.overrideMaterial=ART_M; const hid=[]; for(const k of set)k.traverse(o=>{const m=[].concat(o.material||[])[0]; if(m&&o.visible&&(m.transparent||!m.depthWrite||m.blending>1)){o.visible=false;hid.push(o);}}); R.setClearColor(0,1); R.render(scene,cam); const c=grab(); hid.forEach(o=>o.visible=true); scene.overrideMaterial=null; scene.background=bg; scene.fog=fog; kids.forEach((k,i)=>k.visible=vis[i]); const X=c.getContext('2d'),d=X.getImageData(0,0,Wd,Hd); for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i];} X.putImageData(d,0,0); return c; };
  const ART_M=new T.MeshBasicMaterial({color:0xffffff});
  const mr=matte([v.player]), mc=matte(cops);
  const cut=(m,filter)=>{const [c,X]=mk(); X.drawImage(m,0,0); X.globalCompositeOperation='source-in'; X.filter=filter; X.drawImage(full,0,0); return c;};
  const [cx,cy]=pos(p.x+(a.van?.[0]??-1),1.2,-p.d+60); const [b,bx]=mk(); const N=36,Z=a.zoom??.2; for(let i=0;i<N;i++){const k=1+i/N*Z; bx.globalAlpha=1/(i+1); bx.drawImage(full,cx-cx*k,cy-cy*k,Wd*k,Hd*k);} 
  const [o,ox]=mk(); ox.filter='saturate(.3) brightness(.5) contrast(1.25)'; ox.drawImage(b,0,0); ox.filter='none'; ox.globalCompositeOperation='multiply'; ox.fillStyle='#ffd2c4'; ox.fillRect(0,0,Wd,Hd); ox.globalCompositeOperation='source-over';
  const spot=(X,Y,r,col,al,sq=1,mode='screen')=>{ox.save();ox.globalCompositeOperation=mode;ox.globalAlpha=al;ox.translate(X,Y);ox.scale(1,sq);const g=ox.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(.25,col+'88');g.addColorStop(1,col+'00');ox.fillStyle=g;ox.fillRect(-r,-r,2*r,2*r);ox.restore();};
  const ground=(X,D,r)=>{const [u,w]=pos(X,0,D);spot(u,w,r,'#000000',.95,.22,'source-over');};
  for(const c of q.cops){ const D=-c.d,s=Math.abs(pos(c.x-1,0,D)[0]-pos(c.x+1,0,D)[0]); ground(c.x,D,s*1.5); }
  for(const [i,c] of q.cops.entries()){ const D=-c.d,s=Math.abs(pos(c.x-1,0,D)[0]-pos(c.x+1,0,D)[0]),h=c.bike?1.3:1.6,[X,Y]=pos(c.x,h,D); spot(X-s*.1,Y,s*2.6,'#ff2210',.5); spot(X+s*.3,Y,s*.6,'#3a6cff',.7);const [u,w]=pos(c.x,0,D); spot(u,w,s*2.5,'#ff2210',.3,.25); }
  ox.drawImage(cut(mc,'saturate(.75) brightness(.8) contrast(1.2)'),0,0);
  for(const c of q.cops){ const D=-c.d,s=Math.abs(pos(c.x-1,0,D)[0]-pos(c.x+1,0,D)[0]),[X,Y]=pos(c.x,c.bike?.95:.75,D+(c.bike?-.9:-2)*-1); if(c.bike)spot(X,Y,s*.55,'#fff2d8',.9); else for(const k of [-.62,.62]){const [U,W]=pos(c.x+k,.75,D-2.1); spot(U,W,s*.4,'#fff2d8',.9);} }
  for(const dz of [-.7,.7]) ground(p.x,-p.d+dz,230);
  ox.drawImage(cut(mr,'saturate(1.08) brightness(1.02) contrast(1.16)'),0,0);
  const L=new V(0,a.lamp?.[0]??.98,a.lamp?.[1]??-.78).applyMatrix4(v.player.matrixWorld).project(cam); spot((L.x/2+.5)*Wd,(.5-L.y/2)*Hd,190,'#ffe9c0',.85); spot((L.x/2+.5)*Wd,(.5-L.y/2)*Hd,700,'#ff9a50',.16,.12);
  v.smear.follow=f; if(A.length===1) big=o; else x.drawImage(o,(n%2)*800,(n>>1)*450,800,450); n++; }
 return 'l'+v.level+' '+v.scene.children.filter(k=>k.userData?.key).map(k=>k.userData.key+'@'+k.position.x.toFixed(1)+','+(k.position.z+game.sim.p.d).toFixed(0)).join(' ')+'|'+(big||C).toDataURL('image/webp',A.length===1?.8:.92); })().catch(e=>'ERR '+e.stack)
