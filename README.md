# Onitaku · Portfolio

Sitio estático bilingüe (español e inglés) para los proyectos publicados y las fichas de proyectos en desarrollo de rubocopter.

## Desarrollo

Requiere Node.js. No necesita dependencias de npm.

```powershell
node build.mjs
```

Abre `index.html` o sirve el directorio con un servidor HTTP estático. La portada enlaza a dos catálogos independientes: `vr/index.html` (mods VR, herramientas, investigación y proyectos en desarrollo) y `translations/index.html` (traducciones). La versión inglesa conserva la misma estructura bajo `en/`. Cada proyecto dispone de una página en `projects/<repo>/index.html` y su equivalente en `en/projects/<repo>/index.html`.

## Actualización del catálogo

Edita `projects.json` y vuelve a ejecutar el comando. Cada entrada contiene la categoría, el repositorio público, las descripciones en ambos idiomas y, cuando existe, el identificador de la release. El objeto `detail` contiene las características, requisitos, pasos de instalación y estado de compatibilidad por idioma, y `asset` identifica el archivo principal de la release. `version` identifica proyectos que ya tienen releases públicas y `detail.asset` sirve de patrón para reconocer el archivo de distribución. No hay que actualizarlos en cada publicación: los enlaces sin JavaScript apuntan a `/releases/latest` (o `/releases` para proyectos beta) y `release-live.js` consulta la API pública de GitHub al visitar la web, muestra el tag y localiza el instalador/ZIP por nombre exacto o por patrón de versión. Si no puede identificarlo de forma inequívoca, enlaza a la release, no a un archivo adivinado. Prioriza la última release estable; si un proyecto beta no tiene estable, usa la última prerelease pública. La caché por sesión dura 10 minutos. Las fichas sin release y privadas no se consultan. Actualiza manualmente el catálogo al publicar por primera vez, cambiar el formato/nombre del paquete o cambiar requisitos e instrucciones. El campo opcional `statusLabel` permite mostrar un estado específico en español e inglés para fichas sin versión. Las imágenes de `assets/` proceden de las cabeceras públicas de los respectivos proyectos, indicadas por `image` en el catálogo.

En cada traducción, `series` indica la saga con una clave de `translationSeries` en `build.mjs`. Usa `independent` para juegos independientes. Si cambia el repositorio de una ficha ya publicada, conserva su dirección mediante el campo opcional `slug`.

Para proyectos sin publicación pública, utiliza la categoría `wip` (mods y herramientas) o `translations-wip` (traducciones) y `private: true`. El generador muestra su ficha sin enlaces al repositorio privado, versiones ni descargas. El campo opcional `paused: true` identifica una línea de investigación pausada.

El campo `featured: true` incluye una publicación con imagen en la portada. La primera entrada destacada del catálogo ocupa el bloque principal. El campo opcional `gallery` contiene capturas locales con una ruta relativa a `assets/` (`file`) y pies de foto en ambos idiomas (`es`, `en`).

El campo opcional `video` permite mostrar un reproductor de YouTube con `youtubeId` y títulos accesibles `es` y `en`. La ficha incluye un enlace directo al vídeo y un reproductor adaptable con carga diferida.

El catálogo inicial se verificó contra GitHub el 4 de diciembre de 2026.

## Alojamiento

Los HTML generados y sus recursos están listos para un alojamiento estático, como GitHub Pages desde la raíz de la rama de publicación. Las rutas relativas permiten utilizar un dominio o una subruta. La publicación y el repositorio remoto se configuran aparte.

La URL canónica predeterminada es `https://rubocopter.github.io/`. El generador produce los metadatos de compartir y el sitemap para esa raíz. Para usar otra raíz de publicación puedes sobrescribir `SITE_URL`:

```powershell
$env:SITE_URL = 'https://rubocopter.github.io/'
node build.mjs
```

### Migración a la raíz de GitHub Pages

