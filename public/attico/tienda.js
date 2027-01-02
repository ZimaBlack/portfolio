/* Ajustes de la tienda Attico.
   Este archivo se puede reemplazar entero con el que arma el portal de gestión (en el servidor, /portal), en «Publicar cambios».
   Nunca pongas acá claves ni el Access Token de Mercado Pago: este archivo es público. */
window.TIENDA={
 whatsapp:'',            // número con código de país, solo números (ej. 5492615551234). Vacío = sin botón
 whatsappMensaje:'Hola, tengo una consulta sobre los cuadernos Attico',
 cobro:'',               // dirección del servidor de cobro (attico-checkout/api/checkout). Vacío = un link de pago por producto
 envioServidor:'',       // dirección del servidor de envíos (attico-checkout/api/envio). Vacío = solo la tabla de zonas
 /* Envío a sucursal de Correo Argentino por código postal (los 4 números). Se usa la primera fila que coincide.
    price en pesos; null = todavía sin precio. */
 zonas:[
  {name:'Mendoza',from:5500,to:5699,price:null,days:'1 a 3'},
  {name:'Cuyo',from:5400,to:5799,price:null,days:'2 a 4'},
  {name:'Resto del país',from:1000,to:9999,price:null,days:'3 a 7'}
 ],
 /* precio (pesos), stock y link de pago de Mercado Pago de cada producto y color, por su código.
    Ejemplo: 'attico-clasico-a5-negro':{precio:35000,stock:null,mp:'https://mpago.la/xxxx'} */
 /* precios finales de la planilla precios-attico.xlsx (2/1/2027); faltan los links de pago */
 productos:{"attico-clasico-a4-negro": {"precio": 52000, "stock": null, "mp": ""}, "attico-clasico-a4-rojo": {"precio": 52000, "stock": null, "mp": ""}, "attico-clasico-a5-negro": {"precio": 39000, "stock": null, "mp": ""}, "attico-clasico-a5-rojo": {"precio": 39000, "stock": null, "mp": ""}, "attico-clasico-a5h-negro": {"precio": 39000, "stock": null, "mp": ""}, "attico-clasico-a5h-rojo": {"precio": 39000, "stock": null, "mp": ""}, "attico-anillado-a4-negro": {"precio": 38000, "stock": null, "mp": ""}, "attico-anillado-a4-rojo": {"precio": 38000, "stock": null, "mp": ""}, "attico-anillado-a5-negro": {"precio": 32000, "stock": null, "mp": ""}, "attico-anillado-a5-rojo": {"precio": 32000, "stock": null, "mp": ""}, "attico-anillado-a5h-negro": {"precio": 32000, "stock": null, "mp": ""}, "attico-anillado-a5h-rojo": {"precio": 32000, "stock": null, "mp": ""}, "libreta-a4-negro": {"precio": 20000, "stock": null, "mp": ""}, "libreta-a4-roja": {"precio": 20000, "stock": null, "mp": ""}, "libreta-a6-negro": {"precio": 9500, "stock": null, "mp": ""}, "libreta-a6-roja": {"precio": 9500, "stock": null, "mp": ""}, "krafterpack-a6": {"precio": 17500, "stock": null, "mp": ""}},
 /* esquinas metálicas: precio que se suma y cuadernos que las ofrecen */
 esquinas:{precio:5000,en:['attico-clasico-a4','attico-clasico-a5']},
 /* etiqueta de una tarjeta del catálogo, por ejemplo 'attico-clasico-a5':'Destacado' */
 etiquetas:{},
 /* Cashback: el cliente recibe un porcentaje de lo que compra como descuento para su próxima compra.
    Apagado: no se muestra nada. Para entregar cupones de verdad hace falta sumar esa parte al servidor de cobro. */
 cashback:{activo:false,porcentaje:10,minimo:30000,validezDias:60}
};
