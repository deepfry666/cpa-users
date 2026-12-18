# cpa-users: Control de acceso para usuarios de CLIProxyAPI

[简体中文](README.md) · [English](README.en.md) · **Español**

Comparte tu instancia de CLIProxyAPI (CPA) sin compartir tu clave API personal. Desde el panel de administración puedes crear una o varias claves por usuario, elegir **qué modelos puede ver y usar** cada persona, fijar **límites de gasto y solicitudes** y consultar el **consumo**.

- El panel de administración se abre dentro de **Oh My CPA (OMC)** o del **Centro de administración de CPA (CPAMC)** y usa el tema y la sesión del panel principal.
- Comparte el enlace de **Mi consumo** con cada usuario. Al ingresar su propia clave API, verá los costos, la cuota disponible, las solicitudes en curso, los modelos permitidos y sus precios.
- Los límites del plugin no se aplican a las claves nativas de CPA (`api-keys`). Resérvalas para los administradores.

**Idioma:** Ambas páginas están disponibles en chino simplificado, inglés y español. **Automático** usa el idioma del panel si está disponible. Si no está disponible, elige el primer idioma compatible del navegador. Si no hay ninguno, usa el inglés. También puedes elegir el idioma al iniciar sesión o desde el panel. El navegador recuerda tu elección.

## Funciones

| Función | Cómo funciona |
|---|---|
| Varias claves API por usuario | De forma predeterminada, cada clave empieza por `sk-cu-` y lleva 40 caracteres aleatorios. La clave completa se muestra una sola vez. El plugin solo guarda su hash SHA-256 y una versión enmascarada. |
| Grupos de modelos | Reutiliza una lista de modelos permitidos y agrega modelos adicionales para usuarios específicos. Puedes usar comodines. `*` permite todos los modelos. |
| Listas de modelos filtradas | `/v1/models`, `/v1beta/models` y las listas en formato Claude solo muestran los modelos que el usuario puede usar. |
| Control de acceso | Si el usuario solicita un modelo no autorizado, el plugin responde con HTTP 403 en el formato de OpenAI, Claude o Gemini. La solicitud no llega al proveedor. |
| Estimación de costos | Define un precio por solicitud o por millón de tokens, con tarifas distintas para la entrada, la entrada en caché y la salida. |
| Precios automáticos | Por defecto, el plugin consulta los precios oficiales en dólares cada 12 horas. Busca primero en la [lista de precios de LiteLLM](https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json) y después en OpenRouter. Solo acepta coincidencias exactas del nombre del modelo y descarta las tarifas de revendedores y servicios de nube de terceros. Si detecta modelos nuevos, adelanta la consulta. Cuando obtiene un precio, recalcula el consumo que había registrado con costo cero por falta de precio. Los precios manuales, incluidos los patrones como `gpt-6*`, siempre tienen prioridad y nunca se sobrescriben. |
| Límites de uso | Limita el gasto diario, mensual y acumulado, así como los tokens y las solicitudes por día y por mes. También puedes limitar las solicitudes simultáneas y las solicitudes por minuto (RPM), y fijar una fecha de vencimiento. Al alcanzar una cuota o un límite de frecuencia, el plugin responde con HTTP 429 e incluye `Retry-After` si sabe cuándo se puede reintentar. |
| Actividad en tiempo real | Cada 3 segundos, el panel actualiza las solicitudes en curso y las del último minuto de cada usuario. |
| Informes de consumo | Consulta costos y tokens por usuario, clave, modelo o día. El tráfico de las claves nativas de CPA figura en **Otras y nativas**. |
| Acceso a la API | Las claves del plugin solo sirven en rutas que el plugin puede verificar, como chat, completions, responses, messages, `generateContent` de Gemini y las listas de modelos. El plugin bloquea las rutas que omiten esos controles, como alpha search, realtime, live, video y síntesis de voz. |
| Registro de solicitudes | Consulta el modelo, el estado, los tokens, la duración, el tiempo hasta el primer token y, si la solicitud falló, el motivo. |

