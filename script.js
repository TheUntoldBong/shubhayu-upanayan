(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. CURTAIN REVEAL
  --------------------------------------------------------- */
  const curtain = document.getElementById('curtain');
  const openBtn = document.getElementById('openBtn');
  const inviteMain = document.getElementById('inviteMain');
  const musicBtn = document.getElementById('musicBtn');

  let opened = false;

  function openInvitation() {
    if (opened) return;
    opened = true;

    document.body.classList.remove('locked');
    inviteMain.removeAttribute('inert');
    inviteMain.removeAttribute('aria-hidden');

    curtain.classList.add('is-opening');
    musicBtn.classList.add('is-ready');
    startAmbientMusic();
    triggerCelebrationBurst(window.innerWidth / 2, window.innerHeight * 0.42, 42);

    const delay = prefersReducedMotion ? 50 : 1650;
    window.setTimeout(() => {
      curtain.classList.add('is-hidden');
      triggerVisibleReveals();
    }, delay);
  }

  openBtn.addEventListener('click', openInvitation);

  /* ---------------------------------------------------------
     2. GENTLE AUSPICIOUS WEB AUDIO MUSIC (TANPURA + CHIMES)
  --------------------------------------------------------- */
  let audioCtx = null;
  let masterGain = null;
  let noteTimer = null;
  let isPlaying = false;

  // Raga Bhupali pentatonic scale frequencies (Sa Re Ga Pa Dha Sa')
  const melodyPool = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66];
  let noteIndex = 0;

  function ensureAudioContext() {
    if (audioCtx) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(audioCtx.destination);

    // Soft tanpura-style warm drone (Sa + Pa)
    [130.81, 196.0].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const droneGain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      droneGain.gain.value = idx === 0 ? 0.14 : 0.08;
      osc.connect(droneGain);
      droneGain.connect(masterGain);
      osc.start();
    });

    return true;
  }

  function playChimeNote() {
    if (!audioCtx || !isPlaying) return;
    const now = audioCtx.currentTime;
    const freq = melodyPool[noteIndex % melodyPool.length];
    noteIndex += 1;

    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.11, now + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  function startAmbientMusic() {
    if (!ensureAudioContext()) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.exponentialRampToValueAtTime(0.28, now + 1.2);

    isPlaying = true;
    musicBtn.classList.add('is-playing');
    musicBtn.setAttribute('aria-pressed', 'true');

    if (!noteTimer) {
      playChimeNote();
      noteTimer = window.setInterval(playChimeNote, 1900);
    }
  }

  function pauseAmbientMusic() {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    isPlaying = false;
    musicBtn.classList.remove('is-playing');
    musicBtn.setAttribute('aria-pressed', 'false');

    if (noteTimer) {
      window.clearInterval(noteTimer);
      noteTimer = null;
    }
  }

  musicBtn.addEventListener('click', () => {
    if (isPlaying) {
      pauseAmbientMusic();
    } else {
      startAmbientMusic();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isPlaying) {
      pauseAmbientMusic();
    }
  });

  /* ---------------------------------------------------------
     3. SCROLL REVEAL OBSERVER
  --------------------------------------------------------- */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  revealEls.forEach((el) => revealObserver.observe(el));

  function triggerVisibleReveals() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94) {
        el.classList.add('is-visible');
      }
    });
  }

  /* ---------------------------------------------------------
     4. INTERACTIVE GOLD-FOIL SCRATCH CARD
  --------------------------------------------------------- */
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchBox = document.getElementById('scratchBox');
  const scratchHint = document.getElementById('scratchHint');
  const revealDateBtn = document.getElementById('revealDateBtn');
  const sCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });

  let scratchDone = false;
  let isDrawing = false;
  let lastCanvasWidth = 0;

  function paintGoldFoil() {
    const rect = scratchBox.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(160, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    scratchCanvas.width = width * dpr;
    scratchCanvas.height = height * dpr;
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastCanvasWidth = width;

    // Metallic gold gradient foil
    const grad = sCtx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#c8973a');
    grad.addColorStop(0.28, '#f6de97');
    grad.addColorStop(0.55, '#d1a044');
    grad.addColorStop(0.8, '#fae6a8');
    grad.addColorStop(1, '#b68329');

    sCtx.globalCompositeOperation = 'source-over';
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, width, height);

    // Subtle brushed foil texture
    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    sCtx.lineWidth = 1;
    for (let y = 4; y < height; y += 6) {
      sCtx.beginPath();
      sCtx.moveTo(0, y);
      sCtx.lineTo(width, y);
      sCtx.stroke();
    }

    // Inner dashed gold border
    sCtx.strokeStyle = 'rgba(77, 9, 16, 0.35)';
    sCtx.lineWidth = 1.5;
    sCtx.strokeRect(10, 10, width - 20, height - 20);

    // Prompt text
    sCtx.fillStyle = '#4d0910';
    sCtx.textAlign = 'center';
    sCtx.font = '700 15px Cinzel, Georgia, serif';
    sCtx.fillText('✦ SCRATCH HERE ✦', width / 2, height / 2 - 6);

    sCtx.font = 'italic 16px "Cormorant Garamond", Georgia, serif';
    sCtx.fillText('to reveal the auspicious dates', width / 2, height / 2 + 18);
  }

  function finishScratch() {
    if (scratchDone) return;
    scratchDone = true;
    scratchCanvas.classList.add('is-done');
    scratchBox.classList.add('is-revealed');
    scratchHint.textContent = '✦ Blessings & presence warmly awaited ✦';
    revealDateBtn.classList.add('is-hidden');

    const boxRect = scratchBox.getBoundingClientRect();
    triggerCelebrationBurst(
      boxRect.left + boxRect.width / 2,
      boxRect.top + boxRect.height / 2,
      36
    );
  }

  function scratchAt(clientX, clientY) {
    if (scratchDone) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.beginPath();
    sCtx.arc(x, y, 22, 0, Math.PI * 2);
    sCtx.fill();
  }

  function checkScratchProgress() {
    if (scratchDone) return;
    const imgData = sCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    let transparent = 0;
    let total = 0;
    // Sample every 16th byte (4th pixel) for speed
    for (let i = 3; i < imgData.length; i += 16) {
      total += 1;
      if (imgData[i] < 40) transparent += 1;
    }
    if (total > 0 && transparent / total > 0.45) {
      finishScratch();
    }
  }

  scratchCanvas.addEventListener('pointerdown', (e) => {
    if (scratchDone) return;
    isDrawing = true;
    scratchCanvas.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  });

  scratchCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || scratchDone) return;
    scratchAt(e.clientX, e.clientY);
  });

  const endScratch = () => {
    if (!isDrawing) return;
    isDrawing = false;
    checkScratchProgress();
  };

  scratchCanvas.addEventListener('pointerup', endScratch);
  scratchCanvas.addEventListener('pointercancel', endScratch);
  revealDateBtn.addEventListener('click', finishScratch);

  paintGoldFoil();

  // Only repaint if width changed before completion (protects partial scratch on mobile scroll)
  window.addEventListener('resize', () => {
    if (scratchDone) return;
    const currentWidth = Math.round(scratchBox.getBoundingClientRect().width);
    if (Math.abs(currentWidth - lastCanvasWidth) > 4) {
      paintGoldFoil();
    }
  });

  /* ---------------------------------------------------------
     5. LIVE IST COUNTDOWN (UPANAYAN: 20 JAN 2027)
  --------------------------------------------------------- */
  const targetMs = new Date('2027-01-20T00:00:00+05:30').getTime();
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');

  function setDigit(el, value) {
    const formatted = String(value).padStart(2, '0');
    if (el.textContent === formatted) return;
    el.textContent = formatted;
    if (!prefersReducedMotion) {
      el.classList.remove('is-tick');
      void el.offsetWidth;
      el.classList.add('is-tick');
    }
  }

  function updateCountdown() {
    const diff = Math.max(0, targetMs - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    setDigit(cdDays, days);
    setDigit(cdHours, hours);
    setDigit(cdMins, mins);
    setDigit(cdSecs, secs);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  /* ---------------------------------------------------------
     6. FLOATING GOLDEN SPARKLES, PETALS & CELEBRATION BURSTS
  --------------------------------------------------------- */
  const sparkleCanvas = document.getElementById('sparkles');
  const bursts = [];

  function triggerCelebrationBurst(originX, originY, count = 32) {
    if (prefersReducedMotion || !sparkleCanvas) return;
    const palette = ['#f9e4a4', '#f3d88e', '#ff9e3d', '#ffd269', '#fbf3e4'];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 2.1 + Math.random() * 4.4;
      bursts.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 2.2 + Math.random() * 3.4,
        alpha: 1,
        decay: 0.012 + Math.random() * 0.01,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: palette[i % palette.length],
        isPetal: i % 3 === 0,
      });
    }
  }

  if (!prefersReducedMotion && sparkleCanvas) {
    const spCtx = sparkleCanvas.getContext('2d');
    const particles = [];
    const petals = [];
    const particleCount = 34;
    const petalCount = 14;

    function resizeSparkles() {
      sparkleCanvas.width = window.innerWidth;
      sparkleCanvas.height = window.innerHeight;
    }

    function initAmbient() {
      particles.length = 0;
      petals.length = 0;
      for (let i = 0; i < particleCount; i += 1) {
        particles.push({
          x: Math.random() * sparkleCanvas.width,
          y: Math.random() * sparkleCanvas.height,
          r: 0.8 + Math.random() * 1.9,
          vy: -(0.16 + Math.random() * 0.36),
          vx: (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          baseAlpha: 0.22 + Math.random() * 0.5,
        });
      }
      for (let i = 0; i < petalCount; i += 1) {
        petals.push({
          x: Math.random() * sparkleCanvas.width,
          y: Math.random() * sparkleCanvas.height,
          size: 4 + Math.random() * 4.5,
          vy: 0.32 + Math.random() * 0.45,
          swayAmp: 0.35 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.02,
          alpha: 0.22 + Math.random() * 0.3,
          color: i % 2 === 0 ? '243, 216, 142' : '242, 165, 74',
        });
      }
    }

    function drawPetal(ctx, size) {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size);
      ctx.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size);
      ctx.fill();
    }

    function animateSparkles(time) {
      const t = time * 0.001;
      spCtx.clearRect(0, 0, sparkleCanvas.width, sparkleCanvas.height);

      // Rising golden bokeh motes
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) {
          p.y = sparkleCanvas.height + 8;
          p.x = Math.random() * sparkleCanvas.width;
        }
        if (p.x < -8) p.x = sparkleCanvas.width + 8;
        if (p.x > sparkleCanvas.width + 8) p.x = -8;

        const twinkle = 0.55 + 0.45 * Math.sin(t * 2.2 + p.phase);
        spCtx.beginPath();
        spCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        spCtx.fillStyle = `rgba(243, 216, 142, ${p.baseAlpha * twinkle})`;
        spCtx.fill();
      });

      // Gently drifting marigold & gold petals
      petals.forEach((pt) => {
        pt.y += pt.vy;
        pt.x += Math.sin(t * 1.1 + pt.phase) * pt.swayAmp;
        pt.rot += pt.vRot;
        if (pt.y > sparkleCanvas.height + 14) {
          pt.y = -14;
          pt.x = Math.random() * sparkleCanvas.width;
        }

        spCtx.save();
        spCtx.translate(pt.x, pt.y);
        spCtx.rotate(pt.rot);
        spCtx.fillStyle = `rgba(${pt.color}, ${pt.alpha})`;
        drawPetal(spCtx, pt.size);
        spCtx.restore();
      });

      // Celebration bursts
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const b = bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.08;
        b.vx *= 0.985;
        b.rot += b.vRot;
        b.alpha -= b.decay;

        if (b.alpha <= 0) {
          bursts.splice(i, 1);
          continue;
        }

        spCtx.save();
        spCtx.globalAlpha = b.alpha;
        spCtx.translate(b.x, b.y);
        spCtx.rotate(b.rot);
        spCtx.fillStyle = b.color;
        if (b.isPetal) {
          drawPetal(spCtx, b.size * 1.35);
        } else {
          spCtx.beginPath();
          spCtx.arc(0, 0, b.size * 0.75, 0, Math.PI * 2);
          spCtx.fill();
        }
        spCtx.restore();
      }

      window.requestAnimationFrame(animateSparkles);
    }

    resizeSparkles();
    initAmbient();
    window.requestAnimationFrame(animateSparkles);
    window.addEventListener('resize', resizeSparkles);
  }
})();
