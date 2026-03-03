const API = 'http://localhost:3000/api';

const state = {
  products:  { page: 1, limit: 10, category: '' },
  suppliers: { page: 1, limit: 10 },
  orders:    { page: 1, limit: 10 },
  modal:     { mode: null, entity: null, id: null },
};

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'API error');
  return json;
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value || 0);
}

function formatDate(str) {
  if (!str) return '—';
  return new Date(str).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className   = `toast ${type}`;
  setTimeout(() => { toast.className = 'toast hidden'; }, 3000);
}

function setLoading(tbodyId, cols) {
  document.getElementById(tbodyId).innerHTML =
    `<tr><td colspan="${cols}" class="loading">Loading...</td></tr>`;
}

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const section = link.dataset.section;

    document.querySelectorAll('.nav-link').forEach((l) => l.classList.remove('active'));
    document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));

    link.classList.add('active');
    document.getElementById(`section-${section}`).classList.add('active');

    if (section === 'products')  loadProducts();
    if (section === 'suppliers') loadSuppliers();
    if (section === 'orders')    loadOrders();
    if (section === 'analytics') loadAnalyticsSuppliers();
  });
});

async function loadProducts() {
  setLoading('tbody-products', 8);
  try {
    const { page, limit, category } = state.products;
    const query = new URLSearchParams({ page, limit, ...(category && { category }) });
    const res   = await apiFetch(`/products?${query}`);

    const tbody = document.getElementById('tbody-products');
    if (!res.data.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="loading">No products found.</td></tr>';
      return;
    }

    tbody.innerHTML = res.data.map((p) => `
      <tr>
        <td>${p.product_id}</td>
        <td><code>${p.sku}</code></td>
        <td>${p.name}</td>
        <td>${formatCurrency(p.unit_price)}</td>
        <td>${p.stock_quantity}</td>
        <td>${p.category?.name || '—'}</td>
        <td>${p.supplier?.name || '—'}</td>
        <td>
          <button class="btn btn--secondary btn--sm" onclick="openEditProduct(${p.product_id})">Edit</button>
          <button class="btn btn--danger btn--sm"    onclick="deleteProduct(${p.product_id}, '${p.name}')">Delete</button>
        </td>
      </tr>
    `).join('');

    renderPagination('pagination-products', res.pagination, (newPage) => {
      state.products.page = newPage;
      loadProducts();
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('btn-filter-products').addEventListener('click', () => {
  state.products.category = document.getElementById('filter-category').value.trim();
  state.products.page     = 1;
  loadProducts();
});

document.getElementById('btn-clear-filter').addEventListener('click', () => {
  state.products.category = '';
  state.products.page     = 1;
  document.getElementById('filter-category').value = '';
  loadProducts();
});

document.getElementById('btn-new-product').addEventListener('click', () => {
  openModal('Create Product', buildProductForm(), async () => {
    const data = getFormData('modal-form');
    await apiFetch('/products', { method: 'POST', body: JSON.stringify(data) });
    showToast('Product created successfully!');
    loadProducts();
  });
});

async function openEditProduct(id) {
  const res  = await apiFetch(`/products/${id}`);
  const p    = res.data;
  openModal('Edit Product', buildProductForm(p), async () => {
    const data = getFormData('modal-form');
    await apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    showToast('Product updated!');
    loadProducts();
  });
}

async function deleteProduct(id, name) {
  if (!confirm(`Delete product "${name}"?`)) return;
  try {
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    showToast(`"${name}" deleted.`);
    loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function buildProductForm(p = {}) {
  return `
    <form id="modal-form">
      <div class="form-group">
        <label>SKU</label>
        <input class="input" name="sku" value="${p.sku || ''}" placeholder="SKU-001" ${p.sku ? 'readonly' : ''} required />
      </div>
      <div class="form-group">
        <label>Name</label>
        <input class="input" name="name" value="${p.name || ''}" placeholder="Product name" required />
      </div>
      <div class="form-group">
        <label>Unit Price</label>
        <input class="input" name="unit_price" type="number" step="0.01" value="${p.unit_price || ''}" placeholder="0.00" required />
      </div>
      <div class="form-group">
        <label>Stock Quantity</label>
        <input class="input" name="stock_quantity" type="number" value="${p.stock_quantity ?? 0}" placeholder="0" />
      </div>
      <div class="form-group">
        <label>Category ID</label>
        <input class="input" name="category_id" type="number" value="${p.category_id || ''}" placeholder="1" required />
      </div>
      <div class="form-group">
        <label>Supplier ID</label>
        <input class="input" name="supplier_id" type="number" value="${p.supplier_id || ''}" placeholder="1" required />
      </div>
    </form>
  `;
}

async function loadSuppliers() {
  setLoading('tbody-suppliers', 5);
  try {
    const { page, limit } = state.suppliers;
    const res = await apiFetch(`/suppliers?page=${page}&limit=${limit}`);

    const tbody = document.getElementById('tbody-suppliers');
    if (!res.data.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="loading">No suppliers found.</td></tr>';
      return;
    }

    tbody.innerHTML = res.data.map((s) => `
      <tr>
        <td>${s.supplier_id}</td>
        <td>${s.name}</td>
        <td>${s.contact_info || '—'}</td>
        <td>${formatDate(s.created_at)}</td>
        <td>
          <button class="btn btn--secondary btn--sm" onclick="openEditSupplier(${s.supplier_id})">Edit</button>
          <button class="btn btn--danger btn--sm"    onclick="deleteSupplier(${s.supplier_id}, '${s.name}')">Delete</button>
        </td>
      </tr>
    `).join('');

    renderPagination('pagination-suppliers', res.pagination, (newPage) => {
      state.suppliers.page = newPage;
      loadSuppliers();
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('btn-new-supplier').addEventListener('click', () => {
  openModal('Create Supplier', buildSupplierForm(), async () => {
    const data = getFormData('modal-form');
    await apiFetch('/suppliers', { method: 'POST', body: JSON.stringify(data) });
    showToast('Supplier created!');
    loadSuppliers();
  });
});

async function openEditSupplier(id) {
  const res = await apiFetch(`/suppliers/${id}`);
  const s   = res.data;
  openModal('Edit Supplier', buildSupplierForm(s), async () => {
    const data = getFormData('modal-form');
    await apiFetch(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    showToast('Supplier updated!');
    loadSuppliers();
  });
}

async function deleteSupplier(id, name) {
  if (!confirm(`Delete supplier "${name}"?`)) return;
  try {
    await apiFetch(`/suppliers/${id}`, { method: 'DELETE' });
    showToast(`"${name}" deleted.`);
    loadSuppliers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function buildSupplierForm(s = {}) {
  return `
    <form id="modal-form">
      <div class="form-group">
        <label>Name</label>
        <input class="input" name="name" value="${s.name || ''}" placeholder="Supplier name" required />
      </div>
      <div class="form-group">
        <label>Contact Info</label>
        <input class="input" name="contact_info" value="${s.contact_info || ''}" placeholder="email or phone" />
      </div>
    </form>
  `;
}

async function loadOrders() {
  setLoading('tbody-orders', 6);
  try {
    const { page, limit } = state.orders;
    const res = await apiFetch(`/orders?page=${page}&limit=${limit}`);

    const tbody = document.getElementById('tbody-orders');
    if (!res.data.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="loading">No orders found.</td></tr>';
      return;
    }

    tbody.innerHTML = res.data.map((o) => {
      const total = (o.items || []).reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
      return `
        <tr>
          <td>${o.order_id}</td>
          <td><code>${o.transaction_ref || '—'}</code></td>
          <td>${o.customer?.full_name || '—'}</td>
          <td>${formatDate(o.order_date)}</td>
          <td><span class="badge badge--${o.status}">${o.status}</span></td>
          <td>${formatCurrency(total)}</td>
        </tr>
      `;
    }).join('');

    renderPagination('pagination-orders', res.pagination, (newPage) => {
      state.orders.page = newPage;
      loadOrders();
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadAnalyticsSuppliers() {
  setLoading('tbody-analytics-suppliers', 4);
  try {
    const res   = await apiFetch('/analytics/suppliers');
    const tbody = document.getElementById('tbody-analytics-suppliers');
    tbody.innerHTML = res.data.map((s) => `
      <tr>
        <td>${s.supplier_name}</td>
        <td>${s.total_items_sold || 0}</td>
        <td>${formatCurrency(s.total_revenue)}</td>
        <td>${formatCurrency(s.inventory_value)}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('btn-load-top-products').addEventListener('click', async () => {
  const category = document.getElementById('filter-top-category').value.trim();
  setLoading('tbody-top-products', 5);
  try {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    const res   = await apiFetch(`/analytics/top-products${query}`);
    document.getElementById('tbody-top-products').innerHTML = res.data.map((p) => `
      <tr>
        <td><code>${p.sku}</code></td>
        <td>${p.product_name}</td>
        <td>${p.category}</td>
        <td>${p.total_units_sold}</td>
        <td>${formatCurrency(p.total_revenue)}</td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(err.message, 'error');
    document.getElementById('tbody-top-products').innerHTML =
      `<tr><td colspan="5" class="loading">${err.message}</td></tr>`;
  }
});

document.getElementById('btn-load-customer').addEventListener('click', async () => {
  const id  = document.getElementById('input-customer-id').value.trim();
  const div = document.getElementById('customer-history-result');
  if (!id) return showToast('Enter a customer ID.', 'error');

  div.innerHTML = '<p class="text-muted">Loading...</p>';
  try {
    const res = await apiFetch(`/analytics/customer/${id}`);
    div.innerHTML = `
      <p class="mt-1"><strong>Customer ID:</strong> ${res.customer_id} &nbsp;|&nbsp;
      <strong>Total Orders:</strong> ${res.total_orders} &nbsp;|&nbsp;
      <strong>Total Spent:</strong> ${formatCurrency(res.total_spent)}</p>
      ${res.data.map((o) => `
        <div class="history-order mt-2">
          <div class="history-order__header">
            <span><strong>${o.transaction_ref}</strong> — ${formatDate(o.order_date)}</span>
            <span>${formatCurrency(o.order_total)}</span>
          </div>
          <table class="table">
            <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
            <tbody>
              ${o.items.map((i) => `
                <tr>
                  <td><code>${i.sku}</code></td>
                  <td>${i.product_name}</td>
                  <td>${i.category}</td>
                  <td>${i.quantity}</td>
                  <td>${formatCurrency(i.unit_price_at_sale)}</td>
                  <td>${formatCurrency(i.subtotal)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `).join('')}
    `;
  } catch (err) {
    div.innerHTML = `<p class="text-muted">${err.message}</p>`;
    showToast(err.message, 'error');
  }
});

document.getElementById('input-csv').addEventListener('change', (e) => {
  const file = e.target.files[0];
  document.getElementById('file-name-label').textContent = file
    ? `Selected: ${file.name}`
    : '';
});

document.getElementById('btn-migrate').addEventListener('click', async () => {
  const file = document.getElementById('input-csv').files[0];
  const resultDiv = document.getElementById('migration-result');

  if (!file) return showToast('Please select a CSV file first.', 'error');

  const btn = document.getElementById('btn-migrate');
  btn.disabled    = true;
  btn.textContent = '⏳ Migrating...';
  resultDiv.className = 'migration-result hidden';

  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API}/migrate`, { method: 'POST', body: formData });
    const json = await res.json();

    resultDiv.className   = 'migration-result';
    resultDiv.textContent = JSON.stringify(json, null, 2);
    showToast('Migration completed!', 'success');
  } catch (err) {
    resultDiv.className   = 'migration-result error';
    resultDiv.textContent = `Error: ${err.message}`;
    showToast(err.message, 'error');
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Run Migration';
  }
});

let modalCallback = null;

function openModal(title, bodyHTML, onConfirm) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML    = bodyHTML;
  document.getElementById('modal').classList.remove('hidden');
  modalCallback = onConfirm;
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  modalCallback = null;
}

document.getElementById('modal-close').addEventListener('click',   closeModal);
document.getElementById('modal-cancel').addEventListener('click',  closeModal);
document.getElementById('modal-overlay').addEventListener('click', closeModal);

document.getElementById('modal-confirm').addEventListener('click', async () => {
  if (!modalCallback) return;
  try {
    await modalCallback();
    closeModal();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

function renderPagination(containerId, pagination, onPageChange) {
  const container = document.getElementById(containerId);
  if (!pagination || pagination.total_pages <= 1) { container.innerHTML = ''; return; }

  let html = '';
  for (let i = 1; i <= pagination.total_pages; i++) {
    html += `<button class="page-btn ${i === pagination.page ? 'active-page' : ''}"
      onclick="(${onPageChange.toString()})(${i})">${i}</button>`;
  }
  container.innerHTML = html;
}

function getFormData(formId) {
  const form = document.getElementById(formId);
  const data = {};
  new FormData(form).forEach((value, key) => {
    data[key] = isNaN(value) || value === '' ? value : Number(value);
  });
  return data;
}

loadProducts();