# Tienda Attico (public/attico)

La tienda se publica en GitHub Pages junto con el portfolio: `https://zimablack.github.io/portfolio/attico/`.
En Pages no hay base de datos, así que lo que se guarda en el administrador dentro de Claude no aparece acá.
Los datos que tienen que verse en la página publicada van en `public/attico/tienda.js`.

## Portal de gestión (fuera de la tienda)
La tienda publicada no tiene el portal: no hay botón, ni `#portal`, ni `#gestion`. El portal vive en el servidor de la tienda (el proyecto attico-checkout en Vercel), en `https://TU-PROYECTO.vercel.app/portal`, y solo se ve después de escribir la contraseña. El servidor valida la contraseña y abre una sesión de 12 horas (cookie firmada, solo del servidor). «Olvidé mi contraseña» manda un link de 20 minutos al mail de avisos (`AVISOS_PARA`). El archivo del portal es `attico-checkout/portal/portal.html`.

Variables del portal en Vercel: `PORTAL_CLAVE` (la contraseña, 8 caracteres o más), `PORTAL_SECRETO` (texto al azar; la pantalla del portal sugiere uno la primera vez) y `STORE_URL` (la dirección de la tienda). Para cambiar la contraseña se cambia `PORTAL_CLAVE` y se hace Redeploy: se cierran todas las sesiones.

Secciones: Inicio (qué falta para vender), Productos (buscador, filtros y una pantalla por producto: mostrar u ocultar, etiqueta, precio, stock y link de pago por color), Envíos (zonas y probador de código postal), Cashback (apagado), Configuración (servidor, Mercado Pago, Correo Argentino, Gmail, WhatsApp y guardar las claves, con el estado de cada uno) y Publicar cambios (baja el `tienda.js` nuevo para subirlo a `public/attico` en GitHub: Add file → Upload files → Commit changes).

El Access Token de Mercado Pago nunca va en `tienda.js` ni en el repositorio: va solo en las variables del servidor de cobro (Vercel).

## Qué tiene tienda.js
| Campo | Para qué |
|---|---|
| `whatsapp` | Número con código de país, solo números. Muestra el botón flotante y el link «Preguntar el costo por WhatsApp» en el cotizador. |
| `cobro` | Dirección de `attico-checkout/api/checkout` cuando esté publicada. Activa «Pagar todo con Mercado Pago». |
| `envioServidor` | Dirección de `attico-checkout/api/envio`. Suma el link a la tarifa en vivo de Correo Argentino. |
| `zonas` | Tabla de envío a sucursal por código postal. Con `price: null` la página dice que el costo todavía no está cargado. |
| `productos` | Precio, stock y link de pago por producto y color (por su código, como `attico-clasico-a5-negro`). |
| `etiquetas` | Etiqueta de una tarjeta del catálogo, como «Destacado». |
| `ocultos` | Productos (tarjetas) que no se muestran en el catálogo ni en el buscador. |
| `cashback` | Regla de cashback, apagada (`activo: false`). |

## Envíos
- La tabla trae tres zonas por código postal: Mendoza (5500 a 5699), Cuyo (5400 a 5799, con San Juan y San Luis) y resto del país. Falta el precio de cada una.
- Para la tarifa exacta de Correo Argentino hace falta la cuenta de MiCorreo con el alta de la API (usuario, contraseña y número de cliente), como explica `attico-checkout/GUIA.md`. Sin eso, la tabla es la única fuente.

## Sellos
- FSC, ECF y TCF se muestran con su sigla en un círculo y se explican al tocarlos. Están asignados así: FSC en todos; ECF en los cuadernos Attico y las libretas A4 y A5 (papel ahuesado); TCF en la libreta A6 y el Krafterpack (papel de caña de azúcar).
- El logo de FSC está en `public/attico/sellos/fsc.png` (recortado de la imagen de fsc.org que pasó Pablo). ECF y TCF siguen con la sigla: no hay un logo oficial de uso libre (el de TCF es una marca de certificación de la Chlorine Free Products Association). Para cambiar un logo, subí el archivo a `public/attico/sellos/` y escribí la ruta en `SEALS.<sello>.logo`.
- **FSC:** el nombre, la sigla y el logo son marcas registradas. Usarlos en un producto o para promocionarlo exige una licencia de FSC (certificado de cadena de custodia del fabricante, o licencia promocional para quien solo vende productos certificados). Conviene confirmarlo con el proveedor del papel antes de publicar el logo.
- ECF y TCF describen cómo se blanqueó el papel; no tienen un logo único obligatorio.

## Cashback (apagado)
Qué hace hoy la página: si `cashback.activo` es `true`, muestra en la ficha y en el carrito cuánto descuento suma la compra para la próxima (`porcentaje`, `minimo`, `validezDias`).

Qué falta para que funcione de verdad, del lado del servidor (`attico-checkout`):
1. Cuando Mercado Pago aprueba un pago (webhook de notificaciones), generar un código único con el monto del cashback y su vencimiento, y mandarlo por mail al comprador.
2. Guardar los códigos en un almacenamiento del servidor (por ejemplo una base Vercel KV/Upstash o una planilla privada), nunca en la página.
3. En `api/checkout`, aceptar el código, validarlo (existe, no venció, no se usó) y descontarlo del total antes de crear el pago. Marcarlo como usado cuando el pago se aprueba.

## Productos
- Los textos de cada producto están en `INFO`. Los de las Bitácoras de Dibujo (Kraft, White y Black) y la Libreta A5 ya están cargados, pero esos productos todavía no aparecen en la tienda porque no hay fotos.
- Los Attico A6 y A6-H no tienen texto nuevo: muestran la descripción general.
