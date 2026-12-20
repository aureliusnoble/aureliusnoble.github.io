/**
 * Interactive Background Particle Simulation
 */
(() => {
  const canvas = document.getElementById('simulationCanvas');
  const ctx = canvas.getContext('2d');

  const MAX_LINE_DISTANCE = 40;
  const PARTICLE_SIZE = 4;
  const FORCE_THRESHOLD = 200;
  const FORCE_SCALE = 0.0005;
  const MAX_SPEED = 2;
  const DECELERATION_FACTOR = 0.95;
  const INTER_TYPE_FORCE_STRENGTH = 0.01;
  const INTER_TYPE_MAX_DISTANCE = 120;
  const BASIC_REPULSIVE_FORCE_STRENGTH = 0.1;
  const BASIC_REPULSIVE_MAX_DISTANCE = 10;
  const MOUSE_REPULSION_FORCE = 140;
  const MOUSE_EFFECT_RADIUS = 120;

  let particles = [];
  const mouse = { x: undefined, y: undefined };

  function getCanvasOffset() {
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left, y: rect.top };
  }

  class Particle {
    constructor(type, x, y) {
      this.type = type;
      this.x = x;
      this.y = y;
      this.velocity = { x: 0, y: 0 };
    }

    applyForce(force) {
      this.velocity.x += force.x * FORCE_SCALE;
      this.velocity.y += force.y * FORCE_SCALE;
    }

    update() {
      const speed = Math.hypot(this.velocity.x, this.velocity.y);
      if (speed > MAX_SPEED) {
        this.velocity.x *= DECELERATION_FACTOR;
        this.velocity.y *= DECELERATION_FACTOR;
      }

      this.x += this.velocity.x;
      this.y += this.velocity.y;

      if (this.x < 0) this.x = canvas.width + this.x;
      if (this.x > canvas.width) this.x = this.x - canvas.width;
      if (this.y < 0) this.y = canvas.height + this.y;
      if (this.y > canvas.height) this.y = this.y - canvas.height;
    }

    draw() {
      const colors = ['#FFA07A', '#98FB98', '#ADD8E6', '#FFD700'];
      ctx.beginPath();
      ctx.arc(this.x, this.y, PARTICLE_SIZE, 0, Math.PI * 2);
      ctx.fillStyle = colors[this.type];
      ctx.fill();
    }
  }

  function calculateDesiredParticleCount() {
    return Math.round(window.innerWidth * window.innerHeight * 0.0003);
  }

  function initParticles() {
    const desiredCount = calculateDesiredParticleCount();
    const currentCount = particles.length;
    if (currentCount < desiredCount) {
      for (let i = currentCount; i < desiredCount; i++) {
        const type = Math.floor(Math.random() * 4);
        particles.push(
          new Particle(
            type,
            Math.random() * canvas.width,
            Math.random() * canvas.height
          )
        );
      }
    } else {
      particles.length = desiredCount;
    }
  }

  const forceMatrix = [];
  const scalingFactor = Math.random() * 0.9 + 0.1;
  for (let i = 0; i < 4; i++) {
    forceMatrix[i] = [];
    for (let j = 0; j < 4; j++) {
      forceMatrix[i][j] = (Math.random() * 2 - 1) * scalingFactor;
    }
  }

  function calculateForce(particle, other) {
    const dx = other.x - particle.x;
    const dy = other.y - particle.y;
    const distance = Math.hypot(dx, dy);
    let forceValue = 0;

    if (distance < INTER_TYPE_MAX_DISTANCE) {
      forceValue +=
        ((INTER_TYPE_MAX_DISTANCE - distance) / INTER_TYPE_MAX_DISTANCE) *
        forceMatrix[particle.type][other.type] *
        INTER_TYPE_FORCE_STRENGTH;
    }

    if (distance < BASIC_REPULSIVE_MAX_DISTANCE) {
      forceValue -=
        ((BASIC_REPULSIVE_MAX_DISTANCE - distance) /
          BASIC_REPULSIVE_MAX_DISTANCE) *
        BASIC_REPULSIVE_FORCE_STRENGTH;
    }

    return forceValue;
  }

  function getColorForMouseForce(forceValue) {
    const delta = Math.round((255 * (forceValue * 10)) / MOUSE_REPULSION_FORCE);
    return `rgb(255, ${255 - delta}, ${255 - delta})`;
  }

  function getColorForForce(forceValue) {
    let r = 255;
    let g = 255;
    let b = 255;
    const scaled = forceValue * 144;

    if (scaled > 0) {
      r -= Math.round(255 * scaled);
      b -= Math.round(255 * scaled);
    } else {
      g -= Math.round(255 * -scaled);
      b -= Math.round(255 * -scaled);
    }
    return `rgb(${r}, ${g}, ${b})`;
  }

  function applyForces() {
    particles.forEach((particle, i) => {
      for (let j = i + 1; j < particles.length; j++) {
        const other = particles[j];
        const dx = other.x - particle.x;
        const dy = other.y - particle.y;
        const distance = Math.hypot(dx, dy);

        if (distance < FORCE_THRESHOLD && distance > PARTICLE_SIZE * 2) {
          const forceMagnitude =
            forceMatrix[particle.type][other.type] / distance;
          const force = { x: dx * forceMagnitude, y: dy * forceMagnitude };
          particle.applyForce(force);
          other.applyForce({ x: -force.x, y: -force.y });
        }
      }

      if (mouse.x !== undefined && mouse.y !== undefined) {
        const mouseDX = particle.x - mouse.x;
        const mouseDY = particle.y - mouse.y;
        const mouseDistance = Math.hypot(mouseDX, mouseDY);

        if (mouseDistance < MOUSE_EFFECT_RADIUS && mouseDistance > 0) {
          const repulsion = MOUSE_REPULSION_FORCE / mouseDistance;
          particle.applyForce({
            x: mouseDX * repulsion,
            y: mouseDY * repulsion,
          });
        }
      }
    });
  }

  function updateSimulation() {
    particles.forEach((particle) => particle.update());
  }

  function renderParticles() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const forceValue = calculateForce(particles[i], particles[j]);
        const normalizedForce = Math.min(Math.max(forceValue, -1), 1);
        const distance = Math.hypot(
          particles[j].x - particles[i].x,
          particles[j].y - particles[i].y
        );

        if (distance < MAX_LINE_DISTANCE) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = getColorForForce(normalizedForce);
          ctx.stroke();
        }
      }
    }

    if (mouse.x !== undefined && mouse.y !== undefined) {
      particles.forEach((particle) => {
        const distance = Math.hypot(particle.x - mouse.x, particle.y - mouse.y);
        if (distance < MOUSE_EFFECT_RADIUS) {
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(particle.x, particle.y);
          ctx.strokeStyle = getColorForMouseForce(
            MOUSE_REPULSION_FORCE / distance
          );
          ctx.stroke();
        }
      });
    }

    particles.forEach((particle) => particle.draw());
  }

  function isMouseOverInteractiveElements(mouseX, mouseY) {
    const selectors = ['header', 'main', '#pageContent', 'nav', 'footer'];
    return selectors.some((selector) => {
      const element = document.querySelector(selector);
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      return (
        mouseX >= rect.left &&
        mouseX <= rect.right &&
        mouseY >= rect.top &&
        mouseY <= rect.bottom
      );
    });
  }

  function updateMouseFromEvent(event) {
    const offset = getCanvasOffset();
    mouse.x = event.clientX - offset.x;
    mouse.y = event.clientY - offset.y;
  }

  canvas.addEventListener('mousemove', (event) => {
    const offset = getCanvasOffset();
    const mouseX = event.clientX - offset.x;
    const mouseY = event.clientY - offset.y;

    if (!isMouseOverInteractiveElements(mouseX, mouseY)) {
      mouse.x = mouseX;
      mouse.y = mouseY;
    } else {
      mouse.x = undefined;
      mouse.y = undefined;
    }
  });

  ['header', 'footer', '#pageContent'].forEach((selector) => {
    const el = document.querySelector(selector);
    if (el) el.addEventListener('mousemove', updateMouseFromEvent);
  });

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
  }

  window.addEventListener('resize', resizeCanvas);

  function animate() {
    requestAnimationFrame(animate);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    applyForces();
    updateSimulation();
    renderParticles();
  }

  resizeCanvas();
  animate();
})();
