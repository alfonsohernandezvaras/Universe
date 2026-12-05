<!DOCTYPE html>
<html lang="es">
 <meta charset="utf-8"/>
 <meta content="width=device-width,initial-scale=1" name="viewport"/>
 <title>
  Bagatelle - Banco V01
 </title>
 <link href="banco.css" rel="stylesheet"/>
 <h2>
  BAGATELLE ENGINE V01 — BANCO
 </h2>
 <div>
  <span id="status">
  </span>
 </div>
 <canvas height="650" id="board" width="400">
 </canvas>
 <div>
  <label>
   Potencia
   <input id="power" max="100" min="5" type="range" value="85"/>
  </label>
  <label>
   Ángulo
   <input id="angle" max="-70" min="-110" type="range" value="-90"/>
  </label>
  <button id="fire">
   Lanzar
  </button>
  <button id="reset">
   Reiniciar
  </button>
 </div>
 <script src="engine.js">
 </script>
 <script src="renderer.js">
 </script>
 <script src="banco.js">
 </script>
</html>
