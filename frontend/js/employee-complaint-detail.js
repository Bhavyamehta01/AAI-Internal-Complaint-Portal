// =============================================
// AAI Complaint Portal - Employee Complaint Detail Script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth('employee');
    if (!user) return;

    // Get complaint ID from URL query parameters
    const urlParams = new URLSearchParams(window.location.search);
    const complaintId = urlParams.get('id');

    if (!complaintId) {
        window.location.href = '/pages/employee/my-complaints.html';
        return;
    }

    // Cache elements
    const viewSection = document.getElementById('view-section');
    const editSection = document.getElementById('edit-section');
    const detailError = document.getElementById('detail-error');
    const detailSuccess = document.getElementById('detail-success');
    const remarksTimeline = document.getElementById('remarks-timeline');
    const editBtn = document.getElementById('edit-btn');
    const closeBtn = document.getElementById('close-btn');

    let currentComplaint = null;

    // Load complaint details
    async function loadComplaint() {
        try {
            detailError.classList.add('hidden');
            currentComplaint = await apiRequest(`/complaints/${complaintId}`);

            // Populate view mode
            document.getElementById('view-title').textContent = currentComplaint.subject;
            document.getElementById('view-status-badge').innerHTML = getStatusBadge(currentComplaint.status);
            document.getElementById('view-id').textContent = `#${currentComplaint.id}`;
            document.getElementById('view-priority').innerHTML = getPriorityBadge(currentComplaint.priority);
            document.getElementById('view-category').textContent = currentComplaint.category;
            document.getElementById('view-department').textContent = currentComplaint.department;
            document.getElementById('view-created').textContent = formatDateTime(currentComplaint.created_at);
            document.getElementById('view-updated').textContent = formatDateTime(currentComplaint.updated_at);
            document.getElementById('view-location').textContent = currentComplaint.location || 'Not Specified';
            document.getElementById('view-assignee').textContent = currentComplaint.assigned_name || 'Not Assigned Yet';
            document.getElementById('view-description').textContent = currentComplaint.description;

            // Render conditional buttons
            editBtn.classList.add('hidden');
            closeBtn.classList.add('hidden');

            if (currentComplaint.status === 'Open') {
                editBtn.classList.remove('hidden');
            } else if (currentComplaint.status === 'Resolved') {
                closeBtn.classList.remove('hidden');
            }

            // Populate Edit Form Inputs just in case user clicks edit
            document.getElementById('edit-subject').value = currentComplaint.subject;
            document.getElementById('edit-department').value = currentComplaint.department;
            document.getElementById('edit-category').value = currentComplaint.category;
            document.getElementById('edit-priority').value = currentComplaint.priority;
            document.getElementById('edit-location').value = currentComplaint.location || '';
            document.getElementById('edit-description').value = currentComplaint.description;

            // Render Remarks
            renderRemarks(currentComplaint.remarks);

        } catch (err) {
            console.error('Error loading complaint:', err);
            detailError.textContent = err.message || 'Error fetching complaint details.';
            detailError.classList.remove('hidden');
            viewSection.innerHTML = '<div class="empty-state" style="color: #c62828;">Could not retrieve complaint data.</div>';
        }
    }

    function renderRemarks(remarks) {
        if (!remarks || remarks.length === 0) {
            remarksTimeline.innerHTML = '<div class="empty-state">No remarks logged on this complaint.</div>';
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

    // Toggle to Edit mode
    editBtn.addEventListener('click', () => {
        viewSection.classList.add('hidden');
        editSection.classList.remove('hidden');
    });

    // Toggle back to View mode
    document.getElementById('edit-cancel-btn').addEventListener('click', () => {
        editSection.classList.add('hidden');
        viewSection.classList.remove('hidden');
    });

    // Handle Edit Form Submission
    document.getElementById('edit-complaint-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        detailError.classList.add('hidden');
        detailSuccess.classList.add('hidden');

        const payload = {
            subject: document.getElementById('edit-subject').value.trim(),
            department: document.getElementById('edit-department').value,
            category: document.getElementById('edit-category').value,
            priority: document.getElementById('edit-priority').value,
            location: document.getElementById('edit-location').value.trim(),
            description: document.getElementById('edit-description').value.trim()
        };

        try {
            await apiRequest(`/complaints/${complaintId}`, 'PUT', payload);
            detailSuccess.textContent = 'Complaint updated successfully.';
            detailSuccess.classList.remove('hidden');
            
            // Switch back to view layout and reload
            editSection.classList.add('hidden');
            viewSection.classList.remove('hidden');
            await loadComplaint();
        } catch (err) {
            detailError.textContent = err.message || 'Failed to update complaint details.';
            detailError.classList.remove('hidden');
        }
    });

    // Handle Close Complaint Submission (Resolved -> Closed status update)
    closeBtn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to close this complaint? This marks the issue as fully resolved.')) {
            return;
        }

        try {
            detailError.classList.add('hidden');
            await apiRequest(`/complaints/${complaintId}`, 'PUT', { status: 'Closed' });
            detailSuccess.textContent = 'Complaint marked as closed successfully.';
            detailSuccess.classList.remove('hidden');
            await loadComplaint();
        } catch (err) {
            detailError.textContent = err.message || 'Failed to close complaint.';
            detailError.classList.remove('hidden');
        }
    });

    // Handle Adding New Remark
    document.getElementById('remark-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        detailError.classList.add('hidden');

        const remarkTextarea = document.getElementById('remark-text');
        const remarkVal = remarkTextarea.value.trim();

        if (!remarkVal) return;

        try {
            await apiRequest('/complaints/remarks', 'POST', {
                complaint_id: parseInt(complaintId),
                remark: remarkVal
            });
            remarkTextarea.value = '';
            // Reload complaint details to update remark timeline
            await loadComplaint();
        } catch (err) {
            detailError.textContent = err.message || 'Failed to add remark.';
            detailError.classList.remove('hidden');
        }
    });

    // Initial Load
    loadComplaint();
});
