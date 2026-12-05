// 01. Geometría sintética del banco
const c = { width: 400, height: 650, radius: 8, ballCount: 5, spawn: { x: 372, y: 605 }, gy: 300, maxSpeed: 1000, drag: .3, restitution: .65, pins: [], pockets: [], walls: [{ x1: 12, y1: 640, x2: 12, y2: 65, r: 5 }, { x1: 12, y1: 65, x2: 80, y2: 12, r: 5 }, { x1: 80, y1: 12, x2: 320, y2: 12, r: 5 }, { x1: 320, y1: 12, x2: 388, y2: 65, r: 5 }, { x1: 388, y1: 65, x2: 388, y2: 640, r: 5 }, { x1: 350, y1: 640, x2: 350, y2: 110, r: 3 }, { x1: 350, y1: 640, x2: 388, y2: 640, r: 5 }] };
// 02. Generación de clavijas y cavidades
for (let j = 0; j < 7; j++)
    for (let i = 0; i < 6; i++)
        c.pins.push({ x: 45 + i * 49 + (j % 2) * 20, y: 155 + j * 54, r: 5 });
for (let i = 0; i < 6; i++)
    c.pockets.push({ x: 40 + i * 53, y: 600, r: 19, points: (i + 1) * 10 });
// 03. Instancia y controles
let m = new Bagatelle(c), ctx = document.getElementById('board').getContext('2d'), last = performance.now();
document.getElementById('fire').onclick = () => m.launch(+power.value / 100, +angle.value * Math.PI / 180);
document.getElementById('reset').onclick = () => m.reset();
// 04. Ciclo de simulación
function frame(t) {
    m.advance((t - last) / 1000);
    last = t;
    drawBoard(ctx, m);
    statusEl.textContent = `Puntos: ${m.score} | Reserva: ${m.remaining} | Bolas activas: ${m.balls.filter(b => !b.dead).length}`;
    requestAnimationFrame(frame);
}
const statusEl = document.getElementById('status');
requestAnimationFrame(frame);
