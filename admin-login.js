// Nambling,Canasa-Admin-LP.js

// ── Default admin accounts ──
// Add, remove, or edit accounts right here.
// Changes take effect immediately on every page load — no need to clear localStorage.
(function () {
    var defaultAccounts = [
        { username: 'SaoAdmin', password: 'SaoOffice123!', name: 'School Admin', addedOn: 'Default' },
        // Add more accounts below this line (remove the // to activate):
     { username: 'principal', password: 'Principal1', name: 'The Principal',      addedOn: 'Default' },
        // { username: 'guidance',  password: 'Guidance1',  name: 'Guidance Counselor', addedOn: 'Default' },
    ];

    // Always sync defaults into localStorage.
    // If an account already exists, its password and name are updated from this list.
    // Accounts added via the Admin Dashboard panel are kept as well.
    var stored = JSON.parse(localStorage.getItem('vt_admins') || '[]');

    defaultAccounts.forEach(function (def) {
        var idx = stored.findIndex(function (a) { return a.username === def.username; });
        if (idx === -1) {
            stored.push(def);                        // new account — add it
        } else {
            stored[idx].password = def.password;     // existing — update from code
            stored[idx].name     = def.name;
        }
    });

    localStorage.setItem('vt_admins', JSON.stringify(stored));
})();

function login() {
    var username = document.getElementById('username').value.trim();
    var password = document.getElementById('password').value;

    document.getElementById('successMsg').classList.remove('show');
    document.getElementById('errorMsg').classList.remove('show');

    var admins = JSON.parse(localStorage.getItem('vt_admins') || '[]');
    var found  = admins.find(function (a) { return a.username === username && a.password === password; });

    if (found) {
        sessionStorage.setItem('vt_session', JSON.stringify({
            role    : 'admin',
            username: found.username,
            name    : found.name || 'Admin'
        }));
        document.getElementById('successMsg').classList.add('show');
        setTimeout(function () {
            window.location.href = 'admin-dashboard.html';
        }, 1500);
    } else {
        document.getElementById('errorMsg').classList.add('show');
    }
}

function togglePassword() {
    var input   = document.getElementById('password');
    var eyeIcon = document.getElementById('eyeIcon');
    if (input.type === 'password') {
        input.type = 'text';
        eyeIcon.className = 'fa-solid fa-eye-slash right-icon';
    } else {
        input.type = 'password';
        eyeIcon.className = 'fa-solid fa-eye right-icon';
    }
}

// Allow pressing Enter to login
document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') login();
});