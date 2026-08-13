// State
let appData = {
  reservations: [],
  dinein: [],
  takeaway: [],
  menu: []
};

// DOM Elements
const sections = document.querySelectorAll('.page-section');
const navItems = document.querySelectorAll('.nav-item');
const pageTitle = document.getElementById('page-title');
const toastContainer = document.getElementById('toast-container');
const loadingOverlay = document.getElementById('loading-overlay');
const refreshBtn = document.getElementById('refresh-btn');

// Titles mapping
const sectionTitles = {
  'dashboard-section': 'Dashboard Overview',
  'reservations-section': 'Reservations',
  'dinein-section': 'Dine-In Orders',
  'takeaway-section': 'Takeaway Orders',
  'menu-section': 'Menu Management'
};

// Init
document.addEventListener('DOMContentLoaded', () => {
  startClock();
  setupNavigation();
  setupSearch();
  setupModals();
  
  refreshBtn.addEventListener('click', loadAllData);
  
  // Initial load
  loadAllData();

  // Auto refresh every 30s
  setInterval(loadAllData, 30000);
});

// Clock
function startClock() {
  const clockEl = document.getElementById('clock');
  setInterval(() => {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, 1000);
}

// Navigation
function setupNavigation() {
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-target');
      switchTab(target);
    });
  });
}

window.switchTab = function(targetId) {
  // Update nav
  navItems.forEach(nav => {
    if (nav.getAttribute('data-target') === targetId) nav.classList.add('active');
    else nav.classList.remove('active');
  });

  // Update sections
  sections.forEach(sec => {
    if (sec.id === targetId) sec.classList.remove('hidden');
    else sec.classList.add('hidden');
  });

  pageTitle.textContent = sectionTitles[targetId];
};

// Fetch Wrapper
async function fetchAPI(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Server error');
    return data;
  } catch (error) {
    showToast(error.message, 'error');
    console.error('API Error:', error);
    return null;
  }
}

// Load All Data
async function loadAllData() {
  loadingOverlay.classList.remove('hidden');
  
  const [dashRes, resRes, dineinRes, takeRes, menuRes] = await Promise.all([
    fetchAPI('/api/dashboard'),
    fetchAPI('/api/reservations'),
    fetchAPI('/api/dinein-orders'),
    fetchAPI('/api/takeaway-orders'),
    fetchAPI('/api/menu')
  ]);

  if (dashRes) renderDashboard(dashRes);
  if (resRes) { appData.reservations = resRes; renderReservations(resRes); }
  if (dineinRes) { appData.dinein = dineinRes; renderDineIn(dineinRes); }
  if (takeRes) { appData.takeaway = takeRes; renderTakeaway(takeRes); }
  if (menuRes) { appData.menu = menuRes; renderMenu(menuRes); }

  loadingOverlay.classList.add('hidden');
}

// Status Badges & Dropdowns Helper
function getStatusBadge(status) {
  const safeClass = status.replace(/\s+/g, '_');
  return `<span class="badge status-${safeClass}">${status}</span>`;
}

function getStatusDropdown(currentStatus, type, id) {
  let options = [];
  if (type === 'reservations') {
    options = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
  } else if (type === 'dinein') {
    options = ['Pending', 'Preparing', 'Served', 'Completed'];
  } else if (type === 'takeaway') {
    options = ['Pending', 'Preparing', 'Ready', 'Picked Up'];
  }

  const optsHtml = options.map(opt => 
    `<option value="${opt}" ${opt === currentStatus ? 'selected' : ''}>${opt}</option>`
  ).join('');

  return `<select class="status-select" onchange="updateStatus('${type}', '${id}', this.value)">
    ${optsHtml}
  </select>`;
}

