<script lang="ts">
  // SkyBackground.svelte
  // A premium animated background component for Svelte 5
  // Supports three themes: 'day' (drifting clouds), 'fireworks' (interactive physics canvas), and 'fireflies' (glowing forest)

  interface Props {
    theme?: 'day' | 'fireworks' | 'fireflies';
    onExplode?: (hue: number) => void;
  }

  // Svelte 5 reactive prop rune
  let { theme = 'day', onExplode }: Props = $props();

  // Canvas element reference ($state rune for Svelte 5)
  let canvas: HTMLCanvasElement | null = $state(null);

  // Animation frame tracker
  let animationFrameId: number | null = null;

  // Logical canvas dimensions (for physics independent of resolution/DPI)
  let logicalWidth = 0;
  let logicalHeight = 0;

  // Frame counter for periodic shell launch in fireworks theme
  let frameCount = 0;
  let nextLaunchFrame = 0;

  // Interfaces for Canvas Entities
  interface TrailPoint {
    x: number;
    y: number;
  }

  // --- Day Theme Cloud Definitions ---
  const clouds = [
    { id: 1, scale: 1.2, opacity: 0.85, top: '8%', duration: '65s', delay: '-15s', pathIndex: 0 },
    { id: 2, scale: 0.8, opacity: 0.6, top: '20%', duration: '95s', delay: '-50s', pathIndex: 1 },
    { id: 3, scale: 1.5, opacity: 0.75, top: '4%', duration: '130s', delay: '-95s', pathIndex: 2 },
    { id: 4, scale: 0.6, opacity: 0.5, top: '32%', duration: '160s', delay: '-30s', pathIndex: 0 },
    { id: 5, scale: 1.0, opacity: 0.8, top: '14%', duration: '85s', delay: '-70s', pathIndex: 1 },
    { id: 6, scale: 1.3, opacity: 0.45, top: '26%', duration: '115s', delay: '-5s', pathIndex: 2 }
  ];

  const cloudPaths = [
    // Fluffy cloud 1 (Classic round tops)
    "M 10,45 a 15,15 0 0,1 30,-5 a 20,20 0 0,1 40,0 a 15,15 0 0,1 10,15 a 5,5 0 0,1 -5,5 h -75 a 5,5 0 0,1 -5,-5 z",
    // Fluffy cloud 2 (Wider, lower profile)
    "M 12,40 a 12,12 0 0,1 22,-4 a 18,18 0 0,1 36,0 a 12,12 0 0,1 18,4 a 6,6 0 0,1 4,6 a 4,4 0 0,1 -4,4 h -72 a 4,4 0 0,1 -4,-4 z",
    // Fluffy cloud 3 (Tall, puffy heap)
    "M 10,50 a 15,15 0 0,1 25,-10 a 25,25 0 0,1 45,0 a 15,15 0 0,1 15,10 a 5,5 0 0,1 -5,5 h -75 a 5,5 0 0,1 -5,-5 z"
  ];

  // --- Fireworks Theme Classes ---
  class Rocket {
    x: number;
    y: number;
    startX: number;
    startY: number;
    targetY: number;
    vx: number;
    vy: number;
    hue: number;
    trail: TrailPoint[] = [];
    maxTrailLength = 8;
    duration = 35; // frames to reach target

    constructor(x: number, startY: number, targetY: number, hue: number) {
      this.x = x;
      this.y = startY;
      this.startX = x;
      this.startY = startY;
      this.targetY = targetY;
      this.hue = hue;
      
      // Slight horizontal sway
      this.vx = (Math.random() - 0.5) * 1.2;
      // Constant velocity to cover distance in `duration` frames
      this.vy = (targetY - startY) / this.duration;
    }

    update(): boolean {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > this.maxTrailLength) {
        this.trail.shift();
      }

      const remainingDist = this.y - this.targetY;
      if (remainingDist > 0) {
        // Slow down slightly as it approaches the peak for realism
        const factor = Math.max(0.12, remainingDist / (this.startY - this.targetY));
        const currentVy = this.vy * (factor * 0.75 + 0.25);
        this.y += currentVy;
        this.x += this.vx;
        return true; // Still rising
      }
      return false; // Reached target height
    }

    draw(ctx: CanvasRenderingContext2D) {
      if (this.trail.length === 0) return;

      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.lineTo(this.x, this.y);

      // Gold-orange glowing trail
      ctx.strokeStyle = `hsla(${this.hue}, 100%, 72%, 0.55)`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Bright shell tip
      ctx.beginPath();
      ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `hsl(${this.hue}, 100%, 82%)`;
      ctx.fill();
    }
  }

  class Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hue: number;
    saturation = 100;
    lightness: number;
    alpha = 1.0;
    decay: number;
    gravity: number;
    friction = 0.96; // Air drag
    trail: TrailPoint[] = [];
    maxTrailLength: number;
    sparkle: boolean;
    colorShift: boolean;

    constructor(
      x: number,
      y: number,
      vx: number,
      vy: number,
      hue: number,
      options: {
        sparkle?: boolean;
        colorShift?: boolean;
        trailLength?: number;
        decay?: number;
        gravity?: number;
      } = {}
    ) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.hue = hue;
      this.sparkle = options.sparkle || false;
      this.colorShift = options.colorShift || false;
      this.lightness = this.sparkle ? 85 : 68;
      
      this.decay = options.decay || (Math.random() * 0.009 + 0.007);
      this.gravity = options.gravity !== undefined ? options.gravity : 0.065;
      this.maxTrailLength = options.trailLength || Math.floor(Math.random() * 4) + 4;
    }

    update(): boolean {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > this.maxTrailLength) {
        this.trail.shift();
      }

      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity;
      
      this.x += this.vx;
      this.y += this.vy;

      this.alpha -= this.decay;

      if (this.colorShift) {
        this.hue = (this.hue + 1.2) % 360;
      }

      return this.alpha > 0;
    }

    draw(ctx: CanvasRenderingContext2D) {
      if (this.trail.length === 0) return;

      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      for (let i = 1; i < this.trail.length; i++) {
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
      }
      ctx.lineTo(this.x, this.y);

      // Sparkle/twinkle effect (irregular opacity drops)
      let drawAlpha = this.alpha;
      if (this.sparkle && Math.random() > 0.45) {
        drawAlpha = Math.max(0.1, this.alpha * 0.25);
      }

      ctx.strokeStyle = `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, ${drawAlpha})`;
      ctx.lineWidth = Math.max(0.6, 1.8 * this.alpha);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // --- Fireflies Theme Class ---
  class Firefly {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    glowSize: number;
    hue: number;
    alpha = 0;
    maxAlpha: number;
    pulsePhase: number;
    pulseSpeed: number;
    angle: number;
    angleSpeed: number;
    speed: number;

    constructor(width: number, height: number) {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      
      // Gentle drift physics
      this.speed = Math.random() * 0.35 + 0.15;
      this.angle = Math.random() * Math.PI * 2;
      this.angleSpeed = (Math.random() - 0.5) * 0.025;
      
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed - 0.12; // slow upward bias

      this.size = Math.random() * 0.8 + 1.3;
      this.glowSize = Math.random() * 14 + 14; // soft outer glow range
      
      // Warm yellow-green/golden hues (55 - 75)
      this.hue = Math.floor(Math.random() * 20) + 56;
      
      this.maxAlpha = Math.random() * 0.55 + 0.35;
      this.pulsePhase = Math.random() * Math.PI * 2;
      this.pulseSpeed = Math.random() * 0.025 + 0.008;
    }

    update(width: number, height: number) {
      this.angle += this.angleSpeed;
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed - 0.1; // maintain upward drift

      this.x += this.vx;
      this.y += this.vy;

      // Wrap boundaries smoothly
      const margin = this.glowSize;
      if (this.x < -margin) this.x = width + margin;
      if (this.x > width + margin) this.x = -margin;
      if (this.y < -margin) this.y = height + margin;
      if (this.y > height + margin) this.y = -margin;

      // Organic dual-sine wave flickering
      this.pulsePhase += this.pulseSpeed;
      const wave = Math.sin(this.pulsePhase) * 0.75 + Math.sin(this.pulsePhase * 0.4) * 0.25;
      // Make fireflies spend some time completely off/invisible
      this.alpha = Math.max(0, (wave + 0.25) / 1.25) * this.maxAlpha;
    }

    draw(ctx: CanvasRenderingContext2D) {
      if (this.alpha <= 0.01) return;

      // Create radial glow gradient for premium soft halo
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.glowSize);
      grad.addColorStop(0, `hsla(${this.hue}, 100%, 75%, ${this.alpha})`);
      grad.addColorStop(0.18, `hsla(${this.hue}, 100%, 70%, ${this.alpha * 0.55})`);
      grad.addColorStop(0.45, `hsla(${this.hue}, 100%, 65%, ${this.alpha * 0.18})`);
      grad.addColorStop(1, `hsla(${this.hue}, 100%, 60%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.glowSize, 0, Math.PI * 2);
      ctx.fill();

      // Sharp warm core
      ctx.fillStyle = `rgba(255, 255, 242, ${this.alpha * 0.95})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Local non-reactive variables for high-performance loops ---
  let rockets: Rocket[] = [];
  let particles: Particle[] = [];
  let fireflies: Firefly[] = [];

  // Helper: Generates particles for rocket burst
  function explode(x: number, y: number, hue: number) {
    const burstParticles: Particle[] = [];
    const type = Math.random();

    if (type < 0.45) {
      // 1. Classic Sphere Blossom (80-100 particles)
      const count = 90;
      const baseSpeed = Math.random() * 3.5 + 4.5;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.pow(Math.random(), 0.5) * baseSpeed;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        burstParticles.push(new Particle(x, y, vx, vy, hue, {
          trailLength: Math.floor(Math.random() * 4) + 4,
          decay: Math.random() * 0.007 + 0.007
        }));
      }
    } else if (type < 0.7) {
      // 2. Chrysanthemum (twinkling particles, long falling trails)
      const count = 100;
      const baseSpeed = Math.random() * 3.0 + 5.0;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 0.65 + 0.35) * baseSpeed;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        burstParticles.push(new Particle(x, y, vx, vy, hue, {
          sparkle: true,
          trailLength: Math.floor(Math.random() * 7) + 5,
          decay: Math.random() * 0.009 + 0.007,
          gravity: 0.045
        }));
      }
    } else if (type < 0.88) {
      // 3. Ring / Saturn (Double Ring with complementary colors)
      const count = 55;
      const innerCount = 35;
      const ringSpeed = Math.random() * 2.0 + 4.5;
      const compHue = (hue + 180) % 360;

      // Outer Ring
      for (let i = 0; i < count; i++) {
        const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.08;
        const speed = ringSpeed + (Math.random() - 0.5) * 0.25;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        burstParticles.push(new Particle(x, y, vx, vy, hue, {
          trailLength: 6,
          decay: 0.009
        }));
      }

      // Inner Ring
      for (let i = 0; i < innerCount; i++) {
        const angle = (i * Math.PI * 2) / innerCount + (Math.random() - 0.5) * 0.08;
        const speed = ringSpeed * 0.6 + (Math.random() - 0.5) * 0.18;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        burstParticles.push(new Particle(x, y, vx, vy, compHue, {
          trailLength: 4,
          decay: 0.011
        }));
      }
    } else {
      // 4. Strobe / Glitter / Crackling (Strobing colors + micro crackle sparks)
      const count = 75;
      const baseSpeed = Math.random() * 4.0 + 3.0;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.pow(Math.random(), 0.3) * baseSpeed;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        burstParticles.push(new Particle(x, y, vx, vy, hue, {
          sparkle: true,
          colorShift: Math.random() > 0.45,
          trailLength: 2,
          decay: Math.random() * 0.006 + 0.005,
          gravity: 0.048
        }));
      }

      // Center crackle seeds
      const crackles = 22;
      for (let i = 0; i < crackles; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 1.8;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        burstParticles.push(new Particle(x, y, vx, vy, 42, { // Gold sparks
          sparkle: true,
          decay: Math.random() * 0.025 + 0.02,
          trailLength: 1
        }));
      }
    }

    return burstParticles;
  }

  // Triggers rocket launch
  function launchRocket(targetX: number, targetY: number, fast = false) {
    const hue = Math.floor(Math.random() * 360);
    const startY = logicalHeight;
    const rocket = new Rocket(targetX, startY, targetY, hue);
    if (fast) {
      // Faster ascent for user clicks
      rocket.duration = 20; 
      rocket.vy = (targetY - startY) / rocket.duration;
    }
    rockets.push(rocket);
  }

  // Periodic automatic launcher
  function launchAutoRocket() {
    if (logicalWidth === 0 || logicalHeight === 0) return;
    const targetX = logicalWidth * 0.15 + Math.random() * logicalWidth * 0.7;
    const targetY = logicalHeight * 0.12 + Math.random() * logicalHeight * 0.38;
    launchRocket(targetX, targetY, false);
  }

  // Theme-specific initializations
  function initFireworks() {
    rockets = [];
    particles = [];
    frameCount = 0;
    nextLaunchFrame = 15; // Launch first shell quickly after theme select
  }

  function initFireflies() {
    fireflies = [];
    if (logicalWidth === 0 || logicalHeight === 0) return;
    // Density-based count to keep performance solid on mobile vs desktop
    const count = Math.min(55, Math.floor((logicalWidth * logicalHeight) / 22000) + 16);
    for (let i = 0; i < count; i++) {
      fireflies.push(new Firefly(logicalWidth, logicalHeight));
    }
  }

  // Canvas interaction handler
  function handleCanvasClick(event: MouseEvent) {
    if (theme !== 'fireworks' || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Launch a rocket targeting the clicked coordinates
    launchRocket(x, y, true);
  }

  // Animation Loop
  function loop() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (theme === 'fireworks') {
      // Semi-transparent redraw gives premium motion trailing blur
      ctx.fillStyle = 'rgba(2, 6, 23, 0.16)';
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Rocket manager
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i];
        const isRising = rocket.update();
        if (!isRising) {
          particles.push(...explode(rocket.x, rocket.y, rocket.hue));
          onExplode?.(rocket.hue);
          rockets.splice(i, 1);
        } else {
          rocket.draw(ctx);
        }
      }

      // Particle manager
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const isAlive = p.update();
        if (!isAlive) {
          particles.splice(i, 1);
        } else {
          p.draw(ctx);
        }
      }

      // Periodic auto launches
      frameCount++;
      if (frameCount >= nextLaunchFrame) {
        launchAutoRocket();
        nextLaunchFrame = frameCount + Math.floor(Math.random() * 65) + 65; // ~1.1 to 2.2 seconds
      }

      // Cap maximum particles to prevent memory/GPU lag
      if (particles.length > 900) {
        particles.splice(0, particles.length - 900);
      }

    } else if (theme === 'fireflies') {
      // Clear completely to let firefly alphas shine cleanly
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      for (const f of fireflies) {
        f.update(logicalWidth, logicalHeight);
        f.draw(ctx);
      }
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  // Svelte 5 Effect Rune for reactive canvas scaling, listeners, and loops
  $effect(() => {
    if (!canvas) return;

    const updateDimensions = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      logicalWidth = rect.width || window.innerWidth;
      logicalHeight = rect.height || window.innerHeight;

      // Apply High-DPI Canvas Backbuffer Scaling
      const dpr = window.devicePixelRatio || 1;
      canvas.width = logicalWidth * dpr;
      canvas.height = logicalHeight * dpr;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.resetTransform();
        ctx.scale(dpr, dpr);
      }
    };

    // Initial sizing
    updateDimensions();

    // Resize listener with cleanup
    const handleResize = () => {
      updateDimensions();
      if (theme === 'fireflies') {
        initFireflies();
      }
    };
    window.addEventListener('resize', handleResize);

    // Initialize content based on theme
    if (theme === 'fireworks') {
      initFireworks();
    } else if (theme === 'fireflies') {
      initFireflies();
    }

    // Start loop if canvas theme active
    if (theme === 'fireworks' || theme === 'fireflies') {
      animationFrameId = requestAnimationFrame(loop);
    }

    // Return cleanup function (Svelte 5 runs this on updates/unmount)
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };
  });
