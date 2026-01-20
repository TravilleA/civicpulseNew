// --- INITIALIZATION ---
window.onload = () => {
    const posList = ["Chairperson", "Vice Chairperson", "Secretary General", "Treasurer", "Organizing Secretary", "Academic Secretary"];
    const defaults = {
        'electionStatus': 'CLOSED', 'users': [], 'admins': [{id:'admin', p:'1234'}], 
        'votes': {}, 'userVotes': {}, 'candidatesData': {}
    };
    posList.forEach(p => defaults.candidatesData[p] = []);
    
    Object.keys(defaults).forEach(k => { 
        if(!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(defaults[k])); 
    });
    showSection('HOME');
};

// --- AUTH & NAV ---
function showSection(id) {
    if (id === 'VOTING' && localStorage.getItem('electionStatus') === 'CLOSED') {
        alert("Polls are currently CLOSED. Check back later."); return;
    }
    document.querySelectorAll('.section-container').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    updateNav();
    if (id === 'VOTING') refreshVotingUI();
    if (id === 'ADMIN_DASHBOARD') refreshAdminUI();
    if (id === 'RESULTS') loadResults();
}

function updateNav() {
    const u = localStorage.getItem('currentUser'), a = localStorage.getItem('currentAdmin'), nav = document.getElementById('mainNav');
    let h = `<a onclick="showSection('HOME')">HOME</a>`;
    if (a) h += `<a onclick="showSection('ADMIN_DASHBOARD')">ADMIN</a><a onclick="showSection('RESULTS')">RESULTS</a><a onclick="logout()">LOGOUT</a>`;
    else if (u) h += `<a onclick="showSection('VOTING')">VOTE</a><a onclick="showSection('RESULTS')">RESULTS</a><a onclick="logout()">LOGOUT</a>`;
    else h += `<a onclick="showSection('LOGIN')">VOTER</a><a onclick="showSection('ADMIN_LOGIN')">BOARD</a>`;
    nav.innerHTML = h;
}

function logout() {
    const u = localStorage.getItem('currentUser');
    if(u) {
        const uVs = JSON.parse(localStorage.getItem('userVotes'))[u] || {};
        if(Object.keys(uVs).length > 0 && Object.keys(uVs).length < 6) {
            if(!confirm("Warning: Your ballot is incomplete (Voted for " + Object.keys(uVs).length + "/6). Logout anyway?")) return;
        }
    }
    localStorage.removeItem('currentUser'); localStorage.removeItem('currentAdmin'); showSection('HOME');
}

// --- VOTING SYSTEM ---
function refreshVotingUI() {
    const u = localStorage.getItem('currentUser'), uVs = JSON.parse(localStorage.getItem('userVotes'))[u] || {};
    const pts = ["Chairperson", "Vice Chairperson", "Secretary General", "Treasurer", "Organizing Secretary", "Academic Secretary"];
    document.getElementById('voterWelcomeHub').innerHTML = `<div class="card-highlight"><h3>Voter ID: ${u}</h3><p>Progress: ${Object.keys(uVs).length}/6 Cast</p></div>`;
    document.getElementById('positionsButtonsContainer').innerHTML = pts.map(p => `
        <button onclick="showCandidates('${p}')" class="${uVs[p]?'btn-success':'btn-primary'}" style="width:100%; display:flex; justify-content:space-between;">
            <span>${p}</span><span>${uVs[p]?'VOTED ✓':'VOTE →'}</span>
        </button>`).join('');
}

function showCandidates(pos) {
    const u = localStorage.getItem('currentUser'), uVs = JSON.parse(localStorage.getItem('userVotes'))[u] || {};
    if (uVs[pos]) return alert("You have already voted for " + pos);
    
    const cands = JSON.parse(localStorage.getItem('candidatesData'))[pos];
    if (!cands || cands.length === 0) return alert("No candidates cleared for this seat.");

    document.getElementById('positionsButtonsContainer').style.display = 'none';
    document.getElementById('candidatesContainer').style.display = 'block';
    document.getElementById('selectedPosition').textContent = pos;
    document.getElementById('candidateOptions').innerHTML = cands.map(c => `
        <label class="card" style="display:flex; align-items:center; gap:15px; cursor:pointer;">
            <input type="radio" name="candidate" value="${c.name}" required>
            <img src="${c.photo}" width="50" height="50" style="border-radius:50%; object-fit:cover;">
            <strong>${c.name}</strong>
        </label>`).join('');
}

document.getElementById('candidateVoteForm').onsubmit = e => {
    e.preventDefault();
    const u = localStorage.getItem('currentUser'), pos = document.getElementById('selectedPosition').textContent;
    const sel = document.querySelector('input[name="candidate"]:checked').value;
    let vs = JSON.parse(localStorage.getItem('votes')), uVs = JSON.parse(localStorage.getItem('userVotes'));

    if (uVs[u] && uVs[u][pos]) return alert("Duplicate vote detected.");
    if (!vs[pos]) vs[pos] = {}; vs[pos][sel] = (vs[pos][sel]||0)+1;
    if (!uVs[u]) uVs[u] = {}; uVs[u][pos] = sel;

    localStorage.setItem('votes', JSON.stringify(vs)); localStorage.setItem('userVotes', JSON.stringify(uVs));
    alert("Vote cast for " + sel); backToPositions(); refreshVotingUI();
};

