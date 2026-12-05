// 01. Renderizado del banco de pruebas
function drawBoard(ctx, m) {
    let c = m.c;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#9b6638';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#4a2815';
    ctx.lineCap = 'round';
    for (let w of c.walls) {
        ctx.lineWidth = 2 * (w.r ?? 1);
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
    }
    // 02. Primitiva circular
    function circle(x, y, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    // 03. Clavijas, cavidades y bolas
    for (let p of c.pins)
        circle(p.x, p.y, p.r, '#c9c9c9');
    for (let p of c.pockets) {
        circle(p.x, p.y, p.r, '#352116');
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.font = '12px sans-serif';
        ctx.fillText(p.points, p.x, p.y + 4);
    }
    for (let b of m.balls)
        if (!b.dead)
            circle(b.x, b.y, b.r, b.ready ? '#fff2bb' : '#eeeeee');
}
