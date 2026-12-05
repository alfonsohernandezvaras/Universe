(function (g) {
    'use strict';
    class Bagatelle {
        // 01. Configuración y paso fijo de 240 Hz
        constructor(c) {
            this.c = c;
            this.dt = 1 / 240;
            this.reset();
        }
        // 02. Reinicio
        reset() {
            this.balls = [];
            this.score = 0;
            this.events = [];
            this.remaining = this.c.ballCount ?? 5;
            this.acc = 0;
            this.load();
        }
        // 03. Preparación de bola
        load() {
            if (this.remaining <= 0 || this.balls.some(b => b.ready))
                return false;
            let p = this.c.spawn;
            if (this.balls.some(b => !b.dead && Math.hypot(b.x - p.x, b.y - p.y) < 2 * (this.c.radius ?? 8)))
                return false;
            this.balls.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: this.c.radius ?? 8, ready: true, dead: false });
            this.remaining--;
            return true;
        }
        // 04. Impulso inicial
        launch(power, angle = this.c.angle ?? -Math.PI / 2) {
            let b = this.balls.find(b => b.ready);
            if (!b)
                return false;
            let v = Math.max(0, Math.min(1, power)) * (this.c.maxSpeed ?? 950);
            b.ready = false;
            b.vx = v * Math.cos(angle);
            b.vy = v * Math.sin(angle);
            return true;
        }
        // 05. Acumulador temporal
        advance(t) {
            this.acc += Math.min(.1, Math.max(0, t));
            while (this.acc >= this.dt) {
                this.step();
                this.acc -= this.dt;
            }
        }
        // 06. Colisión circular y restitución
        collide(b, x, y, r, e) {
            let dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy), rr = b.r + r;
            if (d >= rr)
                return;
            let nx = d > 1e-8 ? dx / d : 1, ny = d > 1e-8 ? dy / d : 0;
            b.x += nx * (rr - d);
            b.y += ny * (rr - d);
            let v = b.vx * nx + b.vy * ny;
            if (v < 0) {
                b.vx -= (1 + e) * v * nx;
                b.vy -= (1 + e) * v * ny;
            }
        }
        // 07. Integración, paredes, clavijas y captura
        step() {
            let c = this.c, h = this.dt, e = c.restitution ?? .65, drag = Math.exp(-(c.drag ?? .45) * h);
            for (let b of this.balls) {
                if (b.dead || b.ready)
                    continue;
                b.vx = (b.vx + (c.gx ?? 0) * h) * drag;
                b.vy = (b.vy + (c.gy ?? 300) * h) * drag;
                b.x += b.vx * h;
                b.y += b.vy * h;
                for (let p of c.pins ?? [])
                    this.collide(b, p.x, p.y, p.r ?? 4, e);
                for (let w of c.walls ?? []) {
                    let dx = w.x2 - w.x1, dy = w.y2 - w.y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((b.x - w.x1) * dx + (b.y - w.y1) * dy) / l)) : 0;
                    this.collide(b, w.x1 + t * dx, w.y1 + t * dy, w.r ?? 1, e);
                }
                for (let p of c.pockets ?? []) {
                    if (Math.hypot(b.x - p.x, b.y - p.y) <= p.r) {
                        b.dead = true;
                        this.score += p.points ?? 0;
                        this.events.push({ type: 'pocket', points: p.points ?? 0 });
                        break;
                    }
                }
                if (b.x < -b.r || b.x > c.width + b.r || b.y < -b.r || b.y > c.height + b.r) {
                    b.dead = true;
                    this.events.push({ type: 'exit' });
                }
            }
            // 08. Colisiones entre bolas y recarga
            let a = this.balls.filter(b => !b.dead && !b.ready);
            for (let i = 0; i < a.length; i++)
                for (let j = i + 1; j < a.length; j++) {
                    let p = a[i], q = a[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), rr = p.r + q.r;
                    if (d >= rr)
                        continue;
                    let nx = d > 1e-8 ? dx / d : 1, ny = d > 1e-8 ? dy / d : 0, k = (rr - d) / 2;
                    p.x -= nx * k;
                    p.y -= ny * k;
                    q.x += nx * k;
                    q.y += ny * k;
                    let v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
                    if (v < 0) {
                        let imp = -(1 + e) * v / 2;
                        p.vx -= imp * nx;
                        p.vy -= imp * ny;
                        q.vx += imp * nx;
                        q.vy += imp * ny;
                    }
                }
            this.load();
        }
    }
    g.Bagatelle = Bagatelle;
    if (typeof module !== 'undefined')
        module.exports = Bagatelle;
})(globalThis);
