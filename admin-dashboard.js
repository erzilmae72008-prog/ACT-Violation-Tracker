// Divinagracia,Borja-Admin DB.js

// ========== SIDEBAR OVERLAY ==========
var overlayEl = document.createElement('div');
overlayEl.className = 'sidebar-overlay';
document.body.appendChild(overlayEl);

// ========== SIDEBAR TOGGLE ==========
var sidebar     = document.getElementById('sidebar');
var mainContent = document.getElementById('mainContent');
var hamMenu     = document.getElementById('hamMenu');

hamMenu.addEventListener('click', function () {
    var isClosed = sidebar.classList.toggle('closed');
    mainContent.classList.toggle('shifted', !isClosed);
});

// ========== NAVIGATION ==========
var navItems = document.querySelectorAll('.nav-item[data-page]');
var pages    = document.querySelectorAll('.page');

navItems.forEach(function (item) {
    item.addEventListener('click', function (e) {
        e.preventDefault();
        var targetPage = item.getAttribute('data-page');
        navItems.forEach(function (n) { n.classList.remove('active'); });
        item.classList.add('active');
        pages.forEach(function (p) { p.classList.remove('active'); });
        var target = document.getElementById('page-' + targetPage);
        if (target) target.classList.add('active');
        if (targetPage === 'violation-history') renderViolationHistory();
        if (targetPage === 'student-records')   {
            // Reset to single-card view each time nav is clicked
            var w = document.getElementById('srWrapper');
            var p = document.getElementById('srProfileCard');
            if (w) w.classList.remove('revealed');
            if (p) p.classList.remove('visible');
            document.getElementById('srId').value      = '';
            document.getElementById('srName').value    = '';
            document.getElementById('srGrade').value   = '';
            document.getElementById('srStrand').value  = '';
            document.getElementById('srSection').value = '';
            document.getElementById('srTeacher').value = '';
        }
        if (targetPage === 'registration')      { switchRegTab('addstudent'); renderOfficers(); }
    });
});

// ========== LOGOUT ==========
function handleLogout(e) {
    e.preventDefault();
    window.location.href = 'index.html';
}

// ========== VIOLATION HISTORY ==========
function renderViolationHistory() {
    var violations = JSON.parse(localStorage.getItem('vt_violations') || '[]');
    var tbody      = document.getElementById('violationTableBody');
    if (!tbody) return;
    violations = violations.filter(function (v) { return v.status === 'Pending'; });
    if (!violations.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No violations recorded yet.</td></tr>';
        return;
    }
    var sorted = violations.slice().reverse();
    tbody.innerHTML = sorted.map(function (v) {
        return '<tr' +
            ' data-name="'          + escHtml(v.studentName || '') + '"' +
            ' data-grade-section="' + escHtml((v.grade || '') + '-' + (v.section || '').toUpperCase()) + '"' +
            ' data-reason="'        + escHtml(v.reason || 'No reason provided') + '"' +
            ' data-issued-by="'     + escHtml(v.submitterName || v.submittedBy || '—') + '"' +
            ' data-record-id="'     + escHtml(v.recordId || '') + '">' +
            '<td>' + escHtml(v.id        || '') + '</td>' +
            '<td>' + escHtml(v.strand    || '') + '</td>' +
            '<td>' + escHtml(v.violation || '') + '</td>' +
            '<td>' + escHtml(v.date      || '') + '</td>' +
            '<td><button class="btn-view" onclick="viewDetails(this)">VIEW</button></td>' +
            '</tr>';
    }).join('');
}

// ========== HELPER ==========
function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ========== VIOLATION DETAILS MODAL ==========
function openModal()  { document.getElementById('modalOverlay').classList.add('show'); }
function closeModal() { document.getElementById('modalOverlay').classList.remove('show'); }
document.getElementById('modalOverlay').addEventListener('click', function (e) { if (e.target === this) closeModal(); });

