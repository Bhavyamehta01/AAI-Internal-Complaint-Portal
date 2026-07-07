// =============================================
// AAI Complaint Portal - New Complaint Script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth('employee');
    if (!user) return;

    const form = document.getElementById('complaint-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const errorDiv = document.getElementById('form-error');
            const successDiv = document.getElementById('form-success');

            errorDiv.classList.add('hidden');
            successDiv.classList.add('hidden');

            const payload = {
                subject: document.getElementById('subject').value.trim(),
                department: document.getElementById('department').value,
                category: document.getElementById('category').value,
                priority: document.getElementById('priority').value,
                location: document.getElementById('location').value.trim(),
                description: document.getElementById('description').value.trim()
            };

            if (!payload.subject || !payload.department || !payload.category || !payload.priority || !payload.description) {
                errorDiv.textContent = 'All mandatory fields marked with * must be filled.';
                errorDiv.classList.remove('hidden');
                return;
            }

            try {
                const response = await apiRequest('/complaints', 'POST', payload);

                successDiv.textContent = 'Complaint submitted successfully! Redirecting...';
                successDiv.classList.remove('hidden');

                // Redirect to complaints page
                setTimeout(() => {
                    window.location.href = '/pages/employee/my-complaints.html';
                }, 1500);

            } catch (err) {
                errorDiv.textContent = err.message || 'Failed to submit complaint. Please check fields and try again.';
                errorDiv.classList.remove('hidden');
            }
        });
    }
});
