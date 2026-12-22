const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'tareas.json');

const PRIORIDADES_VALIDAS = ['alta', 'media', 'baja'];
const ESTADOS_VALIDOS = ['pendiente', 'en_progreso', 'completada'];

// Middlewares globales
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Manejo de JSON malformado en el cuerpo de la petición
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo de la petición no es un JSON válido.'
    });
  }
  next(err);
});

/**
 * Lee las tareas almacenadas en el archivo JSON.
 */
function leerTareas() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
      fs.writeFileSync(DATA_FILE, '[]', 'utf8');
      return [];
    }
    const contenido = fs.readFileSync(DATA_FILE, 'utf8');
    const datos = JSON.parse(contenido);
    return Array.isArray(datos) ? datos : [];
  } catch (error) {
    console.error('Error al leer el archivo de tareas:', error);
    return [];
  }
}

/**
 * Guarda el arreglo de tareas en el archivo JSON.
 */
function guardarTareas(tareas) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(tareas, null, 2), 'utf8');
}

/**
 * Valida los campos de una tarea para creación (POST) o actualización (PUT).
 */
function validarDatosTarea(body, esActualizacion = false) {
  const errores = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Se esperaba un objeto JSON con los datos de la tarea.'];
  }

  if (!esActualizacion || body.titulo !== undefined) {
    if (typeof body.titulo !== 'string' || body.titulo.trim().length === 0) {
      errores.push('El campo "titulo" es obligatorio y debe ser un texto no vacío.');
    } else if (body.titulo.trim().length > 120) {
      errores.push('El campo "titulo" no puede superar los 120 caracteres.');
    }
  }

  if (body.descripcion !== undefined) {
    if (typeof body.descripcion !== 'string') {
      errores.push('El campo "descripcion" debe ser una cadena de texto.');
    } else if (body.descripcion.trim().length > 500) {
      errores.push('El campo "descripcion" no puede superar los 500 caracteres.');
    }
  }

  if (body.prioridad !== undefined) {
    if (!PRIORIDADES_VALIDAS.includes(body.prioridad)) {
      errores.push(`La prioridad debe ser una de: ${PRIORIDADES_VALIDAS.join(', ')}.`);
    }
  }

  if (body.estado !== undefined) {
    if (!ESTADOS_VALIDOS.includes(body.estado)) {
      errores.push(`El estado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}.`);
    }
  }

  if (body.fechaLimite !== undefined && body.fechaLimite !== '') {
    const fechaRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (typeof body.fechaLimite !== 'string' || !fechaRegex.test(body.fechaLimite)) {
      errores.push('El campo "fechaLimite" debe tener el formato YYYY-MM-DD.');
    }
  }

  return errores;
}

// GET /api/tareas - Listar todas las tareas (con filtros opcionales)
app.get('/api/tareas', (req, res) => {
  let tareas = leerTareas();
  const { estado, prioridad } = req.query;

  if (estado) {
    tareas = tareas.filter((t) => t.estado === estado);
  }
  if (prioridad) {
    tareas = tareas.filter((t) => t.prioridad === prioridad);
  }

  res.status(200).json(tareas);
});

// GET /api/tareas/:id - Obtener una tarea por ID
app.get('/api/tareas/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
  }

  const tareas = leerTareas();
  const tarea = tareas.find((t) => t.id === id);

  if (!tarea) {
    return res.status(404).json({ error: `No se encontró la tarea con id ${id}.` });
  }

  res.status(200).json(tarea);
});

// POST /api/tareas - Registrar una nueva tarea
app.post('/api/tareas', (req, res) => {
  const errores = validarDatosTarea(req.body, false);
  if (errores.length > 0) {
    return res.status(400).json({
      error: 'Datos de entrada inválidos.',
      detalles: errores
    });
  }

  const tareas = leerTareas();
  const nuevoId = tareas.length > 0 ? Math.max(...tareas.map((t) => t.id)) + 1 : 1;

  const nuevaTarea = {
    id: nuevoId,
    titulo: req.body.titulo.trim(),
    descripcion: req.body.descripcion ? req.body.descripcion.trim() : '',
    prioridad: req.body.prioridad || 'media',
    estado: req.body.estado || 'pendiente',
    fechaLimite: req.body.fechaLimite || '',
    creadaEn: new Date().toISOString()
  };

  tareas.push(nuevaTarea);
  guardarTareas(tareas);

  res.status(201).json(nuevaTarea);
});

// PUT /api/tareas/:id - Actualizar una tarea existente
app.put('/api/tareas/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
  }

  const tareas = leerTareas();
  const indice = tareas.findIndex((t) => t.id === id);

  if (indice === -1) {
    return res.status(404).json({ error: `No se encontró la tarea con id ${id}.` });
  }

  const errores = validarDatosTarea(req.body, true);
  if (errores.length > 0) {
    return res.status(400).json({
      error: 'Datos de actualización inválidos.',
      detalles: errores
    });
  }

  const tareaActual = tareas[indice];
  const tareaActualizada = {
    ...tareaActual,
    titulo: req.body.titulo !== undefined ? req.body.titulo.trim() : tareaActual.titulo,
    descripcion: req.body.descripcion !== undefined ? req.body.descripcion.trim() : tareaActual.descripcion,
    prioridad: req.body.prioridad !== undefined ? req.body.prioridad : tareaActual.prioridad,
    estado: req.body.estado !== undefined ? req.body.estado : tareaActual.estado,
    fechaLimite: req.body.fechaLimite !== undefined ? req.body.fechaLimite : tareaActual.fechaLimite,
    actualizadaEn: new Date().toISOString()
  };

  tareas[indice] = tareaActualizada;
  guardarTareas(tareas);

  res.status(200).json(tareaActualizada);
});

// DELETE /api/tareas/:id - Eliminar una tarea
app.delete('/api/tareas/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'El identificador debe ser un número entero positivo.' });
  }

  const tareas = leerTareas();
  const indice = tareas.findIndex((t) => t.id === id);

  if (indice === -1) {
    return res.status(404).json({ error: `No se encontró la tarea con id ${id}.` });
  }

  const [eliminada] = tareas.splice(indice, 1);
  guardarTareas(tareas);

  res.status(200).json({
    mensaje: 'Tarea eliminada correctamente.',
    tarea: eliminada
  });
});

// Iniciar servidor solo cuando se ejecuta directamente
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  });
}

module.exports = app;