function viewDetails(btn) {
    var row   = btn.closest('tr');
    var cells = row.querySelectorAll('td');
    var sid   = cells[0].textContent.trim();

    // Pull registered student info (photo, section, grade etc.)
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    var stu      = students.find(function (s) { return s.id === sid; }) || {};

    document.getElementById('mStudentId').textContent    = sid;
    document.getElementById('mName').textContent         = stu.name    || row.getAttribute('data-name')          || '—';
    document.getElementById('mGradeSection').textContent = (stu.grade  || '') + (stu.section ? ' - ' + stu.section.toUpperCase() : '') || row.getAttribute('data-grade-section') || '—';
    document.getElementById('mStrand').textContent       = stu.strand  || cells[1].textContent.trim() || '—';
    document.getElementById('mViolation').textContent    = cells[2].textContent.trim();
    document.getElementById('mReason').textContent       = row.getAttribute('data-reason')    || '—';
    document.getElementById('mIssuedBy').textContent     = row.getAttribute('data-issued-by') || '—';
    document.getElementById('mDateIssued').textContent   = cells[3].textContent.trim();
    document.getElementById('modalOverlay').setAttribute('data-record-id', row.getAttribute('data-record-id') || '');

    // Show registered photo
    var photoEl = document.getElementById('mPhotoImg');
    var photoPH = document.getElementById('mPhotoPH');
    if (photoEl && photoPH) {
        if (stu.photo) {
            photoEl.src            = stu.photo;
            photoEl.style.display  = 'block';
            photoPH.style.display  = 'none';
        } else {
            photoEl.style.display  = 'none';
            photoPH.style.display  = 'block';
        }
    }

    openModal();
}

function recordViolation() {
    var recordId = document.getElementById('modalOverlay').getAttribute('data-record-id');
    if (!recordId) { closeModal(); return; }
    var allViolations = JSON.parse(localStorage.getItem('vt_violations') || '[]');
    var idx = allViolations.findIndex(function (v) { return v.recordId === recordId; });
    if (idx === -1) { closeModal(); return; }
    allViolations[idx].status     = 'Recorded';
    allViolations[idx].recordedAt = new Date().toLocaleDateString('en-PH');
    localStorage.setItem('vt_violations', JSON.stringify(allViolations));
    var studentRecords = JSON.parse(localStorage.getItem('vt_student_records') || '[]');
    if (!studentRecords.some(function (v) { return v.recordId === recordId; })) {
        studentRecords.push(allViolations[idx]);
        localStorage.setItem('vt_student_records', JSON.stringify(studentRecords));
    }
    closeModal();
    renderViolationHistory();
}

// ========== STUDENT RECORDS ==========
var currentStudent    = {};
var studentViolations = [];

// Auto-fill all fields as admin types the ID
function autoFillStudent(idVal) {
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    var found    = students.find(function (s) { return s.id === idVal.trim(); });
    var notFound = document.getElementById('srNotFound');

    if (found) {
        document.getElementById('srName').value    = found.name    || '';
        document.getElementById('srGrade').value   = found.grade   || '';
        document.getElementById('srStrand').value  = found.strand  || '';
        document.getElementById('srSection').value = found.section || '';
        document.getElementById('srTeacher').value = found.teacher || '';
        if (notFound) notFound.style.display = 'none';
    } else {
        document.getElementById('srName').value    = '';
        document.getElementById('srGrade').value   = '';
        document.getElementById('srStrand').value  = '';
        document.getElementById('srSection').value = '';
        document.getElementById('srTeacher').value = '';
        if (notFound && idVal.trim().length > 0) notFound.style.display = 'block';
        else if (notFound) notFound.style.display = 'none';
    }
}

