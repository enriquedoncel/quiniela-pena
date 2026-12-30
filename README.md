# La quiniela de la Three

Panel de la quiniela de Enrique, Pacheco y Robledo. Cada jornada lleva cuatro apuestas: K1, K2 y K3 salen del modelo KNIME (con la recomendación de Pacheco en los partidos dudosos) y la cuarta es la columna de Robledo.

- **Página:** GitHub Pages (`index.html` + `config.js`).
- **Datos:** una hoja de Google con un pequeño script (`apps-script/Codigo.gs`). Nadie necesita cuenta para ver la página; para guardar, cada uno entra con su nombre y su PIN.

## Puesta en marcha (una sola vez, unos 10 minutos)

1. **Crea la hoja.** Entra en <https://sheets.new> con tu cuenta de Google y llámala, por ejemplo, «Quiniela peña».
2. **Pega el script.** En la hoja: *Extensiones → Apps Script*. Borra lo que haya, pega todo el contenido de `apps-script/Codigo.gs` y guarda (icono del disquete).
3. **Prepara la hoja.** En el desplegable de funciones elige `setup` y pulsa *Ejecutar*. Google pedirá permiso:
   *Revisar permisos → tu cuenta → Configuración avanzada → Ir a … (no seguro) → Permitir*. Es tu propio script; el aviso sale porque Google no lo ha revisado.
   Al terminar, la hoja tiene dos pestañas nuevas: **Datos** (la jornada 33 ya cargada) y **Claves** (el PIN de cada socio).
4. **Publica el script como aplicación web.** *Implementar → Nueva implementación → tipo «Aplicación web»*.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   Pulsa *Implementar* y copia la dirección que termina en `/exec`.
5. **Conecta la página.** Abre `config.js` en GitHub, pulsa el lápiz, pega la dirección entre las comillas y guarda (*Commit changes*). En un minuto la página ya lee la hoja.
6. **Comparte.** Manda a Pacheco y a Robledo el enlace de la página y su PIN (pestaña *Claves*). Puedes cambiar cualquier PIN escribiendo otro número en esa pestaña.

## Uso semanal

- **Enrique** (entra con su PIN): en *Administración* crea la jornada, pega los partidos y probabilidades de KNIME (`Local; Visitante; P1; PX; P2`), el pleno del modelo y la hora de cierre. El lunes apunta los resultados y el premio. En *Caja* apunta lo que pone cada uno.
- **Pacheco**: en *Columna de Pacheco* elige 1, X o 2 en los partidos dudosos (los que el modelo no ve claros, por debajo del umbral, 40 % por defecto).
- **Robledo**: en *Columna de Robledo* marca sus 14 signos y el Pleno al 15.
- Pacheco y Robledo pueden cambiar su columna hasta la hora de cierre o hasta que haya resultados.

## Si cambias el script

*Implementar → Gestionar implementaciones → lápiz → Versión: nueva versión → Implementar*. Así la dirección `/exec` no cambia.

## Privacidad

La página y los datos de la hoja (jornadas, columnas y caja) los puede leer cualquiera que tenga el enlace. Los PIN nunca salen de la hoja. Para guardar hace falta el PIN.

## Dirección para compartir

La página se puede abrir de dos formas, con los mismos datos:

- **Desde Google (funciona ya):** https://script.google.com/macros/s/AKfycbz3f4ujB8st5mlpq34Qvbl5CFNAQ1x1TACBBTkJbTP3P_PtOliqA9OO-9UP5OXDb3QnZw/exec — la sirve el script de la hoja con el archivo `apps-script/Pagina.html`. Google pone arriba una franja que dice que la aplicación la ha creado un usuario.
- **Desde GitHub Pages:** https://enriquedoncel.github.io/quiniela-pena/ — cuando GitHub publique el repositorio.

Si cambias `index.html`, hay que regenerar `apps-script/Pagina.html` (la misma página con la configuración y las imágenes dentro), pegarla en el archivo *Pagina* del script y publicar una versión nueva en *Implementar → Gestionar implementaciones → editar → Versión nueva*. La dirección no cambia.
