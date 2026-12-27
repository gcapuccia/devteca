---
name: devteca-auto
description: Enciende o apaga la actualización automática de los resúmenes de Devteca. Usar con /devteca-auto on, /devteca-auto off o /devteca-auto para ver el estado, o cuando pidan que los resúmenes de Devteca se actualicen solos o dejen de hacerlo.
argument-hint: "on | off"
---

# Resúmenes automáticos de Devteca

Según lo que haya escrito el usuario, ejecutá uno solo:

- `on`: `node ~/.devteca/app/auto.mjs on`. Para otra frecuencia, agregá las horas: `on 48`.
- `off`: `node ~/.devteca/app/auto.mjs off`
- nada o `estado`: `node ~/.devteca/app/auto.mjs estado`

Si el archivo no existe, Devteca no está instalado: ofrecé instalarlo con la skill `devteca`.

Después contale en una o dos frases cómo quedó. Al encender, aclarale:

- Gasta tokens de su plan. Usa el modelo más económico, solo lee proyectos con chats nuevos (hasta 5 por vez) y, si no hubo novedades, no gasta nada.
- Corre mientras el panel está prendido, aunque sea en segundo plano. Si lo apaga, se pone al día la próxima vez que lo abra.
- Necesita el comando `claude` instalado y con la sesión iniciada.
