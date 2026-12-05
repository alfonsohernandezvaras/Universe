'use strict';
// UNIVERSE - BAGATELLE EDITOR | FIX08
// Editor compartido: cada mesa conserva su propio machine.json.
// Cambiar aquí la tecla de apertura y cierre.
const EDITOR_KEY = 'F8';
class BagatelleEditor {
    // ============================================================
    // 01. INICIALIZACIÓN, VENTANA Y EVENTOS
    // ============================================================
    constructor(c, ctx, reset, saveUrl) {
        this.saveUrl = new URL(saveUrl, document.baseURI);
        this.c = c;
        this.ctx = ctx;
        this.reset = reset;
        this.open = false;
        this.selected = null;
        this.drag = null;
        const d = document.createElement('dialog');
        d.id = 'bag-editor';
        d.style.cssText = 'position:fixed;inset:12px 12px auto auto;margin:0;width:310px;max-height:94vh;overflow:auto;z-index:99;font:14px Arial;background:#20160e;color:#ffe0a0;border:2px solid #b88b43';
        d.innerHTML = '<h3>' + EDITOR_KEY + ' · Calibración</h3><select id="be-list" style="width:100%"></select><div id="be-fields"></div><p><button data-act="add">Agregar</button> <button data-act="del">Eliminar</button></p><p><button data-act="test">Probar / cerrar</button> <button data-act="save">Guardar</button></p><p><button data-act="default">RESET DEFAULT</button></p><p id="be-status"></p>';
        document.body.append(d);
        this.d = d;
        this.list = d.querySelector('select');
        this.fields = d.querySelector('#be-fields');
        this.status = d.querySelector('#be-status');
        this.list.onchange = () => {
            this.selected = this.items()[+this.list.value];
            this.form();
        };
        d.onclick = e => {
            let a = e.target.dataset.act;
            if (a === 'save')
                this.save();
            if (a === 'default')
                this.restoreDefault();
            if (a === 'test')
                this.toggle();
            if (a === 'add' || a === 'del')
                this.modify(a);
        };
        window.addEventListener('keydown', e => {
            if (e.key === EDITOR_KEY) {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (!e.repeat)
                    this.toggle();
            }
        }, true);
        const cv = ctx.canvas;
        cv.addEventListener('pointerdown', e => {
            if (!this.open)
                return;
            let q = this.point(e), items = this.items().filter(i => i.x);
            let nearest = items.sort((a, b) => Math.hypot(a.o[a.x] - q.x, a.o[a.y] - q.y) - Math.hypot(b.o[b.x] - q.x, b.o[b.y] - q.y))[0];
            if (!nearest || Math.hypot(nearest.o[nearest.x] - q.x, nearest.o[nearest.y] - q.y) > 35)
                return;
            this.selected = nearest;
            this.drag = nearest;
            cv.setPointerCapture(e.pointerId);
            this.refresh(nearest.label);
        });
        cv.addEventListener('pointermove', e => {
            if (!this.drag)
                return;
            let q = this.point(e);
            this.drag.o[this.drag.x] = Math.round(q.x);
            this.drag.o[this.drag.y] = Math.round(q.y);
            this.form();
        });
        cv.addEventListener('pointerup', () => this.drag = null);
        cv.addEventListener('pointercancel', () => this.drag = null);
    }
    // ============================================================
    // 02. INVENTARIO DE OBJETOS EDITABLES
    // ============================================================
    items() {
        let c = this.c, a = [{ label: 'Física / bola', o: c, keys: ['radius', 'gy', 'gx', 'drag', 'restitution', 'maxSpeed', 'ballCount'] }, { label: 'Salida inicial', o: c.spawn, x: 'x', y: 'y' }, { label: 'Resorte', o: c.spring, x: 'x', y: 'y' }, { label: 'Velocidad / ángulo', o: c.launch }];
        for (let k of ['route', 'pins', 'pockets', 'walls'])
            c[k].forEach((o, i) => {
                a.push({ label: k + ' ' + (i + 1), o, x: k === 'walls' ? 'x1' : 'x', y: k === 'walls' ? 'y1' : 'y', k, i });
                if (k === 'walls')
                    a.push({ label: k + ' ' + (i + 1) + ' extremo B', o, x: 'x2', y: 'y2', k, i });
            });
        return a;
    }
    // ============================================================
    // 03. CONVERSIÓN DE COORDENADAS DEL MOUSE
    // ============================================================
    point(e) {
        let r = this.ctx.canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) * this.c.width / r.width, y: (e.clientY - r.top) * this.c.height / r.height };
    }
    // ============================================================
    // 04. ACTUALIZACIÓN DEL SELECTOR
    // ============================================================
    refresh(label) {
        let a = this.items();
        this.list.replaceChildren(...a.map((i, n) => new Option(i.label, n)));
        let n = Math.max(0, a.findIndex(i => i.label === label));
        this.list.value = n;
        this.selected = a[n];
        this.form();
    }
    // ============================================================
    // 05. CAMPOS NUMÉRICOS DEL OBJETO
    // ============================================================
    form() {
        this.fields.replaceChildren();
        let i = this.selected;
        if (!i)
            return;
        for (let k of i.keys || Object.keys(i.o)) {
            if (typeof i.o[k] !== 'number' && k !== 'gx')
                continue;
            let l = document.createElement('label'), n = document.createElement('input');
            l.style.cssText = 'display:flex;justify-content:space-between;margin:5px 0';
            l.textContent = k;
            n.type = 'number';
            n.step = 'any';
            n.value = i.o[k] ?? 0;
            n.style.cssText = 'position:static;width:100px';
            n.onchange = () => {
                if (Number.isFinite(n.valueAsNumber))
                    i.o[k] = n.valueAsNumber;
            };
            l.append(n);
            this.fields.append(l);
        }
    }
    // ============================================================
    // 06. APERTURA Y CIERRE DEL EDITOR
    // ============================================================
    toggle() {
        this.open = !this.open;
        this.ctx.canvas.style.pointerEvents = this.open ? 'auto' : 'none';
        if (this.open) {
            this.reset();
            this.d.show();
            this.status.textContent = 'Mesa: ' + decodeURIComponent(this.saveUrl.pathname.split('/').slice(-2, -1)[0]);
            this.refresh();
        }
        else {
            this.d.close();
            this.reset();
        }
    }
    // ============================================================
    // 07. DUPLICACIÓN Y ELIMINACIÓN DE OBJETOS
    // ============================================================
    modify(a) {
        let i = this.selected;
        if (!i?.k) {
            this.status.textContent = 'Seleccione un punto, clavija, arco o pared';
            return;
        }
        let arr = this.c[i.k];
        if (a === 'del') {
            if (i.k === 'route' && arr.length <= 2)
                return;
            arr.splice(i.i, 1);
        }
        else {
            let o = { ...i.o };
            for (let k of ['x', 'x1', 'x2'])
                if (k in o)
                    o[k] += 15;
            arr.splice(i.i + 1, 0, o);
        }
        this.refresh();
    }
    // ============================================================
    // 08. DIBUJO DE GEOMETRÍA DE CALIBRACIÓN
    // ============================================================
    draw() {
        if (!this.open)
            return;
        let x = this.ctx;
        x.save();
        x.lineWidth = 2;
        x.strokeStyle = '#00ffad';
        for (let w of this.c.walls) {
            x.beginPath();
            x.moveTo(w.x1, w.y1);
            x.lineTo(w.x2, w.y2);
            x.stroke();
        }
        x.strokeStyle = '#63baff';
        x.beginPath();
        this.c.route.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y));
        x.stroke();
        for (let i of this.items()) {
            if (!i.x)
                continue;
            x.strokeStyle = i.label === this.selected?.label ? '#ffdf00' : '#00ffad';
            x.beginPath();
            x.arc(i.o[i.x], i.o[i.y], Math.max(4, i.o.r || 6), 0, Math.PI * 2);
            x.stroke();
        }
        x.restore();
    }
    // ============================================================
    // 09. GUARDADO DE MACHINE.JSON EN EL SERVIDOR
    // ============================================================
    async save() {
        if (this.restoring || this.saving) return;
        this.saving = true;
        try {
            let r = await fetch(this.saveUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bagatelle-Editor': '1' }, body: JSON.stringify(this.c) });
            let j = await r.json();
            if (!r.ok || !j.ok)
                throw Error(j.error || 'Error');
            this.status.textContent = 'Guardado en machine.json';
        }
        catch (e) {
            this.status.textContent = e.message;
        }
        finally {
            this.saving = false;
        }
    }
    // ============================================================
    // 10. RESTAURACIÓN DE FÁBRICA DE LA MESA ACTIVA
    // ============================================================
    async restoreDefault() {
        if (this.restoring || this.saving) return;
        if (!confirm('¿Cargar los valores originales de esta mesa? Los cambios no guardados se perderán.')) return;
        this.restoring = true;
        try {
            // La URL se deriva del save.php de esta mesa, nunca del MOTOR.
            const url = new URL('machine.default.json', this.saveUrl);
            const response = await fetch(url, { cache: 'no-store' });
            if (!response.ok) throw Error('No se encuentra machine.default.json de esta mesa');
            const defaults = await response.json();
            if (!defaults || typeof defaults !== 'object' ||
                defaults.width !== this.c.width || defaults.height !== this.c.height ||
                !defaults.spawn || !defaults.spring || !defaults.launch ||
                !['route', 'pins', 'pockets', 'walls'].every(k => Array.isArray(defaults[k])) ||
                defaults.route.length < 2) throw Error('Configuración original incompatible');
            // Conservar identidad de la configuración y de las listas referenciadas por el juego.
            this.drag = null;
            for (const key of Object.keys(this.c)) {
                if (!Object.hasOwn(defaults, key)) delete this.c[key];
            }
            for (const [key, value] of Object.entries(defaults)) {
                if (Array.isArray(this.c[key]) && Array.isArray(value)) {
                    this.c[key].splice(0, this.c[key].length, ...value);
                } else {
                    this.c[key] = value;
                }
            }
            this.reset();
            this.refresh();
            this.status.textContent = 'Valores originales cargados. Pulse Guardar para hacerlos permanentes.';
        } catch (error) {
            this.status.textContent = error.message;
        } finally {
            this.restoring = false;
        }
    }
}
