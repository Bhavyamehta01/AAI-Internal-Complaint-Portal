// =============================================
// AAI Complaint Portal - Authentication Script
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    // Redirect already logged-in users directly to their dashboards
    const currentUser = getUser();
    if (currentUser) {
        if (currentUser.role === 'admin') {
            window.location.href = '/pages/admin/dashboard.html';
        } else {
            window.location.href = '/pages/employee/dashboard.html';
        }
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const emailInput = document.getElementById('email').value.trim();
            const passwordInput = document.getElementById('password').value;
            const errorDiv = document.getElementById('login-error');

            // Reset error alert
            errorDiv.classList.add('hidden');
            errorDiv.textContent = '';

            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailInput, password: passwordInput })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Invalid credentials');
                }

                // Save JWT to LocalStorage
                saveToken(data.token);

                // Redirect user based on their login roles
                if (data.user.role === 'admin') {
                    window.location.href = '/pages/admin/dashboard.html';
                } else {
                    window.location.href = '/pages/employee/dashboard.html';
                }

            } catch (err) {
                errorDiv.textContent = err.message || 'Connection failed. Please try again.';
                errorDiv.classList.remove('hidden');
            }
        });
    }
});
