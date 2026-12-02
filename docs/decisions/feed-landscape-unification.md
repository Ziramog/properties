# Unificación Automática de Proporciones Apaisadas en Carrusel Feed

- **Fecha:** 2026-12-02
- **Motivación:** Caso detectado en propiedad `6af5abf6148e49ed48f81884`, donde la portada (`index = 0`) y la lámina 7 estaban en `4:3` (`1155 × 866`) mientras que las láminas intermedias (`index = 1..5`) estaban en `16:9` (`1280 × 720` / `1155 × 649`). Al tomar únicamente la proporción de la Foto 1 y aplicar `contain`, `"Solo apaisado"` generaba franjas negras arriba y abajo en las `16:9`, y `"Apaisado (marco)"` (topado en `760 px`) generaba barras laterales en `4:3` y barras arriba/abajo en `16:9`.

## Decisión Implementada

1. **Medición completa del carrusel ([`getFeedCarouselLandscapeSize`](file:///c:/Projects/property-pulse-nextjs/utils/processImageInBrowser.js)):**
   - En los modos `"Apaisado (marco)"` y `"Solo apaisado"`, [`FeedShareButton.jsx`](file:///c:/Projects/property-pulse-nextjs/components/FeedShareButton.jsx) mide en paralelo las dimensiones naturales de todas las fotos del carrusel (hasta 7).
   - Cuando existen fotos horizontales (`ratio >= 1.02`), adopta el formato apaisado más ancho del lote acotado al límite oficial de Instagram (`1.91:1`, alto `566..1350`). Si todas las fotos son `4:3`, conserva `1080 × 810`; si se mezclan `4:3` y `16:9`, unifica en `16:9` (`1080 × ~608`).

2. **Encuadre inteligente `fit: 'auto'` ([`resolveFitMode`](file:///c:/Projects/property-pulse-nextjs/utils/processImageInBrowser.js)):**
   - Si la diferencia entre la relación de aspecto de la imagen y el lienzo objetivo es `<= 1.48` (por ejemplo `4:3`, `3:2` y `16:9` entre sí), recorta centrado con `cover` para llenar todo el cuadro sin barras negras.
   - Si una lámina difiere por encima de `1.48` (por ejemplo, una foto vertical `9:16` mezclada en un carrusel `16:9`), conserva `contain` para evitar recortes agresivos.
   - Aplica tanto a `"Solo apaisado"` como a `"Apaisado (marco)"` (tanto en la composición Satori como en el modo limpio sobre fondo difuminado de [`processFramedBlurImageInBrowser`](file:///c:/Projects/property-pulse-nextjs/utils/processImageInBrowser.js)).

3. **Soporte exacto de `4:3` en modo marco ([`app/api/feed/[id]/route.jsx`](file:///c:/Projects/property-pulse-nextjs/app/api/feed/%5Bid%5D/route.jsx)):**
   - Se elevó el tope de `framePhotoH` / `photoH` de `760 px` a **`810 px`** (`1080 × 810` = `4:3` exacto), ajustando el reparto vertical de franjas a `36% / 64%` cuando `framePhotoH > 760` para preservar espacio de lectura en títulos largos.
