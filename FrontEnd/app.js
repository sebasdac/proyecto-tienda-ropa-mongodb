const API_BASE_URL = "http://127.0.0.1:5000";

const state = { token: sessionStorage.getItem("tienda_token") || "", view: "prendas" };

const content = document.querySelector("#content");
const viewTitle = document.querySelector("#view-title");
const addButton = document.querySelector("#add-button");
const loginModal = document.querySelector("#login-modal");
const prendaModal = document.querySelector("#prenda-modal");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
  })[character]);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) openLogin();
    throw new Error(data.error || `Error ${response.status}`);
  }
  return data;
}

function openLogin() {
  loginModal.classList.remove("hidden");
}

function closeLogin() {
  loginModal.classList.add("hidden");
}

function table(headers, rows) {
  if (!rows.length) return '<div class="empty">No hay registros disponibles.</div>';
  return `<div class="table-shell"><table><thead><tr>${headers.map(header => `<th>${header.label}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${headers.map(header => `<td>${header.html ? row[header.key] || "" : escapeHtml(row[header.key])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

async function loadPrendas() {
  content.innerHTML = '<div class="empty">Cargando prendas...</div>';
  try {
    const prendas = await apiRequest("/api/v1/prendas");
    const headers = [
      { label: "Nombre", key: "nombre" }, { label: "Categoría", key: "categoria" },
      { label: "Marca", key: "marca" }, { label: "Talla", key: "talla" },
      { label: "Color", key: "color" }, { label: "Precio", key: "precio" },
      { label: "Stock", key: "stock" }, { label: "Acciones", key: "actions", html: true }
    ];
    const rows = prendas.map(prenda => ({
      ...prenda,
      actions: `<div class="actions"><button class="table-button" data-edit="${escapeHtml(prenda._id)}">Editar</button><button class="table-button danger" data-delete="${escapeHtml(prenda._id)}">Eliminar</button></div>`
    }));
    content.innerHTML = table(headers, rows);
  } catch (error) {
    content.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

async function loadCollection(collection) {
  content.innerHTML = '<div class="empty">Cargando datos...</div>';
  const definitions = {
    usuarios: [
      { label: "Nombre", key: "nombre" }, { label: "Correo", key: "correo" }, { label: "Teléfono", key: "telefono" }
    ],
    marcas: [
      { label: "Nombre", key: "nombre" }, { label: "País", key: "pais" }, { label: "Activo", key: "activo" }
    ],
    ventas: [
      { label: "Fecha", key: "fecha" }, { label: "Cliente", key: "cliente" },
      { label: "Producto", key: "producto" }, { label: "Marca", key: "marca" },
      { label: "Cantidad", key: "cantidad" }, { label: "Total", key: "total" }
    ]
  };
  try {
    const rows = await apiRequest(`/api/v1/${collection}`);
    content.innerHTML = table(definitions[collection], rows);
  } catch (error) {
    content.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

async function loadReports() {
  content.innerHTML = '<div class="empty">Cargando reportes...</div>';
  try {
    const [marcas, stock, top] = await Promise.all([
      apiRequest("/api/v1/reportes/marcas-con-ventas"),
      apiRequest("/api/v1/reportes/prendas-vendidas-stock"),
      apiRequest("/api/v1/reportes/top-5-marcas")
    ]);

    content.innerHTML = `
      <div class="reports-grid">
        <article class="report-panel">
          <div class="report-heading"><h2>Marcas con ventas</h2><span>${marcas.length} marcas</span></div>
          ${table([{ label: "Marca", key: "marca" }], marcas)}
        </article>
        <article class="report-panel">
          <div class="report-heading"><h2>Top 5 marcas</h2><span>por unidades</span></div>
          ${table([{ label: "Marca", key: "marca" }, { label: "Cantidad", key: "cantidadVendida" }], top)}
        </article>
        <article class="report-panel wide">
          <div class="report-heading"><h2>Prendas vendidas y stock</h2><span>stock calculado</span></div>
          ${table([{ label: "Prenda", key: "prenda" }, { label: "Cantidad vendida", key: "cantidadVendida" }, { label: "Stock restante", key: "stockRestante" }], stock)}
        </article>
      </div>`;
  } catch (error) {
    content.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

function setView(view) {
  state.view = view;
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const titles = { prendas: "Prendas", usuarios: "Usuarios", marcas: "Marcas", ventas: "Ventas", reportes: "Reportes" };
  viewTitle.textContent = titles[view];
  addButton.hidden = view !== "prendas";
  if (view === "prendas") loadPrendas();
  else if (view === "reportes") loadReports();
  else loadCollection(view);
}

function openPrendaModal(prenda = null) {
  document.querySelector("#prenda-title").textContent = prenda ? "Editar prenda" : "Nueva prenda";
  document.querySelector("#prenda-id").value = prenda?._id || "";
  document.querySelector("#prenda-nombre").value = prenda?.nombre || "";
  document.querySelector("#prenda-categoria").value = prenda?.categoria || "";
  document.querySelector("#prenda-marca").value = prenda?.marca || "";
  document.querySelector("#prenda-talla").value = prenda?.talla || "";
  document.querySelector("#prenda-color").value = prenda?.color || "";
  document.querySelector("#prenda-precio").value = prenda?.precio ?? "";
  document.querySelector("#prenda-stock").value = prenda?.stock ?? "";
  prendaModal.classList.remove("hidden");
}

function closePrendaModal() {
  prendaModal.classList.add("hidden");
  document.querySelector("#prenda-form").reset();
}

async function savePrenda(event) {
  event.preventDefault();
  const id = document.querySelector("#prenda-id").value;
  const payload = {
    nombre: document.querySelector("#prenda-nombre").value.trim(),
    categoria: document.querySelector("#prenda-categoria").value.trim(),
    marca: document.querySelector("#prenda-marca").value.trim(),
    talla: document.querySelector("#prenda-talla").value.trim(),
    color: document.querySelector("#prenda-color").value.trim(),
    precio: Number(document.querySelector("#prenda-precio").value),
    stock: Number(document.querySelector("#prenda-stock").value)
  };

  try {
    await apiRequest(id ? `/api/v1/prendas/${id}` : "/api/v1/prendas", {
      method: id ? "PUT" : "POST", body: JSON.stringify(payload)
    });
    closePrendaModal();
    showToast(id ? "Prenda actualizada" : "Prenda creada");
    loadPrendas();
  } catch (error) {
    showToast(error.message);
  }
}

async function deletePrenda(id) {
  if (!confirm("¿Eliminar esta prenda?")) return;
  try {
    await apiRequest(`/api/v1/prendas/${id}`, { method: "DELETE" });
    showToast("Prenda eliminada");
    loadPrendas();
  } catch (error) {
    showToast(error.message);
  }
}

document.querySelector("#login-form").addEventListener("submit", async event => {
  event.preventEvent?.();
  event.preventDefault();
  const usuario = document.querySelector("#login-user").value;
  const contrasena = document.querySelector("#login-password").value;
  const errorElement = document.querySelector("#login-error");
  errorElement.textContent = "";

  try {
    const data = await fetch(`${API_BASE_URL}/api/v1/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, contrasena })
    }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No fue posible iniciar sesión");
      return result;
    });
    state.token = data.access_token;
    sessionStorage.setItem("tienda_token", state.token);
    closeLogin();
    setView(state.view);
  } catch (error) {
    errorElement.textContent = error.message;
  }
});

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
addButton.addEventListener("click", () => openPrendaModal());
document.querySelector("#close-prenda-modal").addEventListener("click", closePrendaModal);
document.querySelector("#cancel-prenda").addEventListener("click", closePrendaModal);
document.querySelector("#prenda-form").addEventListener("submit", savePrenda);

document.querySelector("#logout-button").addEventListener("click", () => {
  state.token = "";
  sessionStorage.removeItem("tienda_token");
  openLogin();
});

content.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    deletePrenda(deleteButton.dataset.delete);
  } else if (editButton) {
    try {
      const prenda = await apiRequest(`/api/v1/prendas/${editButton.dataset.edit}`);
      openPrendaModal(prenda);
    } catch (error) {
      showToast(error.message);
    }
  }
});

if (state.token) setView(state.view);
else openLogin();