function handleStudentSearch(e) {
    e.preventDefault();

    var id = document.getElementById('srId').value.trim();
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    var found    = students.find(function (s) { return s.id === id; });

    if (!found) {
        document.getElementById('srNotFound').style.display = 'block';
        document.getElementById('srProfileCard').style.display = 'none';
        return;
    }

    currentStudent = {
        id     : found.id,
        name   : found.name    || '',
        grade  : found.grade   || '',
        strand : found.strand  || '',
        section: found.section || '',
        teacher: found.teacher || '',
        gender : found.gender  || '',
        photo  : found.photo   || ''
    };

    // Show profile photo if saved
    var photoPlaceholder = document.getElementById('srPhotoPH');
    var photoImg         = document.getElementById('srPhotoImg');
    if (photoImg && photoPlaceholder) {
        if (currentStudent.photo) {
            photoImg.src               = currentStudent.photo;
            photoImg.style.display     = 'block';
            photoPlaceholder.style.display = 'none';
        } else {
            photoImg.style.display         = 'none';
            photoPlaceholder.style.display = 'block';
        }
    }

    document.getElementById('srProfileName').textContent = currentStudent.name.toUpperCase();
    document.getElementById('srProfileId').textContent   = currentStudent.id;
    document.getElementById('srNotFound').style.display  = 'none';

    // Animate: wrapper widens (form slides left), profile slides in from right
    var wrapper     = document.getElementById('srWrapper');
    var profileCard = document.getElementById('srProfileCard');

    // Step 1: expand the wrapper width — form card shifts left
    wrapper.classList.add('revealed');

    // Step 2: after wrapper starts expanding, fade+slide profile card in
    setTimeout(function () {
        profileCard.classList.add('visible');
    }, 120);
}

function openProfileModal() {
    var gradeRaw     = currentStudent.grade ? currentStudent.grade.toUpperCase() : '';
    var gradeDisplay = gradeRaw.replace('GRADE 12','GRADE TWELVE').replace('GRADE 11','GRADE ELEVEN');

    document.getElementById('pmName').textContent    = currentStudent.name    ? currentStudent.name.toUpperCase()    : '';
    document.getElementById('pmId').textContent      = currentStudent.id      || '';
    document.getElementById('pmGrade').textContent   = gradeDisplay;
    document.getElementById('pmStrand').textContent  = currentStudent.strand  ? currentStudent.strand.toUpperCase()  : '';
    document.getElementById('pmSection').textContent = currentStudent.section ? currentStudent.section.toUpperCase() : '';
    document.getElementById('pmGender').textContent  = currentStudent.gender  ? currentStudent.gender.toUpperCase()  : '—';
    document.getElementById('pmAdviser').textContent = currentStudent.teacher ? currentStudent.teacher.toUpperCase() : '—';

    // Show registered photo in modal
    var pmPhoto = document.getElementById('pmPhotoImg');
    var pmPH    = document.getElementById('pmPhotoPH');
    if (pmPhoto && pmPH) {
        if (currentStudent.photo) {
            pmPhoto.src            = currentStudent.photo;
            pmPhoto.style.display  = 'block';
            pmPH.style.display     = 'none';
        } else {
            pmPhoto.style.display  = 'none';
            pmPH.style.display     = 'block';
        }
    }

    var all = JSON.parse(localStorage.getItem('vt_student_records') || '[]');
    studentViolations = all.filter(function (v) { return v.id === currentStudent.id; });
    renderViolationLists();
    document.getElementById('profileModalOverlay').classList.add('show');
}

