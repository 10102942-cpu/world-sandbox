/* WORLD SANDBOX · Lightweight atmospheric and aerodynamic field
   Air is a world-wide medium: density, wind, turbulence, drag and aircraft lift. */
(() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const TAU = Math.PI * 2;

  class AtmosphereSimulation {
    constructor() {
      this.density = 1.225; // kg/m³, sea-level reference
      this.windSpeed = 2; // m/s
      this.windDirection = 1;
      this.time = 0;
      this.showFlow = false;
      this.forceScale = 0.1; // Compensates for the prototype's game-scale masses.
    }

    setWind(speed, direction = this.windDirection) {
      this.windSpeed = clamp(Number(speed) || 0, 0, 30);
      this.windDirection = direction < 0 ? -1 : 1;
    }

    windAt(x, y = 0) {
      const heightShear = clamp(0.92 + Math.max(0, y) * 0.012, 0.82, 1.3);
      const gust = Math.sin(this.time * 0.47 + x * 0.075) * 0.16 +
        Math.sin(this.time * 0.21 - x * 0.031) * 0.09;
      return {
        x: (this.windSpeed + gust) * this.windDirection * heightShear,
        y: Math.sin(this.time * 0.35 + x * 0.06) * 0.12
      };
    }

    step(entries, dt) {
      this.time += dt;
      for (const entry of entries || []) {
        if (!entry || entry.removed || entry.softBody || !entry.body ||
            !entry.body.isDynamic || !entry.body.isDynamic()) continue;
        const body = entry.body;
        const position = body.getPosition();
        const velocity = body.getLinearVelocity();
        const air = this.windAt(position.x, position.y);
        const rx = air.x - velocity.x;
        const ry = air.y - velocity.y;
        const relativeSpeed = Math.hypot(rx, ry);
        if (relativeSpeed < 0.05) continue;

        const area = entry.kind === "plane"
          ? 1.65
          : clamp((entry.width || 0.8) * (entry.height || 0.8) * 0.24, 0.18, 5.5);
        const dragCoefficient = entry.kind === "plane" ? 0.045 :
          entry.kind === "npc" ? 0.92 : 1.05;
        const dynamicPressure = 0.5 * this.density * relativeSpeed * relativeSpeed;
        const drag = dynamicPressure * area * dragCoefficient * this.forceScale;
        body.applyForceToCenter({
          x: rx / relativeSpeed * drag,
          y: ry / relativeSpeed * drag
        }, true);

        if (entry.kind === "plane") {
          const flightSpeed = Math.hypot(velocity.x, velocity.y);
          if (flightSpeed > 1.4) {
            const flightAngle = Math.atan2(velocity.y, velocity.x);
            const bodyAngle = body.getAngle();
            let aoa = bodyAngle - flightAngle;
            while (aoa > Math.PI) aoa -= TAU;
            while (aoa < -Math.PI) aoa += TAU;
            const liftCoefficient = clamp(0.18 + aoa * 3.4, -0.75, 1.25);
            const lift = dynamicPressure * 1.65 * liftCoefficient * this.forceScale;
            body.applyForceToCenter({
              x: -Math.sin(flightAngle) * lift,
              y: Math.cos(flightAngle) * lift
            }, true);
          }
        }
      }
    }

    draw(ctx, width, height, view, worldToScreen, scale) {
      if (!this.showFlow) return;
      ctx.save();
      ctx.strokeStyle = "rgba(233,248,251,0.30)";
      ctx.fillStyle = "rgba(233,248,251,0.42)";
      ctx.lineWidth = 1;
      const count = Math.max(7, Math.min(17, Math.floor(width / 95)));
      for (let i = 0; i < count; i++) {
        const baseY = height * (0.16 + (i / Math.max(1, count - 1)) * 0.65);
        const phase = (this.time * (2.2 + i % 3 * 0.35) + i * 1.7) % 1;
        const direction = this.windDirection < 0 ? -1 : 1;
        const startX = direction > 0
          ? phase * (width + 90) - 45
          : width + 45 - phase * (width + 90);
        const endX = startX + direction * 38;
        ctx.beginPath();
        ctx.moveTo(startX, baseY);
        ctx.quadraticCurveTo(startX + direction * 18, baseY - 2, endX, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(endX, baseY);
        ctx.lineTo(endX - direction * 7, baseY - 3);
        ctx.lineTo(endX - direction * 7, baseY + 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.AtmosphereSimulation = AtmosphereSimulation;
})();