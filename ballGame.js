export function multiplicationBounceGame(canvas) {
    // --- Setup Canvas, Context, and Audio ---
    const ctx = canvas.getContext("2d");
    canvas.tabIndex = 1;
    canvas.focus();
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    function playSound(freq, duration = 0.1) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      osc.start();
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.stop(audioCtx.currentTime + duration);
    }
  
    // --- Global Game Variables ---
    const gravity = 0.5;
    const ballRadius = 15;
    const platformSpacing = 150;
    const platformWidth = canvas.width * 0.4; // platforms only cover part of the screen
    const baseY = canvas.height * 0.7;
    let score = 1;
    let streak = 0;
    let currentInput = "";
    let gameWon = false;
    let currentPlatformIdx = 0;
    let level = 1;
    let flashTimer = 0;
    let time = 0; // used for animations
  
    // --- Ball & Effects ---
    const ball = {
      x: canvas.width / 2,
      y: baseY - ballRadius,
      radius: ballRadius,
      vy: 0,
      state: "idle", // "idle" or "jumping"
      direction: null, // "up" for correct, "down" for wrong
      targetY: null,
    };
    const ballTrail = []; // store previous positions for a fading trail
  
    // Particles for explosion effects
    const particles = [];
    function spawnParticles(x, y, color) {
      for (let i = 0; i < 15; i++) {
        particles.push({
          x: x,
          y: y,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          life: 1,
          color: color,
        });
      }
    }
  
    // --- Platforms (with diverse types) ---
    // Each platform holds a math question and can be "normal", "moving", or "bonus"
    const platforms = [];
    const numInitialPlatforms = 7;
    for (let i = 0; i < numInitialPlatforms; i++) {
      platforms.push(createPlatform(score));
    }
    function randomPlatformType() {
      const r = Math.random();
      if (r < 0.15) return "bonus";
      else if (r < 0.35) return "moving";
      else return "normal";
    }
    function generateQuestion(currentScore) {
      const lvl = Math.floor(Math.log10(currentScore) || 1);
      // For higher levels, include addition/subtraction along with multiplication/division
      const types = ["mul", "div"];
      if (lvl >= 3) types.push("add", "sub");
      const type = types[Math.floor(Math.random() * types.length)];
      let a, b, question, answer, multiplier;
      if (type === "mul") {
        const min = 2, max = Math.min(12, lvl + 5);
        a = Math.floor(Math.random() * (max - min + 1)) + min;
        b = Math.floor(Math.random() * (max - min + 1)) + min;
        question = `${a} × ${b}`;
        answer = a * b;
      } else if (type === "div") {
        const min = 2, max = Math.min(12, lvl + 5);
        b = Math.floor(Math.random() * (max - min + 1)) + min;
        a = Math.floor(Math.random() * (max - min + 1)) + min;
        question = `${a * b} ÷ ${b}`;
        answer = a;
      } else if (type === "add") {
        const min = 1, max = Math.min(50, lvl * 10);
        a = Math.floor(Math.random() * (max - min + 1)) + min;
        b = Math.floor(Math.random() * (max - min + 1)) + min;
        question = `${a} + ${b}`;
        answer = a + b;
      } else if (type === "sub") {
        const min = 1, max = Math.min(50, lvl * 10);
        a = Math.floor(Math.random() * (max - min + 1)) + min;
        b = Math.floor(Math.random() * (max - min + 1)) + min;
        if (a < b) [a, b] = [b, a];
        question = `${a} - ${b}`;
        answer = a - b;
      }
      if (lvl < 2) multiplier = 2;
      else if (lvl < 3) multiplier = 3;
      else if (lvl < 4) multiplier = 5;
      else multiplier = 10;
      return { question, answer, multiplier };
    }
    function createPlatform(currentScore) {
      const q = generateQuestion(currentScore);
      const type = randomPlatformType();
      return {
        question: q.question,
        answer: q.answer,
        multiplier: q.multiplier,
        type: type,
        // Platforms are centered horizontally; moving ones will oscillate.
        x: (canvas.width - platformWidth) / 2,
        width: platformWidth,
        height: 10,
        baseX: (canvas.width - platformWidth) / 2,
        amplitude: type === "moving" ? canvas.width * 0.2 : 0,
        speed: type === "moving" ? Math.random() * 0.05 + 0.02 : 0,
        bonus: type === "bonus" ? 2 : 1, // bonus platforms give extra multiplier
      };
    }
  
    // --- Input Handling: Instant Processing with Visual Feedback ---
    window.addEventListener("keydown", function (e) {
      if (gameWon || ball.state !== "idle") return;
      if (e.key >= "0" && e.key <= "9") {
        currentInput += e.key;
        const correctStr = platforms[currentPlatformIdx].answer.toString();
        if (currentInput === correctStr) processCorrectAnswer();
        else if (!correctStr.startsWith(currentInput)) processWrongAnswer();
      } else if (e.key === "Backspace") {
        currentInput = currentInput.slice(0, -1);
      }
    });
    function processCorrectAnswer() {
      streak++;
      playSound(800, 0.1);
      spawnParticles(ball.x, ball.y, "#0a0");
      ball.direction = "up";
      ball.state = "jumping";
      ball.vy = - (10 + streak * 0.5);
      ball.targetY = baseY - platformSpacing - ball.radius;
      const plat = platforms[currentPlatformIdx];
      score *= plat.multiplier * plat.bonus;
      currentInput = "";
    }
    function processWrongAnswer() {
      streak = 0;
      playSound(200, 0.1);
      spawnParticles(ball.x, ball.y, "#a00");
      ball.direction = "down";
      ball.state = "jumping";
      ball.vy = 5;
      ball.targetY = baseY + platformSpacing - ball.radius;
      score = Math.max(1, Math.floor(score / platforms[currentPlatformIdx].multiplier));
      currentInput = "";
      flashTimer = 20; // frames of red flash
    }
  
    // --- Update Logic ---
    function update() {
      time += 1;
      // Update ball physics and state.
      if (ball.state === "jumping") {
        ball.vy += gravity;
        ball.y += ball.vy;
        if (ball.direction === "up") {
          if (ball.vy > 0 && ball.y >= ball.targetY) {
            ball.y = ball.targetY;
            ball.state = "idle";
            currentPlatformIdx++;
            if (currentPlatformIdx >= platforms.length)
              platforms.push(createPlatform(score));
            ball.y = baseY - ball.radius;
            ballTrail.push({ x: ball.x, y: ball.y, alpha: 1 });
          }
        } else if (ball.direction === "down") {
          if (ball.y >= ball.targetY) {
            ball.y = ball.targetY;
            ball.state = "idle";
            if (currentPlatformIdx > 0) currentPlatformIdx--;
            ball.y = baseY - ball.radius;
            ballTrail.push({ x: ball.x, y: ball.y, alpha: 1 });
          }
        }
      }
      // Update moving platforms.
      platforms.forEach((plat) => {
        if (plat.type === "moving")
          plat.x = plat.baseX + plat.amplitude * Math.sin(time * plat.speed);
      });
      // Update particles.
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) particles.splice(i, 1);
      }
      // Update ball trail.
      for (let i = ballTrail.length - 1; i >= 0; i--) {
        ballTrail[i].alpha -= 0.02;
        if (ballTrail[i].alpha <= 0) ballTrail.splice(i, 1);
      }
      if (flashTimer > 0) flashTimer--;
      // Update level based on score.
      level = Math.floor(Math.log10(score)) + 1;
    }
  
    // --- Drawing ---
    function draw() {
      // Dynamic background gradient based on level.
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, `hsl(${(level * 40) % 360}, 60%, 70%)`);
      grad.addColorStop(1, `hsl(${(level * 40 + 60) % 360}, 60%, 90%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      // Draw platforms.
      platforms.forEach((plat, i) => {
        const dy = i - currentPlatformIdx;
        const y = baseY - dy * platformSpacing;
        if (y < -50 || y > canvas.height + 50) return;
        ctx.fillStyle = plat.type === "bonus" ? "#ff0" : "#333";
        ctx.fillRect(plat.x, y, plat.width, plat.height);
        // On the current platform, display the question.
        if (i === currentPlatformIdx) {
          ctx.fillStyle = "#000";
          ctx.font = "20px sans-serif";
          ctx.fillText(plat.question, plat.x + 10, y - 10);
        } else {
          ctx.fillStyle = "#555";
          ctx.font = "16px sans-serif";
          ctx.fillText("×" + plat.multiplier, plat.x + plat.width - 40, y - 10);
        }
      });
  
      // Draw ball trail.
      ballTrail.forEach((t) => {
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,0,0,${t.alpha})`;
        ctx.fill();
      });
  
      // Draw the ball.
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#f00";
      ctx.fill();
  
      // Draw particles.
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,150,0,${p.life})`;
        ctx.fill();
      });
  
      // Draw UI: Score, Input, Streak, Level.
      ctx.fillStyle = "#000";
      ctx.font = "24px sans-serif";
      ctx.fillText("Score: " + score, 20, 30);
      ctx.fillText("Input: " + currentInput, 20, 60);
      ctx.fillText("Streak: " + streak, 20, 90);
      ctx.fillText("Level: " + level, 20, 120);
      if (streak > 0) {
        ctx.fillStyle = "#00f";
        ctx.fillRect(20, 140, streak * 5, 10);
        ctx.strokeStyle = "#000";
        ctx.strokeRect(20, 140, 100, 10);
      }
      // Flash red overlay if a wrong input was just processed.
      if (flashTimer > 0) {
        ctx.fillStyle = `rgba(255,0,0,${flashTimer / 20})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      // Win message when score reaches one billion.
      if (score >= 1e9) {
        ctx.fillStyle = "#000";
        ctx.font = "48px sans-serif";
        ctx.fillText("You win!", canvas.width / 2 - 100, canvas.height / 2);
      }
    }
  
    // --- Main Game Loop ---
    function gameLoop() {
      update();
      draw();
      if (score < 1e9) requestAnimationFrame(gameLoop);
      else gameWon = true;
    }
    requestAnimationFrame(gameLoop);
  }
  