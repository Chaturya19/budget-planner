// Extracted from original script.js: main app logic only
class BudgetPlanner {
    constructor() {
        this.data = {
            income: [],
            expenses: [],
            savingsGoals: [],
            events: [],
            eventCategories: [],
            users: [],
            session: null
        };
        this.charts = {};
        this.currentEvent = null;
        this.init();
    }

    init() {
        this.loadData();
        this.guardSession();
        this.setupEventListeners();
        this.updateDashboard();
        this.updateCharts();
        this.setDefaultDates();
        this.applySession();
        this.updateBudgetHealth();
        this.populateReportsMonth();
    }

    guardSession() {
        if (!this.data.session || !this.data.session.userId) {
            window.location.replace('login.html');
        }
    }

    loadData() {
        const savedData = localStorage.getItem('budgetPlannerData');
        if (savedData) {
            this.data = { ...this.data, ...JSON.parse(savedData) };
        }
    }

    saveData() {
        localStorage.setItem('budgetPlannerData', JSON.stringify(this.data));
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            // For multi-page, these are anchors; no JS needed
        });

        const incomeForm = document.getElementById('incomeForm');
        if (incomeForm) incomeForm.addEventListener('submit', (e) => this.handleIncomeSubmit(e));
        const expenseForm = document.getElementById('expenseForm');
        if (expenseForm) expenseForm.addEventListener('submit', (e) => this.handleExpenseSubmit(e));
        const savingsForm = document.getElementById('savingsForm');
        if (savingsForm) savingsForm.addEventListener('submit', (e) => this.handleSavingsSubmit(e));
        const eventForm = document.getElementById('eventForm');
        if (eventForm) eventForm.addEventListener('submit', (e) => this.handleEventSubmit(e));
        const categoryForm = document.getElementById('categoryForm');
        if (categoryForm) categoryForm.addEventListener('submit', (e) => this.handleCategorySubmit(e));

        const exportCsvBtn = document.getElementById('exportCSV');
        const exportPdfBtn = document.getElementById('exportPDF');
        if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => this.exportData('csv'));
        if (exportPdfBtn) exportPdfBtn.addEventListener('click', () => this.exportData('pdf'));

        const modal = document.getElementById('categoryModal');
        const closeBtn = document.querySelector('.close');
        if (modal && closeBtn) {
            closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
            window.addEventListener('click', (e) => { if (e.target === modal) { modal.style.display = 'none'; } });
        }

        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) logoutBtn.addEventListener('click', () => this.logout());
        const logoutBtnTop = document.getElementById('logoutBtnTop');
        if (logoutBtnTop) logoutBtnTop.addEventListener('click', () => this.logout());

        // Profile menu toggle
        const profileTrigger = document.getElementById('profileTrigger');
        const profileDropdown = document.getElementById('profileDropdown');
        if (profileTrigger && profileDropdown) {
            profileTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                profileDropdown.classList.toggle('open');
            });
            document.addEventListener('click', () => profileDropdown.classList.remove('open'));
        }

        // Open Profile/Settings sheets
        const openProfile = document.getElementById('openProfile');
        const openSettings = document.getElementById('openSettings');
        const profileSheet = document.getElementById('profileSheet');
        const settingsSheet = document.getElementById('settingsSheet');
        if (openProfile && profileSheet) {
            openProfile.addEventListener('click', (e) => {
                e.preventDefault();
                this.populateProfileForm();
                profileSheet.classList.add('open');
            });
        }
        if (openSettings && settingsSheet) {
            openSettings.addEventListener('click', (e) => {
                e.preventDefault();
                this.populateSettingsForm();
                settingsSheet.classList.add('open');
            });
        }

        document.querySelectorAll('.sheet .sheet-close, .sheet [data-close]')
            .forEach(el => el.addEventListener('click', () => {
                el.closest('.sheet').classList.remove('open');
            }));

        const saveProfile = document.getElementById('saveProfile');
        if (saveProfile) saveProfile.addEventListener('click', () => this.saveProfile());
        const saveSettings = document.getElementById('saveSettings');
        if (saveSettings) saveSettings.addEventListener('click', () => this.saveSettings());

        // Quick Actions
        const quick = document.getElementById('quickActionsCard');
        if (quick) {
            quick.querySelectorAll('button[data-action]').forEach(btn => {
                btn.addEventListener('click', () => this.handleQuickAction(btn.dataset.action));
            });
        }

        const reportsMonth = document.getElementById('reportsMonth');
        if (reportsMonth) {
            reportsMonth.addEventListener('change', () => this.updateReports());
        }
    }

    switchTab(tabName) {}

    hideAuth() {}

    logout() {
        this.data.session = null;
        this.saveData();
        window.location.replace('login.html');
    }

    applySession() {
        const user = this.data.users.find(u => u.id === (this.data.session && this.data.session.userId));
        if (!user) return;
        const nameEl = document.getElementById('profileName'); if (nameEl) nameEl.textContent = user.name;
        const emailEl = document.getElementById('profileEmail'); if (emailEl) emailEl.textContent = user.email;
        const avatarEl = document.getElementById('userAvatar'); if (avatarEl) avatarEl.textContent = (user.name || user.email).charAt(0).toUpperCase();
        const dName = document.getElementById('ddProfileName'); if (dName) dName.textContent = user.name;
        const dEmail = document.getElementById('ddProfileEmail'); if (dEmail) dEmail.textContent = user.email;
        const thumb = document.getElementById('profileThumb'); if (thumb) thumb.src = user.avatar || '';
    }

    populateProfileForm() {
        const user = this.data.users.find(u => u.id === (this.data.session && this.data.session.userId));
        if (!user) return;
        const pfName = document.getElementById('pfName'); if (pfName) pfName.value = user.name || '';
        const pfEmail = document.getElementById('pfEmail'); if (pfEmail) pfEmail.value = user.email || '';
        const pfPhone = document.getElementById('pfPhone'); if (pfPhone) pfPhone.value = user.phone || '';
        const pfAddress = document.getElementById('pfAddress'); if (pfAddress) pfAddress.value = user.address || '';
        const avatarPrev = document.getElementById('pfAvatarPreview'); if (avatarPrev) avatarPrev.src = user.avatar || '';
        const pfAvatar = document.getElementById('pfAvatar');
        if (pfAvatar) {
            pfAvatar.value = '';
            pfAvatar.onchange = () => {
                const file = pfAvatar.files && pfAvatar.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => { if (avatarPrev) avatarPrev.src = reader.result; };
                reader.readAsDataURL(file);
            };
        }
    }

    populateSettingsForm() {
        const currencySel = document.getElementById('stCurrency');
        const themeSel = document.getElementById('stTheme');
        const settings = (this.data.settings || { currency: 'INR', theme: 'system' });
        if (currencySel) currencySel.value = settings.currency || 'INR';
        if (themeSel) themeSel.value = settings.theme || 'system';
    }

    saveProfile() {
        const userId = this.data.session && this.data.session.userId;
        if (!userId) return;
        const user = this.data.users.find(u => u.id === userId);
        if (!user) return;
        const name = (document.getElementById('pfName') || {}).value || user.name;
        const email = (document.getElementById('pfEmail') || {}).value || user.email;
        const phone = (document.getElementById('pfPhone') || {}).value || user.phone;
        const address = (document.getElementById('pfAddress') || {}).value || user.address;
        const avatarSrc = (document.getElementById('pfAvatarPreview') || {}).src || user.avatar;
        user.name = name; user.email = email; user.phone = phone; user.address = address; user.avatar = avatarSrc;
        this.saveData();
        this.applySession();
        const sheet = document.getElementById('profileSheet'); if (sheet) sheet.classList.remove('open');
        this.showMessage('Profile updated.', 'success');
    }

    saveSettings() {
        const currency = (document.getElementById('stCurrency') || {}).value || 'INR';
        const theme = (document.getElementById('stTheme') || {}).value || 'system';
        // Password change
        const currentPass = (document.getElementById('stCurrentPass') || {}).value || '';
        const newPass = (document.getElementById('stNewPass') || {}).value || '';
        const newPass2 = (document.getElementById('stNewPass2') || {}).value || '';
        this.data.settings = { currency, theme };
        if (newPass || newPass2 || currentPass) {
            if (newPass.length < 8) { this.showMessage('New password must be at least 8 characters.', 'error'); return; }
            if (newPass !== newPass2) { this.showMessage('New passwords do not match.', 'error'); return; }
            const userId = this.data.session && this.data.session.userId;
            const user = this.data.users.find(u => u.id === userId);
            const hash = (str)=>{ let h=0; for(let i=0;i<str.length;i++){ h=(h<<5)-h+str.charCodeAt(i); h|=0; } return String(h); };
            if (!user || user.passwordHash !== hash(currentPass)) { this.showMessage('Current password is incorrect.', 'error'); return; }
            user.passwordHash = hash(newPass);
        }
        this.saveData();
        const sheet = document.getElementById('settingsSheet'); if (sheet) sheet.classList.remove('open');
        this.showMessage('Settings saved.', 'success');
    }

    handleIncomeSubmit(e) {
        e.preventDefault();
        const income = {
            id: Date.now(),
            source: document.getElementById('incomeSource').value,
            amount: parseFloat(document.getElementById('incomeAmount').value),
            date: document.getElementById('incomeDate').value,
            timestamp: new Date().toISOString()
        };
        this.data.income.push(income);
        this.saveData();
        this.updateDashboard();
        this.updateCharts();
        this.updateBudgetHealth();
        this.showMessage('Income added successfully!', 'success');
        e.target.reset();
        this.setDefaultDates();
    }

    handleExpenseSubmit(e) {
        e.preventDefault();
        const expense = {
            id: Date.now(),
            category: document.getElementById('expenseCategory').value,
            description: document.getElementById('expenseDescription').value,
            amount: parseFloat(document.getElementById('expenseAmount').value),
            date: document.getElementById('expenseDate').value,
            timestamp: new Date().toISOString()
        };
        this.data.expenses.push(expense);
        this.saveData();
        this.updateDashboard();
        this.updateCharts();
        this.updateBudgetHealth();
        this.showMessage('Expense added successfully!', 'success');
        e.target.reset();
        this.setDefaultDates();
    }

    handleSavingsSubmit(e) {
        e.preventDefault();
        const goal = {
            id: Date.now(),
            name: document.getElementById('savingsGoal').value,
            target: parseFloat(document.getElementById('savingsTarget').value),
            deadline: document.getElementById('savingsDeadline').value,
            current: 0,
            created: new Date().toISOString()
        };
        this.data.savingsGoals.push(goal);
        this.saveData();
        this.updateSavingsGoals();
        this.showMessage('Savings goal created successfully!', 'success');
        e.target.reset();
    }

    handleEventSubmit(e) {
        e.preventDefault();
        const event = {
            id: Date.now(),
            name: document.getElementById('eventName').value,
            type: document.getElementById('eventType').value,
            date: document.getElementById('eventDate').value,
            budget: parseFloat(document.getElementById('eventBudget').value),
            spent: 0,
            categories: [],
            created: new Date().toISOString()
        };
        this.data.events.push(event);
        this.currentEvent = event;
        this.saveData();
        this.updateEventsDisplay();
        this.updateBudgetHealth();
        this.showMessage('Event created successfully!', 'success');
        e.target.reset();
    }

    handleCategorySubmit(e) {
        e.preventDefault();
        if (!this.currentEvent) { this.showMessage('Please create an event first!', 'error'); return; }
        const category = {
            id: Date.now(),
            name: document.getElementById('categoryName').value,
            budget: parseFloat(document.getElementById('categoryBudget').value),
            spent: parseFloat(document.getElementById('categorySpent').value) || 0,
            eventId: this.currentEvent.id
        };
        this.data.eventCategories.push(category);
        this.currentEvent.categories.push(category.id);
        this.currentEvent.spent += category.spent;
        this.saveData();
        this.updateEventsDisplay();
        this.updateBudgetHealth();
        this.showMessage('Category added successfully!', 'success');
        e.target.reset();
        document.getElementById('categoryModal').style.display = 'none';
    }

    updateDashboard() {
        this.updateSummaryStats();
        this.updateAlerts();
        this.updateRecentTransactions();
    }

    handleQuickAction(action) {
        if (action === 'add-income' || action === 'add-expense' || action === 'add-goal') {
            window.location.href = 'personal.html';
        } else if (action === 'new-event') {
            window.location.href = 'events.html';
        }
    }

    updateBudgetHealth() {
        const scoreEl = document.getElementById('budgetHealthScore');
        const barEl = document.getElementById('budgetHealthBar');
        const labelEl = document.getElementById('budgetHealthLabel');
        if (!scoreEl || !barEl || !labelEl) return;
        const totalIncome = this.data.income.reduce((s, i) => s + i.amount, 0);
        const totalExpenses = this.data.expenses.reduce((s, i) => s + i.amount, 0);
        const savingsTarget = this.data.savingsGoals.reduce((s, g) => s + g.target, 0) || 1;
        const savingsCurrent = this.data.savingsGoals.reduce((s, g) => s + g.current, 0);
        const balance = Math.max(totalIncome - totalExpenses, 0);
        let score = 0;
        if (totalIncome > 0) {
            const spendRatio = totalExpenses / totalIncome; // less is better
            const saveProgress = savingsCurrent / savingsTarget; // more is better
            score = (1 - Math.min(spendRatio, 1)) * 60 + Math.min(saveProgress, 1) * 40;
        }
        const percent = Math.round(score);
        scoreEl.textContent = `${percent}`;
        barEl.style.width = `${percent}%`;
        labelEl.textContent = percent >= 80 ? 'Excellent' : percent >= 60 ? 'Good' : percent >= 40 ? 'Fair' : 'Needs attention';
    }

    updateSummaryStats() {
        const totalIncome = this.data.income.reduce((sum, item) => sum + item.amount, 0);
        const totalExpenses = this.data.expenses.reduce((sum, item) => sum + item.amount, 0);
        const totalSavings = this.data.savingsGoals.reduce((sum, goal) => sum + goal.current, 0);
        const balance = totalIncome - totalExpenses;
        const ti = document.getElementById('totalIncome'); if (ti) ti.textContent = this.formatCurrency(totalIncome);
        const te = document.getElementById('totalExpenses'); if (te) te.textContent = this.formatCurrency(totalExpenses);
        const ts = document.getElementById('totalSavings'); if (ts) ts.textContent = this.formatCurrency(totalSavings);
        const bl = document.getElementById('balance'); if (bl) bl.textContent = this.formatCurrency(balance);
    }

    updateAlerts() {
        const alertsContainer = document.getElementById('alertsContainer');
        if (!alertsContainer) return;
        const alerts = [];
        const totalIncome = this.data.income.reduce((sum, item) => sum + item.amount, 0);
        const totalExpenses = this.data.expenses.reduce((sum, item) => sum + item.amount, 0);
        if (totalExpenses > totalIncome) {
            alerts.push({ type: 'danger', message: `You're overspending by ${this.formatCurrency(totalExpenses - totalIncome)}!` });
        }
        this.data.savingsGoals.forEach(goal => {
            const deadline = new Date(goal.deadline);
            const today = new Date();
            const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
            if (daysLeft < 30 && goal.current < goal.target) {
                alerts.push({ type: 'warning', message: `Savings goal "${goal.name}" deadline in ${daysLeft} days!` });
            }
        });
        this.data.events.forEach(event => {
            if (event.spent > event.budget) {
                alerts.push({ type: 'danger', message: `Event "${event.name}" is over budget by ${this.formatCurrency(event.spent - event.budget)}!` });
            }
        });
        if (alerts.length === 0) {
            alertsContainer.innerHTML = '<p class="no-alerts">No alerts at this time</p>';
        } else {
            alertsContainer.innerHTML = alerts.map(alert => `
                <div class="alert ${alert.type}">
                    <i class="fas fa-exclamation-triangle"></i>
                    ${alert.message}
                </div>`).join('');
        }
    }

    updateRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        if (!container) return;
        const allTransactions = [
            ...this.data.income.map(item => ({ ...item, type: 'income' })),
            ...this.data.expenses.map(item => ({ ...item, type: 'expense' }))
        ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 3);
        if (allTransactions.length === 0) {
            container.innerHTML = '<p class="no-data">No transactions yet</p>';
            return;
        }
        container.innerHTML = allTransactions.map(transaction => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-description">${transaction.description || transaction.source}</div>
                    <div class="transaction-category">${transaction.category || 'Income'}</div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                </div>
            </div>
        `).join('');
    }

    updateSavingsGoals() {
        const container = document.getElementById('savingsGoalsList');
        if (this.data.savingsGoals.length === 0) {
            container.innerHTML = '<p class="no-data">No savings goals yet</p>';
            return;
        }
        container.innerHTML = this.data.savingsGoals.map(goal => {
            const progress = (goal.current / goal.target) * 100;
            const daysLeft = Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24));
            return `
                <div class="goal-item">
                    <div class="goal-header">
                        <span class="goal-name">${goal.name}</span>
                        <span class="goal-amount">${this.formatCurrency(goal.current)} / ${this.formatCurrency(goal.target)}</span>
                    </div>
                    <div class="goal-progress">
                        <div class="goal-progress-bar" style="width: ${Math.min(progress, 100)}%"></div>
                    </div>
                    <div class="goal-details">
                        <span>${progress.toFixed(1)}% Complete</span>
                        <span>${daysLeft} days left</span>
                    </div>
                </div>`;
        }).join('');
    }

    updateCharts() { this.updateMonthlyChart(); this.updateCategoryChart(); }

    updateSpendingChart() {}

    updateMonthlyChart() {
        const canvas = document.getElementById('monthlyChart'); if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (this.charts.monthly) { this.charts.monthly.destroy(); }
        const last6Months = this.getLast6Months();
        const monthlyData = last6Months.map(month => {
            const monthStart = new Date(month.year, month.month, 1);
            const monthEnd = new Date(month.year, month.month + 1, 0);
            const income = this.data.income.filter(item => { const d = new Date(item.date); return d >= monthStart && d <= monthEnd; }).reduce((s, i) => s + i.amount, 0);
            const expenses = this.data.expenses.filter(item => { const d = new Date(item.date); return d >= monthStart && d <= monthEnd; }).reduce((s, i) => s + i.amount, 0);
            return { income, expenses };
        });
        this.charts.monthly = new Chart(ctx, { type: 'bar', data: { labels: last6Months.map(m => m.name), datasets: [{ label: 'Income', data: monthlyData.map(d => d.income), backgroundColor: '#48bb78', borderRadius: 5 }, { label: 'Expenses', data: monthlyData.map(d => d.expenses), backgroundColor: '#f56565', borderRadius: 5 }] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { callback: function(value){ try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value); } catch (e) { return '₹' + Number(value).toLocaleString('en-IN'); } } } } }, plugins: { legend: { position: 'top' } } } });
    }

    updateCategoryChart(filter = 'all') {
        const canvas = document.getElementById('categoryChart'); if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (this.charts.category) { this.charts.category.destroy(); }
        const categoryTotals = {};
        const expenses = filter === 'all' ? this.data.expenses : this.data.expenses.filter(it => {
            const [year, month] = filter.split('-').map(Number);
            const start = new Date(year, month-1, 1);
            const end = new Date(year, month, 0);
            const d = new Date(it.date);
            return d >= start && d <= end;
        });
        expenses.forEach(expense => { categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount; });
        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = this.generateNexoraColors(labels.length);
        this.charts.category = new Chart(ctx, { type: 'pie', data: { labels: labels.map(label => this.formatCategoryName(label)), datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { padding: 20, usePointStyle: true } } } } });
    }

    updateEventsDisplay() { this.updateActiveEvents(); this.updateEventCategories(); }

    updateActiveEvents() {
        const container = document.getElementById('activeEvents');
        if (this.data.events.length === 0) { container.innerHTML = '<p class="no-data">No events created yet</p>'; return; }
        container.innerHTML = this.data.events.map(event => {
            const progress = (event.spent / event.budget) * 100;
            const daysLeft = Math.ceil((new Date(event.date) - new Date()) / (1000 * 60 * 60 * 24));
            return `
                <div class="event-item">
                    <div class="event-header">
                        <span class="event-name">${event.name}</span>
                        <span class="event-type">${event.type}</span>
                    </div>
                    <div class="event-details">
                        <div class="event-detail"><div class="event-detail-label">Budget</div><div class="event-detail-value">${this.formatCurrency(event.budget)}</div></div>
                        <div class="event-detail"><div class="event-detail-label">Spent</div><div class="event-detail-value">${this.formatCurrency(event.spent)}</div></div>
                        <div class="event-detail"><div class="event-detail-label">Remaining</div><div class="event-detail-value">${this.formatCurrency(event.budget - event.spent)}</div></div>
                        <div class="event-detail"><div class="event-detail-label">Days Left</div><div class="event-detail-value">${daysLeft}</div></div>
                    </div>
                    <div class="category-progress"><div class="category-progress-bar" style="width: ${Math.min(progress, 100)}%"></div></div>
                    <button class="btn btn-secondary" onclick="budgetPlanner.openCategoryModal(${event.id})"><i class="fas fa-plus"></i> Add Category</button>
                </div>`;
        }).join('');
    }

    updateEventCategories() {
        const container = document.getElementById('eventCategories');
        if (!this.currentEvent) { container.innerHTML = '<p class="no-data">Select an event to manage categories</p>'; return; }
        const eventCategories = this.data.eventCategories.filter(cat => cat.eventId === this.currentEvent.id);
        if (eventCategories.length === 0) { container.innerHTML = '<p class="no-data">No categories added yet</p>'; return; }
        container.innerHTML = eventCategories.map(category => {
            const progress = (category.spent / category.budget) * 100;
            return `
                <div class="category-item">
                    <div class="category-name">${category.name}</div>
                    <div class="category-budget">${this.formatCurrency(category.budget)}</div>
                    <div class="category-spent">Spent: ${this.formatCurrency(category.spent)}</div>
                    <div class="category-progress"><div class="category-progress-bar" style="width: ${Math.min(progress, 100)}%"></div></div>
                </div>`;
        }).join('');
    }

    openCategoryModal(eventId) { this.currentEvent = this.data.events.find(event => event.id === eventId); document.getElementById('categoryModal').style.display = 'block'; }
    updateReports() {
        const filter = (document.getElementById('reportsMonth') || { value: 'all' }).value;
        const { totalIncome, totalExpenses } = this.getFilteredTotals(filter);
        const balance = totalIncome - totalExpenses;
        const rIncome = document.getElementById('rTotalIncome');
        const rExpenses = document.getElementById('rTotalExpenses');
        const rBalance = document.getElementById('rBalance');
        if (rIncome) rIncome.textContent = this.formatCurrency(totalIncome);
        if (rExpenses) rExpenses.textContent = this.formatCurrency(totalExpenses);
        if (rBalance) rBalance.textContent = this.formatCurrency(balance);
        // Only keep the category chart for compact view
        this.updateCategoryChart(filter);
    }

    populateReportsMonth() {
        const sel = document.getElementById('reportsMonth');
        if (!sel) return;
        // Clear existing except first
        while (sel.options.length > 1) sel.remove(1);
        const months = this.getLast6Months();
        months.reverse().forEach(m => {
            const opt = document.createElement('option');
            opt.value = `${m.year}-${String(m.month+1).padStart(2,'0')}`;
            opt.textContent = m.name;
            sel.appendChild(opt);
        });
    }

    getFilteredTotals(filter) {
        if (filter === 'all') {
            return {
                totalIncome: this.data.income.reduce((s,i)=>s+i.amount,0),
                totalExpenses: this.data.expenses.reduce((s,i)=>s+i.amount,0)
            };
        }
        const [year, month] = filter.split('-').map(Number);
        const start = new Date(year, month-1, 1);
        const end = new Date(year, month, 0);
        const totalIncome = this.data.income.filter(it => { const d=new Date(it.date); return d>=start && d<=end; }).reduce((s,i)=>s+i.amount,0);
        const totalExpenses = this.data.expenses.filter(it => { const d=new Date(it.date); return d>=start && d<=end; }).reduce((s,i)=>s+i.amount,0);
        return { totalIncome, totalExpenses };
    }
    exportData(format) { if (format === 'csv') { this.exportToCSV(); } else if (format === 'pdf') { this.exportToPDF(); } }
    exportToCSV() {
        let csv = 'Type,Description,Category,Amount,Date\n';
        this.data.income.forEach(item => { csv += `Income,"${item.source}",Income,${item.amount},"${item.date}"\n`; });
        this.data.expenses.forEach(item => { csv += `Expense,"${item.description}","${item.category}",${item.amount},"${item.date}"\n`; });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'budget_data.csv'; a.click(); window.URL.revokeObjectURL(url);
    }
    exportToPDF() {
        const printWindow = window.open('', '_blank');
        const content = this.generatePrintContent();
        printWindow.document.write(`
            <html><head><title>Budget Report</title>
            <style>body{font-family:Arial,sans-serif;margin:20px;}h1,h2{color:#333;}table{width:100%;border-collapse:collapse;margin:20px 0;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#f2f2f2;}.summary{background-color:#f9f9f9;padding:15px;margin:20px 0;}</style>
            </head><body>${content}</body></html>`);
        printWindow.document.close();
        printWindow.print();
    }
    generatePrintContent() {
        const totalIncome = this.data.income.reduce((sum, item) => sum + item.amount, 0);
        const totalExpenses = this.data.expenses.reduce((sum, item) => sum + item.amount, 0);
        const balance = totalIncome - totalExpenses;
        let content = `
            <h1>Budget Report</h1>
            <div class="summary">
                <h2>Financial Summary</h2>
                <p><strong>Total Income:</strong> ${this.formatCurrency(totalIncome)}</p>
                <p><strong>Total Expenses:</strong> ${this.formatCurrency(totalExpenses)}</p>
                <p><strong>Balance:</strong> ${this.formatCurrency(balance)}</p>
            </div>`;
        if (this.data.income.length > 0) {
            content += `<h2>Income</h2><table><tr><th>Source</th><th>Amount</th><th>Date</th></tr>`;
            this.data.income.forEach(item => { content += `<tr><td>${item.source}</td><td>${this.formatCurrency(item.amount)}</td><td>${item.date}</td></tr>`; });
            content += '</table>';
        }
        if (this.data.expenses.length > 0) {
            content += `<h2>Expenses</h2><table><tr><th>Description</th><th>Category</th><th>Amount</th><th>Date</th></tr>`;
            this.data.expenses.forEach(item => { content += `<tr><td>${item.description}</td><td>${item.category}</td><td>${this.formatCurrency(item.amount)}</td><td>${item.date}</td></tr>`; });
            content += '</table>';
        }
        return content;
    }

    formatCurrency(amount) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount); }
    formatCategoryName(category) { return category.charAt(0).toUpperCase() + category.slice(1).replace(/([A-Z])/g, ' $1'); }
    generateColors(count) { const colors = ['#667eea','#764ba2','#f093fb','#f5576c','#4facfe','#00f2fe','#43e97b','#38f9d7','#ffecd2','#fcb69f','#a8edea','#fed6e3']; const result = []; for (let i=0;i<count;i++){ result.push(colors[i % colors.length]); } return result; }
    generateNexoraColors(count) { const palette = ['#0ea5e9','#22d3ee','#38bdf8','#60a5fa','#818cf8','#a78bfa','#c084fc','#22c55e','#f59e0b','#ef4444']; const out=[]; for (let i=0;i<count;i++){ out.push(palette[i % palette.length]); } return out; }
    getLast6Months() { const months=[]; const today=new Date(); for (let i=5;i>=0;i--){ const date=new Date(today.getFullYear(), today.getMonth()-i, 1); months.push({ year: date.getFullYear(), month: date.getMonth(), name: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }); } return months; }
    setDefaultDates() { const today = new Date().toISOString().split('T')[0]; const i=document.getElementById('incomeDate'); if(i) i.value=today; const e=document.getElementById('expenseDate'); if(e) e.value=today; const s=document.getElementById('savingsDeadline'); if(s) s.value=today; const ev=document.getElementById('eventDate'); if(ev) ev.value=today; }
    showMessage(message, type) { const messageDiv=document.createElement('div'); messageDiv.className=`message ${type}`; messageDiv.textContent=message; document.querySelector('.main-content').insertBefore(messageDiv, document.querySelector('.main-content').firstChild); setTimeout(()=>{ messageDiv.remove(); }, 3000); }
}

const budgetPlanner = new BudgetPlanner();
window.budgetPlanner = budgetPlanner;



