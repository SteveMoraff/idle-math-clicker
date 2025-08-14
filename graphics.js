// graphics.js
export function initGraphics(canvas, backgroundImageSrc = null) {
    const ctx = canvas.getContext("2d");
    let particles = [];
    let slidingTextAnims = [];
    let shockwaves = []; // New array for shockwave effects

    let backgroundImage = new Image();
    let backgroundLoaded = false;

    if (backgroundImageSrc) {
        backgroundImage.src = backgroundImageSrc;
        backgroundImage.onload = () => {
            backgroundLoaded = true;
        };
    }

    function setBackground(newImageSrc) {
        backgroundLoaded = false;
        backgroundImage.src = newImageSrc;
        backgroundImage.onload = () => {
            backgroundLoaded = true;
        };
    }

    function resizeCanvas() {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    // slideNumberWord now accepts a second parameter "withFireworks" (default false)
    function slideNumberWord(text, withFireworks = false) {
        const duration = 3000; // 3 seconds
        let angle = Math.random() * Math.PI * 2;
        let diag = Math.sqrt(canvas.width * canvas.width + canvas.height * canvas.height);
        let halfDiag = diag / 2;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        let startX = centerX - Math.cos(angle) * halfDiag;
        let startY = centerY - Math.sin(angle) * halfDiag;
        let endX = centerX + Math.cos(angle) * halfDiag;
        let endY = centerY + Math.sin(angle) * halfDiag;

        function getBrightColor() {
            let colors = [0, 0, 0];
            let maxIndex = Math.floor(Math.random() * 3);
            colors[maxIndex] = 255;
            for (let i = 0; i < 3; i++) {
                if (i !== maxIndex) {
                    colors[i] = Math.floor(Math.random() * 256);
                }
            }
            return { r: colors[0], g: colors[1], b: colors[2] };
        }

        const fontSpec = "48px sans-serif";
        ctx.font = fontSpec;

        // Create animation object with optional trailing fireworks.
        const animObj = {
            text,
            startX,
            startY,
            deltaX: endX - startX,
            deltaY: endY - startY,
            duration,
            startTime: performance.now(),
            font: fontSpec,
            color: getBrightColor(),
            withFireworks,
            lastFireworkTime: performance.now() // used for trailing fireworks timing
        };

        slidingTextAnims.push(animObj);
        console.log(
            "Sliding text started:", text,
            "Direction angle:", angle,
            "Color:", animObj.color,
            "With Fireworks:", withFireworks
        );
    }

    // createParticleBurst now accepts an optional count parameter (default 20)
    function createParticleBurst(x, y, count = 20) {
        for (let i = 0; i < count; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = Math.random() * 3 + 2;
            particles.push({
                x: x,
                y: y,
                radius: Math.random() * 4 + 3,
                alpha: 1,
                dx: Math.cos(angle) * speed,
                dy: Math.sin(angle) * speed,
                rotation: Math.random() * Math.PI * 2,
                dRotation: (Math.random() - 0.5) * 0.2,
                color: {
                    r: Math.floor(Math.random() * 155 + 100),
                    g: Math.floor(Math.random() * 155 + 100),
                    b: Math.floor(Math.random() * 155 + 100)
                },
                type: "burst"
            });
        }
    }

    function triggerFireworks(intensity = 0) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const baseCount = 50;
        let count = baseCount + Math.floor(intensity / 10);

        for (let i = 0; i < count; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = (Math.random() * 4 + 2) * (1 + intensity / 500);
            particles.push({
                x: cx,
                y: cy,
                radius: (Math.random() * 3 + 3) * (1 + intensity / 500),
                alpha: 1,
                dx: Math.cos(angle) * speed,
                dy: Math.sin(angle) * speed,
                rotation: Math.random() * Math.PI * 2,
                dRotation: (Math.random() - 0.5) * 0.3,
                color: {
                    r: Math.min(255, Math.floor((Math.random() * 128 + 128) * (1 + intensity / 500))),
                    g: Math.min(255, Math.floor((Math.random() * 128 + 128) * (1 + intensity / 500))),
                    b: Math.min(255, Math.floor((Math.random() * 128 + 128) * (1 + intensity / 500)))
                },
                type: "firework"
            });
        }
    }

    function triggerRipple(intensity = 0) {
        let numRipples = Math.floor(intensity / 60) + 1;
        const delayBetween = 100;

        for (let i = 0; i < numRipples; i++) {
            setTimeout(() => {
                particles.push({
                    x: canvas.width / 2,
                    y: canvas.height / 2,
                    radius: 0,
                    alpha: 0.5 * (1 + intensity / 500),
                    dRadius: 3 * (1 + intensity / 500),
                    type: "ripple"
                });
            }, i * delayBetween);
        }
    }

    // New: triggerShockwave creates an expanding, fading ring at (x, y)
    function triggerShockwave(x, y) {
        shockwaves.push({
            x: x,
            y: y,
            radius: 0,
            maxRadius: Math.max(canvas.width, canvas.height) / 2,
            alpha: 0.8,
            growth: 4 // pixels per frame
        });
    }

    // ── NEW: celebrateHardProblem ──
    // This function orchestrates a super celebration animation for solving that special hard problem.
    function celebrateHardProblem() {
        // Start with an epic sliding text message (with trailing fireworks)
        slideNumberWord("Hard Problem Solved!", true);

        // Trigger a central shockwave and a ripple effect
        triggerShockwave(canvas.width / 2, canvas.height / 2);
        triggerRipple(150);

        // Boost the fireworks intensity at the center
        triggerFireworks(300);

        // Create a burst of confetti that falls from above
        // (We’ll add a new particle type "confetti" below in the animate loop.)
        for (let i = 0; i < 100; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: -20, // start above the canvas
                dx: (Math.random() - 0.5) * 4,
                dy: Math.random() * 3 + 2,
                rotation: Math.random() * Math.PI * 2,
                dRotation: (Math.random() - 0.5) * 0.1,
                width: Math.random() * 8 + 4,
                height: Math.random() * 8 + 4,
                alpha: 1,
                color: {
                    r: Math.floor(Math.random() * 256),
                    g: Math.floor(Math.random() * 256),
                    b: Math.floor(Math.random() * 256)
                },
                type: "confetti"
            });
        }
    }
    // ─────────────────────────────────────────────────────────────

    function animate() {
        // Draw the background: image if loaded, otherwise a gradient.
        if (backgroundLoaded) {
            ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
        } else {
            let bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            bgGradient.addColorStop(0, "#222");
            bgGradient.addColorStop(1, "#111");
            ctx.fillStyle = bgGradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Animate particles.
        for (let i = 0; i < particles.length; i++) {
            let p = particles[i];

            // Confetti particles: falling, spinning rectangles.
            if (p.type === "confetti") {
                p.x += p.dx;
                p.y += p.dy;
                p.dy += 0.1; // gravity
                p.rotation += p.dRotation;
                p.alpha -= 0.005;
                if (p.alpha <= 0 || p.y - p.height > canvas.height) {
                    particles.splice(i, 1);
                    i--;
                    continue;
                }
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${p.alpha})`;
                ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
                ctx.restore();
                continue;
            }

            if (p.type === "ripple") {
                p.radius += p.dRadius;
                p.alpha -= 0.01;
                if (p.alpha <= 0) {
                    particles.splice(i, 1);
                    i--;
                    continue;
                }
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.strokeStyle = "rgba(255, 255, 255, " + p.alpha + ")";
                ctx.lineWidth = 3;
                ctx.stroke();
                continue;
            }

            // Handle burst and firework particles
            p.x += p.dx;
            p.y += p.dy;
            p.rotation += p.dRotation || 0;
            p.alpha -= 0.02;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
                i--;
                continue;
            }

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.radius);
            grad.addColorStop(0, "rgba(" + p.color.r + "," + p.color.g + "," + p.color.b + "," + p.alpha + ")");
            grad.addColorStop(1, "rgba(" + p.color.r + "," + p.color.g + "," + p.color.b + ",0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Animate shockwave effects.
        for (let i = 0; i < shockwaves.length; i++) {
            let sw = shockwaves[i];
            sw.radius += sw.growth;
            sw.alpha -= 0.01;
            if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
                shockwaves.splice(i, 1);
                i--;
                continue;
            }
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255,255,255,${sw.alpha})`;
            ctx.lineWidth = 4;
            ctx.stroke();
        }

        // Animate sliding text animations.
        for (let i = slidingTextAnims.length - 1; i >= 0; i--) {
            let anim = slidingTextAnims[i];
            let now = performance.now();
            let elapsed = now - anim.startTime;
            let progress = elapsed / anim.duration;
            if (progress >= 1) {
                slidingTextAnims.splice(i, 1);
            } else {
                let currentX = anim.startX + anim.deltaX * progress;
                let currentY = anim.startY + anim.deltaY * progress;
                const scaleFactor = 2 * (1 - progress);

                // Spawn trailing fireworks behind the text if enabled.
                if (anim.withFireworks) {
                    if (now - anim.lastFireworkTime > 100) {
                        anim.lastFireworkTime = now;
                        // Calculate unit vector in the text's moving direction.
                        let mag = Math.sqrt(anim.deltaX * anim.deltaX + anim.deltaY * anim.deltaY);
                        let ux = mag ? anim.deltaX / mag : 0;
                        let uy = mag ? anim.deltaY / mag : 0;
                        let offset = 20; // pixels behind the current text position
                        let trailX = currentX - offset * ux;
                        let trailY = currentY - offset * uy;
                        createParticleBurst(trailX, trailY, 10); // smaller burst for trailing effect
                    }
                }

                ctx.save();
                ctx.translate(currentX, currentY);
                ctx.scale(scaleFactor, scaleFactor);
                ctx.font = anim.font;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = `rgba(${anim.color.r},${anim.color.g},${anim.color.b},${1 - progress})`;
                ctx.fillText(anim.text, 0, 0);
                ctx.restore();
            }
        }

        requestAnimationFrame(animate);
    }

    animate();

    return {
        setBackground,
        slideNumberWord,
        createParticleBurst,
        triggerFireworks,
        triggerRipple,
        triggerShockwave, // Expose the new shockwave function.
        celebrateHardProblem, // Expose the new celebration function.
        ctx
    };
}
