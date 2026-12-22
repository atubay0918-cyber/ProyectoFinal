# Gestor de Tareas — Proyecto Final DBP

Aplicación web progresiva (PWA) para la gestión de tareas académicas y personales, desarrollada con **Node.js**, **Express** y un front-end en **HTML5, CSS3 y JavaScript** conectado mediante `fetch` a una API REST.

## Autor

- **Nombre:** Anthony David Tubay Reyes
- **Usuario de GitHub:** `atubay0918-cyber`
- **Repositorio:** [https://github.com/atubay0918-cyber/ProyectoFinal](https://github.com/atubay0918-cyber/ProyectoFinal)

## Características principales

- **Back-end REST con Node.js y Express:**
  - Entrega de archivos estáticos desde la carpeta `public/`.
  - Persistencia de tareas en `data/tareas.json`.
  - Validación de datos en el servidor y respuestas HTTP estándar (`200`, `201`, `400`, `404`).
- **Front-end conectado con `fetch` (`async/await`):**
  - Operaciones CRUD completas: listar, filtrar, registrar, editar, completar rápidamente y eliminar tareas.
  - Mensajes claros de éxito y error (validación, registro inexistente o servidor detenido).
  - Diseño adaptable (responsive) para escritorio y dispositivos móviles, cumpliendo estándares W3C.
- **Valor agregado (PWA):**
  - Archivo `manifest.webmanifest` e íconos para instalación en escritorio y móvil.
  - Service Worker (`public/sw.js`) para funcionamiento sin conexión mediante caché del App Shell y respaldo de consultas `GET /api/tareas`.

## Requisitos previos

- [Node.js](https://nodejs.org/) v18 o superior
- `npm` (incluido con Node.js)

## Instrucciones de ejecución

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/atubay0918-cyber/ProyectoFinal.git
   cd ProyectoFinal
   ```

2. Instalar las dependencias:
   ```bash
   npm install
   ```

3. Iniciar el servidor:
   ```bash
   node server.js
   ```

4. Abrir en el navegador:
   ```text
   http://localhost:3000
   ```

## Endpoints de la API (`/api/tareas`)

| Método | Ruta | Descripción | Respuesta exitosa | Errores posibles |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/tareas` | Lista todas las tareas (acepta `?estado=` y `?prioridad=`) | `200 OK` y arreglo JSON | — |
| `GET` | `/api/tareas/:id` | Obtiene una tarea por su ID | `200 OK` y objeto JSON | `400` si ID inválido, `404` si no existe |
| `POST` | `/api/tareas` | Registra una nueva tarea | `201 Created` y objeto creado | `400` si faltan datos o son inválidos |
| `PUT` | `/api/tareas/:id` | Actualiza una tarea existente | `200 OK` y objeto actualizado | `400` si datos inválidos, `404` si no existe |
| `DELETE` | `/api/tareas/:id` | Elimina una tarea por su ID | `200 OK` y confirmación JSON | `400` si ID inválido, `404` si no existe |
