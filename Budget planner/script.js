// Budget Planner Application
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
        this.setupEventListeners();
        this.updateDashboard();
        this.updateCharts();
        this.setDefaultDates();
    }

    // Data Management
    loadData() {
        const savedData = localStorage.getItem('budgetPlannerData');
        if (savedData) {
            this.data = { ...this.data, ...JSON.parse(savedData) };
        }
    }

    saveData() {
        localStorage.setItem('budgetPlannerData', JSON.stringify(this.data));
    }

    // Event Listeners
    setupEventListeners() {
        // Auth nav buttons
        const loginNavBtn = document.getElementById('loginNavBtn');
        const signupNavBtn = document.getElementById('signupNavBtn');
        if (loginNavBtn) loginNavBtn.addEventListener('click', () => this.showAuth('login'));
        if (signupNavBtn) signupNavBtn.addEventListener('click', () => this.showAuth('signup'));

        // Auth forms
        const signupForm = document.getElementById('signupForm');
        const loginForm = document.getElementById('loginForm');
        if (signupForm) signupForm.addEventListener('submit', (e) => this.handleSignup(e));
        if (loginForm) loginForm.addEventListener('submit', (e) => this.handleLogin(e));

        // Auth toggles
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', () => this.togglePassword(btn.dataset.target));
        });

        // Auth switch links
        const toLogin = document.getElementById('toLogin');
        const toSignup = document.getElementById('toSignup');
        if (toLogin) toLogin.addEventListener('click', (e) => { e.preventDefault(); this.showAuth('login'); });
        if (toSignup) toSignup.addEventListener('click', (e) => { e.preventDefault(); this.showAuth('signup'); });

        // Logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) logoutBtn.addEventListener('click', () => this.logout());

        // Password strength
        const signupPassword = document.getElementById('signupPassword');
        if (signupPassword) signupPassword.addEventListener('input', (e) => this.updatePasswordStrength(e.target.value));

        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Forms
        document.getElementById('incomeForm').addEventListener('submit', (e) => this.handleIncomeSubmit(e));
        document.getElementById('expenseForm').addEventListener('submit', (e) => this.handleExpenseSubmit(e));
        document.getElementById('savingsForm').addEventListener('submit', (e) => this.handleSavingsSubmit(e));
        document.getElementById('eventForm').addEventListener('submit', (e) => this.handleEventSubmit(e));
        document.getElementById('categoryForm').addEventListener('submit', (e) => this.handleCategorySubmit(e));

        // Export buttons
        document.getElementById('exportCSV').addEventListener('click', () => this.exportData('csv'));
        document.getElementById('exportPDF').addEventListener('click', () => this.exportData('pdf'));

        // Modal
        const modal = document.getElementById('categoryModal');
        const closeBtn = document.querySelector('.close');
        
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        // Initialize session state
        this.applySession();
    }

    // Tab Management
    switchTab(tabName) {
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });

        // Remove active class from all tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });

        // Show selected tab content
        document.getElementById(tabName).classList.add('active');
        
        // Add active class to selected tab
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update content based on tab
        if (tabName === 'dashboard') {
            this.updateDashboard();
            this.updateCharts();
        } else if (tabName === 'events') {
            this.updateEventsDisplay();
        } else if (tabName === 'reports') {
            this.updateReports();
        }
    }

    // Auth UI
    showAuth(type) {
        document.getElementById('authScreen').style.display = 'block';
        document.getElementById('appNav').style.display = 'none';
        document.getElementById('appMain').style.display = 'none';
        // Simple toggle between columns via headings
        if (type === 'login') {
            document.getElementById('loginEmail').focus();
        } else {
            document.getElementById('signupName').focus();
        }
    }

    hideAuth() {
        document.getElementById('authScreen').style.display = 'none';
        document.getElementById('appNav').style.display = 'flex';
        document.getElementById('appMain').style.display = 'block';
    }

    // Auth logic (local only for demo)
    handleSignup(e) {
        e.preventDefault();
        const name = document.getElementById('signupName').value.trim();
        const email = document.getElementById('signupEmail').value.trim().toLowerCase();
        const password = document.getElementById('signupPassword').value;
        const confirm = document.getElementById('signupConfirm').value;
        if (password !== confirm) {
            this.showMessage('Passwords do not match', 'error');
            return;
        }
        if (this.data.users.some(u => u.email === email)) {
            this.showMessage('An account with this email already exists', 'error');
            return;
        }
        const user = { id: Date.now(), name, email, passwordHash: this.simpleHash(password), created: new Date().toISOString() };
        this.data.users.push(user);
        this.data.session = { userId: user.id, remember: true };
        this.saveData();
        this.applySession();
        this.showMessage('Account created. Welcome to BudgetVerse!', 'success');
        e.target.reset();
        this.hideAuth();
    }

    handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value.trim().toLowerCase();
        const password = document.getElementById('loginPassword').value;
        const remember = document.getElementById('rememberMe').checked;
        const user = this.data.users.find(u => u.email === email);
        if (!user || user.passwordHash !== this.simpleHash(password)) {
            this.showMessage('Invalid email or password', 'error');
            return;
        }
        this.data.session = { userId: user.id, remember };
        this.saveData();
        this.applySession();
        this.showMessage('Welcome back!', 'success');
        e.target.reset();
        this.hideAuth();
    }

    logout() {
        this.data.session = null;
        this.saveData();
        this.applySession();
        this.showAuth('login');
    }

    applySession() {
        const userArea = document.getElementById('userArea');
        const profileMenu = document.getElementById('profileMenu');
        const appNav = document.getElementById('appNav');
        const appMain = document.getElementById('appMain');
        const authScreen = document.getElementById('authScreen');
        if (this.data.session && this.data.session.userId) {
            const user = this.data.users.find(u => u.id === this.data.session.userId);
            if (!user) { this.data.session = null; this.saveData(); return this.applySession(); }
            if (userArea) userArea.style.display = 'none';
            if (profileMenu) {
                profileMenu.style.display = 'flex';
                document.getElementById('profileName').textContent = user.name;
                document.getElementById('profileEmail').textContent = user.email;
                document.getElementById('userAvatar').textContent = (user.name || user.email).charAt(0).toUpperCase();
            }
            if (authScreen) authScreen.style.display = 'none';
            if (appNav) appNav.style.display = 'flex';
            if (appMain) appMain.style.display = 'block';
        } else {
            if (userArea) userArea.style.display = 'flex';
            if (profileMenu) profileMenu.style.display = 'none';
            if (appNav) appNav.style.display = 'none';
            if (appMain) appMain.style.display = 'none';
            if (authScreen) authScreen.style.display = 'block';
        }
    }

    togglePassword(targetId) {
        const input = document.getElementById(targetId);
        if (!input) return;
        input.type = input.type === 'password' ? 'text' : 'password';
    }

    updatePasswordStrength(password) {
        const bar = document.querySelector('#passwordStrength .bar');
        const label = document.querySelector('#passwordStrength .label');
        if (!bar || !label) return;
        let score = 0;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[a-z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;
        const widths = ['20%','40%','60%','80%','100%'];
        const colors = ['#f56565','#ed8936','#f6e05e','#68d391','#48bb78'];
        const labels = ['Weak','Fair','Good','Strong','Very strong'];
        const i = Math.min(Math.max(score-1,0),4);
        bar.style.setProperty('--w', widths[i]);
        bar.style.width = widths[i];
        bar.style.background = colors[i];
        label.textContent = `Strength: ${labels[i]}`;
    }

    simpleHash(str) {
        let h = 0; for (let i = 0; i < str.length; i++) { h = (h << 5) - h + str.charCodeAt(i); h |= 0; }
        return String(h);
    }

    // Form Handlers
    handleIncomeSubmit(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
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
        this.showMessage('Event created successfully!', 'success');
        e.target.reset();
    }

    handleCategorySubmit(e) {
        e.preventDefault();
        if (!this.currentEvent) {
            this.showMessage('Please create an event first!', 'error');
            return;
        }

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
        this.showMessage('Category added successfully!', 'success');
        e.target.reset();
        document.getElementById('categoryModal').style.display = 'none';
    }

    // Dashboard Updates
    updateDashboard() {
        this.updateSummaryStats();
        this.updateAlerts();
        this.updateRecentTransactions();
    }

    updateSummaryStats() {
        let totalIncome = 0, totalExpenses = 0, totalSavings = 0;
        try {
            totalIncome = this.data.income.reduce((sum, item) => sum + (item.amount || 0), 0);
            totalExpenses = this.data.expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
            totalSavings = this.data.savingsGoals.reduce((sum, goal) => sum + (goal.current || 0), 0);
        } catch (e) {
            console.error('Error calculating totals:', e);
        }
        const balance = totalIncome - totalExpenses;

        // Percentage breakdowns
        const expensePercent = totalIncome > 0 ? ((totalExpenses / totalIncome) * 100).toFixed(1) : 0;
        const savingsPercent = totalIncome > 0 ? ((totalSavings / totalIncome) * 100).toFixed(1) : 0;

        // Update UI with formatted values and breakdowns
        const incomeElem = document.getElementById('totalIncome');
        const expenseElem = document.getElementById('totalExpenses');
        const savingsElem = document.getElementById('totalSavings');
        const balanceElem = document.getElementById('balance');

        if (incomeElem) incomeElem.textContent = `${this.formatCurrency(totalIncome)}${totalIncome > 0 ? ' (100%)' : ''}`;
        if (expenseElem) expenseElem.textContent = `${this.formatCurrency(totalExpenses)}${totalIncome > 0 ? ` (${expensePercent}%)` : ''}`;
        if (savingsElem) savingsElem.textContent = `${this.formatCurrency(totalSavings)}${totalIncome > 0 ? ` (${savingsPercent}%)` : ''}`;
        if (balanceElem) {
            balanceElem.textContent = this.formatCurrency(balance);
            balanceElem.style.color = balance >= 0 ? '#2ecc40' : '#e74c3c';
        }
    }

    updateAlerts() {
        const alertsContainer = document.getElementById('alertsContainer');
        const alerts = [];

        // Check for overspending
        const totalIncome = this.data.income.reduce((sum, item) => sum + item.amount, 0);
        const totalExpenses = this.data.expenses.reduce((sum, item) => sum + item.amount, 0);
        
        if (totalExpenses > totalIncome) {
            alerts.push({
                type: 'danger',
                message: `You're overspending by ${this.formatCurrency(totalExpenses - totalIncome)}!`
            });
        }

        // Check savings goals
        this.data.savingsGoals.forEach(goal => {
            const deadline = new Date(goal.deadline);
            const today = new Date();
            const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
            
            if (daysLeft < 30 && goal.current < goal.target) {
                alerts.push({
                    type: 'warning',
                    message: `Savings goal "${goal.name}" deadline in ${daysLeft} days!`
                });
            }
        });

        // Check event budgets
        this.data.events.forEach(event => {
            if (event.spent > event.budget) {
                alerts.push({
                    type: 'danger',
                    message: `Event "${event.name}" is over budget by ${this.formatCurrency(event.spent - event.budget)}!`
                });
            }
        });

        if (alerts.length === 0) {
            alertsContainer.innerHTML = '<p class="no-alerts">No alerts at this time</p>';
        } else {
            alertsContainer.innerHTML = alerts.map(alert => 
                `<div class="alert ${alert.type}">
                    <i class="fas fa-exclamation-triangle"></i>
                    ${alert.message}
                </div>`
            ).join('');
        }
    }

    updateRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        const allTransactions = [
            ...this.data.income.map(item => ({ ...item, type: 'income' })),
            ...this.data.expenses.map(item => ({ ...item, type: 'expense' }))
        ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5);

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
                </div>
            `;
        }).join('');
    }

    // Charts
    updateCharts() {
        this.updateSpendingChart();
        this.updateMonthlyChart();
        this.updateCategoryChart();
    }

    updateSpendingChart() {
        const ctx = document.getElementById('spendingChart').getContext('2d');
        
        if (this.charts.spending) {
            this.charts.spending.destroy();
        }

        const categoryTotals = {};
        this.data.expenses.forEach(expense => {
            categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
        });

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = this.generateColors(labels.length);

        this.charts.spending = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels.map(label => this.formatCategoryName(label)),
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    updateMonthlyChart() {
        const ctx = document.getElementById('monthlyChart').getContext('2d');
        
        if (this.charts.monthly) {
            this.charts.monthly.destroy();
        }

        const last6Months = this.getLast6Months();
        const monthlyData = last6Months.map(month => {
            const monthStart = new Date(month.year, month.month, 1);
            const monthEnd = new Date(month.year, month.month + 1, 0);
            
            const income = this.data.income
                .filter(item => {
                    const itemDate = new Date(item.date);
                    return itemDate >= monthStart && itemDate <= monthEnd;
                })
                .reduce((sum, item) => sum + item.amount, 0);
                
            const expenses = this.data.expenses
                .filter(item => {
                    const itemDate = new Date(item.date);
                    return itemDate >= monthStart && itemDate <= monthEnd;
                })
                .reduce((sum, item) => sum + item.amount, 0);
                
            return { income, expenses };
        });

        this.charts.monthly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: last6Months.map(month => month.name),
                datasets: [
                    {
                        label: 'Income',
                        data: monthlyData.map(data => data.income),
                        backgroundColor: '#48bb78',
                        borderRadius: 5
                    },
                    {
                        label: 'Expenses',
                        data: monthlyData.map(data => data.expenses),
                        backgroundColor: '#f56565',
                        borderRadius: 5
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                try {
                                    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
                                } catch (e) {
                                    return '₹' + Number(value).toLocaleString('en-IN');
                                }
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });
    }

    updateCategoryChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        
        if (this.charts.category) {
            this.charts.category.destroy();
        }

        const categoryTotals = {};
        this.data.expenses.forEach(expense => {
            categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
        });

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = this.generateColors(labels.length);

        this.charts.category = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels.map(label => this.formatCategoryName(label)),
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    // Events Management
    updateEventsDisplay() {
        this.updateActiveEvents();
        this.updateEventCategories();
    }

    updateActiveEvents() {
        const container = document.getElementById('activeEvents');
        
        if (this.data.events.length === 0) {
            container.innerHTML = '<p class="no-data">No events created yet</p>';
            return;
        }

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
                        <div class="event-detail">
                            <div class="event-detail-label">Budget</div>
                            <div class="event-detail-value">${this.formatCurrency(event.budget)}</div>
                        </div>
                        <div class="event-detail">
                            <div class="event-detail-label">Spent</div>
                            <div class="event-detail-value">${this.formatCurrency(event.spent)}</div>
                        </div>
                        <div class="event-detail">
                            <div class="event-detail-label">Remaining</div>
                            <div class="event-detail-value">${this.formatCurrency(event.budget - event.spent)}</div>
                        </div>
                        <div class="event-detail">
                            <div class="event-detail-label">Days Left</div>
                            <div class="event-detail-value">${daysLeft}</div>
                        </div>
                    </div>
                    <div class="category-progress">
                        <div class="category-progress-bar" style="width: ${Math.min(progress, 100)}%"></div>
                    </div>
                    <button class="btn btn-secondary" onclick="budgetPlanner.openCategoryModal(${event.id})">
                        <i class="fas fa-plus"></i> Add Category
                    </button>
                </div>
            `;
        }).join('');
    }

    updateEventCategories() {
        const container = document.getElementById('eventCategories');
        
        if (!this.currentEvent) {
            container.innerHTML = '<p class="no-data">Select an event to manage categories</p>';
            return;
        }

        const eventCategories = this.data.eventCategories.filter(cat => cat.eventId === this.currentEvent.id);
        
        if (eventCategories.length === 0) {
            container.innerHTML = '<p class="no-data">No categories added yet</p>';
            return;
        }

        container.innerHTML = eventCategories.map(category => {
            const progress = (category.spent / category.budget) * 100;
            
            return `
                <div class="category-item">
                    <div class="category-name">${category.name}</div>
                    <div class="category-budget">${this.formatCurrency(category.budget)}</div>
                    <div class="category-spent">Spent: ${this.formatCurrency(category.spent)}</div>
                    <div class="category-progress">
                        <div class="category-progress-bar" style="width: ${Math.min(progress, 100)}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    openCategoryModal(eventId) {
        this.currentEvent = this.data.events.find(event => event.id === eventId);
        document.getElementById('categoryModal').style.display = 'block';
    }

    // Reports
    updateReports() {
        this.updateMonthlyChart();
        this.updateCategoryChart();
    }

    // Export Functions
    exportData(format) {
        if (format === 'csv') {
            this.exportToCSV();
        } else if (format === 'pdf') {
            this.exportToPDF();
        }
    }

    exportToCSV() {
        let csv = 'Type,Description,Category,Amount,Date\n';
        
        this.data.income.forEach(item => {
            csv += `Income,"${item.source}",Income,${item.amount},"${item.date}"\n`;
        });
        
        this.data.expenses.forEach(item => {
            csv += `Expense,"${item.description}","${item.category}",${item.amount},"${item.date}"\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'budget_data.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    }

    exportToPDF() {
        // Simple PDF generation using window.print()
        const printWindow = window.open('', '_blank');
        const content = this.generatePrintContent();
        
        printWindow.document.write(`
            <html>
                <head>
                    <title>Budget Report</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        h1, h2 { color: #333; }
                        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; }
                        .summary { background-color: #f9f9f9; padding: 15px; margin: 20px 0; }
                    </style>
                </head>
                <body>
                    ${content}
                </body>
            </html>
        `);
        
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
            </div>
        `;

        if (this.data.income.length > 0) {
            content += `
                <h2>Income</h2>
                <table>
                    <tr><th>Source</th><th>Amount</th><th>Date</th></tr>
            `;
            this.data.income.forEach(item => {
                content += `<tr><td>${item.source}</td><td>${this.formatCurrency(item.amount)}</td><td>${item.date}</td></tr>`;
            });
            content += '</table>';
        }

        if (this.data.expenses.length > 0) {
            content += `
                <h2>Expenses</h2>
                <table>
                    <tr><th>Description</th><th>Category</th><th>Amount</th><th>Date</th></tr>
            `;
            this.data.expenses.forEach(item => {
                content += `<tr><td>${item.description}</td><td>${item.category}</td><td>${this.formatCurrency(item.amount)}</td><td>${item.date}</td></tr>`;
            });
            content += '</table>';
        }

        return content;
    }

    // Utility Functions
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 2
        }).format(amount);
    }

    formatCategoryName(category) {
        return category.charAt(0).toUpperCase() + category.slice(1).replace(/([A-Z])/g, ' $1');
    }

    generateColors(count) {
        const colors = [
            '#667eea', '#764ba2', '#f093fb', '#f5576c',
            '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
            '#ffecd2', '#fcb69f', '#a8edea', '#fed6e3'
        ];
        
        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(colors[i % colors.length]);
        }
        return result;
    }

    getLast6Months() {
        const months = [];
        const today = new Date();
        
        for (let i = 5; i >= 0; i--) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            months.push({
                year: date.getFullYear(),
                month: date.getMonth(),
                name: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
            });
        }
        
        return months;
    }

    setDefaultDates() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('incomeDate').value = today;
        document.getElementById('expenseDate').value = today;
        document.getElementById('savingsDeadline').value = today;
        document.getElementById('eventDate').value = today;
    }

    showMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;
        
        document.querySelector('.main-content').insertBefore(messageDiv, document.querySelector('.main-content').firstChild);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
}

// Initialize the application
const budgetPlanner = new BudgetPlanner();

// Make budgetPlanner globally available for onclick handlers
window.budgetPlanner = budgetPlanner;
