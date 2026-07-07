// =============================================
// AAI Complaint Portal - My Complaints Script
// =============================================

document.addEventListener('DOMContentLoaded', async () => {
    const user = requireAuth('employee');
    if (!user) return;

    try {
        const complaints = await apiRequest('/complaints');
        const tbody = document.getElementById('my-complaints-table-body');

        if (!complaints || complaints.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">You have not submitted any complaints yet.</td></tr>';
            return;
        }

        tbody.innerHTML = complaints.map(c => {
            return `
                <tr class="clickable-row" onclick="window.location.href='/pages/employee/complaint-detail.html?id=${c.id}'">
                    <td>#${c.id}</td>
                    <td><strong>${c.subject}</strong></td>
                    <td>${c.category}</td>
                    <td>${getPriorityBadge(c.priority)}</td>
                    <td>${getStatusBadge(c.status)}</td>
                    <td>${formatDate(c.created_at)}</td>
                </tr>
            `;
        }).join('');

    } catch (err) {
        console.error('Error fetching employee complaints list:', err);
        const tbody = document.getElementById('my-complaints-table-body');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state" style="color: #c62828;">Failed to load complaints table.</td></tr>';
        }
    }
});
