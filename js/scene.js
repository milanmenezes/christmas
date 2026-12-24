(function () {
  'use strict';

  var canvas = document.getElementById('winter-scene');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var width = 0;
  var height = 0;
  var dpr = 1;

  var stars = [];
  var flakes = [];
  var sparkles = [];
  var shootingStars = [];

  // Interactive wind & pointer state
  var pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    lastSparkleTime: 0
  };
  var windTarget = 0;
  var windCurrent = 0;

  var auroraRibbons = [
    { yRatio: 0.2, amp: 46, freq: 0.0018, speed: 0.00028, hue: 164, sat: 66, light: 44, alpha: 0.13, height: 190, phase: 0.3 },
    { yRatio: 0.28, amp: 58, freq: 0.0014, speed: -0.00022, hue: 190, sat: 70, light: 48, alpha: 0.1, height: 220, phase: 2.1 },
    { yRatio: 0.14, amp: 34, freq: 0.0023, speed: 0.00019, hue: 174, sat: 58, light: 52, alpha: 0.075, height: 150, phase: 4.2 }
  ];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initStars();
    initFlakes();
  }

  function initStars() {
    var count = Math.min(130, Math.max(55, Math.floor((width * height) / 11000)));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.72,
        r: rand(0.5, 1.65),
        baseAlpha: rand(0.22, 0.85),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.0008, 0.0026),
        warm: Math.random() < 0.28
      });
    }
  }

  function createFlake(randomY) {
    // 0: far, 1: mid, 2: near bokeh
    var roll = Math.random();
    var layer = roll < 0.5 ? 0 : roll < 0.86 ? 1 : 2;
    var radius = layer === 0 ? rand(0.8, 1.6) : layer === 1 ? rand(1.8, 3.3) : rand(4.2, 7.2);
    var speedY = layer === 0 ? rand(0.28, 0.55) : layer === 1 ? rand(0.6, 1.15) : rand(1.1, 1.85);
    var alpha = layer === 0 ? rand(0.22, 0.45) : layer === 1 ? rand(0.45, 0.78) : rand(0.18, 0.36);

    return {
      x: Math.random() * (width + 80) - 40,
      y: randomY ? Math.random() * height : -radius * 3,
      r: radius,
      layer: layer,
      speedY: reducedMotion ? speedY * 0.35 : speedY,
      swayAmp: rand(0.18, 0.75) * (layer + 1) * 0.45,
      swaySpeed: rand(0.0006, 0.0018),
      phase: rand(0, Math.PI * 2),
      vx: 0,
      vy: 0,
      alpha: alpha
    };
  }

  function initFlakes() {
    var targetCount = Math.min(190, Math.max(70, Math.floor((width * height) / 7800)));
    if (reducedMotion) {
      targetCount = Math.floor(targetCount * 0.45);
    }
    flakes = [];
    for (var i = 0; i < targetCount; i++) {
      flakes.push(createFlake(true));
    }
  }

  function spawnSparkle(x, y, vx, vy, size) {
    if (sparkles.length > 260) return;
    sparkles.push({
      x: x + rand(-3, 3),
      y: y + rand(-3, 3),
      vx: vx,
      vy: vy,
      r: size || rand(1.1, 2.8),
      life: 1,
      decay: rand(0.014, 0.028),
      twinkle: rand(0, Math.PI * 2),
      hue: rand(39, 48)
    });
  }

  function burst(x, y, count) {
    var total = reducedMotion ? Math.min(18, count || 48) : (count || 48);
    for (var i = 0; i < total; i++) {
      var angle = (Math.PI * 2 * i) / total + rand(-0.2, 0.2);
      var speed = rand(1.2, 5.2);
      spawnSparkle(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - rand(0.2, 1.4),
        rand(1.5, 3.6)
      );
    }
    // Gentle outward snow swirl from burst center
    for (var j = 0; j < flakes.length; j++) {
      var f = flakes[j];
      var dx = f.x - x;
      var dy = f.y - y;
      var dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 280) {
        var force = (1 - dist / 280) * 3.4;
        f.vx += (dx / dist) * force;
        f.vy += (dy / dist) * force * 0.6;
      }
    }
  }

  function maybeSpawnShootingStar() {
    if (reducedMotion || shootingStars.length > 0) return;
    if (Math.random() < 0.0022) {
      var startX = rand(width * 0.15, width * 0.85);
      var startY = rand(height * 0.04, height * 0.28);
      var dir = startX > width * 0.5 ? -1 : 1;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: dir * rand(7, 11),
        vy: rand(2.5, 4.8),
        length: rand(65, 115),
        life: 1,
        decay: rand(0.018, 0.028)
      });
    }
  }

  function drawSky() {
    var grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#030712');
    grad.addColorStop(0.48, '#071327');
    grad.addColorStop(0.84, '#0c1f3c');
    grad.addColorStop(1, '#102644');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm radial glow behind center stage
    var centerGlow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      10,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.48
    );
    centerGlow.addColorStop(0, 'hsla(42, 62%, 58%, 0.055)');
    centerGlow.addColorStop(0.55, 'hsla(210, 58%, 35%, 0.03)');
    centerGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, width, height);
  }

  function drawAurora(time) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (var i = 0; i < auroraRibbons.length; i++) {
      var r = auroraRibbons[i];
      var baseY = height * r.yRatio;
      var t = reducedMotion ? 0 : time * r.speed;
      var halfBand = r.height * 0.7;

      ctx.beginPath();
      var step = Math.max(24, Math.floor(width / 32));
      var topPoints = [];
      for (var x = -step; x <= width + step; x += step) {
        var wave =
          Math.sin(x * r.freq + t + r.phase) * r.amp +
          Math.cos(x * r.freq * 0.55 - t * 0.7 + r.phase) * (r.amp * 0.45);
        var centerY = baseY + wave;
        topPoints.push({ x: x, y: centerY - halfBand });
        if (x === -step) {
          ctx.moveTo(x, centerY + halfBand);
        } else {
          ctx.lineTo(x, centerY + halfBand);
        }
      }
      for (var j = topPoints.length - 1; j >= 0; j--) {
        ctx.lineTo(topPoints[j].x, topPoints[j].y);
      }
      ctx.closePath();

      var grad = ctx.createLinearGradient(0, baseY - halfBand - r.amp, 0, baseY + halfBand + r.amp);
      grad.addColorStop(0, 'hsla(' + r.hue + ', ' + r.sat + '%, ' + r.light + '%, 0)');
      grad.addColorStop(0.28, 'hsla(' + r.hue + ', ' + r.sat + '%, ' + r.light + '%, ' + (r.alpha * 0.55) + ')');
      grad.addColorStop(0.52, 'hsla(' + r.hue + ', ' + r.sat + '%, ' + (r.light + 6) + '%, ' + r.alpha + ')');
      grad.addColorStop(0.76, 'hsla(' + r.hue + ', ' + r.sat + '%, ' + r.light + '%, ' + (r.alpha * 0.4) + ')');
      grad.addColorStop(1, 'hsla(' + r.hue + ', ' + r.sat + '%, ' + r.light + '%, 0)');

      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawStars(time) {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var twinkle = reducedMotion ? 0.85 : 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
      var alpha = s.baseAlpha * twinkle;
      ctx.fillStyle = s.warm
        ? 'hsla(43, 82%, 84%, ' + alpha + ')'
        : 'hsla(210, 60%, 95%, ' + alpha + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function updateAndDrawShootingStars() {
    maybeSpawnShootingStar();
    for (var i = shootingStars.length - 1; i >= 0; i--) {
      var st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life -= st.decay;

      if (st.life <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }

      var mag = Math.hypot(st.vx, st.vy) || 1;
      var tailX = st.x - (st.vx / mag) * st.length;
      var tailY = st.y - (st.vy / mag) * st.length;

      var grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      grad.addColorStop(0, 'hsla(44, 88%, 88%, ' + (st.life * 0.85) + ')');
      grad.addColorStop(1, 'hsla(44, 88%, 88%, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }
  }

  function updateAndDrawFlakes(time) {
    // Smoothly blend global interactive wind
    windCurrent += (windTarget - windCurrent) * 0.04;
    windTarget *= 0.985;

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var depthFactor = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.85 : 1.3;

      // Local pointer wind impulse
      if (pointer.active && !reducedMotion) {
        var dx = f.x - pointer.x;
        var dy = f.y - pointer.y;
        var distSq = dx * dx + dy * dy;
        var radius = 140;
        if (distSq < radius * radius && distSq > 1) {
          var dist = Math.sqrt(distSq);
          var influence = (1 - dist / radius) * 0.18 * depthFactor;
          f.vx += pointer.vx * influence + (dx / dist) * influence * 0.55;
          f.vy += pointer.vy * influence * 0.45;
        }
      }

      f.vx *= 0.94;
      f.vy *= 0.94;

      var sway = reducedMotion ? 0 : Math.sin(time * f.swaySpeed + f.phase) * f.swayAmp;
      f.x += sway + windCurrent * depthFactor + f.vx;
      f.y += f.speedY + f.vy;

      // Wrap around screen edges cleanly
      if (f.y > height + f.r * 3) {
        f.y = -f.r * 3;
        f.x = Math.random() * width;
        f.vx = 0;
        f.vy = 0;
      }
      if (f.x > width + 30) f.x = -25;
      if (f.x < -30) f.x = width + 25;

      if (f.layer === 2) {
        // Soft bokeh foreground flake
        var bokeh = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        bokeh.addColorStop(0, 'hsla(210, 45%, 97%, ' + f.alpha + ')');
        bokeh.addColorStop(0.55, 'hsla(210, 45%, 95%, ' + (f.alpha * 0.45) + ')');
        bokeh.addColorStop(1, 'hsla(210, 45%, 95%, 0)');
        ctx.fillStyle = bokeh;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'hsla(210, 40%, 96%, ' + f.alpha + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function updateAndDrawSparkles(time) {
    if (sparkles.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (var i = sparkles.length - 1; i >= 0; i--) {
      var p = sparkles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + 0.035; // gentle gravity
      p.life -= p.decay;

      if (p.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }

      var shimmer = 0.65 + 0.35 * Math.sin(time * 0.015 + p.twinkle);
      var alpha = p.life * shimmer;
      var radius = p.r * (0.5 + p.life * 0.6);

      var glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 2.6);
      glow.addColorStop(0, 'hsla(' + p.hue + ', 90%, 88%, ' + alpha + ')');
      glow.addColorStop(0.45, 'hsla(' + p.hue + ', 80%, 72%, ' + (alpha * 0.45) + ')');
      glow.addColorStop(1, 'hsla(' + p.hue + ', 80%, 65%, 0)');

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function handlePointerMove(x, y) {
    var now = performance.now();
    if (pointer.active) {
      var dx = x - pointer.x;
      var dy = y - pointer.y;
      pointer.vx = Math.max(-24, Math.min(24, dx));
      pointer.vy = Math.max(-24, Math.min(24, dy));
      windTarget = Math.max(-2.6, Math.min(2.6, windTarget + dx * 0.012));

      var speed = Math.hypot(dx, dy);
      if (!reducedMotion && speed > 2 && now - pointer.lastSparkleTime > 22) {
        pointer.lastSparkleTime = now;
        spawnSparkle(
          x,
          y,
          dx * 0.08 + rand(-0.35, 0.35),
          dy * 0.06 + rand(-0.4, 0.25),
          rand(1.1, 2.3)
        );
      }
    }
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;
  }

  function resetPointer() {
    pointer.active = false;
    pointer.vx = 0;
    pointer.vy = 0;
  }

  window.addEventListener('pointerdown', function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.vx = 0;
    pointer.vy = 0;
    pointer.active = true;
  }, { passive: true });

  window.addEventListener('pointermove', function (e) {
    handlePointerMove(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pointerup', resetPointer, { passive: true });
  window.addEventListener('pointercancel', resetPointer, { passive: true });
  window.addEventListener('pointerleave', resetPointer, { passive: true });

  window.addEventListener('resize', resize);

  function frame(time) {
    drawSky();
    drawAurora(time);
    drawStars(time);
    updateAndDrawShootingStars();
    updateAndDrawFlakes(time);
    updateAndDrawSparkles(time);
    window.requestAnimationFrame(frame);
  }

  resize();
  window.requestAnimationFrame(frame);

  window.WinterScene = {
    burst: burst
  };
})();