- Renombrar el repositorio a `rubocopter.github.io` en Settings → General (conserva el historial).
- En Settings → Pages, usar Deploy from a branch, `main`, `/(root)`. No se necesita un workflow personalizado ni un dominio adicional.
- Las páginas antiguas bajo `/portfolio/` tienen redirecciones HTML generadas a las rutas nuevas (conservan consultas y fragmentos mediante JavaScript). Los recursos siguen utilizando enlaces relativos. Las URLs directas antiguas de imágenes no se garantizan. El sitemap solo incluye las rutas canónicas.
- No crear otro repositorio llamado `portfolio` si se quieren mantener los redirects de GitHub al repositorio renombrado.
- Si existe una copia local: `git remote set-url origin https://github.com/rubocopter/rubocopter.github.io.git`.
- Confirmar que la raíz y una selección de fichas antiguas y nuevas responden después de publicar Pages.

Los créditos, licencias, requisitos y soporte de cada mod o traducción se mantienen en su propio repositorio.

El aviso bilingüe del portfolio se mantiene en `derechos.html`. El generador añade un enlace desde todas las páginas y conserva los enlaces específicos a las licencias o avisos de cada proyecto publicado.

## Identidad visual

El kanji 鬼 de la identidad utiliza [Shippori Mincho](https://fonts.google.com/specimen/Shippori+Mincho), peso 800, con carga desde Google Fonts y fuentes alternativas locales. Licencia [SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/shipporimincho/OFL.txt). El favicon vectorial existente conserva su contorno anterior; no se distribuyen archivos de fuente. El nombre ONITAKU, los titulares, los textos de lectura y la navegación utilizan una familia sans serif del sistema; los metadatos mantienen su familia monoespaciada. La paleta de marca usa obsidiana, marfil y bermellón; los acentos de VR, traducciones y laboratorio son independientes. La selección de publicaciones recientes es editorial y se actualiza en el generador.

### Orden de lectura de Science Adventure

Las fichas de `science-adventure` requieren `seriesOrder`, una posición única en el orden recomendado de las novelas principales: 1 CHAOS;HEAD NOAH, 2 STEINS;GATE, 3 ROBOTICS;NOTES ELITE, 4 CHAOS;CHILD, 5 STEINS;GATE 0, 6 ROBOTICS;NOTES DaSH, 7 ANONYMOUS;CODE. Se conserva la posición original aunque no exista una traducción en el catálogo. Referencia: https://www.kirikiribasara.com/what-is-sciadv/ y https://sciadvseri.es/entries/.

## Composición editorial

La portada utiliza un proyecto principal, accesos a disciplinas, proyectos destacados y una selección de publicaciones. Las fichas incluyen navegación por contenidos y proyectos relacionados calculados desde el catálogo. Las portadas mantienen las imágenes locales sin recortar; cuando no existe una imagen se usa un bloque tipográfico.  No se añaden recursos de terceros ni dependencias de navegador.

### Portadas oficiales de Science Adventure

`officialCover` apunta a la cápsula promocional original de Steam (616 × 353) y `coverSource` a la ficha del juego. Se prioriza frente a la portada local y las capturas en catálogo, fichas, relacionados y novedades. Se conserva la imagen sin recortes y se solicita sin Referer. Los archivos se sirven desde el CDN de Steam; no se han descargado al repositorio. Los derechos corresponden a sus respectivos titulares.

### Resto de portadas

I AM YOUR BEAST VR, Gunman Contracts: Stand Alone, Armored Core VI y Ace Attorney usan las cápsulas de Steam. Kenzan utiliza la imagen facilitada por el autor del portfolio desde SteamGridDB y Resident Evil 2 utiliza el arte promocional reproducido en IMDb. `localCover` permite usar un SVG local; LTR Bridge incorpora una portada vectorial conceptual (no una captura ni una prueba de resultados). Las fichas WIP enlazan únicamente al origen público de la ilustración, no al repositorio privado. Las portadas externas dependen de sus respectivos servidores.
