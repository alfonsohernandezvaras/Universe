32
; BABY PAC-MAN MINI · PROGRAMA OFICIAL PROTEGIDO
; INTERFAZ ASM / DECODER / TECLADO
; 18 estado: 0 espera, 1 jugando, 2 victoria, 3 derrota
; 19 posicion Pac-Man (x + y*8) | 20 direccion
; 21 posicion fantasma | 22 indice de patrulla
; 23 mascara de puntos | 24 score | 25 teclado
; 26 reloj | 27 puntos restantes | 28 reserva | 29 firma
; teclado: bit0 arriba, bit1 derecha, bit2 abajo, bit3 izquierda, bit4 enter
; El runtime escribe 18..29 y el decoder solo representa memoria.
0000 JMP 31
0001 JMP 31
0018 NUM 0
0019 NUM 9
0020 NUM 0
0021 NUM 46
0022 NUM 0
0023 NUM 16777215
0024 NUM 0
0025 NUM 0
0026 NUM 0
0027 NUM 24
0028 NUM 0
0029 NUM 1346457165
0030 NUM 0
0031 NUM 0
