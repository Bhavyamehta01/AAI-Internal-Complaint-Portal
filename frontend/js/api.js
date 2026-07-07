// =============================================
// AAI Complaint Portal - Core JS API Helper
// =============================================

// ─── THEME — runs immediately to prevent flash of wrong theme ──────────────
(function () {
    var saved = localStorage.getItem('aai_theme') || 'system';
    applyTheme(saved);
})();

function applyTheme(choice) {
    var root = document.documentElement;
    if (choice === 'dark') {
        root.setAttribute('data-theme', 'dark');
    } else if (choice === 'light') {
        root.removeAttribute('data-theme');
    } else {
        // system
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
            root.setAttribute('data-theme', 'dark');
        } else {
            root.removeAttribute('data-theme');
        }
    }
}

function setTheme(choice) {
    localStorage.setItem('aai_theme', choice);
    applyTheme(choice);
}

// Re-apply system preference if OS changes while page is open
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((localStorage.getItem('aai_theme') || 'system') === 'system') {
        applyTheme('system');
    }
});

// Inject theme selector into .header-right when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
    var headerRight = document.querySelector('.top-header .header-right');
    if (headerRight) {
        var currentTheme = localStorage.getItem('aai_theme') || 'system';
        var selectorHTML =
            '<span class="theme-selector">' +
            '<span>🎨</span>' +
            '<select id="theme-select" onchange="setTheme(this.value)">' +
            '<option value="system"' + (currentTheme === 'system' ? ' selected' : '') + '>System</option>' +
            '<option value="light"'  + (currentTheme === 'light'  ? ' selected' : '') + '>Light</option>' +
            '<option value="dark"'   + (currentTheme === 'dark'   ? ' selected' : '') + '>Dark</option>' +
            '</select>' +
            '</span>';
        headerRight.innerHTML = selectorHTML + headerRight.innerHTML;
    }
});

// ─── TOKEN / AUTH HELPERS ──────────────────────────────────────────────────

const API_BASE_URL = ''; // Same origin

function getToken() {
    return localStorage.getItem('aai_portal_token');
}

function saveToken(token) {
    localStorage.setItem('aai_portal_token', token);
}

function removeToken() {
    localStorage.removeItem('aai_portal_token');
}

function getUser() {
    const token = getToken();
    if (!token) return null;
    try {
        const payloadBase64 = token.split('.')[1];
        const decodedPayload = JSON.parse(atob(payloadBase64));
        const now = Math.floor(Date.now() / 1000);
        if (decodedPayload.exp && decodedPayload.exp < now) {
            removeToken();
            return null;
        }
        return decodedPayload;
    } catch (e) {
        removeToken();
        return null;
    }
}

// Ensure user is authenticated, otherwise redirect. Return user payload.
function requireAuth(allowedRole) {
    const user = getUser();
    if (!user) {
        window.location.href = '/index.html';
        return null;
    }

    if (allowedRole && user.role !== allowedRole) {
        if (user.role === 'admin') {
            window.location.href = '/pages/admin/dashboard.html';
        } else {
            window.location.href = '/pages/employee/dashboard.html';
        }
        return null;
    }

    // Set sidebar profile details if present on page
    const nameEl = document.getElementById('sidebar-user-name');
    const deptEl = document.getElementById('sidebar-user-dept');
    if (nameEl) nameEl.textContent = user.name;
    if (deptEl) deptEl.textContent = user.department;

    return user;
}

// Wrapper for API fetch requests with Authorization headers
async function apiRequest(endpoint, method = 'GET', body = null) {
    const headers = {
        'Content-Type': 'application/json'
    };

    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config = { method, headers };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api${endpoint}`, config);
        const contentType = response.headers.get('content-type') || '';
        let data;
        if (contentType.includes('application/json')) {
            data = await response.json();
        } else {
            // Fallback to raw text (e.g., HTML error page)
            const text = await response.text();
            console.warn(`Expected JSON but received ${contentType}:`, text);
            data = { error: text };
        }

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                removeToken();
                window.location.href = '/index.html';
            }
            throw new Error(data.error || 'Server error occurred');
        }

        return data;
    } catch (err) {
        console.error(`API Error on ${endpoint}:`, err);
        throw err;
    }
}

// Logout handler
function handleLogout() {
    removeToken();
    window.location.href = '/index.html';
}

// ─── UI HELPERS ────────────────────────────────────────────────────────────

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatDateTime(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function getStatusBadge(status) {
    let badgeClass = 'badge-open';
    if (status === 'Assigned')   badgeClass = 'badge-assigned';
    if (status === 'In Progress') badgeClass = 'badge-in-progress';
    if (status === 'Resolved')   badgeClass = 'badge-resolved';
    if (status === 'Closed')     badgeClass = 'badge-closed';
    return `<span class="badge ${badgeClass}">${status}</span>`;
}

function getPriorityBadge(priority) {
    const priorityLower = priority.toLowerCase();
    if (priorityLower === 'critical') {
        return `<span class="priority-critical">${priority}</span>`;
    }
    return `<span class="priority-${priorityLower}">${priority}</span>`;
}