## Requisitos

- CLIProxyAPI **v8.0.37 o posterior**, compilado **con soporte para plugins**. La versión `no-plugin` no sirve. El plugin se probó con CPA v8.0.57.
- Para compilar desde el código fuente necesitas Go 1.24 o posterior y un compilador de C. El plugin es una biblioteca compartida compilada con cgo e incluye SQLite.

## Instalación desde la tienda de plugins (recomendada)

Agrega esta fuente de plugins:

```text
https://raw.githubusercontent.com/deepfry666/cpa-users/main/registry.json
```

**Oh My CPA:** En **Ajustes → Tienda de plugins → Fuentes de terceros**, agrega la URL anterior. Busca **用户分发** en la tienda e ingresa el identificador `cpa-users` para confirmar la instalación.

**CPAMC:** Agrega la URL a `plugins.store-sources` en `config.yaml` y luego instala `cpa-users` desde la tienda de plugins.

Tras la instalación, configura al menos estas dos opciones en los ajustes del plugin:

| Opción | Ejemplo | Para qué sirve |
|---|---|---|
| `public_base_url` | `https://cpa.example.com` | Dirección que usan los usuarios para acceder a CPA. El plugin la usa para generar el enlace de consumo y las instrucciones de conexión. En OMC, el dominio de la página es el de la consola, no el de CPA. |
| `timezone` | `Asia/Shanghai` | Determina cuándo empieza cada día y cada mes para las cuotas y los informes. |

En Docker, el valor predeterminado de `db_path` es `plugins/cpa-users.db`. Monta el directorio `plugins` en un volumen persistente para conservar la base de datos al recrear el contenedor.

## Compilación desde el código fuente

```bash
make build      # Genera dist/plugins/<os>/<arch>/cpa-users.{dylib,so,dll}
make test       # Pruebas unitarias y de integración en Go
```

Si el servidor usa Linux, compila en Linux o usa Docker:

```bash
docker run --rm -v "$PWD":/src -w /src golang:1.24 make build
```

## Instalación manual

1. Copia la biblioteca en `plugins/<os>/<arch>/` dentro del **directorio de trabajo de CPA**. Usa el nombre `cpa-users.<ext>`, por ejemplo `plugins/linux/amd64/cpa-users.so`.
2. Activa el plugin en el archivo `config.yaml` de CPA:

   ```yaml
   plugins:
     enabled: true
     dir: "plugins"
     configs:
       cpa-users:
         enabled: true
         priority: 10
         timezone: "Asia/Shanghai"       # Reinicio de las cuotas diarias y mensuales
         db_path: "plugins/cpa-users.db" # Se recomienda una ruta absoluta
   ```

3. Reinicia CPA y abre el panel de administración. Selecciona **用户 · Users** en la barra lateral.

## Cómo dar acceso y consultar el consumo

1. **Precios:** La mayoría de los modelos reciben su precio oficial automáticamente. Completa los precios que falten, normalmente los de nombres internos de CPA o alias. Si editas un precio, ese modelo deja de actualizarse automáticamente. Selecciona **Usar precio oficial** para reactivar la sincronización.
2. **Grupos de modelos:** Por ejemplo, crea un grupo Básico con `gpt-5*` y `deepseek-v4-flash`, y otro llamado Todos con `*`. Pulsa **Actualizar desde CPA** para volver a consultar los modelos disponibles con las credenciales de CPA.
3. **Usuarios:** Selecciona **Nuevo usuario**, elige un grupo, agrega modelos adicionales si hace falta y define los límites de gasto, solicitudes simultáneas y RPM. Al guardar, se abre una ventana para crear la clave API.
4. **Entrega de la clave:** Pulsa **Copiar instrucciones**. El texto incluye la URL base, la clave API y el enlace de consumo. Envíalo en privado al usuario.
   - Clientes compatibles con OpenAI: usa `https://cpa.example.com/v1` como URL base.
   - Claude Code: configura `ANTHROPIC_BASE_URL=https://cpa.example.com` y `ANTHROPIC_AUTH_TOKEN=<API_KEY>`.