function renderViolationLists() {
    var total   = studentViolations.length;
    var pending = studentViolations.filter(function (v) { return v.status === 'Recorded'; });
    var handled = studentViolations.filter(function (v) { return v.status === 'handled'; });
    // Active count = total minus handled (handled ones reduce the active violation count)
    var activeCount = total - handled.length;
    document.getElementById('pvViolationCount').textContent = activeCount + ' active (total: ' + total + ')';
    var escMsg = document.getElementById('pvEscalationMsg');
    var escBar = document.getElementById('pvEscalationBar');
    if (activeCount >= 3) { escMsg.textContent = '⚠ STUDENT REACHED ' + activeCount + ' ACTIVE VIOLATIONS - REQUIRES ESCALATION'; escBar.style.display = 'block'; }
    else                  { escMsg.textContent = ''; escBar.style.display = 'none'; }

    var uList = document.getElementById('pvUnhandledList');
    uList.innerHTML = !pending.length
        ? '<p style="color:rgba(255,255,255,0.5);font-size:12px;padding:8px">No pending violations.</p>'
        : pending.map(function (v) {
            var realIdx = studentViolations.indexOf(v);
            return '<div class="pv-item"><span class="pv-item-name">' + escHtml(v.violation) + '</span>' +
                '<span class="pv-item-date">' + escHtml(v.date) + '</span>' +
                '<button class="pv-handle-btn" onclick="openHandleModal(' + realIdx + ')">HANDLE</button></div>';
          }).join('');

    var hList = document.getElementById('pvHandledList');
    hList.innerHTML = !handled.length
        ? '<p style="color:rgba(255,255,255,0.5);font-size:12px;padding:8px">No handled violations yet.</p>'
        : handled.map(function (v) {
            return '<div class="pv-item" style="flex-direction:column;align-items:flex-start;gap:6px;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;">' +
                    '<span class="pv-item-name" style="font-weight:700;">' + escHtml(v.violation) + '</span>' +
                    '<span style="display:flex;align-items:center;gap:8px;"><span class="pv-item-date">' + escHtml(v.date) + '</span><span style="color:#48c774;font-size:20px;">✔</span></span>' +
                '</div>' +
                '<div class="pv-handled-details" style="width:100%;margin-top:4px;">' +
                    '<div class="pv-detail-row"><span class="pv-dl">Action Taken:</span><span class="pv-dv">' + escHtml(v.actionTaken || '') + '</span></div>' +
                    '<div class="pv-detail-row"><span class="pv-dl">Resolved:</span><span class="pv-dv">' + escHtml(v.resolved || '') + '</span></div>' +
                    '<div class="pv-detail-row"><span class="pv-dl">Handled by:</span><span class="pv-dv">' + escHtml(v.handledBy || '') + '</span></div>' +
                '</div></div>';
          }).join('');
}

function closeProfileModal() { document.getElementById('profileModalOverlay').classList.remove('show'); }
document.getElementById('profileModalOverlay').addEventListener('click', function (e) { if (e.target === this) closeProfileModal(); });

// ========== HANDLE MODAL ==========
var currentHandleIdx = -1;

function openHandleModal(idx) {
    currentHandleIdx = idx;
    var v = studentViolations[idx];
    document.getElementById('hvViolation').textContent = v.violation + ' — ' + v.date;
    document.getElementById('hvAction').value    = '';
    document.getElementById('hvHandledBy').value = '';
    document.getElementById('hvMonth').value     = '';
    var daySel = document.getElementById('hvDay');
    daySel.innerHTML = '<option value="">Day</option>';
    for (var d = 1; d <= 31; d++) { var o = document.createElement('option'); o.value = d < 10 ? '0'+d : ''+d; o.textContent = d; daySel.appendChild(o); }
    var yearSel = document.getElementById('hvYear');
    yearSel.innerHTML = '<option value="">Year</option>';
    var cy = new Date().getFullYear();
    for (var y = cy; y >= cy - 5; y--) { var yo = document.createElement('option'); yo.value = y; yo.textContent = y; yearSel.appendChild(yo); }
    document.getElementById('handleModalOverlay').classList.add('show');
}

function closeHandleModal() { document.getElementById('handleModalOverlay').classList.remove('show'); currentHandleIdx = -1; }
document.getElementById('handleModalOverlay').addEventListener('click', function (e) { if (e.target === this) closeHandleModal(); });

