// forgot password.js

document.getElementById('forgotPasswordForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var username = document.getElementById('username').value.trim();
    var newPw    = document.getElementById('newPassword').value;
    var confirmPw = document.getElementById('confirmPassword').value;

    document.getElementById('successMessage').classList.remove('show');
    document.getElementById('errorMsg').style.display = 'none';
    document.getElementById('confirmErr').classList.remove('show');

    if (newPw !== confirmPw) {
        document.getElementById('confirmErr').classList.add('show');
        return;
    }

    var users = JSON.parse(localStorage.getItem('vt_officers') || '[]');
    var idx   = users.findIndex(function (u) { return u.username === username; });

    if (idx === -1) {
        document.getElementById('errorMsg').style.display = 'block';
        return;
    }

    users[idx].password = newPw;
    localStorage.setItem('vt_officers', JSON.stringify(users));

    document.getElementById('successMessage').classList.add('show');
    document.getElementById('forgotPasswordForm').style.display = 'none';

    setTimeout(function () { window.location.href = 'user-login.html'; }, 2000);
});