5. **Seguimiento:** En **Resumen** verás el consumo diario, cuánto ha usado cada persona de su cuota y el desglose por modelo. En **Registro de solicitudes** puedes consultar por qué falló una solicitud.

El panel del plugin no requiere una cuenta aparte:

- **OMC** agrega la clave de administración guardada en el servidor. El navegador no envía la clave directamente a la API de administración.
- **CPAMC** reutiliza la clave de administración guardada al marcar **Recordar contraseña**. Si no marcaste esa opción, el plugin te pedirá la clave una vez y la conservará solo en la pestaña actual.

## Configuración

| Opción | Valor predeterminado | Descripción |
|---|---|---|
| `db_path` | `plugins/cpa-users.db` | Archivo de SQLite. Las rutas relativas parten del directorio de trabajo de CPA. |
| `timezone` | `Local` | Zona horaria de las cuotas y los informes diarios y mensuales. |
| `filter_model_list` | `true` | Muestra solo los modelos permitidos. Si se activa, todas las respuestas que no usan streaming pasan por el plugin. Desactivarla reduce la carga sin desactivar el control de acceso. |
| `key_prefix` | `sk-cu-` | Prefijo de las claves nuevas. El plugin solo procesa claves con este prefijo. |
| `log_retention_days` | `30` | Días durante los que se conserva el detalle de cada solicitud. Los totales por hora se conservan indefinidamente. |
| `public_base_url` | Vacío | URL de CPA para los usuarios. Es obligatoria en OMC para generar el enlace de consumo y las instrucciones de conexión. |
| `currency_symbol` | `$` | Símbolo que acompaña a los importes. Ingresa los precios en esa moneda. El plugin no convierte divisas. |
| `price_sync` | `true` | Sincroniza los precios oficiales automáticamente si los costos se registran en dólares estadounidenses (`$`, `US$` o `USD`). |
| `price_sync_hours` | `12` | Horas entre actualizaciones de precios. |
| `price_proxy_url` | Vacío | Proxy para actualizar precios, por ejemplo `http://mihomo:7891`. Es útil si el servidor no puede acceder directamente a las fuentes. Si se deja en blanco, el plugin usa `HTTPS_PROXY` si está definido. |
| `price_litellm_url` / `price_openrouter_url` | URL oficiales | Fuentes de precios. Puedes sustituirlas por réplicas. |

## Cómo funciona

| Punto de integración con CPA | Función |
|---|---|
| `frontend_auth` (no exclusivo) | Identifica las claves del plugin como `cpa-users/<userID>/<keyID>`. CPA procesa las demás con su autenticación nativa. |
| `request.intercept_before` | Usa el *caller scope* de CPA para identificar al usuario y comprobar el acceso al modelo, las cuotas, las solicitudes simultáneas y las RPM. |
| `request.complete` | Libera el cupo que ocupaba la solicitud en curso. |
| `response.intercept_after` | Filtra las listas de modelos con la clave de las cabeceras de la solicitud. No modifica las demás respuestas. |
| `usage.handle` | Registra el consumo de tokens y actualiza los contadores de las cuotas. |
| `management.*` | Proporciona la API de administración (`/v0/management/cpa-users/...`, requiere una clave de administración), el panel (`/v0/resource/plugins/cpa-users/ui`) y la página de consumo (`/v0/resource/plugins/cpa-users/me`). |
| `host.auth.models` | Consulta los modelos disponibles con las credenciales de CPA. |

## Limitaciones conocidas

