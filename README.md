# Mi álbum

Un panel que corre en tu compu y junta en un solo lugar tus proyectos, skills, plugins y chats de Claude Code, cada uno con su dibujo.

![Portada del panel con proyectos de ejemplo](docs/portada.jpg)

## Qué podés hacer

- Ver todos tus proyectos, cuándo los tocaste por última vez y cuáles tienen cambios sin commit.
- Leer en qué trabajaste, dónde quedó cada proyecto y qué sigue.
- Volver al último chat de un proyecto con un botón, si usás la app de escritorio de Claude.
- Buscar entre tus skills y plugins, y copiar el comando para usarlos.
- Marcar favoritos, poner un estado y dejar notas.

![Ficha de un proyecto con el resumen de dónde quedó](docs/ficha.jpg)

## Instalarlo

Necesitás [Node.js](https://nodejs.org) 18 o más nuevo.

**Pidiéndoselo a tu IA.** Pegá esto en Claude Code o en otro asistente que pueda usar la terminal:

> Instalá la skill de https://github.com/gcapuccia/mi-album y después instalá Mi álbum en mi compu.

**A mano, como skill:**

```bash
npx skills add gcapuccia/mi-album -g
```

Después pedile a tu asistente: «instalá mi álbum».

**A mano, solo el panel:**

```bash
git clone https://github.com/gcapuccia/mi-album
node mi-album/skills/mi-album/app/instalar.mjs
```

Te queda el acceso directo «Mi album» en el escritorio. El panel corre en segundo plano, sin ventana de consola; para cerrarlo, usá «Apagar panel», al final de la página.

## Los resúmenes

Pedile a Claude: «actualizá los resúmenes de mi álbum». Lee el final de tus chats guardados y escribe en qué quedó cada proyecto. Usa tu propio plan de Claude.

## Tus datos

- El panel solo escucha en tu compu (`127.0.0.1`) y no manda nada a internet.
- Tus notas, resúmenes y configuración están en `~/.mi-album`, separados del programa.
- Cuando pedís los resúmenes, tu asistente lee esos chats como cualquier otro archivo que le muestres.

## Actualizar o desinstalar

Volvé a correr el instalador para actualizar: conserva tus datos. Para desinstalar:

```bash
node ~/.mi-album/app/instalar.mjs --quitar
```

## Compatibilidad

Está probado en Windows 11. El soporte para macOS y Linux está escrito, pero todavía no se probó: si algo falla, abrí un issue.

El panel lee cómo guardan sus datos Claude Code y su app de escritorio. Si una actualización cambia ese formato, puede faltar información hasta que se adapte.

No es un producto de Anthropic.

## Licencia

[MIT](LICENSE)
