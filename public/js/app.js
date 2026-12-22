const API_URL = '/api/tareas';

const form = document.getElementById('task-form');
const formHeading = document.getElementById('form-heading');
const taskIdInput = document.getElementById('task-id');
const titleInput = document.getElementById('task-title');
const descInput = document.getElementById('task-description');
const priorityInput = document.getElementById('task-priority');
const statusInput = document.getElementById('task-status');
const dateInput = document.getElementById('task-date');
const btnSubmit = document.getElementById('btn-submit');
const btnCancelEdit = document.getElementById('btn-cancel-edit');

const tasksContainer = document.getElementById('tasks-container');
const filterSearch = document.getElementById('filter-search');
const filterStatus = document.getElementById('filter-status');
const filterPriority = document.getElementById('filter-priority');

const alertBox = document.getElementById('alert-box');
const alertMessage = document.getElementById('alert-message');
const alertClose = document.getElementById('alert-close');

const statTotal = document.getElementById('stat-total');
const statPendientes = document.getElementById('stat-pendientes');
const statProgreso = document.getElementById('stat-progreso');
const statCompletadas = document.getElementById('stat-completadas');

const connectionBadge = document.getElementById('connection-badge');
const btnInstall = document.getElementById('btn-install');

let tareasCache = [];
let deferredPrompt = null;

/**
 * Muestra un mensaje de alerta en la interfaz.
 */
function mostrarAlerta(mensaje, tipo = 'error') {
  alertBox.className = `alert alert-${tipo}`;
  alertMessage.textContent = mensaje;
  alertBox.hidden = false;
}

function ocultarAlerta() {
  alertBox.hidden = true;
}

alertClose.addEventListener('click', ocultarAlerta);

/**
 * Formatea el texto del estado para mostrarlo legible al usuario.
 */
function formatearEstado(estado) {
  const mapa = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completada: 'Completada'
  };
  return mapa[estado] || estado;
}

/**
 * Actualiza los contadores del resumen superior.
 */
function actualizarEstadisticas(tareas) {
  statTotal.textContent = tareas.length;
  statPendientes.textContent = tareas.filter((t) => t.estado === 'pendiente').length;
  statProgreso.textContent = tareas.filter((t) => t.estado === 'en_progreso').length;
  statCompletadas.textContent = tareas.filter((t) => t.estado === 'completada').length;
}

/**
 * Renderiza la lista de tareas aplicando los filtros de búsqueda, estado y prioridad.
 */
function renderizarTareas() {
  const texto = filterSearch.value.trim().toLowerCase();
  const estado = filterStatus.value;
  const prioridad = filterPriority.value;

  const filtradas = tareasCache.filter((t) => {
    const coincideTexto =
      t.titulo.toLowerCase().includes(texto) ||
      (t.descripcion && t.descripcion.toLowerCase().includes(texto));
    const coincideEstado = !estado || t.estado === estado;
    const coincidePrioridad = !prioridad || t.prioridad === prioridad;
    return coincideTexto && coincideEstado && coincidePrioridad;
  });

  if (filtradas.length === 0) {
    tasksContainer.innerHTML = '<p class="empty-state">No hay tareas que coincidan con los filtros actuales.</p>';
    return;
  }

  tasksContainer.innerHTML = '';

  filtradas.forEach((tarea) => {
    const article = document.createElement('article');
    article.className = `task-item${tarea.estado === 'completada' ? ' completed' : ''}`;

    const top = document.createElement('div');
    top.className = 'task-top';

    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = tarea.titulo;

    const badges = document.createElement('div');
    badges.className = 'task-badges';

    const pillPrio = document.createElement('span');
    pillPrio.className = `pill pill-${tarea.prioridad}`;
    pillPrio.textContent = `Prioridad: ${tarea.prioridad}`;

    const pillEst = document.createElement('span');
    pillEst.className = `pill pill-${tarea.estado}`;
    pillEst.textContent = formatearEstado(tarea.estado);

    badges.append(pillPrio, pillEst);
    top.append(title, badges);
    article.appendChild(top);

    if (tarea.descripcion) {
      const desc = document.createElement('p');
      desc.className = 'task-desc';
      desc.textContent = tarea.descripcion;
      article.appendChild(desc);
    }

    const bottom = document.createElement('div');
    bottom.className = 'task-bottom';

    const meta = document.createElement('span');
    meta.className = 'task-meta';
    meta.textContent = tarea.fechaLimite ? `Fecha límite: ${tarea.fechaLimite}` : 'Sin fecha límite';

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    if (tarea.estado !== 'completada') {
      const btnComplete = document.createElement('button');
      btnComplete.type = 'button';
      btnComplete.className = 'btn btn-outline btn-sm';
      btnComplete.textContent = 'Completar';
      btnComplete.addEventListener('click', () => cambiarEstadoRapido(tarea));
      actions.appendChild(btnComplete);
    }

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn btn-outline btn-sm';
    btnEdit.textContent = 'Editar';
    btnEdit.addEventListener('click', () => cargarEnFormulario(tarea));

    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'btn btn-danger btn-sm';
    btnDelete.textContent = 'Eliminar';
    btnDelete.addEventListener('click', () => eliminarTarea(tarea.id));

    actions.append(btnEdit, btnDelete);
    bottom.append(meta, actions);
    article.appendChild(bottom);

    tasksContainer.appendChild(article);
  });
}