// Render Dashboard
function renderDashboard(data) {
  // Stats
  animateValue('stat-res-today', 0, data.stats.totalReservationsToday, 1000);
  animateValue('stat-res-pending', 0, data.stats.pendingReservations, 1000);
  animateValue('stat-dine-today', 0, data.stats.totalDineInOrdersToday, 1000);
  animateValue('stat-take-today', 0, data.stats.totalTakeawayOrdersToday, 1000);

  // Recent Reservations
  const resContainer = document.getElementById('widget-res-content');
  if (data.recent.reservations.length === 0) {
    resContainer.innerHTML = '<div class="empty-state">No recent reservations</div>';
  } else {
    resContainer.innerHTML = data.recent.reservations.map(r => `
      <div class="mini-row">
        <div class="mini-left">
          <span class="mini-name">${r.Name || ''} (${r.PartySize || ''} pax)</span>
          <span class="mini-meta">${r.Date || ''} ${r.Time || ''}</span>
        </div>
        <div class="mini-right">${getStatusBadge(r.Status)}</div>
      </div>
    `).join('');
  }

  // Recent Takeaway
  const takeContainer = document.getElementById('widget-take-content');
  if (data.recent.takeaway.length === 0) {
    takeContainer.innerHTML = '<div class="empty-state">No recent orders</div>';
  } else {
    takeContainer.innerHTML = data.recent.takeaway.map(t => `
      <div class="mini-row">
        <div class="mini-left">
          <span class="mini-name">${t.Name || ''}</span>
          <span class="mini-meta">Pickup: ${t.PickupTime || ''}</span>
        </div>
        <div class="mini-right">${getStatusBadge(t.Status || 'Pending')}</div>
      </div>
    `).join('');
  }
}

// Number Animation
function animateValue(id, start, end, duration) {
  if (start === end) return;
  const obj = document.getElementById(id);
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

// Render Reservations
function renderReservations(data) {
  const tbody = document.querySelector('#table-reservations tbody');
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No reservations found</td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(row => `
    <tr>
      <td>${row.Timestamp || ''}</td>
      <td>${row.Name || ''}</td>
      <td>${row.Phone || ''}</td>
      <td>${row.PartySize || ''}</td>
      <td>${row.Date || ''}</td>
      <td>${row.Time || ''}</td>
      <td>${getStatusDropdown(row.Status, 'reservations', row.id)}</td>
    </tr>
  `).join('');
}

// Render Dine-In
function renderDineIn(data) {
  const tbody = document.querySelector('#table-dinein tbody');
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No dine-in orders found</td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(row => `
    <tr>
      <td>${row.Timestamp || ''}</td>
      <td>${row.Name || ''}</td>
      <td>${row.Phone || ''}</td>
      <td>${row.PartySize || ''}</td>
      <td>${row.OrderItems || ''}</td>
      <td>${row.SpecialInstructions || ''}</td>
      <td>${getStatusDropdown(row.Status, 'dinein', row.id)}</td>
    </tr>
  `).join('');
}

// Render Takeaway
function renderTakeaway(data) {
  const tbody = document.querySelector('#table-takeaway tbody');
  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">No takeaway orders found</td></tr>`;
    return;
  }
  tbody.innerHTML = data.map(row => `
    <tr>
      <td>${row.Timestamp || ''}</td>
      <td>${row.Name || ''}</td>
      <td>${row.Phone || ''}</td>
      <td>${row.OrderItems || ''}</td>
      <td>${row.PickupTime || ''}</td>
      <td>${row.SpecialInstructions || ''}</td>
      <td>${getStatusDropdown(row.Status, 'takeaway', row.id)}</td>
    </tr>
  `).join('');
}