- **Los límites de gasto y tokens no son estrictos.** El plugin los comprueba antes de cada solicitud. Una solicitud en curso puede superarlos y varias pueden empezar antes de que se actualicen los contadores. Para reducir el exceso, limita las solicitudes simultáneas por usuario.
- **Los costos son estimaciones, no cobros.** El plugin usa las tarifas que configures para medir y limitar el consumo. No procesa pagos ni administra saldos prepagados.
- **Las solicitudes fallidas también cuentan.** Si el proveedor devuelve un error, la solicitud cuenta para los límites de solicitudes y RPM. El costo de los tokens se calcula con el consumo que informe el proveedor.
- **Alias:** Incluye en la lista de modelos permitidos los alias que solicitarán tus usuarios. El plugin comprueba los nombres que CPA le entrega al evaluar la solicitud. CPA decide qué proveedor atiende cada alias. Si el alias no tiene precio, el plugin busca el del modelo correspondiente. Los precios manuales tienen prioridad.
- **Generación de imágenes:** Para usar `/v1/images/*`, la lista de modelos permitidos debe incluir una entrada que contenga `image` o el comodín `*`. CPA genera imágenes con Codex a través de un modelo de texto como `gpt-5.4-mini`. El plugin no ve qué modelo de imagen se indica en los argumentos de la herramienta, así que solo puede permitir o bloquear la generación de imágenes en su conjunto.
- **Cómputo de tokens:** Antes de calcular el costo, el plugin unifica el recuento de tokens de caché y razonamiento de OpenAI, Claude y Gemini. Las escrituras en caché de Claude usan la tarifa de entrada. La versión v0.1.0 guardaba los recuentos originales del proveedor, por lo que el recálculo de esos costos es aproximado.
- **Sin cuentas de proveedor dedicadas:** Todos los usuarios comparten las credenciales y las reglas de enrutamiento de CPA.
- **Las listas de modelos requieren la clave en una cabecera.** Si envías la clave del plugin solo mediante `?key=`, recibirás HTTP 400 porque CPA solo pasa las cabeceras al filtro de listas. Esta restricción no se aplica a las solicitudes de generación.
- **Almacenamiento local:** Los nodos de CPA no comparten la base de datos SQLite.
- **Las claves perdidas no se pueden recuperar.** Emite una nueva.
- **Identificación del solicitante:** El plugin depende del cálculo de CPA `sha256("cli-proxy-api:caller-scope:v1\0" + principal)`. Si CPA cambia el algoritmo, habrá que actualizar `state.go`.
- **Administración remota:** La opción `remote-management.allow-remote` de CPA controla el acceso directo de CPAMC a la API de administración. OMC canaliza las solicitudes a través de su servidor.
- **Bibliotecas precompiladas:** Disponibles para Linux (amd64 y arm64, glibc 2.31 o posterior) y macOS (arm64 y amd64). Para Windows y sistemas con musl como Alpine y OpenWrt, compila desde el código fuente.

## Publicación de versiones

Actualiza `version` en `registry.json` antes de subir una etiqueta `v*`. GitHub Actions ejecuta las pruebas, compila las bibliotecas y publica una versión en GitHub con el formato de la tienda de plugins: `cpa-users_<version>_<os>_<arch>.zip` con `cpa-users.<ext>` en la raíz del archivo, además de `checksums.txt`.

## Pruebas de extremo a extremo

El directorio `test/` incluye un proveedor local simulado compatible con OpenAI, una configuración de prueba de CPA y las pruebas de extremo a extremo. La versión v0.2.0 superó las 41 comprobaciones de entonces con CPA v8.0.74. La versión actual incluye 44.

Ejecuta los comandos en un directorio de pruebas aislado que contenga `cli-proxy-api`, el plugin compilado en `plugins/<os>/<arch>/cpa-users.*` y el directorio `test/`. Espera a que CPA termine de arrancar antes de ejecutar el último comando.

```bash
python3 test/mock_upstream.py 18400 &
./cli-proxy-api -config test/config.e2e.yaml -local-model &
python3 test/e2e.py
```

Las pruebas requieren una base de datos vacía. Antes de repetirlas, detén la instancia de prueba y elimina `plugins/cpa-users.db*` **solo del directorio de pruebas**.

Para comprobar las traducciones de la interfaz por separado, ejecuta `node test/i18n.cjs` desde la raíz del repositorio.
