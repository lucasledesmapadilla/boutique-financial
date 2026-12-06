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

La carpeta [`backend/`](backend/) tiene un motor de *Asset Allocation* dinámico (filtro de tendencia, ponderación inversa a la volatilidad y *volatility targeting*) con backtest walk-forward, expuesto con **FastAPI + SQLite**. Con la API corriendo en local, la *Vista del Asesor* suma la asignación sugerida, el backtest y el listado de clientes. El sitio publicado funciona sin backend.

Desde la raíz del proyecto (PowerShell, con Python 3.13):

```powershell
python -m venv backend\venv
backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\venv\Scripts\python.exe backend\update_data.py
backend\venv\Scripts\python.exe -m pytest backend
backend\venv\Scripts\python.exe backend\main.py
```

La API queda en `http://localhost:8000`; en otra terminal, `npm run dev` levanta la web. La URL para producción se configura en [`src/data/api.js`](src/data/api.js). `GET /api/submissions` no tiene autenticación: no publiques la API sin agregarla.

---

## ⚠️ Aviso

Este proyecto es una **demostración de portafolio** con fines ilustrativos. Todos los datos, textos, perfiles de equipo, métricas y simulaciones de envío/agenda son ficticios. El resultado del perfilador es orientativo y no constituye asesoramiento financiero ni recomendación de inversión.

---

## 👤 Autor

Desarrollado por **Lucas Ledesma Padilla** — *Desarrollo Web & Automatización para todo tipo de rubro*.
