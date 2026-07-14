# Dominó Puntos PRO

App web/PWA para llevar puntos de partidas de dominó.

## Funciones incluidas

- Selección de 2 a 8 jugadores.
- Captura de nombres de jugadores.
- Meta de puntos configurable.
- Registro de cada juego: ganador, puntos y detalle opcional.
- Mensaje automático al llegar a la meta.
- Recomendaciones al finalizar la partida.
- Historial completo de juegos.
- Deshacer último juego.
- Exportar historial a CSV.
- Respaldar e importar partida en JSON.
- Persistencia local con `localStorage`.
- PWA instalable en Android/iPhone cuando se publica por HTTPS.
- Modo experimental de foto para detectar puntos visibles en fichas y permitir corrección manual.

## Cómo subir a GitHub Pages

1. Crea un repositorio nuevo en GitHub, por ejemplo: `domino-puntos-pro`.
2. Sube todos los archivos de este ZIP a la raíz del repositorio.
3. En GitHub entra a **Settings > Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Selecciona la rama `main` y carpeta `/root`.
6. Guarda los cambios.
7. Abre la liga publicada de GitHub Pages.

## Nota sobre la foto

La detección automática de puntos funciona directamente en el navegador usando Canvas. Es experimental porque depende de luz, enfoque, contraste, color de los puntos y fondo. La app permite corregir manualmente la suma antes de registrarla.

Para mejores resultados:

- Toma la foto con buena iluminación.
- Acerca las fichas a la cámara.
- Evita fondos con letras o muchos colores.
- Si detecta puntos de más, sube la sensibilidad.
- Si detecta puntos de menos, baja la sensibilidad.
