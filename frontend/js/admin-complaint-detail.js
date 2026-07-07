// =============================================
// AAI Complaint Portal - Admin Complaint Detail Script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth('admin');
    if (!user) return;

    const urlParams = new URLSearchParams(window.location.search);
    const complaintId = urlParams.get('id');

    if (!complaintId) {
        window.location.href = '/pages/admin/complaints.html';
        return;
    }

    // Cache DOM Elements
    const adminError = document.getElementById('admin-detail-error');
    const adminSuccess = document.getElementById('admin-detail-success');
    const remarksTimeline = document.getElementById('remarks-timeline');
    const assignSelect = document.getElementById('assign-select');
    const statusSelect = document.getElementById('status-select');
    const actionsForm = document.getElementById('admin-actions-form');
    const remarkForm = document.getElementById('remark-form');

    let currentComplaint = null;

    // Load complaint details and then populate employees dropdown
    async function init() {
        try {
            await loadComplaintDetails();
            await populateEmployeesList();
        } catch (err) {
            console.error('Initialization error:', err);
        }
    }

    async function loadComplaintDetails() {
        try {
            adminError.classList.add('hidden');
            currentComplaint = await apiRequest(`/complaints/${complaintId}`);

            // Populate text elements
            document.getElementById('view-title').textContent = currentComplaint.subject;
            document.getElementById('view-status-badge').innerHTML = getStatusBadge(currentComplaint.status);
            document.getElementById('view-id').textContent = `#${currentComplaint.id}`;
            document.getElementById('view-priority').innerHTML = getPriorityBadge(currentComplaint.priority);
            document.getElementById('view-category').textContent = currentComplaint.category;
            document.getElementById('view-department').textContent = currentComplaint.department;
            document.getElementById('view-created').textContent = formatDateTime(currentComplaint.created_at);
            document.getElementById('view-updated').textContent = formatDateTime(currentComplaint.updated_at);
            document.getElementById('view-location').textContent = currentComplaint.location || 'Not Specified';
            document.getElementById('view-assignee-name').textContent = currentComplaint.assigned_name || 'Unassigned';
            document.getElementById('view-description').textContent = currentComplaint.description;

            // User submitter metadata
            document.getElementById('user-name').textContent = currentComplaint.submitted_by;
            document.getElementById('user-email').textContent = currentComplaint.submitted_email;

            // Pre-select current statuses in dropdowns
            statusSelect.value = currentComplaint.status;
            assignSelect.value = currentComplaint.assigned_to || '';

            // Render comments timeline
            renderRemarks(currentComplaint.remarks);

        } catch (err) {
            console.error('Error fetching ticket details:', err);
            adminError.textContent = err.message || 'Failed to fetch details from server.';
            adminError.classList.remove('hidden');
        }
    }

    async function populateEmployeesList() {
        try {
            const employees = await apiRequest('/dashboard/employees');
            
            // Clear existing options, keep the first default one
            assignSelect.innerHTML = '<option value="">-- Mark as Unassigned --</option>';

            employees.forEach(emp => {
                const option = document.createElement('option');
                option.value = emp.id;
                option.textContent = `${emp.name} (${emp.role.toUpperCase()} - ${emp.department})`;
                assignSelect.appendChild(option);
            });

            // Set the correct value if a rep is already assigned
            if (currentComplaint && currentComplaint.assigned_to) {
                assignSelect.value = currentComplaint.assigned_to;
            }

        } catch (err) {
            console.error('Error loading employee lists:', err);
        }
    }

    function renderRemarks(remarks) {
        if (!remarks || remarks.length === 0) {
            remarksTimeline.innerHTML = '<div class="empty-state">No remarks logged on this complaint yet.</div>';
            return;
        }

        remarksTimeline.innerHTML = remarks.map(r => {
            const roleClass = r.user_role === 'admin' ? 'role-admin' : '';
            return `
                <div class="remark-item">
                    <div class="remark-header">
                        <div>
                            <strong>${r.user_name}</strong>
                            <span class="remark-role ${roleClass}">${r.user_role}</span>
                        </div>
                        <div>${formatDateTime(r.created_at)}</div>
                    </div>
                    <div class="remark-body">${r.remark}</div>
                </div>
            `;
        }).join('');
    }

    // Save Updates (Assignee + Status)
    actionsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        adminError.classList.add('hidden');
        adminSuccess.classList.add('hidden');

        const payload = {
            status: statusSelect.value,
            assigned_to: assignSelect.value ? parseInt(assignSelect.value) : null
        };

        try {
            await apiRequest(`/complaints/${complaintId}`, 'PUT', payload);
            adminSuccess.textContent = 'Ticket updates saved successfully.';
            adminSuccess.classList.remove('hidden');
            await loadComplaintDetails();
        } catch (err) {
            adminError.textContent = err.message || 'Failed to save admin updates.';
            adminError.classList.remove('hidden');
        }
    });

    // Add Remark Form Submit
    remarkForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        adminError.classList.add('hidden');

        const remarkTextarea = document.getElementById('remark-text');
        const remarkVal = remarkTextarea.value.trim();

        if (!remarkVal) return;

        try {
            await apiRequest('/complaints/remarks', 'POST', {
                complaint_id: parseInt(complaintId),
                remark: remarkVal
            });
            remarkTextarea.value = '';
            await loadComplaintDetails();
        } catch (err) {
            adminError.textContent = err.message || 'Failed to post remark.';
            adminError.classList.remove('hidden');
        }
    });

    // Run Initialization
    init();
});
