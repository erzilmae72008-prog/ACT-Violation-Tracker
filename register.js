// register.js

// Toggle password visibility
document.getElementById('togglePassword').addEventListener('click', function () {
    var input = document.getElementById('password');
    var show  = input.type === 'text';
    input.type = show ? 'password' : 'text';
    this.textContent = show ? '👁️' : '🙈';
});

document.getElementById('toggleConfirmPassword').addEventListener('click', function () {
    var input = document.getElementById('confirmPassword');
    var show  = input.type === 'text';
    input.type = show ? 'password' : 'text';
    this.textContent = show ? '👁️' : '🙈';
});

// Real-time password checker
document.getElementById('password').addEventListener('input', function () {
    var pw = this.value;
    document.getElementById('req-length').classList.toggle('valid', pw.length >= 8);
    document.getElementById('req-uppercase').classList.toggle('valid', /[A-Z]/.test(pw));
    document.getElementById('req-lowercase').classList.toggle('valid', /[a-z]/.test(pw));
    document.getElementById('req-number').classList.toggle('valid', /[0-9]/.test(pw));
});

// Form submit
document.getElementById('registerForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var fullname  = document.getElementById('fullname').value.trim();
    var position  = document.getElementById('position').value.trim();
    var username  = document.getElementById('username').value.trim();
    var password  = document.getElementById('password').value;
    var confirm   = document.getElementById('confirmPassword').value;
    var valid     = true;

    // Clear errors
    ['nameError','usernameError','passwordError','confirmPasswordError'].forEach(function (id) {
        document.getElementById(id).classList.remove('show');
    });

    if (!fullname) { document.getElementById('nameError').classList.add('show'); valid = false; }
    if (username.length < 3) { document.getElementById('usernameError').classList.add('show'); valid = false; }

    var pwOk = password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password);
    if (!pwOk) { document.getElementById('passwordError').classList.add('show'); valid = false; }
    if (password !== confirm) { document.getElementById('confirmPasswordError').classList.add('show'); valid = false; }

    if (!valid) return;

    var users = JSON.parse(localStorage.getItem('vt_officers') || '[]');

    if (users.some(function (u) { return u.username === username; })) {
        document.getElementById('usernameError').textContent = 'Username already taken.';
        document.getElementById('usernameError').classList.add('show');
        return;
    }

    users.push({
        username : username,
        name     : fullname,
        position : position,
        password : password,
        registered: new Date().toLocaleDateString('en-PH')
    });
    localStorage.setItem('vt_officers', JSON.stringify(users));

    document.getElementById('successMessage').classList.add('show');
    document.getElementById('registerForm').style.display = 'none';

    setTimeout(function () { window.location.href = 'user-login.html'; }, 1800);
});
