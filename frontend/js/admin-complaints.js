// =============================================
// AAI Complaint Portal - Admin Complaints List Script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth('admin');
    if (!user) return;

    // Cache DOM Elements
    const searchInput = document.getElementById('search-input');
    const filterDept = document.getElementById('filter-dept');
    const filterPriority = document.getElementById('filter-priority');
    const filterStatus = document.getElementById('filter-status');
    const filterFromDate = document.getElementById('filter-from-date');
    const filterToDate = document.getElementById('filter-to-date');
    const applyBtn = document.getElementById('apply-filters-btn');
    const resetBtn = document.getElementById('reset-filters-btn');
    const tbody = document.getElementById('complaints-table-body');

    // Fetch and Render Complaints with filter parameters
    async function loadComplaints() {
        try {
            tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Loading complaints...</td></tr>';
            
            const params = new URLSearchParams();
            if (searchInput.value.trim()) params.append('search', searchInput.value.trim());
            if (filterDept.value) params.append('department', filterDept.value);
            if (filterPriority.value) params.append('priority', filterPriority.value);
            if (filterStatus.value) params.append('status', filterStatus.value);
            if (filterFromDate.value) params.append('from_date', filterFromDate.value);
            if (filterToDate.value) params.append('to_date', filterToDate.value);

            const queryStr = params.toString() ? `?${params.toString()}` : '';
            const complaints = await apiRequest(`/complaints${queryStr}`);

            if (!complaints || complaints.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No complaints match the selected filter criteria.</td></tr>';
                return;
            }

            tbody.innerHTML = complaints.map(c => {
                return `
                    <tr class="clickable-row" onclick="window.location.href='/pages/admin/complaint-detail.html?id=${c.id}'">
                        <td>#${c.id}</td>
                        <td>${c.submitted_by}</td>
                        <td>${c.department}</td>
                        <td><strong>${c.subject}</strong></td>
                        <td>${c.category}</td>
                        <td>${getPriorityBadge(c.priority)}</td>
                        <td>${getStatusBadge(c.status)}</td>
                        <td>${formatDate(c.created_at)}</td>
                    </tr>
                `;
            }).join('');

        } catch (err) {
            console.error('Error fetching complaints list for admin:', err);
            tbody.innerHTML = '<tr><td colspan="8" class="empty-state" style="color: #c62828;">Failed to load complaints table from server.</td></tr>';
        }
    }

    // Apply Filter Button Clicked
    applyBtn.addEventListener('click', loadComplaints);

    // Reset Filters Button Clicked
    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        filterDept.value = '';
        filterPriority.value = '';
        filterStatus.value = '';
        filterFromDate.value = '';
        filterToDate.value = '';
        loadComplaints();
    });

    // Initial Load
    loadComplaints();
});
