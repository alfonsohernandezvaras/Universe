// 01. Preparación de prueba física
const assert = require('node:assert/strict'), B = require('./engine.js');
let m = new B({ width: 100, height: 100, spawn: { x: 50, y: 80 }, radius: 2, ballCount: 1, gy: 0, drag: 0, maxSpeed: 100, pockets: [{ x: 50, y: 40, r: 5, points: 10 }] });
// 02. Lanzamiento y captura
assert.equal(m.remaining, 0);
assert(m.launch(1));
for (let i = 0; i < 120; i++)
    m.step();
assert.equal(m.score, 10);
assert(m.balls[0].dead);
// 03. Reinicio y rebote
m.reset();
assert.equal(m.score, 0);
let b = { x: 10, y: 0, r: 3, vx: -10, vy: 0 };
m.collide(b, 5, 0, 3, .5);
assert.equal(b.vx, 5);
console.log('OK: lanzamiento, captura, puntuacion, reinicio y rebote');
