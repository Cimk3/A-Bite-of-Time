// Units are sixteenths of a block. All grips reference the same flat source mesh.
export const grips={ar15:[-2.15,1.05],hk416:[-2.15,1.05],mp5:[-1.78,.97],xm1014:[-3.43,.78],baton:[-3.45,0]};
export function smallProp(key,b,hit,uv,disk){
 if(key.startsWith('phone_')){
  const pro=key.includes('18'),c=key.endsWith('orange')?18:key.endsWith('blue')?8:key.endsWith('gray')?1:3;
  const w=pro?2.52:2.23,d=pro?5.12:4.46,h=.31;
  hit(-w/2,0,-d/2,w,h,d);
  const plate=(y,W,D,H,col,face={})=>{
   b(-W/2+.11,y,-D/2,W-.22,H,D,col,face);
   for(const sign of [-1,1]){
    const x=sign*W/2-(sign===1?.11:0);
    b(x,y,-D/2+.16,.11,H,D-.32,col);
    for(const a of [-1,1])b(x+.035,y,a*(D/2-.115)-.045,.04,H,.09,col);
   }
  };
  plate(0,w,d,h,c);plate(h,w-.07,d-.07,.035,c);
  plate(-.035,w-.05,d-.05,.035,31,{down:uv(2,34,42,86)});
  for(const [x,z,L] of [[w/2,-.75,.51],[-w/2,-.96,.39],[-w/2,-.43,.39],[-w/2,-1.4,.25]])
   b(x-.035,.074,z,.07,.125,L,2);
  for(const z of [-d/2+.42,d/2-.5])for(const x of [-w/2,w/2-.04])b(x-.005,.01,z,.05,.29,.048,4);
  for(let j=-5;j<=5;j++)if(Math.abs(j)>1)b(.138*j-.036,.107,d/2,.072,.076,.012,31);
  b(-.19,.102,d/2,.38,.09,.018,31);
  const Z=-d/2+.24;
  b(-w/2+.18,.345,Z,pro?w-.36:.53,.084,pro?1.29:1.07,pro?c:31);
  for(const [x,z] of pro?[[-.68,.34],[-.68,.97],[-.1,.65]]:[[-.66,.26],[-.66,.81]]){
   const r=pro?.293:.219;disk(x,.429,Z+z,r,.055,7,2);
   disk(x,.484,Z+z,r*.84,.036,7,31);disk(x,.52,Z+z,r*.47,.012,5,8);
   b(x-.08,.532,Z+z-.083,.075,.009,.042,10);
  }
  b(pro?.58:-.25,pro?.43:.35,Z+.36,.19,.016,.18,26);
  if(pro)disk(.68,.43,Z+.94,.116,.014,5,0);
  for(let j=0;j<5;j++)b(-.19+Math.abs(j-2)*.028,.346,.07+j*.074,.38-Math.abs(j-2)*.055,.01,.074,2);
  b(.02,.346,-.048,.086,.01,.091,2);
  return;
 }
 const [gx]=grips[key];
 const box=(x,z,w,d,t,col,mid=.66)=>b(x,mid-t/2,z,w,t,d,col);
 const bolt=(x,z,col=3)=>{for(const side of [-1,1])box(x,z,.105,.105,.052,col,.66+side*.526)};
 if(key==='baton'){
  hit(-5.18,.01,-.36,10.36,.7,.72);
  for(const [x,len,r,c] of [[-5.2,.28,.36,1],[-4.92,3.18,.31,31],[-1.74,.18,.46,2],[-1.56,6.54,.25,0],[4.98,.2,.21,1]]){
   for(let i=0;i<7;i++){const a=r*Math.sqrt(1-((i-3)/3.5)**2);b(x,.46-a,-r+i*2*r/7,len,2*a,2*r/7,c)}
  }
  for(let j=0;j<12;j++)box(-4.86+.254*j,-.323,.073,.646,.634,1,.46);
  box(-4.98,.31,.095,.79,.092,1,.46);box(-4.89,1.01,1.66,.09,.09,1,.46);box(-3.3,.31,.09,.7,.09,1,.46);return;
 }
 const mp=key==='mp5',hk=key==='hk416',sg=key==='xm1014';
 const rear=mp?-5.65:-7.49,end=sg?7.69:mp?5.74:hk?6.64:7.36;
 const nose=mp?1.47:sg?.32:1.69,guard=mp?4.07:sg?4.26:hk?5.49:4.97;
 const trim=hk?13:sg?1:mp?0:29;
 hit(rear,.1,-.81,end-rear,1.09,sg?2.18:3.31);
 // Butt pad, sliding rails, cheek rest and grip.
 box(rear,-.79,.24,1.89,.98,31);
 for(let j=0;j<6;j++)box(rear+.24+j*.405,-.71,.405,1.72-j*.182,.9,sg?11:trim);
 box(rear+.24,-.85,2.21,.17,.94,1);box(rear+2.67,-.63,gx-rear-2.55,.63,.65,2);
 for(let i=0;i<5;i++)box(rear+.45+i*.3,-.4,.087,.6,.94,1);
 box(gx-.42,-.86,nose-gx+.42,1.22,1.02,hk?1:0);
 box(gx-.46,-.23,nose-gx+.46,.24,1.1,1);
 for(let i=0;i<6;i++)box(gx-.2-i*.067,.36+i*.26,.76,.26,.72,i%2?0:1);
 box(gx-.52,1.92,.85,.13,.8,31);
 box(gx+.55,1,1.03,.1,.23,2);box(gx+1.5,.36,.09,.64,.23,2);box(gx+.94,.36,.14,.45,.14,31);
 if(!sg){
  box(.09,.36,1.32,.41,.94,trim);
  for(let j=0;j<6;j++){
   const x=.28+j*j*(mp?.02:.012),w=mp?.51:1.02;
   box(x,.77+j*.37,w,.37,.72,j===5?1:31);
   for(const u of [.2,.65])box(x+w*u,.77+j*.37,.072,.33,.78,2);
  }
 }
 box(nose,-.65,end-nose,.36,.36,2);
 box(nose,-.87,guard-nose,1.03,.91,trim);
 for(let j=0;j<(mp?6:10);j++){
  const x=nose+.12+j*(guard-nose-.18)/(mp?6:10);
  box(x,-.68,.107,.56,.99,31);box(x,-.06,.11,.32,.96,1);
 }
 box(end-.73,-.757,.75,.56,.55,0);box(end+.02,-.67,.035,.37,.38,31);
 for(let i=0;i<3;i++)box(end-.57+i*.186,-.677,.075,.4,.581,2);
 if(sg){box(guard,-.18,end-guard-.84,.31,.32,0);box(guard+.68,-.71,.24,.91,.48,1)}
 else{box(guard-.28,-1.37,.18,.61,.31,0);box(guard-.49,-1.06,.21,.2,.28,2)}
 const railEnd=hk?guard:1.4;
 box(gx-.21,-1,railEnd-gx+.21,.14,.49,2);
 for(let x=gx-.19;x<railEnd-.12;x+=.265)box(x,-1.11,.153,.11,.59,1);
 box(gx+.14,-1.39,.33,.28,.41,0);
 if(hk||!sg&&!mp){box(-1.41,-1.34,1.79,.24,.67,31);box(-1.3,-1.87,1.48,.53,.62,1);
  for(const x of [-1.41,.09])box(x,-1.94,.21,.67,.74,0);
  box(.3,-1.86,.056,.51,.52,10)}
 for(const side of [-1,1]){
  box(gx+.32,-.73,1.28,.39,.06,31,.66+side*.525);
  box(gx+.42,-.68,.84,.22,.047,2,.66+side*.57);
  box(gx+.12,.08,.47,.12,.09,2,.66+side*.54);
 }
 for(const x of [gx-.21,gx+1.94,nose-.22])bolt(x,.076);
 box(gx+.05,-.3,.093,.12,1.18,16);
 box(gx-.25,-.18,.31,.31,.09,2,.045);
}
export function stock(key,b,uv,x,y,z,k,j){
 const col=[6,9,25,18,8,16,21][(j+k)%7];
 if(key==='wash_rack'){
  const pump=(k+j)%3===0,h=3.05+(k%3)*.32;
  b(x+.31,y,z,2.65,h,2.41,col,{north:uv(16*k,34,16,30)});
  b(x+.66,y+h,z+.25,1.95,.39,1.91,col);
  b(x+1.13,y+h+.39,z+.7,.96,pump?.6:.4,1,5);
  if(pump)b(x+.36,y+h+.99,z+.68,1.84,.25,1.04,3);
  b(x+.39,y,z+3.09,2.5,h+.32,2.39,4,{north:uv(k*16,34,16,30)});
 }else if(k%2===0&&k<6){
  x+=1.19+k*.3;
  const pot=j%2===0;
  for(let i=0;i<4;i++){
   const inset=i===0||i===3?.68:0;
   b(x+.3+inset,y,z+i*1.15,4.87-inset*2,pot?2.89:1.42,1.15,pot?2:0);
   b(x+.13+inset,y+(pot?2.89:1.42),z-.1+i*1.2,5.22-inset*2,.31,1.2,3);
  }
  if(pot){b(x+1.06,y+3.2,z+.69,3.4,.38,3.19,2);b(x+2.19,y+3.58,z+1.61,1.21,.58,1.13,31)}
  if(pot)for(const u of [-.44,5.17])b(x+u,y+.93,z+1,.74,.47,2.52,1);
  else b(x+5.17,y+.93,z+1.9,2.44,.47,.81,11);
  if(!pot)b(x+1.4,y+1.73,z+.78,2.53,.24,2.33,13);
 }
}
