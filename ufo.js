<script>
    // Fighter UFO Plane Game (single-file)
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    let W = canvas.width, H = canvas.height;

    // UI
    const scoreEl = document.getElementById('score');
    const livesEl = document.getElementById('lives');
    const restartBtn = document.getElementById('restart');

    // Game state
    let mouse = {x: W/2, y: H - 80, down:false};
    let keys = {};
    let player = {x: W/2, y: H - 70, r:22, speed:6};
    let bullets = [];
    let enemies = [];
    let particles = [];
    let stars = [];
    let score = 0;
    let lives = 3;
    let spawnTimer = 0;
    let gameOver = false;

    // Audio (simple pew sound and explosion)
    const audioCtx = new (window.AudioContext||window.webkitAudioContext)();
    function playBeep(freq=600, time=0.05, type='sine'){
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.value = 0.05;
      o.connect(g); g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + time);
      o.stop(audioCtx.currentTime + time + 0.02);
    }
    function playExplosion(){
      for(let f=200; f<800; f+=120){
        setTimeout(()=> playBeep(f,0.08,'sawtooth'), (f-200)/4);
      }
    }

    // Initialize stars
    for(let i=0;i<120;i++) stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.4+0.2,v:Math.random()*0.3+0.05});

    // helpers
    function rand(min,max){return Math.random()*(max-min)+min}
    function dist(a,b){const dx=a.x-b.x, dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy)}

    // Game objects
    function spawnEnemy(){
      const size = rand(18,36);
      const x = rand(size, W-size);
      const y = -size;
      const vx = rand(-0.6,0.6);
      const vy = rand(1.2,2.4);
      enemies.push({x,y,vx,vy,r:size,hp: Math.ceil(size/12)});
    }

    function fireElectric(fromX, fromY, targetX, targetY){
      // bullet represented as an electric bolt with lifetime
      const angle = Math.atan2(targetY-fromY, targetX-fromX);
      bullets.push({x:fromX, y:fromY, vx:Math.cos(angle)*10, vy:Math.sin(angle)*10, life:50, electric:true});
      playBeep(1200,0.06,'square');
    }

    // input
    canvas.addEventListener('mousemove', e=>{
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX-rect.left)*(canvas.width/rect.width);
      mouse.y = (e.clientY-rect.top)*(canvas.height/rect.height);
    });
    canvas.addEventListener('mousedown', e=>{ mouse.down=true; handleFire(); });
    canvas.addEventListener('mouseup', e=>{ mouse.down=false; });
    window.addEventListener('keydown', e=>{ keys[e.key.toLowerCase()] = true; if(e.key===' '){ handleFire(); e.preventDefault(); } });
    window.addEventListener('keyup', e=>{ keys[e.key.toLowerCase()] = false; });

    function handleFire(){
      if(gameOver) return;
      // fire towards mouse
      const tx = mouse.x, ty = mouse.y;
      fireElectric(player.x, player.y-6, tx, ty);
    }

    // Collisions
    function handleCollisions(){
      // bullets vs enemies
      for(let i=bullets.length-1;i>=0;i--){
        const b = bullets[i];
        for(let j=enemies.length-1;j>=0;j--){
          const e = enemies[j];
          const d = Math.hypot(b.x-e.x, b.y-e.y);
          if(d < e.r + 6){
            e.hp -= 1;
            // create sparks
            for(let k=0;k<6;k++) particles.push({x:b.x,y:b.y,vx:rand(-3,3),vy:rand(-3,3),life: rand(20,45) });
            bullets.splice(i,1);
            if(e.hp<=0){
              score += Math.ceil(e.r);
              for(let k=0;k<20;k++) particles.push({x:e.x,y:e.y,vx:rand(-4,4),vy:rand(-4,4),life: rand(30,70) });
              playExplosion();
              enemies.splice(j,1);
            }
            break;
          }
        }
      }

      // enemies vs player
      for(let i=enemies.length-1;i>=0;i--){
        const e = enemies[i];
        const d = Math.hypot(e.x-player.x, e.y-player.y);
        if(d < e.r + player.r - 6){
          // hit
          enemies.splice(i,1);
          for(let k=0;k<30;k++) particles.push({x:player.x,y:player.y,vx:rand(-5,5),vy:rand(-5,5),life: rand(30,80)});
          playExplosion();
          lives -= 1;
          if(lives<=0){ gameOver = true; }
        }
      }
    }

    // update
    function update(){
      if(gameOver) return;
      // move player smoothly towards mouse or keys
      if(keys['arrowleft']||keys['a']) player.x -= player.speed;
      if(keys['arrowright']||keys['d']) player.x += player.speed;
      if(keys['arrowup']||keys['w']) player.y -= player.speed;
      if(keys['arrowdown']||keys['s']) player.y += player.speed;
      // mouse follow if not using keyboard
      if(!keys['arrowleft'] && !keys['a'] && !keys['arrowright'] && !keys['d'] && !keys['arrowup'] && !keys['w'] && !keys['arrowdown'] && !keys['s']){
        player.x += (mouse.x - player.x) * 0.12;
        player.y += (mouse.y - player.y) * 0.08;
      }
      // clamp
      player.x = Math.max(player.r, Math.min(W-player.r, player.x));
      player.y = Math.max(player.r, Math.min(H-player.r, player.y));

      // bullets
      for(let i=bullets.length-1;i>=0;i--){
        const b = bullets[i];
        b.x += b.vx; b.y += b.vy; b.life -= 1;
        if(b.life<=0 || b.x< -20 || b.x>W+20 || b.y < -20 || b.y>H+20) bullets.splice(i,1);
      }
      // enemies
      enemies.forEach(e=>{ e.x += e.vx; e.y += e.vy; if(e.x<e.r||e.x>W-e.r) e.vx *= -1; });
      for(let i=enemies.length-1;i>=0;i--){ if(enemies[i].y > H+100) enemies.splice(i,1); }

      // particles
      for(let i=particles.length-1;i>=0;i--){ const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 1; if(p.life<=0) particles.splice(i,1); }

      // stars parallax
      stars.forEach(s=>{ s.y += s.v; if(s.y>H) s.y = -2; });

      // spawn
      spawnTimer += 1;
      if(spawnTimer > 40){ spawnTimer = 0; spawnEnemy(); }

      // random auto-fire by enemies (optional: enemies can shoot)
      if(Math.random()<0.01 && enemies.length){
        const e = enemies[Math.floor(Math.random()*enemies.length)];
        // enemy bullet towards player (not implemented damage, but can add)
        // skip for simplicity
      }

      handleCollisions();
      scoreEl.textContent = score;
      livesEl.textContent = lives;
      if(gameOver) showGameOver();
    }

    // draw
    function drawUFO(x,y,r, tilt=0, color='#99f'){
      ctx.save(); ctx.translate(x,y); ctx.rotate(tilt);
      // body
      const grd = ctx.createRadialGradient(-r*0.2, -r*0.4, r*0.1, 0,0,r);
      grd.addColorStop(0,'#dff'); grd.addColorStop(1,color);
      ctx.fillStyle = grd; ctx.beginPath(); ctx.ellipse(0,0,r*1.4,r*0.8,0,0,Math.PI*2); ctx.fill();
      // dome
      ctx.fillStyle = 'rgba(180,220,255,0.95)'; ctx.beginPath(); ctx.ellipse(0,-r*0.25,r*0.6,r*0.45,0,0,Math.PI*2); ctx.fill();
      // glow
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,200,255,0.06)'; ctx.beginPath(); ctx.ellipse(0,r*0.1,r*1.9,r*0.9,0,0,Math.PI*2); ctx.fill();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    }

    function render(){
      ctx.clearRect(0,0,W,H);
      // background gradient
      const bg = ctx.createLinearGradient(0,0,0,H);
      bg.addColorStop(0,'#001021'); bg.addColorStop(1,'#000010');
      ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);

      // stars
      for(const s of stars){ ctx.fillStyle='white'; ctx.globalAlpha = Math.min(1,0.4 + s.r/2); ctx.fillRect(s.x,s.y,s.r*1.2,s.r*1.2); }
      ctx.globalAlpha = 1;

      // particles
      for(const p of particles){ ctx.globalAlpha = Math.max(0, Math.min(1, p.life/60)); ctx.fillStyle='rgba(255,220,120,0.95)'; ctx.beginPath(); ctx.arc(p.x,p.y, Math.max(1, Math.min(4, p.life*0.03)), 0, Math.PI*2); ctx.fill(); }
      ctx.globalAlpha = 1;

      // enemies
      for(const e of enemies){ drawUFO(e.x, e.y, e.r, Math.sin(e.y*0.02)*0.2, '#ff6b6b');
        // hp bar
        ctx.fillStyle='rgba(255,255,255,0.12)'; ctx.fillRect(e.x-e.r, e.y-e.r-12, e.r*2, 6);
        ctx.fillStyle='lime'; ctx.fillRect(e.x-e.r, e.y-e.r-12, (e.hp/(Math.ceil(e.r/12)))*(e.r*2), 6);
      }

      // bullets (electric bolt style)
      for(const b of bullets){
        // draw zig-zag electric line
        const len = Math.hypot(b.vx, b.vy);
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.beginPath(); ctx.moveTo(0,0);
        // project backward along -v to get path points
        const steps = 6;
        for(let i=1;i<=steps;i++){
          const t = i/steps;
          const px = -b.vx*t*3 + (Math.random()-0.5)*5;
          const py = -b.vy*t*3 + (Math.random()-0.5)*5;
          ctx.lineTo(px,py);
        }
        ctx.strokeStyle = 'rgba(150,200,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }

      // player
      drawUFO(player.x, player.y, player.r, Math.sin(Date.now()*0.003)*0.06, '#66f');

      // HUD flicker
      ctx.fillStyle='rgba(255,255,255,0.06)'; ctx.fillRect(0,H-6,W,6);

      if(gameOver){ ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.font='48px system-ui'; ctx.fillText('GAME OVER', W/2, H/2 - 20); ctx.font='20px system-ui'; ctx.fillText(`Score: ${score} — Press Restart`, W/2, H/2 + 18); }
    }

    function loop(){ update(); render(); requestAnimationFrame(loop); }

    function showGameOver(){ /* additional UI handled in render */ }

    restartBtn.addEventListener('click', ()=>{ reset(); });
    function reset(){ score=0; lives=3; enemies=[]; bullets=[]; particles=[]; gameOver=false; player.x=W/2; player.y=H-70; }

    // handle resize
    window.addEventListener('resize', ()=>{
      // keep canvas size fixed but adjust CSS scale if necessary — for simplicity do nothing
    });

    // Mobile: tap to fire
    canvas.addEventListener('touchstart', e=>{ const t=e.touches[0]; const rect=canvas.getBoundingClientRect(); mouse.x=(t.clientX-rect.left)*(canvas.width/rect.width); mouse.y=(t.clientY-rect.top)*(canvas.height/rect.height); handleFire(); e.preventDefault(); });

    // Start
    reset(); loop();
  </script>