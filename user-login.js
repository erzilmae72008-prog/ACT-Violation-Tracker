// TABLADA LP.js - Officer/Guest Login

// Seed a demo officer account if none exist
(function seedOfficers() {
    var users = JSON.parse(localStorage.getItem('vt_officers') || '[]');
    if (users.length === 0) {
        users.push({ username: 'officer1', password: 'Officer1!', name: 'Class Officer', position: 'Class President' });
        localStorage.setItem('vt_officers', JSON.stringify(users));
    }
})();

// Toggle password
document.getElementById('togglePassword').addEventListener('click', function () {
    var input = document.getElementById('password');
    var showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    this.textContent = showing ? '👁️' : '🙈';
});

// Login form submit
document.getElementById('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var username = document.getElementById('username').value.trim();
    var password = document.getElementById('password').value;

    document.getElementById('loginError').classList.remove('show');
    document.getElementById('successMessage').classList.remove('show');

    var users = JSON.parse(localStorage.getItem('vt_officers') || '[]');
    var found  = users.find(function (u) { return u.username === username && u.password === password; });

    if (found) {
        sessionStorage.setItem('vt_session', JSON.stringify({
            role: 'officer',
            username: found.username,
            name: found.name || found.username,
            position: found.position || 'Officer'
        }));
        document.getElementById('successMessage').classList.add('show');
        this.style.display = 'none';
        setTimeout(function () { window.location.href = 'user-dashboard.html'; }, 1500);
    } else {
        document.getElementById('loginError').classList.add('show');
    }
});