// Update Status
window.updateStatus = async function(type, id, newStatus) {
  const endpointMap = {
    'reservations': '/api/reservations',
    'dinein': '/api/dinein-orders',
    'takeaway': '/api/takeaway-orders'
  };
  
  const res = await fetchAPI(`${endpointMap[type]}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: newStatus })
  });

  if (res && res.success) {
    showToast(`Status updated to ${newStatus}`, 'success');
    // Refresh to get latest data
    loadAllData();
  }
};

// Render Menu
function renderMenu(data, categoryFilter = 'all') {
  // Update Pills
  const categories = [...new Set(data.map(item => item.Category).filter(Boolean))];
  const pillsContainer = document.getElementById('menu-categories');
  pillsContainer.innerHTML = `
    <button class="pill ${categoryFilter === 'all' ? 'active' : ''}" onclick="filterMenu('all')">All</button>
    ${categories.map(cat => `
      <button class="pill ${categoryFilter === cat ? 'active' : ''}" onclick="filterMenu('${cat}')">${cat}</button>
    `).join('')}
  `;

  // Render Table
  const tbody = document.querySelector('#table-menu tbody');
  const filteredData = categoryFilter === 'all' ? data : data.filter(item => item.Category === categoryFilter);
  
  if (filteredData.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No menu items found</td></tr>`;
    return;
  }
  
  tbody.innerHTML = filteredData.map(row => `
    <tr>
      <td><span class="badge" style="background:rgba(255,255,255,0.1)">${row.Category || ''}</span></td>
      <td><strong>${row.ItemName || ''}</strong></td>
      <td>${row.Price || ''}</td>
      <td class="action-cell">
        <button class="btn btn-icon" onclick="openMenuModal('${row.id}', '${(row.Category || '').replace(/'/g, "\\'")}', '${(row.ItemName || '').replace(/'/g, "\\'")}', '${row.Price || ''}')" title="Edit">✏️</button>
        <button class="btn btn-icon" style="color:#ff5c5c" onclick="deleteMenuItem('${row.id}')" title="Delete">🗑️</button>
      </td>
    </tr>
  `).join('');
}

window.filterMenu = function(category) {
  renderMenu(appData.menu, category);
};

// Modals
function setupModals() {
  const modal = document.getElementById('menu-modal');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('modal-cancel');
  const addBtn = document.getElementById('btn-add-menu');
  const form = document.getElementById('menu-form');

  addBtn.addEventListener('click', () => {
    document.getElementById('modal-title').textContent = 'Add Menu Item';
    form.reset();
    document.getElementById('menu-id').value = '';
    modal.classList.remove('hidden');
  });

  const closeModal = () => modal.classList.add('hidden');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('menu-id').value;
    const Category = document.getElementById('menu-category').value;
    const ItemName = document.getElementById('menu-name').value;
    const Price = document.getElementById('menu-price').value;

    const payload = { Category, ItemName, Price };
    let res;

    if (id) {
      // Edit
      res = await fetchAPI(`/api/menu/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      // Add
      res = await fetchAPI(`/api/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (res && res.success) {
      showToast(id ? 'Item updated' : 'Item added', 'success');
      closeModal();
      loadAllData(); // reload
    }
  });
}

window.openMenuModal = function(id, category, name, price) {
  document.getElementById('modal-title').textContent = 'Edit Menu Item';
  document.getElementById('menu-id').value = id;
  document.getElementById('menu-category').value = category;
  document.getElementById('menu-name').value = name;
  document.getElementById('menu-price').value = price;
  document.getElementById('menu-modal').classList.remove('hidden');
};

window.deleteMenuItem = async function(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  const res = await fetchAPI(`/api/menu/${id}`, { method: 'DELETE' });
  if (res && res.success) {
    showToast('Item deleted', 'success');
    loadAllData();
  }
};

// Search 
function setupSearch() {
  const searchInputs = [
    { id: 'search-reservations', dataKey: 'reservations', renderFn: renderReservations },
    { id: 'search-dinein', dataKey: 'dinein', renderFn: renderDineIn },
    { id: 'search-takeaway', dataKey: 'takeaway', renderFn: renderTakeaway }
  ];

  searchInputs.forEach(({ id, dataKey, renderFn }) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase();
      const filtered = appData[dataKey].filter(item => {
        return (item.Name && item.Name.toLowerCase().includes(term)) ||
               (item.Phone && item.Phone.includes(term));
      });
      renderFn(filtered);
    });
  });
}

// Toast
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span style="font-size: 1.2rem">${type === 'success' ? '✅' : '❌'}</span>
    <span>${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
