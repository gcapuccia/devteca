# Devteca

Muchos proyectos a medias y ninguna idea de en qué quedó cada uno. Devteca los junta en un panel que corre en tu compu: abrís uno y ves su foto, dónde quedó y qué sigue, sin tener que entrar a cada proyecto a pedir un resumen.

Gratis, de código abierto y se instala con un comando:

```bash
npx -y github:gcapuccia/devteca
```

![Portada del panel con proyectos de ejemplo](docs/portada.jpg)

## Qué podés hacer

- Ver todos tus proyectos, cuándo los tocaste por última vez y cuáles tienen cambios sin commit.
- Leer en qué trabajaste, dónde quedó cada proyecto y qué sigue.
- Elegir cómo ver el inicio con el botón «Vista»: por grupos, «Retomar» (en qué quedaste y qué sigue) o una línea de tiempo del proyecto más nuevo al más quieto. Tu elección queda guardada en ese navegador.
- Volver al último chat de un proyecto con un botón, si usás la app de escritorio de Claude.
- Que los proyectos, skills y plugins nuevos aparezcan solos, sin gastar tokens.
- Reconocer cada proyecto por una foto: si tiene la web publicada, el panel la saca solo, una única vez. También podés subir o pegar la tuya.
- Buscar entre tus skills y plugins, y copiar el comando para usarlos.
- Marcar favoritos, poner un estado y dejar notas.

![Ficha de un proyecto con el resumen de dónde quedó](docs/ficha.jpg)

## Instalarlo

Necesitás [Node.js](https://nodejs.org) 18 o más nuevo.

**Pidiéndoselo a tu IA.** Pegá esto en Claude Code o en otro asistente que pueda usar la terminal:

> Instalá la skill de https://github.com/gcapuccia/devteca y después instalá Devteca en mi compu.

**A mano, solo el panel:** el comando de arriba. Necesita también [Git](https://git-scm.com).

**A mano, como skill:**

```bash
npx skills add gcapuccia/devteca -g
```

Después pedile a tu asistente: «instalá Devteca».

Te queda el acceso directo «Devteca» en el escritorio. El panel corre en segundo plano, sin ventana de consola; para cerrarlo, usá «Apagar panel», al final de la página.

## Con qué funciona

- **Proyectos, fotos, notas y estados:** con cualquier proyecto de tu compu, uses la IA que uses o ninguna.
- **Resúmenes, chats, skills y plugins:** por ahora lee los de Claude Code.
- **Sistemas:** probado en Windows. En Mac y Linux está preparado pero sin probar; si algo falla, abrí un issue.

## Los resúmenes

Hay dos formas, y al instalarlo te pregunta cuál preferís:

- **A pedido:** decile a Claude «actualizá los resúmenes de Devteca».
- **Automática:** una vez por día, si el panel está prendido (también en segundo plano).

Se cambia con el interruptor al final del panel o desde Claude Code:

```text
/devteca-auto on
/devteca-auto off
```

La forma automática gasta tokens de tu plan. Usa el modelo más económico, solo mira proyectos con chats nuevos, hasta 5 por vez, y si no hubo novedades no gasta nada. El panel te muestra cuántos tokens usó la última vez. Necesita el comando `claude` instalado y con la sesión iniciada.

## Tus datos

- El panel solo escucha en tu compu (`127.0.0.1`). Nadie más recibe tus datos, tampoco quien hizo Devteca.
- Tus notas, resúmenes y configuración están en `~/.devteca`, separados del programa.
- Para las fotos, el panel le pregunta a GitHub cuál es la web de cada proyecto y la abre con Chrome, Edge o Brave, sin tus sesiones. Las fotos quedan en `~/.devteca/fotos` y no gastan tokens.
- Para escribir los resúmenes, a pedido o en automático, el final de tus chats pasa por Claude con tu propia cuenta. En automático, Claude corre sin herramientas: no puede tocar archivos ni ejecutar nada.

## Actualizar o desinstalar

Volvé a correr el instalador para actualizar: conserva tus datos. Para desinstalar:

```bash
node ~/.devteca/app/instalar.mjs --quitar
```

## Compatibilidad

Está probado en Windows 11. El soporte para macOS y Linux está escrito, pero todavía no se probó: si algo falla, abrí un issue.

El panel lee cómo guardan sus datos Claude Code y su app de escritorio. Si una actualización cambia ese formato, puede faltar información hasta que se adapte.

No es un producto de Anthropic.

## Licencia

[MIT](LICENSE)
