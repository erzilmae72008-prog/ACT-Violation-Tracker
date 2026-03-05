// Guest DB.js

// ── Auth guard ──
var session = JSON.parse(sessionStorage.getItem('vt_session') || 'null');
if (!session || session.role !== 'officer') {
    window.location.href = 'user-login.html';
}

// ── Sidebar user info ──
document.getElementById('sidebarName').textContent = session.name || session.username;
document.getElementById('sidebarPos').textContent  = session.position || 'Class Officer';

// ── Set today's date default ──
document.getElementById('violationDate').valueAsDate = new Date();

// ── 1. Sidebar Toggle ──
var sidebar   = document.getElementById('sidebar');
var hamToggle = document.getElementById('ham-toggle');
hamToggle.addEventListener('click', function () {
    sidebar.classList.toggle('closed');
});

// ── 2. Section switching ──
function showSection(name) {
    document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
    document.querySelectorAll('.side-btn').forEach(function (b) { b.classList.remove('active'); });
    document.getElementById('section-' + name).classList.add('active');
    var btn = document.getElementById('btn-' + name);
    if (btn) btn.classList.add('active');
    if (name === 'myRecords') renderMyRecords();
}

// ── 3. ID input — autofill from vt_students ──
var idInput = document.getElementById('idNumber');
idInput.addEventListener('input', function () {
    var v = idInput.value.replace(/[^0-9]/g, '');
    if (v.length > 2) v = v.substring(0, 2) + '-' + v.substring(2, 8);
    idInput.value = v;
    autoFillFromStudents(v);
    updateProfile();
});

function autoFillFromStudents(idVal) {
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    var found    = students.find(function (s) { return s.id === idVal; });

    if (found) {
        // Fill form inputs
        document.getElementById('studentName').value  = found.name    || '';
        document.getElementById('strandInput').value  = found.strand  || '';
        document.getElementById('gradeInput').value   = found.grade   || '';
        document.getElementById('sectionInput').value = found.section || '';

        // Fill profile panel fields
        document.getElementById('pf-name').value    = found.name    || '—';
        document.getElementById('pf-grade').value   = found.grade   || '—';
        document.getElementById('pf-strand').value  = found.strand  || '—';
        document.getElementById('pf-section').value = found.section || '—';

        // Show student photo if registered
        var img = document.getElementById('guestPhotoImg');
        var ph  = document.getElementById('guestPhotoPH');
        if (found.photo) {
            img.src          = found.photo;
            img.style.display = 'block';
            ph.style.display  = 'none';
        } else {
            img.style.display = 'none';
            ph.style.display  = 'block';
        }
    } else {
        // Clear if not found
        document.getElementById('pf-name').value    = '—';
        document.getElementById('pf-grade').value   = '—';
        document.getElementById('pf-strand').value  = '—';
        document.getElementById('pf-section').value = '—';
        var img2 = document.getElementById('guestPhotoImg');
        var ph2  = document.getElementById('guestPhotoPH');
        if (img2) { img2.style.display = 'none'; img2.src = ''; }
        if (ph2)  { ph2.style.display  = 'block'; }
    }
}

// ── 4. Dropdown setup ──
function setupDropdown(inputId, listId) {
    var input = document.getElementById(inputId);
    var list  = document.getElementById(listId);
    input.addEventListener('click', function (e) {
        e.stopPropagation();
        list.style.display = list.style.display === 'block' ? 'none' : 'block';
    });
    list.querySelectorAll('.dropdown-item').forEach(function (item) {
        item.addEventListener('click', function () {
            input.value = item.textContent;
            list.style.display = 'none';
            updateProfile();
        });
    });
}

setupDropdown('strandInput',    'strandList');
setupDropdown('gradeInput',     'gradeList');
setupDropdown('violationInput', 'violationList');

document.addEventListener('click', function () {
    ['strandList','gradeList','violationList'].forEach(function (id) {
        document.getElementById(id).style.display = 'none';
    });
});

['studentName','sectionInput','studentReason','violationDate'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', updateProfile);
    if (el) el.addEventListener('change', updateProfile);
});