function confirmHandle() {
    if (currentHandleIdx === -1) return;
    var action    = document.getElementById('hvAction').value;
    var month     = document.getElementById('hvMonth').value;
    var day       = document.getElementById('hvDay').value;
    var year      = document.getElementById('hvYear').value;
    var handledBy = document.getElementById('hvHandledBy').value.trim();
    if (!action || !month || !day || !year || !handledBy) { alert('Please fill in all fields.'); return; }

    studentViolations[currentHandleIdx].status      = 'handled';
    studentViolations[currentHandleIdx].actionTaken = action;
    studentViolations[currentHandleIdx].resolved    = day + '/' + month + '/' + year;
    studentViolations[currentHandleIdx].handledBy   = handledBy;

    var targetId = studentViolations[currentHandleIdx].recordId;
    var allRecords = JSON.parse(localStorage.getItem('vt_student_records') || '[]');
    var ridx = allRecords.findIndex(function (v) { return v.recordId === targetId; });
    if (ridx !== -1) { allRecords[ridx] = studentViolations[currentHandleIdx]; localStorage.setItem('vt_student_records', JSON.stringify(allRecords)); }

    var allViolations = JSON.parse(localStorage.getItem('vt_violations') || '[]');
    var vidx = allViolations.findIndex(function (v) { return v.recordId === targetId; });
    if (vidx !== -1) {
        allViolations[vidx].status      = 'handled';
        allViolations[vidx].actionTaken = studentViolations[currentHandleIdx].actionTaken;
        allViolations[vidx].resolved    = studentViolations[currentHandleIdx].resolved;
        allViolations[vidx].handledBy   = studentViolations[currentHandleIdx].handledBy;
        localStorage.setItem('vt_violations', JSON.stringify(allViolations));
    }
    closeHandleModal();
    renderViolationLists();
}

// ========== REGISTRATION — TAB SWITCH ==========
function switchRegTab(tab) {
    document.querySelectorAll('.reg-tab').forEach(function (t) { t.classList.remove('active'); });
    document.querySelectorAll('.reg-tab-content').forEach(function (c) { c.classList.remove('active'); });
    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById('regcontent-' + tab).classList.add('active');
}

// ========== REGISTRATION — STUDENT LIST ==========
function renderStudentList() {
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    var q = (document.getElementById('studentSearch') ? document.getElementById('studentSearch').value : '').toLowerCase();
    if (q) students = students.filter(function (s) { return (s.id + s.name + s.strand + s.section).toLowerCase().indexOf(q) !== -1; });

    var tbody = document.getElementById('studentListBody');
    if (!tbody) return;

    tbody.innerHTML = !students.length
        ? '<tr><td colspan="7" class="empty-row">No students registered yet. Use ADD STUDENT tab to register students.</td></tr>'
        : students.map(function (s) {
            return '<tr>' +
                '<td>' + escHtml(s.id      || '—') + '</td>' +
                '<td>' + escHtml(s.name    || '—') + '</td>' +
                '<td>' + escHtml(s.grade   || '—') + '</td>' +
                '<td>' + escHtml(s.strand  || '—') + '</td>' +
                '<td>' + escHtml(s.section || '—') + '</td>' +
                '<td>' + escHtml(s.teacher || '—') + '</td>' +
                '<td><button class="delete-btn" onclick="removeStudent(\'' + escHtml(s.id) + '\')">Remove</button></td>' +
                '</tr>';
          }).join('');
}

function removeStudent(id) {
    if (!confirm('Remove student ID "' + id + '" from the list?')) return;
    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    students = students.filter(function (s) { return s.id !== id; });
    localStorage.setItem('vt_students', JSON.stringify(students));
    renderStudentList();
}

// ========== REGISTRATION — PHOTO PREVIEW ==========
var regPhotoDataUrl = '';

function previewRegPhoto(event) {
    var file = event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
        regPhotoDataUrl = e.target.result;
        var preview = document.getElementById('regPhotoPreview');
        var placeholder = document.getElementById('regPhotoPlaceholder');
        preview.src = regPhotoDataUrl;
        preview.style.display = 'block';
        placeholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
}

// ========== REGISTRATION — ADD STUDENT ==========
function addStudent(e) {
    e.preventDefault();
    var id      = document.getElementById('asId').value.trim();
    var name    = document.getElementById('asName').value.trim();
    var grade   = document.getElementById('asGrade').value;
    var strand  = document.getElementById('asStrand').value;
    var section = document.getElementById('asSection').value;
    var teacher = document.getElementById('asTeacher').value.trim();
    var gender  = document.getElementById('asGender').value;

    var students = JSON.parse(localStorage.getItem('vt_students') || '[]');
    if (students.some(function (s) { return s.id === id; })) {
        showRegPopup('This ID number is already registered.', false);
        return;
    }
    students.push({ id: id, name: name, grade: grade, strand: strand, section: section, teacher: teacher, gender: gender, photo: regPhotoDataUrl });
    localStorage.setItem('vt_students', JSON.stringify(students));
    document.getElementById('addStudentForm').reset();
    // Reset photo — stay on Registration tab, just clear fields
    regPhotoDataUrl = '';
    var prev = document.getElementById('regPhotoPreview');
    var ph   = document.getElementById('regPhotoPlaceholder');
    var inp  = document.getElementById('regPhotoInput');
    if (prev) { prev.style.display = 'none'; prev.src = ''; }
    if (ph)   { ph.style.display   = 'flex'; }
    if (inp)  { inp.value = ''; }
    showRegPopup('Student "' + name + '" has been registered successfully!', true);
}

