// =============================================
// AAI Complaint Portal - Admin Dashboard Script
// =============================================

document.addEventListener('DOMContentLoaded', async () => {
    // Restrict page view to admin role
    const user = requireAuth('admin');
    if (!user) return;

    try {
        const stats = await apiRequest('/dashboard/stats');

        // Populate card metrics
        document.getElementById('total-count').textContent = stats.total;
        document.getElementById('open-count').textContent = stats.Open;
        document.getElementById('assigned-count').textContent = stats.Assigned;
        document.getElementById('progress-count').textContent = stats['In Progress'];
        document.getElementById('resolved-count').textContent = stats.Resolved;
        document.getElementById('closed-count').textContent = stats.Closed;

        // Render recent complaints list
        const tbody = document.getElementById('recent-table-body');
        if (!stats.recent || stats.recent.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No complaints logged in the system.</td></tr>';
            return;
        }

        tbody.innerHTML = stats.recent.map(c => {
            return `
                <tr class="clickable-row" onclick="window.location.href='/pages/admin/complaint-detail.html?id=${c.id}'">
                    <td>#${c.id}</td>
                    <td>${c.submitted_by}</td>
                    <td><strong>${c.subject}</strong></td>
                    <td>${c.category}</td>
                    <td>${getPriorityBadge(c.priority)}</td>
                    <td>${getStatusBadge(c.status)}</td>
                    <td>${formatDate(c.created_at)}</td>
                </tr>
            `;
        }).join('');

    } catch (err) {
        console.error('Error fetching admin dashboard stats:', err);
        const tbody = document.getElementById('recent-table-body');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state" style="color: #c62828;">Failed to load recent complaints data.</td></tr>';
        }
    }
});
