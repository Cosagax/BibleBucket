// Combat effects share the game's round clock; none of the effects creates another live stone.
const spearArt=new Image(), scabbardArt=new Image(), throwingArmArt=new Image();
const flightTime=2.4;
const openingThrows=[{start:1,warning:1.9},{start:8,warning:1.2}];
let thunderPlayed=false;
let throwsReleased=0;
function windupDuration(){return openingThrows[throwsReleased]?.warning??1.65}
const davidTarget={x:48,y:328};
let hearts=3, nextWindup=openingThrows[0].start, windup=false, spear=null, spin=null, bounce=null, hurtAt=-10, audioContext;

function resetFight(){
  thunderPlayed=false;throwsReleased=0;hearts=3;nextWindup=openingThrows[0].start;windup=false;spear=spin=bounce=null;hurtAt=-10;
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
  const lift=windup?Math.min(1,(t-nextWindup)/(windupDuration()*.68)):0;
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
  if(t<nextWindup+windupDuration())return;
  const grip=spearGrip(g,1);
  spear={at:t,x:g.x+grip.x*g.s,y:g.y+grip.y*g.s,length:98*g.s};
  throwsReleased++;
  windup=false;
  // Keep the windup itself readable. Add one extra interval for the part
  // of the release-to-release cadence that falls in the final 15 seconds.
  const cadence=9+windupDuration();
  const lateInterval=Math.min(cadence,Math.max(0,t+cadence-45));
  nextWindup=openingThrows[throwsReleased]?.start??(t+9+lateInterval);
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
function impactPulse(){return Math.max(0,1-(performance.now()/1000-hurtAt)/.32)}
function drawCombat(){
  if(spear){
    const pose=spearPose(t);
    if(t<spear.at+flightTime)drawFlyingSpear(pose);
    else {
      spear=null;hearts--;hurtAt=performance.now()/1000;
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
    const x=37+11*i;ctx.strokeStyle='#422b24';ctx.strokeText(i<hearts?'♥':'♡',x,378);
    ctx.fillStyle=i<hearts?'#ff936d':'#eddaca';ctx.fillText(i<hearts?'♥':'♡',x,378);
  }
  const pulse=impactPulse();
  if(pulse>0){
    ctx.globalAlpha=Math.min(1,3*pulse);ctx.lineWidth=3;ctx.strokeStyle='#ff5149';
    ctx.beginPath();ctx.arc(48,319,14+17*(1-pulse),0,2*Math.PI);ctx.stroke();
    ctx.font='bold 14px system-ui';ctx.strokeStyle='#531c23';ctx.fillStyle='#ffac98';
    ctx.strokeText('POW!',72,301);ctx.fillText('POW!',72,301);
  }
  ctx.restore();
}

function rollThunder(){
  if(!audioContext||audioContext.state!=='running')return;
  const now=audioContext.currentTime, duration=3;
  const buffer=audioContext.createBuffer(1,Math.ceil(audioContext.sampleRate*duration),audioContext.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const rumble=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  rumble.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(420,now);
  filter.frequency.exponentialRampToValueAtTime(95,now+duration);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.38,now+.22);
  gain.gain.exponentialRampToValueAtTime(.11,now+.85);gain.gain.linearRampToValueAtTime(.23,now+1.3);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  rumble.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);rumble.start(now);
}
const reducedStorm=matchMedia('(prefers-reduced-motion: reduce)');
const stormStrikes=[
  {at:.45,x:272,y:0,lean:-1}, {at:3.8,x:300,y:3,lean:-1},
  {at:6.7,x:102,y:0,lean:1}, {at:10.4,x:260,y:4,lean:-1},
  {at:13.55,x:65,y:9,lean:1}
];
function bronzeReveal(){
  if(!active||t>=firstOpening||reducedStorm.matches)return 0;
  const start=t<stormStrikes[3].at?stormStrikes[0].at:stormStrikes[3].at;
  const age=t-start;
  if(age<0||age>=1.25)return 0;
  return .88*Math.min(1,age/.14)*Math.exp(-2.7*Math.max(0,age-.14));
}
function drawOpeningStorm(){
  if(!active||t>=firstOpening)return;
  if(!thunderPlayed&&t>=.82&&t<2&&audioContext?.state==='running'){
    thunderPlayed=true;
    try {rollThunder()}catch {}
  }
  ctx.save();
  const shade=ctx.createLinearGradient(0,0,0,290);
  shade.addColorStop(0,'rgba(12,13,48,.78)');
  shade.addColorStop(.44,'rgba(21,31,57,.65)');
  shade.addColorStop(.73,'rgba(25,35,52,.36)');
  shade.addColorStop(1,'rgba(25,35,52,0)');
  const fade=Math.min(1,(firstOpening-t)/3);
  ctx.globalAlpha=fade*fade*(3-2*fade);
  ctx.fillStyle=shade;ctx.fillRect(0,0,360,290);
  if(reducedStorm.matches){
    const glow=ctx.createRadialGradient(110,5,0,110,5,82);
    glow.addColorStop(0,'rgba(192,204,232,.18)');glow.addColorStop(1,'rgba(192,204,232,0)');
    ctx.globalAlpha=Math.min(1,t,firstOpening-t);ctx.fillStyle=glow;ctx.fillRect(0,0,210,90);
  }else{
    for(const strike of stormStrikes){
      const age=t-strike.at;if(age<0||age>=.85)continue;
      if(strike===stormStrikes[0]||strike===stormStrikes[3]){
        // Light the cloud bank behind the champion; figures and sights draw afterward.
        const g=giant(), glow=ctx.createRadialGradient(g.x,110,5,g.x,110,94);
        glow.addColorStop(0,'rgba(203,220,255,.58)');glow.addColorStop(1,'rgba(185,207,248,0)');
        ctx.globalAlpha=Math.min(1,age/.16)*(1-age/.85);ctx.fillStyle=glow;ctx.fillRect(g.x-95,15,190,190);
      }
      ctx.translate(strike.x,strike.y);ctx.scale(strike.lean,strike===stormStrikes[0]?1.8:1);
      ctx.globalAlpha=Math.min(1,age/.14)*(1-age/.85);
      ctx.shadowColor='#a7c5ff';ctx.shadowBlur=7;ctx.strokeStyle='#e2eaff';ctx.lineWidth=2.4;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(14,16);ctx.lineTo(7,22);
      ctx.lineTo(24,39);ctx.lineTo(18,41);ctx.lineTo(37,61);ctx.stroke();
      ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(14,16);ctx.lineTo(26,20);ctx.lineTo(35,35);ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
