---
marca: Global Citizen
rubro: Bienes raíces e inversión, de inspiración suiza
lema: "IDEAS GLOBALES · DESARROLLOS LOCALES"
fuente: "Caso Global Citizen del portfolio de ZMA BLK Design (archivos finales: logo.svg, mark.svg, manual del caso y CSS del sitio)"
tokens: marca.tokens.json (W3C Design Tokens 2025.10)
archivos: { logotipo: logo.svg, isotipo: mark.svg, aplicaciones: img/ }
colores:
  institucional: { ocean-green: "#5DB88A", minty-fresh: "#74C096", teal-breeze: "#92CDB6", whispering-white: "#DFEFE5", pure-snow: "#FAFAFA" }
  extendida: { tranquil-teal: "#1D4B3C", verdant-glow: "#5EA85A", deep-onyx: "#1C1C1C", serene-sand: "#E2D4BF" }
  isotipo: "#5DB98A"   # relleno real de logo.svg y mark.svg
modos:
  blueprint: { fondo: "#030705", texto: "#ECEBE6", texto-suave: "#A7B1AB", tinta: "#5DB98A", modulo: "#DFEFE5", tarjeta: "#020504" }   # predeterminado
  claro:     { fondo: "#FAFAFA", texto: "#1C1C1C", texto-suave: "#4F5953", tinta: "#2C8A5B", modulo: "#BCDCCB", tarjeta: "#F1F7F3" }
tipografia: { uso: "Nunito Sans Bold / Regular / Light", logotipo: "Candle (solo desde logo.svg)", lema: "Jost 300 + 700" }
motion:
  curva: "cubic-bezier(.3, .7, .2, 1)"      # --gc-ease
  ensamble: "gc-radial, 1.300 a 1.800 ms"
  escalones-ms: { isotipo: 400, modulos: 90, letras: 60 }
  giro-modo: "180°, 900 ms, cubic-bezier(.22, 1, .36, 1)"
---

# Global Citizen: reglas de diseño

## Idea
Armonía y constancia: un módulo de medio anillo que se repite, se refleja y se acopla. Estilo suizo y constructivismo gráfico: estructura, claridad, legibilidad y función, sin ornamentación. Mensajes simples, jerarquía armónica y uso intencional del espacio negativo.

## Marca
- El logotipo y el isotipo se usan siempre desde logo.svg y mark.svg. No se redibujan ni se recomponen con otra fuente.
- Versiones: isotipo solo, vertical, y horizontal con el lema.
- El isotipo es casi simétrico, con un cambio de peso y forma y un ajuste óptico en el quiebre.

## Color
- El verde de marca va en el isotipo y en los trazos (tinta). El resto de la paleta, en fondos y módulos.
- El modo predeterminado es blueprint (oscuro). El claro usa Pure Snow de fondo y Deep Onyx de texto.
- En claro, el verde de texto es #2C8A5B y da 4,1 de contraste: sirve para títulos y textos grandes, no para texto chico.
- La paleta del manual lista Ocean Green #5DB88A; los archivos del isotipo usan #5DB98A.

## Tipografía
- Nunito Sans para todo el texto: Bold, Regular y Light.
- Candle solo como base del logotipo.

## Recursos gráficos
- Módulos: recortes del propio isotipo (anillo medio y anillo exterior, mitad izquierda o derecha), girados en pasos de 90°, en verde suave con opacidad baja. El primero de cada fila es el isotipo completo en verde.
- Retícula visible en las tarjetas: paso de 22 px, líneas verdes con opacidad baja, radio 6 px.

## Movimiento
- Todo llega girando y encaja: keyframe gc-radial (de opacidad 0, giro parcial y escala 0,9 a su lugar), curva cubic-bezier(.3, .7, .2, 1).
- El isotipo se arma con sus cuatro piezas, una cada 400 ms. Las guías se dibujan; las letras entran con un fundido corto.
- El cambio de modo gira el medio anillo 180°.
- Con movimiento reducido, todo aparece en su estado final.

## Para un agente
1. Usá solo los valores de marca.tokens.json y los archivos del kit.
2. Si algo no está acá, preguntá al diseñador en vez de inventarlo.
3. Textos con voz.md: de vos, primera persona plural, sin emojis.
