# Túnel de Viento Interactivo: Laboratorio Virtual del Principio de Bernoulli

Este es un proyecto web completo e interactivo que simula un **Túnel de Viento Venturi** diseñado para exposiciones de física, demostraciones escolares y laboratorios universitarios. La simulación permite a los usuarios interactuar con las propiedades físicas de un fluido y ver el impacto directo en la velocidad, la presión y el comportamiento de objetos suspendidos (como una pelota de ping-pong) en tiempo real.

---

## 1. Descripción del Experimento

El laboratorio virtual consta de un tubo Venturi horizontal simétrico. A través de él, se visualiza el flujo de aire representado por partículas dinámicas.

### Características Principales:
* **Visualización Dinámica:** Las partículas aceleran o desaceleran automáticamente al entrar y salir del estrechamiento (garganta), siguiendo los principios reales de la conservación de la masa.
* **Manómetros de Presión en Vivo:** Tres columnas verticales (manómetros) muestran la presión estática local en el canal de entrada, la garganta y la salida. El nivel de fluido de las columnas sube y baja dinámicamente según la presión calculada.
* **Colorización por Presión:** La zona de alta presión se destaca con colores cálidos (naranjas/rojos) y la zona de baja presión con colores fríos (celestes/azules).
* **Pelota de Ping-Pong Flotante (Efecto Coandă / Bernoulli):** Al lado del tubo, un soplador vertical suspende una pelota de ping-pong. La altura de suspensión de la pelota responde de forma suave y realista al aumento de velocidad del flujo.
* **Modo Exposición:** Optimiza la interfaz para proyectores o pantallas grandes de exposición, ampliando el tamaño de la simulación, de las fórmulas y de los datos numéricos, al mismo tiempo que simplifica los textos explicativos redundantes.

---

## 2. El Principio de Bernoulli

El **Principio de Bernoulli** establece que, en un fluido ideal (sin viscosidad ni rozamiento) en régimen de circulación por un conducto cerrado, la energía total del fluido permanece constante a lo largo de su recorrido.

### Explicación Física:
1. **Continuidad:** Al reducirse la sección transversal del tubo en el centro (garganta), el fluido debe moverse más rápido para que la misma cantidad de masa pase por unidad de tiempo.
2. **Conservación de la Energía:** Al aumentar la velocidad (energía cinética), otra forma de energía debe disminuir para mantener constante la energía total del sistema. Esta energía es la energía de presión (presión estática).
3. **Resultado:** En el estrechamiento del tubo, la velocidad es **máxima** y la presión es **mínima**.

---

## 3. Fórmulas Matemáticas Utilizadas

### Ecuación General de Bernoulli:
$$P + \frac{1}{2}\rho v^2 + \rho gh = \text{constante}$$

Donde:
* $P$ = Presión estática (Pa)
* $\rho$ = Densidad del fluido ($\text{kg/m}^3$)
* $v$ = Velocidad del fluido ($\text{m/s}$)
* $g$ = Aceleración de la gravedad ($\text{m/s}^2$)
* $h$ = Altura geométrica sobre un nivel de referencia ($\text{m}$)

### Simplificación Horizontal ($h_1 = h_2$):
Dado que el tubo Venturi es completamente horizontal y la variación de altura es nula, el término de energía potencial gravitatoria ($\rho gh$) se cancela en ambos lados:
$$P_1 + \frac{1}{2}\rho v_1^2 = P_2 + \frac{1}{2}\rho v_2^2$$

### Despeje de la Presión en la Zona Estrecha ($P_2$):
$$P_2 = P_1 + \frac{1}{2}\rho(v_1^2 - v_2^2)$$

### Cálculo de Velocidad por Continuidad:
$$v_2 = \frac{v_1}{\text{throatRatio}}$$

Donde `throatRatio` es el coeficiente decimal del diámetro de la zona estrecha respecto a la zona ancha.

---

## 4. Instrucciones para Ejecutar Localmente

Sigue estos pasos sencillos para clonar y ejecutar el laboratorio en tu máquina:

### Requisitos Previos:
Tener instalado [Node.js](https://nodejs.org/) (versión 18 o superior recomendada).

### Pasos:

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   *Esto abrirá el servidor local, usualmente en `http://localhost:5173`. Abre esa URL en tu navegador.*

---

## 5. Instrucciones para Generar la Versión de Producción

Para compilar y empaquetar el proyecto optimizado para la web:

```bash
npm run build
```
*Este comando generará una carpeta llamada `dist/` en la raíz del proyecto, que contiene el HTML, CSS y JavaScript minificados listos para ser servidos.*

---

## 6. Instrucciones para Desplegar en Render (Static Site)

Para publicar de forma totalmente gratuita tu Laboratorio Virtual en Render como un sitio estático:

1. **Sube tu código a GitHub:**
   Crea un repositorio en tu cuenta de GitHub y sube todos los archivos de este proyecto (excluyendo la carpeta `node_modules`).

2. **Inicia sesión en Render:**
   Entra a [Render](https://render.com/) y accede a tu panel.

3. **Crear un nuevo sitio estático:**
   * Haz clic en **New +** y selecciona **Static Site**.
   * Conecta tu cuenta de GitHub y selecciona el repositorio de `bernoulli-lab`.

4. **Configura los parámetros del sitio:**
   * **Name:** `bernoulli-lab` (o el de tu preferencia).
   * **Branch:** `main` (o tu rama principal).
   * **Build Command:** `npm run build`
   * **Publish Directory:** `dist`

5. **Desplegar:**
   * Haz clic en **Create Static Site**.
   * Render compilará tu aplicación y te dará una URL pública (ejemplo: `bernoulli-lab.onrender.com`) en cuestión de segundos.
