# Boutique Financial Advisory — Web & Perfilador de Inversor Interactivo

Demo interactiva de una plataforma web para una boutique ficticia de asesoramiento financiero en el Mercado de Capitales, diseñada para mostrar experiencia en **diseño UI/UX sobrio (estética banca privada)**, **onboarding automatizado** y **generación de reportes para asesores**.

🔗 **Demo en vivo:** [https://lucasledesmapadilla.github.io/boutique-financial/](https://lucasledesmapadilla.github.io/boutique-financial/)

---

## ✨ Funcionalidades principales

### 1. Sitio Institucional Completo (4 vistas)
* **Inicio, Nosotros, Servicios y Prensa:** Navegación fluida y diseño 100% responsive con menú adaptable para dispositivos móviles.
* **Identidad visual propia:** Paleta de colores sobria (`#071A1E`, `#F5F3EE`, `#C4B06A`), monograma minimalista **BFA** en SVG y fondos geométricos propios.
* **Sitio bilingüe (español / inglés):** Selector ES/EN en el encabezado que traduce todo el sitio y el perfilador; recuerda la elección y acepta `?lang=en` en el enlace.
* **Cotizaciones del Dólar en vivo (Argentina):** Widget flotante fijo en la vista *Inicio* conectado en tiempo real a [DolarApi](https://dolarapi.com/) (Oficial, Blue, MEP, CCL y Mayorista), con versión colapsable en celular.

### 2. Onboarding y Perfilador de Inversor (Mini-App)
* **Flujo interactivo de 7 preguntas:** Experiencia paso a paso con barra de progreso, navegación fluida y cálculo automático de perfil de riesgo (**Conservador**, **Moderado** o **Agresivo**) en base a un sistema de puntaje (6 a 24 puntos) más calificación de capital.
* **Doble vista de resultados (Demo de automatización):**
  * **Vista del Cliente:** Muestra el perfil calculado, el *Asset Allocation* sugerido (solo por clases de activos, sin nombrar instrumentos específicos), un modal interactivo para simular el agendamiento de la reunión inicial y un acceso directo para compartir el resultado por WhatsApp.
  * **Vista del Asesor (Preview):** Simula el reporte automático que recibe el asesor en su CRM/Email, incluyendo puntaje exacto, rango de capital, alertas automáticas con puntos clave para la reunión, detalle completo de las 7 respuestas y un botón para copiar el resumen en texto plano al portapapeles.

---

## 🛠️ Stack Tecnológico

* **React** + **Vite**
* **Tailwind CSS**
* **DolarApi** (consumo de cotizaciones en tiempo real vía `fetch`)
* **GitHub Pages** (despliegue automatizado)

### Fotos de portada

Fotos de [Unsplash](https://unsplash.com/), de uso libre bajo la [Licencia de Unsplash](https://unsplash.com/license):

* Inicio: [Jan Weber](https://unsplash.com/photos/yVbPfo7jtMA)
* Nosotros: [Sebastian Schuster](https://unsplash.com/photos/jde2KKApiwQ)
* Servicios: [Dave Xu](https://unsplash.com/photos/0vHPFLQqzSs)
* Prensa: [Jonathan Gong](https://unsplash.com/photos/izRQ870yJO8)

---

## 🚀 Cómo correr el proyecto localmente

1. Cloná el repositorio:
   ```bash
   git clone https://github.com/lucasledesmapadilla/boutique-financial.git
   cd boutique-financial
   ```

2. Instalá las dependencias:
   ```bash
   npm install
   ```

3. Iniciá el servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Para generar el build de producción:
   ```bash
   npm run build
   ```

---

## 📈 Motor cuantitativo (backend opcional)

La carpeta [`backend/`](backend/) tiene un motor de *Asset Allocation* dinámico (presupuesto por clase según el perfil, filtro de tendencia escalonado, ponderación inversa a la volatilidad y *volatility targeting*) con backtest walk-forward, expuesto con **FastAPI + SQLite**. Evalúa 24 ETFs de renta variable, renta fija, activos alternativos y liquidez (`SHY` como único refugio); cada uno entra recién cuando junta 200 ruedas de historia propia, sin rellenar hacia atrás. El rebalanceo es mensual, con una banda de no-operación de 5 puntos de peso para las posiciones abiertas (entradas y salidas se ejecutan siempre), y se compara contra un 60/40 (SPY/IEF) y contra el SPY, incluido un stress test en las crisis de 2008, 2020 y 2022. Con la API corriendo en local, la *Vista del Asesor* suma la asignación estratégica (objetivo del perfil) y la táctica (la de hoy), la comparación contra el 60/40 y el SPY, el stress test, la propuesta en PDF y el listado de clientes (protegido con clave). El sitio publicado funciona sin backend.

### Cómo arma la cartera

1. **Presupuesto estratégico por clase:** la renta variable recibe el máximo del perfil (`max_equity`); de lo que queda, un tercio va a alternativos (hasta 10%) y el resto a renta fija.
2. **Dentro de cada clase**, ponderación inversa a la volatilidad de 63 ruedas entre los ETFs con historia.
3. **Filtro de tendencia escalonado con histéresis:** cada ETF usa el 100% de su parte si su precio está sobre sus medias de 200 y de 126 ruedas, el 50% si está sobre una sola y nada si no está sobre ninguna. Cada media tiene una banda de ±2%: su lectura cambia de lado recién cuando el precio se aleja más de 2%, y dentro de la banda se mantiene la del cierre de mes anterior. Esa memoria sale de precios hasta ese cierre, así que no introduce datos futuros (`test_la_memoria_del_filtro_no_mira_el_futuro`).
4. **Topes y volatilidad:** máximo por activo y *volatility targeting* con la covarianza de 63 ruedas, que solo reduce (no hay apalancamiento).
5. **Piso mínimo operativo de 2%:** ninguna posición de riesgo queda por debajo de 2% de la cartera. Si la parte de un ETF no llega (también si el recorte de volatilidad la deja debajo, o si derivó por debajo entre rebalanceos), sale y su peso va a `SHY`, sin repartirse en su clase. Evita posiciones residuales de menos de 1% que suman costo y no cambian el riesgo (`test_ninguna_posicion_de_riesgo_queda_debajo_del_piso`).
6. **Remanente defensivo:** todo lo no invertido va a `SHY`. No se reparte entre los demás ETFs.

La tarjeta *Régimen de mercado actual* lee el mismo filtro: cuántos de los 23 activos de riesgo están al 100%, al 50% y al 0%, y cuáles con señal quedan afuera por el piso, así que nunca contradice la cantidad de ETFs en cartera. El régimen es Risk-On con `SPY` al 100% y una exposición media del filtro de al menos 50%, Risk-Off con `SPY` al 0% y menos de 50%, y Transición en los demás casos.

Antes de diciembre de 2026 la ponderación inversa a la volatilidad corría sobre los 23 activos de riesgo juntos: la renta fija, por ser menos volátil, se llevaba la mitad de la cartera en todos los perfiles, y el perfil agresivo (techo de volatilidad 15%) terminaba con una volatilidad realizada de 7,2%, casi igual que la del moderado. Con el presupuesto por clase, los perfiles se separan. La primera versión del filtro escalonado usaba la media de 50 ruedas sin banda y rotaba 342% anual en el perfil agresivo (compras + ventas); con la media de 126 y la histéresis bajó a 187%, con mejor Sharpe. El piso de 2% se agregó después de comparar, en walk-forward, rotar el presupuesto libre dentro de cada clase, pesos iguales y paridad de riesgo con covarianza Ledoit-Wolf: esas variantes subían el CAGR pero casi duplicaban la máxima caída y bajaban Sharpe y Sortino, también entre 2017 y 2026. El piso solo limpia las posiciones chicas:

| Perfil (techo de volatilidad) | CAGR | Volatilidad realizada | Sharpe | Sortino | Máx. caída | 2008 | COVID 2020 | 2022 | Rotación anual |
|---|---|---|---|---|---|---|---|---|---|
| Conservador (6%) | 4,2% | 4,0% | 0,65 | 0,89 | −8,6% | +8,1% | −2,5% | −6,9% | 168% |
| Moderado (10%) | 5,9% | 6,0% | 0,65 | 0,90 | −9,1% | +1,5% | −3,9% | −6,8% | 180% |
| Agresivo (15%) | 7,3% | 8,7% | 0,62 | 0,85 | −14,5% | −3,4% | −4,1% | −5,3% | 187% |
| 60/40 (SPY/IEF) | 8,2% | 10,6% | 0,60 | 0,85 | −32,6% | −24,1% | −9,4% | −17,1% | 25% |
| SPY | 10,9% | 18,8% | 0,53 | 0,74 | −55,2% | −46,0% | −19,4% | −17,7% | 4% |

Backtest del 31/07/2002 al 07/12/2026, con costos de 0,10% sobre lo operado. Sharpe y Sortino se miden sobre el retorno de `SHY`; el Sortino solo penaliza los días por debajo de `SHY`. La rotación suma compras y ventas (contando un solo lado es la mitad: 93% en el agresivo), e incluye la contrapartida en `SHY` de cada cambio en los activos de riesgo. La volatilidad realizada queda por debajo del techo porque el filtro de tendencia pasa a `SHY` justamente en los períodos más volátiles: aun sin ningún filtro, con el tope de 85% en renta variable y sin apalancamiento, el perfil agresivo no pasaría de 11,3%. Llegar a 15% exigiría apalancarse o sacar el filtro, y ninguna de las dos cosas se hizo.

**Por qué 2008 y 2022 no se parecen.** En 2008 la renta variable cayó mientras el Tesoro de EE.UU. subía (huida hacia la calidad): el filtro llevó las acciones a `SHY` y los bonos largos siguieron en tendencia, así que la parte de renta fija amortiguó. En 2022 cayeron juntos acciones y bonos por la suba de tasas: el filtro sacó a los dos, aunque con uno a tres meses de rezago. La renta fija quedó en cero desde febrero, y la histéresis evitó volver a comprar renta variable con el rebote del verano: de julio a octubre la cartera estuvo más de 90% en `SHY`. El refugio ante señales bajistas es solo liquidez de corto plazo, nunca bonos largos.

Desde la raíz del proyecto (PowerShell, con Python 3.13):

```powershell
python -m venv backend\venv
backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
backend\venv\Scripts\python.exe backend\update_data.py
backend\venv\Scripts\python.exe -m pytest backend
backend\venv\Scripts\python.exe backend\main.py
```

La API queda en `http://localhost:8000`; en otra terminal, `npm run dev` levanta la web. La URL para producción se configura en [`src/data/api.js`](src/data/api.js).

### Clave del asesor

`GET /api/submissions` exige el header `X-Advisor-Key`, que se valida contra la variable de entorno `ADVISOR_API_KEY`. En local sale de `backend/.env` (copia de [`backend/.env.example`](backend/.env.example), que trae una clave solo para desarrollo); la *Vista del Asesor* la pide una vez y la guarda en `sessionStorage`. Sin la variable definida, el listado responde 503.

En producción no uses la clave de ejemplo: generá una propia (`python -c "import secrets; print(secrets.token_urlsafe(32))"`), cargala como variable de entorno en el servidor y publicá la API solo con HTTPS. Es una autenticación básica de clave compartida, sin usuarios ni límite de intentos.

### Actualización automática de precios

Mientras está en marcha, la API mantiene los precios al día ([`backend/actualizador.py`](backend/actualizador.py)). Cada minuto revisa si `prices.parquet` se escribió antes del último cierre de Nueva York (17:30 de un día hábil); si es así, corre `update_data.py` en otro proceso, prepara los datos nuevos aparte y recién entonces los publica. El envío del formulario nunca espera la descarga: mientras tanto responde con los datos anteriores. Si la descarga falla, avisa en la terminal y reintenta en una hora. `GET /` muestra hasta qué fecha llegan los precios cargados y si falló la última descarga.

Se desactiva con `BFA_ACTUALIZAR_PRECIOS=0`; conviene hacerlo si la API corre con varios procesos o si ya usás una tarea programada.

### Tiempo de espera del formulario

Lo que depende de los precios y no del cliente se calcula una sola vez por versión de precios (la `Foto` de `backend/main.py`): las lecturas mensuales del mercado, las carteras de referencia 60/40 y SPY, el régimen y la lectura de hoy. Al cliente solo le queda su propio backtest, que depende de tres límites (volatilidad objetivo, máximo en renta variable y máximo por activo). El formulario puede producir un número finito de combinaciones (`quant_engine.limites_posibles()`), y apenas arranca la API un hilo en segundo plano las deja calculadas, de la más común a la menos común; lo mismo se hace con cada actualización de precios, antes de publicarla. Las respuestas se arman con el resultado ya serializado.

En la web, la portada y el botón del perfilador le piden `GET /` a la API (en segundo plano, sin datos y sin mostrar errores) para despertarla mientras la persona responde las 7 preguntas.

Nada de esto cambia ningún número: `backend/test_rendimiento.py` compara cada camino rápido, bit a bit, con una copia de lo que se calculaba antes.

### Despliegue de la API en Render

[`render.yaml`](render.yaml) describe el servicio (**New → Blueprint**, rama `main`). Para crearlo a mano como **Web Service**:

| Campo | Valor |
|---|---|
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt && (python update_data.py \|\| echo "Sin precios en el build")` |
| Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/` |
| `PYTHON_VERSION` | `3.13.5` |
| `ADVISOR_API_KEY` | una clave propia, larga y aleatoria |

El dominio `onrender.com` del servicio y la web de GitHub Pages ya quedan permitidos. Un dominio propio va en `BFA_ALLOWED_HOSTS`, y otros orígenes web en `BFA_CORS_ORIGINS`. Para que la web publicada use la API, poner su dirección en `URL_PRODUCCION` de [`src/data/api.js`](src/data/api.js) y desplegar desde `main`.

En el plan gratuito de Render el disco es efímero: **la base de clientes se borra en cada despliegue, reinicio o suspensión**. El servicio se suspende tras 15 minutos sin tráfico y tarda alrededor de un minuto en volver; la web espera hasta 75 s la respuesta al formulario. Para conservar los datos hace falta un plan con disco persistente (y `BFA_DB` apuntando a él) o una base externa.

#### Workflow de GitHub (opcional)

El workflow [`update_prices.yml`](.github/workflows/update_prices.yml) corre de lunes a viernes a las 22:30 UTC (después del cierre de EE.UU.), ejecuta `backend/update_data.py` y deja `prices.parquet` como artefacto `precios` de la corrida durante 7 días. No hace commits ni despliega nada.

Para activarlo:

1. Llevá el archivo a la rama por defecto (`main`): GitHub solo programa los workflows que están ahí.
2. En la pestaña **Actions** del repositorio, verificá que los workflows estén habilitados y probalo con **Actualizar precios → Run workflow**.
3. Hacé llegar el archivo al servidor de la API, de una de estas dos formas:
   - Descargar el artefacto desde el servidor (necesita [GitHub CLI](https://cli.github.com/) y un token con permiso de lectura de Actions), a un directorio temporal, y moverlo sobre `backend/data/prices.parquet`:
     ```bash
     gh run download --repo lucasledesmapadilla/boutique-financial --name precios --dir /tmp/precios
     mv /tmp/precios/prices.parquet backend/data/prices.parquet
     ```
   - O, si el servidor tiene su propio programador, correr ahí `python backend/update_data.py` con el mismo horario y prescindir del workflow.

La API detecta el archivo nuevo sin reiniciarse. GitHub puede demorar las corridas programadas y las desactiva en repositorios públicos tras 60 días sin actividad. En un repositorio público, además, cualquier usuario con sesión en GitHub puede descargar el artefacto.

---

## ⚠️ Aviso

Este proyecto es una **demostración de portafolio** con fines ilustrativos. Todos los datos, textos, perfiles de equipo, métricas y simulaciones de envío/agenda son ficticios. El resultado del perfilador es orientativo y no constituye asesoramiento financiero ni recomendación de inversión.

---

## 👤 Autor

Desarrollado por **Lucas Ledesma Padilla** — *Desarrollo Web & Automatización para todo tipo de rubro*.