/**
 * Obtiene todas las tareas desde la API REST.
 */
async function cargarTareas() {
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) {
      throw new Error(`Error del servidor (${respuesta.status})`);
    }
    const datos = await respuesta.json();
    tareasCache = Array.isArray(datos) ? datos : [];
    actualizarEstadisticas(tareasCache);
    renderizarTareas();
  } catch (error) {
    mostrarAlerta('No se pudo conectar con el servidor para cargar las tareas. Verifica que Node.js esté ejecutándose.', 'error');
    tasksContainer.innerHTML = '<p class="empty-state">Error de conexión con la API.</p>';
  }
}

/**
 * Registra o actualiza una tarea según si existe un ID en el formulario.
 */
async function guardarTarea(event) {
  event.preventDefault();
  ocultarAlerta();

  const id = taskIdInput.value;
  const payload = {
    titulo: titleInput.value.trim(),
    descripcion: descInput.value.trim(),
    prioridad: priorityInput.value,
    estado: statusInput.value,
    fechaLimite: dateInput.value
  };

  if (!payload.titulo) {
    mostrarAlerta('El título de la tarea es obligatorio.', 'warning');
    titleInput.focus();
    return;
  }

  const esEdicion = Boolean(id);
  const url = esEdicion ? `${API_URL}/${id}` : API_URL;
  const metodo = esEdicion ? 'PUT' : 'POST';

  try {
    const respuesta = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await respuesta.json();
    if (!respuesta.ok) {
      const detalle = Array.isArray(data.detalles) ? ` ${data.detalles.join(' ')}` : '';
      mostrarAlerta((data.error || 'No se pudo guardar la tarea.') + detalle, 'error');
      return;
    }

    limpiarFormulario();
    mostrarAlerta(esEdicion ? 'Tarea actualizada correctamente.' : 'Tarea registrada correctamente.', 'success');
    await cargarTareas();
  } catch (error) {
    mostrarAlerta('Error de conexión: no se pudo comunicar con el servidor.', 'error');
  }
}

/**
 * Marca rápidamente una tarea como completada mediante PUT.
 */
async function cambiarEstadoRapido(tarea) {
  try {
    const respuesta = await fetch(`${API_URL}/${tarea.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: 'completada' })
    });

    const data = await respuesta.json();
    if (!respuesta.ok) {
      mostrarAlerta(data.error || 'No se pudo actualizar el estado.', 'error');
      return;
    }

    mostrarAlerta('Tarea marcada como completada.', 'success');
    await cargarTareas();
  } catch (error) {
    mostrarAlerta('No se pudo conectar con el servidor para actualizar la tarea.', 'error');
  }
}

/**
 * Elimina una tarea mediante DELETE.
 */
async function eliminarTarea(id) {
  try {
    const respuesta = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    const data = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAlerta(data.error || 'No se pudo eliminar la tarea.', 'error');
      return;
    }

    if (taskIdInput.value === String(id)) {
      limpiarFormulario();
    }

    mostrarAlerta('Tarea eliminada correctamente.', 'success');
    await cargarTareas();
  } catch (error) {
    mostrarAlerta('Error de conexión: no se pudo eliminar la tarea en el servidor.', 'error');
  }
}

function cargarEnFormulario(tarea) {
  taskIdInput.value = tarea.id;
  titleInput.value = tarea.titulo;
  descInput.value = tarea.descripcion || '';
  priorityInput.value = tarea.prioridad;
  statusInput.value = tarea.estado;
  dateInput.value = tarea.fechaLimite || '';

  formHeading.textContent = `Editar tarea #${tarea.id}`;
  btnSubmit.textContent = 'Actualizar tarea';
  btnCancelEdit.hidden = false;
  titleInput.focus();
}

function limpiarFormulario() {
  form.reset();
  taskIdInput.value = '';
  formHeading.textContent = 'Nueva tarea';
  btnSubmit.textContent = 'Guardar tarea';
  btnCancelEdit.hidden = true;
}

form.addEventListener('submit', guardarTarea);
btnCancelEdit.addEventListener('click', limpiarFormulario);
filterSearch.addEventListener('input', renderizarTareas);
filterStatus.addEventListener('change', renderizarTareas);
filterPriority.addEventListener('change', renderizarTareas);

// Indicador de estado en línea / sin conexión
function actualizarEstadoRed() {
  if (navigator.onLine) {
    connectionBadge.textContent = 'En línea';
    connectionBadge.className = 'badge badge-online';
  } else {
    connectionBadge.textContent = 'Sin conexión (caché)';
    connectionBadge.className = 'badge badge-offline';
    mostrarAlerta('Estás sin conexión. Se muestra la versión en caché de la aplicación.', 'warning');
  }
}

window.addEventListener('online', () => {
  actualizarEstadoRed();
  cargarTareas();
});
window.addEventListener('offline', actualizarEstadoRed);

// Soporte de instalación PWA
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  btnInstall.hidden = false;
});

btnInstall.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  btnInstall.hidden = true;
});

// Registro del Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}

// Carga inicial
actualizarEstadoRed();
cargarTareas();