</script>

<div class="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none z-0">
  
  <!-- Day Theme Layer -->
  <div 
    class="absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out"
    class:opacity-100={theme === 'day'}
    class:opacity-0={theme !== 'day'}
    style="background: linear-gradient(to bottom, #429eff, #80c0ff 38%, #cce6ff 68%, #fffbeb 88%, #ffffff 100%);"
  >
    {#each clouds as cloud (cloud.id)}
      <svg
        class="absolute text-white/80 drop-shadow-sm cloud-drift"
        style="
          top: {cloud.top};
          width: {120 * cloud.scale}px;
          height: {80 * cloud.scale}px;
          opacity: {cloud.opacity};
          animation-duration: {cloud.duration};
          animation-delay: {cloud.delay};
        "
        viewBox="0 0 100 60"
        fill="currentColor"
      >
        <path d={cloudPaths[cloud.pathIndex]} />
      </svg>
    {/each}
  </div>

  <!-- Fireworks Theme Layer -->
  <div 
    class="absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out"
    class:opacity-100={theme === 'fireworks'}
    class:opacity-0={theme !== 'fireworks'}
    style="background: linear-gradient(to bottom, #020617, #070a1e 40%, #0f112a 70%, #180f30 100%);"
  ></div>

  <!-- Fireflies Theme Layer -->
  <div 
    class="absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out"
    class:opacity-100={theme === 'fireflies'}
    class:opacity-0={theme !== 'fireflies'}
    style="background: linear-gradient(to bottom, #020a08, #061611 40%, #0a2118 70%, #0e2d20 100%);"
  ></div>

  <!-- HTML5 Canvas for Fireworks / Fireflies -->
  <canvas
    bind:this={canvas}
    onclick={handleCanvasClick}
    class="absolute inset-0 w-full h-full block transition-opacity duration-1000 ease-in-out"
    class:pointer-events-auto={theme === 'fireworks'}
    class:pointer-events-none={theme !== 'fireworks'}
    class:opacity-100={theme === 'fireworks' || theme === 'fireflies'}
    class:opacity-0={theme === 'day'}
  ></canvas>

</div>

<style>
  /* Cloud drifting keyframe animation across screen boundaries */
  @keyframes drift {
    0% {
      transform: translate3d(-150%, 0, 0);
    }
    100% {
      transform: translate3d(100vw, 0, 0);
    }
  }

  .cloud-drift {
    animation-name: drift;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
    will-change: transform;
  }
</style>
