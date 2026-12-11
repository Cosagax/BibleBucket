// Combat effects share the game's round clock; none of the effects creates another live stone.
const spearArt=new Image(), scabbardArt=new Image(), throwingArmArt=new Image();
const flightTime=2.4, warningTime=1.65;
const davidTarget={x:48,y:328};
let hearts=3, nextWindup=4, windup=false, spear=null, spin=null, bounce=null, hurtAt=-10, audioContext;

function resetFight(){
  hearts=3;nextWindup=4;windup=false;spear=spin=bounce=null;hurtAt=-10;
  try {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(Audio){audioContext??=new Audio();audioContext.resume().catch(()=>{});}
  } catch {}
}
function clang(){
  if(!audioContext||audioContext.state!=='running')return;
  const now=audioContext.currentTime;
  for(const [hz,volume] of [[530,.065],[1270,.03],[2010,.012]]){
    const tone=audioContext.createOscillator(),gain=audioContext.createGain();
    tone.frequency.setValueAtTime(hz,now);gain.gain.setValueAtTime(volume,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.22);
    tone.connect(gain);gain.connect(audioContext.destination);
    tone.start(now);tone.stop(now+.23);
  }
}
function announce(message){msg.textContent=message;lastFeedback=t}
function spearGrip(g,lift){
  const angle=.85*lift,dx=-16,dy=2;
  return {x:g.sway-17+dx*Math.cos(angle)-dy*Math.sin(angle),
    y:g.rise-104+dx*Math.sin(angle)+dy*Math.cos(angle)};
}
function drawWeapon(g){
  const lift=windup?Math.min(1,(t-nextWindup)/1.1):0;
  ctx.drawImage(scabbardArt,g.sway-29,g.rise-85,18,48);
  const grip=spearGrip(g,lift);
  if(!spear&&!spin){
    ctx.save();ctx.translate(grip.x,grip.y);ctx.rotate(-1.26*lift);
    ctx.drawImage(spearArt,-9,-53,18,150);ctx.restore();
  }
  ctx.save();ctx.translate(g.sway-17,g.rise-104);ctx.rotate(.85*lift);
  ctx.drawImage(throwingArmArt,-24,-6,28,26);ctx.restore();
}
function prepareAttack(g){
  if(!active||spear||spin||t<nextWindup)return;
  if(!windup){windup=true;announce('Goliath draws back his spear!')}
  if(t<nextWindup+warningTime)return;
  const grip=spearGrip(g,1);
  spear={at:t,x:g.x+grip.x*g.s,y:g.y+grip.y*g.s,length:98*g.s};
  windup=false;nextWindup=t+9;
}
function spearPose(time){
  const u=Math.max(0,Math.min(1,(time-spear.at)/flightTime));
  const dx=davidTarget.x-spear.x,dy=davidTarget.y-spear.y;
  return {x:spear.x+dx*u,y:spear.y+dy*u-37*4*u*(1-u),
    angle:Math.atan2(dy-148*(1-2*u),dx),length:spear.length};
}
function drawFlyingSpear(p){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+Math.PI/2);
  ctx.drawImage(spearArt,-p.length*.072,0,p.length*.12,p.length);ctx.restore();
}
function intercept(p,time){
  if(!spear||time<spear.at||time>spear.at+flightTime)return false;
  const pose=spearPose(time),ux=Math.cos(pose.angle),uy=Math.sin(pose.angle);
  const back=Math.min(pose.length,Math.max(0,(pose.x-p.x)*ux+(pose.y-p.y)*uy));
  if(Math.hypot(p.x-pose.x+back*ux,p.y-pose.y+back*uy)>20)return false;
  spin={...pose,at:t};spear=null;feedback('Spear knocked aside!');return true;
}
function blockStone(p){
  bounce={...p,at:t};clang();feedback('Blocked · The stone rang off his shield.');
}
function drawCombat(){
  if(spear){
    const pose=spearPose(t);
    if(t<spear.at+flightTime)drawFlyingSpear(pose);
    else {
      spear=null;hearts--;hurtAt=t;
      if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      drag=null;
      if(hearts===0)end(false);else announce('Spear hit · '+hearts+(hearts===1?' heart left':' hearts left'));
    }
  }
  if(spin){
    const age=t-spin.at;
    if(age>.85)spin=null;
    else drawFlyingSpear({...spin,x:spin.x+age*40,y:spin.y-70*age+160*age*age,angle:spin.angle+age*10});
  }
  if(bounce){
    const age=t-bounce.at;
    if(age>.7)bounce=null;
    else{
      const x=bounce.x-age*140,y=bounce.y-90*age+200*age*age;
      line(x+7,y+2,x,y,'#f2d29a',2);oval(x,y,4,3,'#574630');
    }
  }
  ctx.save();ctx.font='bold 12px Georgia';ctx.textAlign='center';ctx.lineWidth=2;
  for(let i=0;i<3;i++){
    const x=37+11*i;ctx.strokeStyle='#422b24';ctx.strokeText('♥',x,378);
    ctx.fillStyle=i<hearts?'#ff936d':'#655b53';ctx.fillText('♥',x,378);
  }
  if(t-hurtAt<.25){ctx.strokeStyle='#ffd1a3';ctx.beginPath();ctx.arc(48,331,18,0,2*Math.PI);ctx.stroke()}
  ctx.restore();
}
