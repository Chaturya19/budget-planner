// Authentication for login.html and signup.html
(function(){
    function loadData(){
        try { return JSON.parse(localStorage.getItem('budgetPlannerData')) || { users: [], session: null }; }
        catch(e){ return { users: [], session: null }; }
    }
    function saveData(data){ localStorage.setItem('budgetPlannerData', JSON.stringify(data)); }
    function simpleHash(str){ let h=0; for(let i=0;i<str.length;i++){ h=(h<<5)-h+str.charCodeAt(i); h|=0; } return String(h); }
    function togglePassword(targetId){ const input=document.getElementById(targetId); if (input) input.type = input.type === 'password' ? 'text' : 'password'; }
    function updatePasswordStrength(password){ const bar=document.querySelector('#passwordStrength .bar'); const label=document.querySelector('#passwordStrength .label'); if(!bar||!label) return; let score=0; if(password.length>=8) score++; if(/[A-Z]/.test(password)) score++; if(/[a-z]/.test(password)) score++; if(/[0-9]/.test(password)) score++; if(/[^A-Za-z0-9]/.test(password)) score++; const widths=['20%','40%','60%','80%','100%']; const colors=['#f56565','#ed8936','#f6e05e','#68d391','#48bb78']; const labels=['Weak','Fair','Good','Strong','Very strong']; const i=Math.min(Math.max(score-1,0),4); bar.style.width = widths[i]; bar.style.background = colors[i]; label.textContent = `Strength: ${labels[i]}`; }

    document.querySelectorAll('.toggle-password').forEach(btn => { btn.addEventListener('click', () => togglePassword(btn.dataset.target)); });

    const signupPassword = document.getElementById('signupPassword');
    if (signupPassword) signupPassword.addEventListener('input', (e) => updatePasswordStrength(e.target.value));

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e){
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;
            const remember = document.getElementById('rememberMe').checked;
            const data = loadData();
            const user = (data.users || []).find(u => u.email === email);
            if (!user || user.passwordHash !== simpleHash(password)) {
                alert('Invalid email or password');
                return;
            }
            data.session = { userId: user.id, remember };
            saveData(data);
            window.location.replace('dashboard.html');
        });
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', function(e){
            e.preventDefault();
            const name = document.getElementById('signupName').value.trim();
            const email = document.getElementById('signupEmail').value.trim().toLowerCase();
            const password = document.getElementById('signupPassword').value;
            const confirm = document.getElementById('signupConfirm').value;
            if (password !== confirm) { alert('Passwords do not match'); return; }
            const data = loadData();
            if ((data.users || []).some(u => u.email === email)) { alert('An account with this email already exists'); return; }
            const user = { id: Date.now(), name, email, passwordHash: simpleHash(password), created: new Date().toISOString() };
            data.users = data.users || [];
            data.users.push(user);
            data.session = { userId: user.id, remember: true };
            saveData(data);
            window.location.replace('dashboard.html');
        });
    }
})();