// ── 5. Live Student Profile Preview ──
function updateProfile() {
    var id        = document.getElementById('idNumber').value;
    var grade     = document.getElementById('gradeInput').value;
    var strand    = document.getElementById('strandInput').value;
    var violation = document.getElementById('violationInput').value;
    var date      = document.getElementById('violationDate').value;

    document.getElementById('pf-id').value        = id        || '—';
    document.getElementById('pf-grade').value     = grade     || document.getElementById('pf-grade').value || '—';
    document.getElementById('pf-strand').value    = strand    || document.getElementById('pf-strand').value || '—';
    document.getElementById('pf-violation').value = violation || '—';
    document.getElementById('pf-date').value      = date      || '—';

    if (id && id.length >= 7) {
        // Violation count = total violations - handled violations
        var allV     = JSON.parse(localStorage.getItem('vt_violations')      || '[]');
        var allR     = JSON.parse(localStorage.getItem('vt_student_records') || '[]');

        // Combine unique violations for this student
        var combined = allV.filter(function (v) { return v.id === id; });
        allR.forEach(function (r) {
            if (r.id === id && !combined.some(function (c) { return c.recordId === r.recordId; })) {
                combined.push(r);
            }
        });

        var total   = combined.length;
        // +1 for the current one being added
        var current = total + 1;
        // Reduce count for handled violations
        var handled = combined.filter(function (v) { return v.status === 'handled'; }).length;
        var activeCount = (total - handled) + 1; // active (unhandled) + this new one

        document.getElementById('pf-count').value = activeCount + ' active violation(s) (total: ' + current + ')';

        var conseqEl = document.getElementById('pf-consequence');
        conseqEl.className = 'pf-input';
        if (activeCount >= 3) {
            conseqEl.value = 'Refer to Guidance';
            conseqEl.classList.add('consequence-red');
        } else if (activeCount === 2) {
            conseqEl.value = 'Written Warning';
            conseqEl.classList.add('consequence-orange');
        } else {
            conseqEl.value = 'Verbal Reminder';
            conseqEl.classList.add('consequence-yellow');
        }
    } else {
        document.getElementById('pf-count').value       = '—';
        document.getElementById('pf-consequence').value = '—';
        document.getElementById('pf-consequence').className = 'pf-input';
    }
}

// ── 6. Form Submit ──
document.getElementById('violationForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var violations = JSON.parse(localStorage.getItem('vt_violations') || '[]');

    violations.push({
        id           : document.getElementById('idNumber').value,
        studentName  : document.getElementById('studentName').value.trim(),
        strand       : document.getElementById('strandInput').value,
        grade        : document.getElementById('gradeInput').value,
        section      : document.getElementById('sectionInput').value.trim(),
        violation    : document.getElementById('violationInput').value,
        reason       : document.getElementById('studentReason').value.trim(),
        date         : document.getElementById('violationDate').value,
        submittedBy  : session.username,
        submitterName: session.name,
        status       : 'Pending',
        recordId     : 'VR' + Date.now()
    });

    localStorage.setItem('vt_violations', JSON.stringify(violations));

    // Reset form
    this.reset();
    document.getElementById('violationDate').valueAsDate = new Date();
    ['strandInput', 'gradeInput', 'violationInput'].forEach(function (id) {
        document.getElementById(id).value = '';
    });
    // Reset profile panel
    ['pf-id','pf-name','pf-grade','pf-strand','pf-section','pf-violation','pf-date','pf-count','pf-consequence'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) { el.value = '—'; el.className = 'pf-input'; }
    });
    // Reset photo
    var img = document.getElementById('guestPhotoImg');
    var ph  = document.getElementById('guestPhotoPH');
    if (img) { img.style.display = 'none'; img.src = ''; }
    if (ph)  { ph.style.display  = 'block'; }

    showToast('✅ Violation submitted successfully!');
});

// ── 7. Toast ──
function showToast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 3000);
}

// ── 8. Render My Records ──
function renderMyRecords() {
    var pending = JSON.parse(localStorage.getItem('vt_violations') || '[]')
        .filter(function (v) { return v.submittedBy === session.username; });

    var recorded = JSON.parse(localStorage.getItem('vt_student_records') || '[]')
        .filter(function (v) { return v.submittedBy === session.username; });

    var mine = pending.concat(recorded);
    // Deduplicate by recordId
    var seen = {};
    mine = mine.filter(function (v) {
        if (seen[v.recordId]) return false;
        seen[v.recordId] = true;
        return true;
    });
    mine.sort(function (a, b) {
        var ta = parseInt((a.recordId || '').replace('VR', '')) || 0;
        var tb = parseInt((b.recordId || '').replace('VR', '')) || 0;
        return tb - ta;
    });

    var q = (document.getElementById('searchInput').value || '').toLowerCase();
    if (q) {
        mine = mine.filter(function (v) {
            return (v.id + v.studentName + v.violation).toLowerCase().includes(q);
        });
    }

    var tbody = document.getElementById('myTableBody');
    if (!mine.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No records found.</td></tr>';
        return;
    }

    tbody.innerHTML = mine.map(function (v) {
        var displayStatus = v.status === 'Pending' ? 'Pending' : v.status === 'handled' ? 'Handled' : 'Recorded';
        var badgeClass    = displayStatus.toLowerCase();
        return '<tr>' +
            '<td>' + v.id          + '</td>' +
            '<td>' + v.studentName + '</td>' +
            '<td>' + v.strand      + '</td>' +
            '<td>' + v.violation   + '</td>' +
            '<td>' + v.date        + '</td>' +
            '<td><span class="badge badge-' + badgeClass + '">' + displayStatus + '</span></td>' +
            '</tr>';
    }).join('');
}

function searchRecords() { renderMyRecords(); }

// ── 9. Logout ──
function logout() {
    sessionStorage.removeItem('vt_session');
    window.location.href = 'index.html';
}