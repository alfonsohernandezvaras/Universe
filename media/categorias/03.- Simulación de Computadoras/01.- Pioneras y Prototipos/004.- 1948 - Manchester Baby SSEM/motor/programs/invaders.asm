32
; BABY INVADERS · PROGRAMA OFICIAL PROTEGIDO
; INTERFAZ ASM / DECODER / TECLADO
; 18 estado: 0 espera, 1 jugando, 2 victoria, 3 derrota
; 19 nave X | 20 disparo activo | 21 disparo X | 22 disparo Y
; 23 bloque invasores X | 24 bloque invasores Y | 25 direccion
; 26 mascara 12 invasores | 27 reloj | 28 score | 29 teclado
; teclado: bit0 izquierda, bit1 derecha, bit2 espacio, bit3 enter
; La rutina JS de entrada escribe 18..29 y el decoder solo representa memoria.
; Este lazo Baby mantiene ejecución real y deja visible la actividad del CI.
0000 JMP 31
0001 JMP 31
0018 NUM 0
0019 NUM 14
0020 NUM 0
0021 NUM 0
0022 NUM 27
0023 NUM 3
0024 NUM 3
0025 NUM 1
0026 NUM 4095
0027 NUM 0
0028 NUM 0
0029 NUM 0
0030 NUM 0
0031 NUM 0
