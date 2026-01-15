const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// SONS
const shootSound = document.getElementById("shootSound");
const hitSound = document.getElementById("hitSound");
const explosionSound = document.getElementById("explosionSound");
const bgm = document.getElementById("bgm");

// PLAYER
const player = {
  x: canvas.width/2,
  y: canvas.height/2,
  size:30,
  speed:6,
  dashSpeed:15,
  hp:100,
  dashCooldown:0,
  weapon:0,
  shake:0
};

// ARMAS
const weapons = [
  {name:"Pistola", damage:25, speed:10},
  {name:"Shotgun", damage:50, speed:7},
  {name:"Railgun", damage:100, speed:20},
  {name:"Rocket Launcher", damage:150, speed:5, explosive:true},
  {name:"Minigun", damage:15, speed:15}
];

// CONTROLES
const keys = {};
window.addEventListener("keydown", e=>keys[e.key]=true);
window.addEventListener("keyup", e=>keys[e.key]=false);
const btns=["up","down","left","right","dash","switch"];
btns.forEach(b=>{
  const el = document.getElementById(b);
  el.addEventListener("touchstart", ()=>keys[b]=true);
  el.addEventListener("touchend", ()=>keys[b]=false);
});

// JOGO
let bullets=[], enemies=[], particles=[];
let score=0, gameOver=false;

// SPAWN INIMIGOS
function spawnEnemy(){
  if(gameOver) return;
  const isBoss = Math.random()<0.1;
  enemies.push({
    x: Math.random()*canvas.width,
    y: Math.random()*canvas.height,
    size: isBoss?60:25,
    hp: isBoss?500:50,
    speed: isBoss?1.5:2,
    boss: isBoss
  });
}
setInterval(spawnEnemy,1500);

// REINICIAR
function restart(){
  player.x=canvas.width/2;
  player.y=canvas.height/2;
  player.hp=100;
  bullets=[];
  enemies=[];
  particles=[];
  score=0;
  gameOver=false;
  document.getElementById("gameover").style.display="none";
}
document.getElementById("gameover").addEventListener("touchstart", restart);

// UPDATE
function update(){
  if(gameOver) return;

  // MOVIMENTO
  let speed=player.speed;
  if((keys["dash"] || keys[" "]) && player.dashCooldown<=0){
    speed=player.dashSpeed;
    player.dashCooldown=50;
  }
  if(keys["w"] || keys["up"]) player.y-=speed;
  if(keys["s"] || keys["down"]) player.y+=speed;
  if(keys["a"] || keys["left"]) player.x-=speed;
  if(keys["d"] || keys["right"]) player.x+=speed;
  if(player.dashCooldown>0) player.dashCooldown--;

  // MUDAR ARMA
  if(keys["switch"]){
    player.weapon=(player.weapon+1)%weapons.length;
    keys["switch"]=false;
  }

  // TIROS
  bullets.forEach(b=>{
    b.x+=b.dx;
    b.y+=b.dy;

    enemies.forEach((e,i)=>{
      if(e.hp>0 && Math.hypot(b.x-e.x, b.y-e.y)<e.size){
        e.hp-=b.dmg;
        b.dead=true;
        score+=10;
        hitSound.currentTime=0; hitSound.play();
        // PARTICULAS SANGUE
        for(let p=0;p<5;p++){
          particles.push({
            x:e.x,
            y:e.y,
            dx:(Math.random()-0.5)*5,
            dy:(Math.random()-0.5)*5,
            life:30
          });
        }
        // EXPLOSÃO
        if(b.explosive && e.hp>0){
          explosionSound.currentTime=0;
          explosionSound.play();
          for(let j=0;j<enemies.length;j++){
            if(Math.hypot(enemies[j].x-e.x, enemies[j].y-e.y)<100){
              enemies[j].hp-=b.dmg/2;
            }
          }
        }

        if(e.hp<=0) enemies.splice(i,1);
      }
    });
  });
  bullets = bullets.filter(b=>!b.dead);

  // PARTICULAS
  particles.forEach(p=>{p.x+=p.dx;p.y+=p.dy;p.life--;});
  particles = particles.filter(p=>p.life>0);

  // INIMIGOS
  enemies.forEach(e=>{
    const angle=Math.atan2(player.y-e.y, player.x-e.x);
    e.x+=Math.cos(angle)*e.speed;
    e.y+=Math.sin(angle)*e.speed;

    if(Math.hypot(player.x-e.x, player.y-e.y)<(player.size+e.size)/2){
      player.hp-=1;
      player.shake=5; // camera shake
      if(player.hp<=0){
        gameOver=true;
        document.getElementById("gameover").style.display="block";
      }
    }
  });

  // RANK
  let rank="D";
  if(score>500) rank="C";
  if(score>1000) rank="B";
  if(score>2000) rank="A";
  if(score>4000) rank="S";
  if(score>8000) rank="SS";
  if(score>15000) rank="SSS";

  document.getElementById("hp").innerText=player.hp;
  document.getElementById("weapon").innerText=weapons[player.weapon].name;
  document.getElementById("score").innerText=score;
  document.getElementById("rank").innerText=rank;
}

// DRAW
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // CAMERA SHAKE
  if(player.shake>0){
    ctx.save();
    ctx.translate(Math.random()*player.shake- player.shake/2, Math.random()*player.shake- player.shake/2);
    player.shake--;
  }

  // PLAYER
  ctx.fillStyle="red";
  ctx.fillRect(player.x-player.size/2,player.y-player.size/2,player.size,player.size);

  // TIROS
  ctx.fillStyle="yellow";
  bullets.forEach(b=>ctx.fillRect(b.x,b.y,8,8));

  // INIMIGOS
  enemies.forEach(e=>{
    ctx.fillStyle=e.boss?"purple":"blue";
    ctx.fillRect(e.x-e.size/2,e.y-e.size/2,e.size,e.size);
  });

  // PARTICULAS
  ctx.fillStyle="red";
  particles.forEach(p=>ctx.fillRect(p.x,p.y,4,4));

  if(player.shake>0) ctx.restore();
}

// LOOP
function loop(){ update(); draw(); requestAnimationFrame(loop); }

// TOQUE PARA ATIRAR
canvas.addEventListener("touchstart", e=>{
  if(e.target.tagName==="BUTTON") return;
  const w=weapons[player.weapon];
  bullets.push({
    x:player.x,
    y:player.y,
    dx:(e.touches[0].clientX-player.x)/10*w.speed/10,
    dy:(e.touches[0].clientY-player.y)/10*w.speed/10,
    dmg:w.damage,
    explosive:w.explosive||false
  });
  shootSound.currentTime=0; shootSound.play();
});

loop();