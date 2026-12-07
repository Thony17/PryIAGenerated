# Grand Line Market

Demo local de un mercado de cartas One Piece TCG con interfaz en español y precios en soles.

## Ejecutar

```sh
npm install
npm run dev
```

La demo guarda cuentas de prueba, catálogo y compras en `localStorage` del navegador. No implementa autenticación segura, sincronización entre usuarios ni pagos reales.

En el catálogo, las cartas se publican solo cuando su stock es mayor que cero. La carga masiva genera códigos desde `001` hasta el último número indicado, muestra cuántos códigos nuevos agregará y omite los que ya existen; todos empiezan con stock `0`.

El mercado incluye 24 publicaciones de muestra entre OP16, OP17 y OP18, con nombres e imágenes de carta y ofertas identificadas como demo. Sus precios en soles y stock son simulados. Puedes combinar la búsqueda por nombre o código con filtros de expansión, tipo de carta, vendedor, precio y stock, y ordenar por código, precio o cantidad de stock; solo aparecen cartas con stock disponible.

El inventario incluye un resumen de códigos, publicaciones y unidades; también permite buscar por código, filtrar por expansión, tipo de carta, precio y estado (en mercado, sin stock o con pocas unidades), y ordenar por código, precio o stock. El historial de compras permite filtrar por tipo de carta. Los tipos se consultan desde OPTCGAPI junto con los datos de las cartas; si algún set no está disponible, se indica que el tipo no pudo consultarse. En mercado e inventario puedes limpiar todos los filtros a la vez.

Para agregar una carta individual, escribe un código como `OP17-001` en **Añadir una carta**; al escribir el prefijo del set aparecerán sugerencias de cartas similares con su imagen y nombre. También puedes recorrerlas con las flechas y seleccionar con Enter. Verás una vista previa de la carta elegida. Puedes adjuntar una foto propia y definir precio y stock iniciales en el mismo formulario. Si dejas el stock en `0`, se guarda sin publicarse; aparecerá en el mercado cuando tenga stock mayor que cero.

Las miniaturas se muestran también en el inventario y en el historial de compras. El historial conserva la foto adjunta al anuncio o consulta OPTCGAPI por código cuando no hay una foto guardada.

Los vendedores pueden adjuntar fotos propias o autorizadas en JPG, PNG o WebP (hasta 10 MB). La demo las optimiza en el navegador y las guarda junto al catálogo local. Si una carta no tiene foto subida, consulta [OPTCGAPI](https://optcgapi.com/documentation) por su código y usa su imagen como respaldo. Las consultas son bajo demanda y se mantienen en caché por 24 horas.
