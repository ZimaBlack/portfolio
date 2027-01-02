# Tienda Attico (public/attico)

La tienda se publica en GitHub Pages junto con el portfolio: `https://zimablack.github.io/portfolio/attico/`.
En Pages no hay base de datos, así que lo que se guarda en el administrador dentro de Claude no aparece acá.
Los datos que tienen que verse en la página publicada van en `public/attico/tienda.js`.

## Portal de gestión (#portal)
El portal se abre con `#portal` al final de la dirección, o con la carpeta `/portal/` (`https://zimablack.github.io/portfolio/attico/portal/`), que lleva ahí. No está en el menú de la tienda. La dirección vieja `#gestion` redirige a `#portal`.

Tiene un menú propio (barra lateral en la computadora, barra de abajo en el celular):
- **Inicio**: qué falta para vender online (precios, cobro, envío, aviso por mail, WhatsApp), con un acceso a cada cosa.
- **Productos**: lista con buscador y filtros (sin precio, sin link de pago, ocultos). Cada producto tiene su pantalla: mostrarlo u ocultarlo, etiqueta, y por color el precio, el stock y el link de pago (y el link con esquinas en los Clásico A4 y A5). Abajo de la lista, el precio de las esquinas metálicas.
- **Envíos**: tarifas por zona de código postal y un probador de códigos postales.
- **Cashback**: apagado por defecto, con un ejemplo de cómo lo vería el cliente.
- **Configuración**: una pantalla por servicio (servidor, Mercado Pago, Correo Argentino, Gmail, WhatsApp y guardar las claves), con el estado de cada conexión, que consulta `/api/estado` del servidor. Las claves no se guardan en la página: se arma el texto de variables para pegar en Vercel (Settings → Environment Variables) y después se hace Redeploy. El código del servidor está en la carpeta attico-checkout del canal attico.
- **Publicar cambios**: baja el archivo `tienda.js` nuevo para subirlo a `public/attico` en GitHub (Add file → Upload files → Commit changes). Pages se actualiza en uno o dos minutos.

Lo que se edita queda como borrador en el navegador (localStorage, sin ninguna clave) hasta publicarlo. Mientras tanto, la tienda abierta en ese navegador muestra los cambios con un aviso abajo.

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