// ========== ACCESS TAB: Officers who registered to login ==========
// Access tab — shows registered officers (people who login as guest/officer)
function renderOfficers() {
    var officers   = JSON.parse(localStorage.getItem('vt_officers')   || '[]');
    var violations = JSON.parse(localStorage.getItem('vt_violations') || '[]');
    var q = (document.getElementById('officerSearch') ? document.getElementById('officerSearch').value : '').toLowerCase();
    if (q) {
        officers = officers.filter(function (o) {
            return (o.username + (o.name || '') + (o.position || '')).toLowerCase().indexOf(q) !== -1;
        });
    }
    var tbody = document.getElementById('officersBody');
    if (!tbody) return;
    if (!officers.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No officers registered yet.</td></tr>';
        return;
    }
    tbody.innerHTML = officers.map(function (o) {
        var count = violations.filter(function (v) { return v.submittedBy === o.username; }).length;
        return '<tr>' +
            '<td>' + escHtml(o.username          || '—') + '</td>' +
            '<td>' + escHtml(o.name              || '—') + '</td>' +
            '<td>' + escHtml(o.position          || '—') + '</td>' +
            '<td>' + escHtml(o.registered        || '—') + '</td>' +
            '<td style="font-weight:bold;color:var(--gold)">' + count + '</td>' +
            '<td><button class="delete-btn" onclick="removeOfficer(\'' + escHtml(o.username) + '\')">Remove</button></td>' +
            '</tr>';
    }).join('');
}

function removeOfficer(username) {
    if (!confirm('Remove officer "' + username + '"?')) return;
    var officers = JSON.parse(localStorage.getItem('vt_officers') || '[]');
    officers = officers.filter(function (o) { return o.username !== username; });
    localStorage.setItem('vt_officers', JSON.stringify(officers));
    renderOfficers();
}

// Also update switchRegTab to load officers when Access tab is clicked
var _origSwitchRegTab = switchRegTab;
function switchRegTab(tab) {
    document.querySelectorAll('.reg-tab').forEach(function (t) { t.classList.remove('active'); });
    document.querySelectorAll('.reg-tab-content').forEach(function (c) { c.classList.remove('active'); });
    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById('regcontent-' + tab).classList.add('active');
    if (tab === 'officers') renderOfficers();
    if (tab === 'addstudent') {} // just show form
}

// ========== INIT ==========
window.addEventListener('DOMContentLoaded', function () {
    renderViolationHistory();
    renderStudentList();
});
// ── Custom popup (replaces browser alert) ──
function showRegPopup(message, isSuccess) {
    var existing = document.getElementById('regPopupOverlay');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'regPopupOverlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:99999;';

    overlay.innerHTML =
        '<div style="background:#fff;border-radius:6px;padding:16px 20px;max-width:420px;width:90%;box-shadow:0 4px 16px rgba(0,0,0,0.3);">' +
        '<p style="font-family:sans-serif;font-size:14px;color:#000;margin:0 0 14px;">' + message + '</p>' +
        '<div style="text-align:right;">' +
        '<button onclick="document.getElementById(\'regPopupOverlay\').remove()" ' +
        'style="background:#1a73e8;color:#fff;border:none;border-radius:4px;padding:6px 22px;font-size:14px;cursor:pointer;">OK</button>' +
        '</div></div>';

    document.body.appendChild(overlay);
}