// --- ADMIN & CRUD ---
document.getElementById('addCandidateForm').onsubmit = e => {
    e.preventDefault();
    const fr = new FileReader(), p = e.target.position.value, n = e.target.name.value;
    fr.onload = ev => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX = 150; canvas.width = MAX; canvas.height = img.height * (MAX/img.width);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            const d = JSON.parse(localStorage.getItem('candidatesData'));
            d[p].push({name:n, photo:canvas.toDataURL('image/jpeg', 0.6)});
            localStorage.setItem('candidatesData', JSON.stringify(d));
            alert("Added!"); refreshAdminUI(); e.target.reset();
        };
        img.src = ev.target.result;
    };
    fr.readAsDataURL(e.target.photo.files[0]);
};

function deleteCandidate(pos, name) {
    if(confirm("Delete " + name + "?")) {
        let d = JSON.parse(localStorage.getItem('candidatesData'));
        d[pos] = d[pos].filter(c => c.name !== name);
        localStorage.setItem('candidatesData', JSON.stringify(d));
        refreshAdminUI();
    }
}

function refreshAdminUI() {
    document.getElementById('currentStatusText').textContent = localStorage.getItem('electionStatus');
    const data = JSON.parse(localStorage.getItem('candidatesData')), body = document.getElementById('adminCandidateTableBody');
    body.innerHTML = '';
    Object.keys(data).forEach(p => data[p].forEach(c => {
        body.innerHTML += `<tr><td><img src="${c.photo}" width="35" style="border-radius:50%"></td><td>${c.name}</td><td>${p}</td>
        <td><button onclick="deleteCandidate('${p}','${c.name}')" class="btn-danger" style="padding:5px">X</button></td></tr>`;
    }));
}

function auditVoters() {
    const q = document.getElementById('voterSearchInput').value.toLowerCase();
    const uvs = JSON.parse(localStorage.getItem('userVotes'));
    document.getElementById('voterAuditList').innerHTML = Object.keys(uvs).filter(id => id.toLowerCase().includes(q)).map(id => `
        <div class="badge" style="display:block; margin:5px 0;">${id} - ${Object.keys(uvs[id]).length}/6 Cast</div>`).join('');
}

// --- RESULTS (CHART FIX) ---
let chartArr = [];
function loadResults() {
    chartArr.forEach(c => c.destroy()); chartArr = [];
    const reg = JSON.parse(localStorage.getItem('users')).length, uVs = JSON.parse(localStorage.getItem('userVotes')), vtd = Object.keys(uVs).length;
    chartArr.push(new Chart(document.getElementById('turnoutPieChart'), {
        type:'pie', data:{labels:['Voted','Waiting'], datasets:[{data:[vtd, reg-vtd], backgroundColor:['#10b981','#eee']}]}
    }));
    const con = document.getElementById('resultsContainer'), vs = JSON.parse(localStorage.getItem('votes')), cData = JSON.parse(localStorage.getItem('candidatesData'));
    con.innerHTML = '';
    Object.keys(cData).forEach(pos => {
        if(cData[pos].length > 0) {
            const div = document.createElement('div'); div.className = 'card';
            div.innerHTML = `<h4>${pos}</h4><canvas id="chart-${pos.replace(/\s/g,'')}"></canvas>`;
            con.appendChild(div);
            const ctx = document.getElementById(`chart-${pos.replace(/\s/g,'')}`).getContext('2d');
            chartArr.push(new Chart(ctx, {
                type:'bar', data:{labels:cData[pos].map(c=>c.name), datasets:[{label:'Votes', data:cData[pos].map(c=>vs[pos]?.[c.name]||0), backgroundColor:'#2563eb'}]}
            }));
        }
    });
}

// --- UTILS ---
function toggleElectionStatus(s) { localStorage.setItem('electionStatus', s); refreshAdminUI(); }
function resetElection() { if(confirm("Wipe all votes?")) { localStorage.setItem('votes','{}'); localStorage.setItem('userVotes','{}'); refreshAdminUI(); } }
function backToPositions() { document.getElementById('positionsButtonsContainer').style.display='grid'; document.getElementById('candidatesContainer').style.display='none'; }
function showRegister() { document.getElementById('loginFormContainer').style.display='none'; document.getElementById('registrationFormContainer').style.display='block'; }
function showLogin() { document.getElementById('loginFormContainer').style.display='block'; document.getElementById('registrationFormContainer').style.display='none'; }

document.getElementById('loginForm').onsubmit = e => {
    e.preventDefault();
    const u = document.getElementById('username').value, p = document.getElementById('password').value;
    const f = JSON.parse(localStorage.getItem('users')).find(x => x.username===u && x.password===p);
    if(f){ localStorage.setItem('currentUser',u); showSection('VOTING'); } else alert("Bad Credentials");
};
document.getElementById('registrationForm').onsubmit = e => {
    e.preventDefault();
    const u = document.getElementById('newUsername').value, p = document.getElementById('newPassword').value;
    const us = JSON.parse(localStorage.getItem('users')); us.push({username:u, password:p});
    localStorage.setItem('users', JSON.stringify(us)); alert("Success!"); showLogin();
};
document.getElementById('adminLoginForm').onsubmit = e => {
    e.preventDefault();
    const id = document.getElementById('adminId').value, p = document.getElementById('adminPassword').value;
    const f = JSON.parse(localStorage.getItem('admins')).find(x => x.id===id && x.p===p);
    if(f){ localStorage.setItem('currentAdmin',id); showSection('ADMIN_DASHBOARD'); } else alert("Access Denied");
};