// Global variables
let currentUser = null;
let currentRole = null;
let isSignUpMode = false;
let currentTokenNumber = 1;
let patients = [];
let appointments = [];
let tokens = [];
let bills = [];

// Logger utility
const Logger = {
    log: (level, message, data = null) => {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level,
            message,
            data,
            user: currentUser?.email || 'anonymous',
            role: currentRole
        };
        console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data || '');
        
        // Store logs in memory instead of localStorage for demo
        if (!window.clinicLogs) window.clinicLogs = [];
        window.clinicLogs.push(logEntry);
        
        // Keep only last 1000 logs
        if (window.clinicLogs.length > 1000) {
            window.clinicLogs.splice(0, window.clinicLogs.length - 1000);
        }
    },
    
    info: (message, data) => Logger.log('info', message, data),
    warn: (message, data) => Logger.log('warn', message, data),
    error: (message, data) => Logger.log('error', message, data),
    debug: (message, data) => Logger.log('debug', message, data)
};

// Utility functions
const Utils = {
    generateId: () => Math.random().toString(36).substr(2, 9),
    
    formatDate: (date) => {
        return new Date(date).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    formatCurrency: (amount) => {
        return `₹${amount.toLocaleString('en-IN')}`;
    },
    
    getInitials: (name) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase();
    },
    
    validateEmail: (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },
    
    validatePhone: (phone) => {
        return /^[6-9]\d{9}$/.test(phone);
    },
    
    showToast: (message, type = 'info') => {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 24px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10001;
            animation: slideInRight 0.3s ease;
        `;
        
        switch (type) {
            case 'success':
                toast.style.backgroundColor = '#27ae60';
                break;
            case 'error':
                toast.style.backgroundColor = '#e74c3c';
                break;
            case 'warning':
                toast.style.backgroundColor = '#f39c12';
                break;
            default:
                toast.style.backgroundColor = '#3498db';
        }
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
};

// Firebase operations
const FirebaseOps = {
    async addPatient(patientData) {
        try {
            if (!window.firebaseServices || !window.db) {
                // Store in memory for demo
                const patient = { id: Utils.generateId(), ...patientData, createdAt: new Date() };
                patients.push(patient);
                Logger.info('Patient added to memory', { patientId: patient.id });
                return patient.id;
            }
            
            const docRef = await window.firebaseServices.addDoc(
                window.firebaseServices.collection(window.db, 'patients'),
                {
                    ...patientData,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    createdBy: currentUser?.uid || 'demo-user'
                }
            );
            Logger.info('Patient added successfully', { patientId: docRef.id });
            return docRef.id;
        } catch (error) {
            Logger.error('Error adding patient', error);
            throw error;
        }
    },
    
    async getPatients() {
        try {
            if (!window.firebaseServices || !window.db) {
                // Return from memory for demo
                Logger.info('Patients fetched from memory', { count: patients.length });
                return patients;
            }
            
            const querySnapshot = await window.firebaseServices.getDocs(
                window.firebaseServices.collection(window.db, 'patients')
            );
            const fetchedPatients = [];
            querySnapshot.forEach((doc) => {
                fetchedPatients.push({ id: doc.id, ...doc.data() });
            });
            Logger.info('Patients fetched successfully', { count: fetchedPatients.length });
            return fetchedPatients;
        } catch (error) {
            Logger.error('Error fetching patients', error);
            throw error;
        }
    },
    
    async addToken(tokenData) {
        try {
            if (!window.firebaseServices || !window.db) {
                // Store in memory for demo
                const token = { id: Utils.generateId(), ...tokenData, createdAt: new Date() };
                tokens.push(token);
                Logger.info('Token generated in memory', { tokenId: token.id });
                return token.id;
            }
            
            const docRef = await window.firebaseServices.addDoc(
                window.firebaseServices.collection(window.db, 'tokens'),
                {
                    ...tokenData,
                    createdAt: new Date(),
                    createdBy: currentUser?.uid || 'demo-user'
                }
            );
            Logger.info('Token generated successfully', { tokenId: docRef.id });
            return docRef.id;
        } catch (error) {
            Logger.error('Error generating token', error);
            throw error;
        }
    },
    
    async getTokens() {
        try {
            if (!window.firebaseServices || !window.db) {
                // Return from memory for demo
                Logger.info('Tokens fetched from memory', { count: tokens.length });
                return tokens;
            }
            
            const querySnapshot = await window.firebaseServices.getDocs(
                window.firebaseServices.query(
                    window.firebaseServices.collection(window.db, 'tokens'),
                    window.firebaseServices.orderBy('createdAt', 'desc'),
                    window.firebaseServices.limit(50)
                )
            );
            const fetchedTokens = [];
            querySnapshot.forEach((doc) => {
                fetchedTokens.push({ id: doc.id, ...doc.data() });
            });
            Logger.info('Tokens fetched successfully', { count: fetchedTokens.length });
            return fetchedTokens;
        } catch (error) {
            Logger.error('Error fetching tokens', error);
            throw error;
        }
    },
    
    async addBill(billData) {
        try {
            if (!window.firebaseServices || !window.db) {
                // Store in memory for demo
                const bill = { id: Utils.generateId(), ...billData, createdAt: new Date() };
                bills.push(bill);
                Logger.info('Bill generated in memory', { billId: bill.id });
                return bill.id;
            }
            
            const docRef = await window.firebaseServices.addDoc(
                window.firebaseServices.collection(window.db, 'bills'),
                {
                    ...billData,
                    createdAt: new Date(),
                    createdBy: currentUser?.uid || 'demo-user'
                }
            );
            Logger.info('Bill generated successfully', { billId: docRef.id });
            return docRef.id;
        } catch (error) {
            Logger.error('Error generating bill', error);
            throw error;
        }
    },
    
    async getBills() {
        try {
            if (!window.firebaseServices || !window.db) {
                // Return from memory for demo
                Logger.info('Bills fetched from memory', { count: bills.length });
                return bills;
            }
            
            const querySnapshot = await window.firebaseServices.getDocs(
                window.firebaseServices.query(
                    window.firebaseServices.collection(window.db, 'bills'),
                    window.firebaseServices.orderBy('createdAt', 'desc'),
                    window.firebaseServices.limit(50)
                )
            );
            const fetchedBills = [];
            querySnapshot.forEach((doc) => {
                fetchedBills.push({ id: doc.id, ...doc.data() });
            });
            Logger.info('Bills fetched successfully', { count: fetchedBills.length });
            return fetchedBills;
        } catch (error) {
            Logger.error('Error fetching bills', error);
            throw error;
        }
    }
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    Logger.info('Application starting...');
    
    // Set current date
    const currentDateEl = document.getElementById('current-date');
    if (currentDateEl) {
        currentDateEl.textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    // Auth state listener (only if Firebase is available)
    if (window.firebaseServices && window.auth) {
        window.firebaseServices.onAuthStateChanged(window.auth, (user) => {
            if (user) {
                currentUser = user;
                Logger.info('User authenticated', { userId: user.uid, email: user.email });
                
                // Determine role and show appropriate dashboard
                if (currentRole === 'doctor') {
                    showDoctorDashboard();
                } else if (currentRole === 'receptionist') {
                    showReceptionistDashboard();
                }
            } else {
                currentUser = null;
                currentRole = null;
                Logger.info('User signed out');
                showLoginSelection();
            }
        });
    }
    
    // Form submissions
    const authForm = document.getElementById('auth-form');
    if (authForm) {
        authForm.addEventListener('submit', handleAuth);
    }
    
    const addPatientForm = document.getElementById('add-patient-form');
    if (addPatientForm) {
        addPatientForm.addEventListener('submit', handleAddPatient);
    }
    
    const billingForm = document.getElementById('billing-form');
    if (billingForm) {
        billingForm.addEventListener('submit', handleBilling);
    }
    
    // Add event listener for consultation fee change
    const consultationFeeInput = document.getElementById('consultation-fee');
    if (consultationFeeInput) {
        consultationFeeInput.addEventListener('input', calculateTotal);
    }
    
    // Add event listeners for billing form
    const additionalCharges = document.getElementById('additional-charges');
    if (additionalCharges) {
        additionalCharges.addEventListener('input', calculateTotal);
    }
});

// Authentication functions
function showLoginSelection() {
    document.getElementById('login-selection').classList.remove('hidden');
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('doctor-dashboard').classList.add('hidden');
    document.getElementById('receptionist-dashboard').classList.add('hidden');
}

function showLoginForm(role) {
    currentRole = role;
    document.getElementById('login-selection').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    
    // Update form based on role
    const roleIcon = document.getElementById('role-icon');
    const roleTitle = document.getElementById('role-title');
    
    if (role === 'doctor') {
        roleIcon.className = 'fas fa-user-md';
        roleTitle.textContent = 'Doctor Login';
    } else {
        roleIcon.className = 'fas fa-user-tie';
        roleTitle.textContent = 'Receptionist Login';
    }
    
    Logger.info('Login form shown', { role });
}

function toggleAuthMode() {
    isSignUpMode = !isSignUpMode;
    const authBtnText = document.getElementById('auth-btn-text');
    const authSwitchText = document.getElementById('auth-switch-text');
    const authModeBtn = document.getElementById('auth-mode-btn');
    
    if (isSignUpMode) {
        authBtnText.textContent = 'Sign Up';
        authSwitchText.textContent = 'Already have an account?';
        authModeBtn.textContent = 'Sign In';
    } else {
        authBtnText.textContent = 'Sign In';
        authSwitchText.textContent = "Don't have an account?";
        authModeBtn.textContent = 'Sign Up';
    }
}

function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.querySelector('.toggle-password');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.className = 'fas fa-eye-slash toggle-password';
    } else {
        passwordInput.type = 'password';
        toggleIcon.className = 'fas fa-eye toggle-password';
    }
}

async function handleAuth(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('error-message');
    const authBtn = document.getElementById('auth-btn-text');
    const loadingIcon = document.getElementById('auth-loading');
    
    // Validate input
    if (!Utils.validateEmail(email)) {
        showError('Please enter a valid email address');
        return;
    }
    
    if (password.length < 6) {
        showError('Password must be at least 6 characters long');
        return;
    }
    
    // Show loading
    authBtn.classList.add('hidden');
    loadingIcon.classList.remove('hidden');
    errorDiv.textContent = '';
    
    try {
        if (!window.firebaseServices || !window.auth) {
            // Demo mode - just proceed to dashboard
            currentUser = { uid: 'demo-user', email: email };
            Logger.info('Demo authentication successful', { email, role: currentRole });
            Utils.showToast('Welcome to demo mode!', 'success');
            
            if (currentRole === 'doctor') {
                showDoctorDashboard();
            } else {
                showReceptionistDashboard();
            }
            return;
        }
        
        if (isSignUpMode) {
            await window.firebaseServices.createUserWithEmailAndPassword(window.auth, email, password);
            Logger.info('User registered successfully', { email, role: currentRole });
            Utils.showToast('Account created successfully!', 'success');
        } else {
            await window.firebaseServices.signInWithEmailAndPassword(window.auth, email, password);
            Logger.info('User signed in successfully', { email, role: currentRole });
            Utils.showToast('Welcome back!', 'success');
        }
    } catch (error) {
        Logger.error('Authentication error', error);
        showError(getAuthErrorMessage(error.code));
    } finally {
        authBtn.classList.remove('hidden');
        loadingIcon.classList.add('hidden');
    }
}

function showError(message) {
    const errorDiv = document.getElementById('error-message');
    errorDiv.textContent = message;
}

function getAuthErrorMessage(errorCode) {
    switch (errorCode) {
        case 'auth/user-not-found':
            return 'No account found with this email address';
        case 'auth/wrong-password':
            return 'Incorrect password';
        case 'auth/email-already-in-use':
            return 'An account with this email already exists';
        case 'auth/weak-password':
            return 'Password should be at least 6 characters';
        case 'auth/invalid-email':
            return 'Invalid email address';
        default:
            return 'Authentication failed. Please try again.';
    }
}

async function logout() {
    try {
        if (window.firebaseServices && window.auth) {
            await window.firebaseServices.signOut(window.auth);
        } else {
            currentUser = null;
            currentRole = null;
            showLoginSelection();
        }
        Logger.info('User logged out');
        Utils.showToast('Logged out successfully', 'info');
    } catch (error) {
        Logger.error('Logout error', error);
        Utils.showToast('Error logging out', 'error');
    }
}

// Dashboard functions
async function showDoctorDashboard() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('doctor-dashboard').classList.remove('hidden');
    
    // Update doctor name
    document.getElementById('doctor-name').textContent = `Dr. ${currentUser.email.split('@')[0]}`;
    
    // Load initial data
    await loadPatients();
    await loadAppointments();
    await loadPrescriptions();
    
    Logger.info('Doctor dashboard loaded');
}

async function showReceptionistDashboard() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('receptionist-dashboard').classList.remove('hidden');
    
    // Update receptionist name
    document.getElementById('receptionist-name').textContent = currentUser.email.split('@')[0];
    
    // Load initial data
    await loadTokens();
    await loadBills();
    await loadPatientsForBilling();
    await loadReceptionistPatients();
    
    Logger.info('Receptionist dashboard loaded');
}

// Doctor Dashboard Functions
function showDoctorSection(section) {
    // Hide all sections
    document.querySelectorAll('#doctor-dashboard .section').forEach(s => {
        s.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('#doctor-dashboard .nav-menu a').forEach(a => {
        a.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${section}-section`).classList.add('active');
    
    // Add active class to clicked nav item
    event.target.classList.add('active');
    
    Logger.info('Doctor section changed', { section });
}

async function loadPatients() {
    try {
        const fetchedPatients = await FirebaseOps.getPatients();
        patients = fetchedPatients;
        renderPatients(patients);
    } catch (error) {
        Logger.error('Error loading patients', error);
        Utils.showToast('Error loading patients', 'error');
    }
}

function renderPatients(patientList) {
    const grid = document.getElementById('patients-grid');
    if (!grid) return;
    
    if (patientList.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Patients Found</h3>
                <p>Add your first patient to get started</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = patientList.map(patient => `
        <div class="patient-card" onclick="showPatientDetails('${patient.id}')">
            <div class="patient-header">
                <div class="patient-avatar">
                    ${Utils.getInitials(patient.name)}
                </div>
                <div class="patient-info">
                    <h3>${patient.name}</h3>
                    <p>${patient.age} years • ${patient.gender}</p>
                </div>
            </div>
            <div class="patient-details">
                <div class="patient-detail">
                    <span>Phone:</span> ${patient.phone}
                </div>
                <div class="patient-detail">
                    <span>Blood Group:</span> ${patient.bloodGroup || 'N/A'}
                </div>
                <div class="patient-detail">
                    <span>Last Visit:</span> ${patient.lastVisit ? Utils.formatDate(patient.lastVisit) : 'First Visit'}
                </div>
                <div class="patient-detail">
                    <span>Status:</span> Active
                </div>
            </div>
        </div>
    `).join('');
}

function searchPatients() {
    const searchTerm = document.getElementById('patient-search').value.toLowerCase();
    const filteredPatients = patients.filter(patient =>
        patient.name.toLowerCase().includes(searchTerm) ||
        patient.phone.includes(searchTerm) ||
        patient.email?.toLowerCase().includes(searchTerm)
    );
    renderPatients(filteredPatients);
    Logger.debug('Patient search performed', { searchTerm, results: filteredPatients.length });
}

async function loadAppointments() {
    // Mock appointments for demo
    const mockAppointments = [
        {
            id: '1',
            patientName: 'John Doe',
            time: '09:00 AM',
            type: 'Consultation',
            status: 'pending'
        },
        {
            id: '2',
            patientName: 'Jane Smith',
            time: '10:30 AM',
            type: 'Follow-up',
            status: 'completed'
        },
        {
            id: '3',
            patientName: 'Bob Johnson',
            time: '02:00 PM',
            type: 'Check-up',
            status: 'pending'
        }
    ];
    
    appointments = mockAppointments;
    renderAppointments();
}

function renderAppointments() {
    const list = document.getElementById('appointments-list');
    if (!list) return;
    
    if (appointments.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-alt" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Appointments Today</h3>
                <p>Your schedule is clear for today</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = appointments.map(appointment => `
        <div class="appointment-item">
            <div class="appointment-info">
                <div class="appointment-time">${appointment.time}</div>
                <div class="appointment-details">
                    <h4>${appointment.patientName}</h4>
                    <p>${appointment.type}</p>
                </div>
            </div>
            <div class="appointment-status status-${appointment.status}">
                ${appointment.status}
            </div>
        </div>
    `).join('');
}

async function loadPrescriptions() {
    // Mock prescriptions for demo
    const mockPrescriptions = [
        {
            id: '1',
            patientName: 'John Doe',
            patientAge: 35,
            date: new Date(),
            medicines: [
                { name: 'Paracetamol 500mg', dosage: '1 tablet twice daily' },
                { name: 'Amoxicillin 250mg', dosage: '1 capsule thrice daily' }
            ]
        },
        {
            id: '2',
            patientName: 'Jane Smith',
            patientAge: 28,
            date: new Date(Date.now() - 86400000),
            medicines: [
                { name: 'Ibuprofen 400mg', dosage: '1 tablet after meals' },
                { name: 'Vitamin D3', dosage: '1 tablet daily' }
            ]
        }
    ];
    
    renderPrescriptions(mockPrescriptions);
}

function renderPrescriptions(prescriptions) {
    const list = document.getElementById('prescriptions-list');
    if (!list) return;
    
    if (prescriptions.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-prescription" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Recent Prescriptions</h3>
                <p>Prescriptions will appear here once you create them</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = prescriptions.map(prescription => `
        <div class="prescription-card">
            <div class="prescription-header">
                <div class="prescription-patient">
                    <h4>${prescription.patientName}</h4>
                    <p>Age: ${prescription.patientAge} years</p>
                </div>
                <div class="prescription-date">
                    ${Utils.formatDate(prescription.date)}
                </div>
            </div>
            <ul class="prescription-medicines">
                ${prescription.medicines.map(medicine => `
                    <li>
                        <span class="medicine-name">${medicine.name}</span>
                        <span class="medicine-dosage">${medicine.dosage}</span>
                    </li>
                `).join('')}
            </ul>
        </div>
    `).join('');
}

// Receptionist Dashboard Functions
function showReceptionistSection(section) {
    // Hide all sections
    document.querySelectorAll('#receptionist-dashboard .section').forEach(s => {
        s.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('#receptionist-dashboard .nav-menu a').forEach(a => {
        a.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${section}-section`).classList.add('active');
    
    // Add active class to clicked nav item
    event.target.classList.add('active');
    
    Logger.info('Receptionist section changed', { section });
}

async function loadTokens() {
    try {
        const fetchedTokens = await FirebaseOps.getTokens();
        tokens = fetchedTokens;
        renderTokens();
        updateCurrentToken();
    } catch (error) {
        Logger.error('Error loading tokens', error);
        Utils.showToast('Error loading tokens', 'error');
    }
}

function renderTokens() {
    const list = document.getElementById('tokens-list');
    if (!list) return;
    
    const todayTokens = tokens.filter(token => {
        const tokenDate = token.createdAt instanceof Date ? token.createdAt : new Date(token.createdAt);
        const today = new Date();
        return tokenDate.toDateString() === today.toDateString();
    });
    
    if (todayTokens.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-ticket-alt" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Tokens Generated Today</h3>
                <p>Generate your first token to get started</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = todayTokens.map(token => `
        <div class="token-item">
            <div class="token-info">
                <div class="token-number">${String(token.number).padStart(3, '0')}</div>
                <div>
                    <h4>${token.patientName}</h4>
                    <p>Phone: ${token.patientPhone}</p>
                </div>
            </div>
            <div class="token-time">
                ${Utils.formatDate(token.createdAt)}
            </div>
        </div>
    `).join('');
}

function updateCurrentToken() {
    const currentTokenEl = document.getElementById('current-token-number');
    if (currentTokenEl) {
        const todayTokens = tokens.filter(token => {
            const tokenDate = token.createdAt instanceof Date ? token.createdAt : new Date(token.createdAt);
            const today = new Date();
            return tokenDate.toDateString() === today.toDateString();
        });
        
        currentTokenNumber = todayTokens.length > 0 ? Math.max(...todayTokens.map(t => t.number)) + 1 : 1;
        currentTokenEl.textContent = String(currentTokenNumber).padStart(3, '0');
    }
}

async function generateNewToken() {
    const patientName = prompt('Enter patient name:');
    const patientPhone = prompt('Enter patient phone number:');
    
    if (!patientName || !patientPhone) {
        Utils.showToast('Patient name and phone are required', 'warning');
        return;
    }
    
    if (!Utils.validatePhone(patientPhone)) {
        Utils.showToast('Please enter a valid phone number', 'error');
        return;
    }
    
    try {
        const tokenData = {
            number: currentTokenNumber,
            patientName,
            patientPhone,
            status: 'waiting'
        };
        
        await FirebaseOps.addToken(tokenData);
        Utils.showToast(`Token ${String(currentTokenNumber).padStart(3, '0')} generated successfully!`, 'success');
        
        await loadTokens();
        Logger.info('Token generated', { tokenNumber: currentTokenNumber, patientName });
    } catch (error) {
        Logger.error('Error generating token', error);
        Utils.showToast('Error generating token', 'error');
    }
}

function callNextToken() {
    const todayTokens = tokens.filter(token => {
        const tokenDate = token.createdAt instanceof Date ? token.createdAt : new Date(token.createdAt);
        const today = new Date();
        return tokenDate.toDateString() === today.toDateString() && token.status === 'waiting';
    });
    
    if (todayTokens.length > 0) {
        const nextToken = todayTokens.sort((a, b) => a.number - b.number)[0];
        Utils.showToast(`Now calling Token ${String(nextToken.number).padStart(3, '0')} - ${nextToken.patientName}`, 'info');
        Logger.info('Token called', { tokenNumber: nextToken.number, patientName: nextToken.patientName });
    } else {
        Utils.showToast('No tokens in queue', 'warning');
    }
}

async function loadBills() {
    try {
        const fetchedBills = await FirebaseOps.getBills();
        bills = fetchedBills;
        renderBills();
    } catch (error) {
        Logger.error('Error loading bills', error);
        Utils.showToast('Error loading bills', 'error');
    }
}

function renderBills() {
    const history = document.getElementById('bills-history');
    if (!history) return;
    
    if (bills.length === 0) {
        history.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-invoice-dollar" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Bills Generated</h3>
                <p>Bills will appear here once you create them</p>
            </div>
        `;
        return;
    }
    
    const recentBills = bills.slice(0, 10); // Show only recent 10 bills
    history.innerHTML = recentBills.map(bill => `
        <div class="bill-item">
            <div class="bill-info">
                <h4>Bill #${bill.billNumber}</h4>
                <p>${bill.patientName} - ${Utils.formatDate(bill.createdAt)}</p>
            </div>
            <div class="bill-amount">
                ${Utils.formatCurrency(bill.totalAmount)}
            </div>
        </div>
    `).join('');
}

async function loadPatientsForBilling() {
    try {
        const patientSelect = document.getElementById('billing-patient');
        if (!patientSelect) return;
        
        const patients = await FirebaseOps.getPatients();
        patientSelect.innerHTML = '<option value="">Select Patient</option>' +
            patients.map(patient => `
                <option value="${patient.id}" data-name="${patient.name}">
                    ${patient.name} - ${patient.phone}
                </option>
            `).join('');
    } catch (error) {
        Logger.error('Error loading patients for billing', error);
    }
}

async function loadReceptionistPatients() {
    try {
        const patients = await FirebaseOps.getPatients();
        renderReceptionistPatientsTable(patients);
    } catch (error) {
        Logger.error('Error loading receptionist patients', error);
        Utils.showToast('Error loading patients', 'error');
    }
}

function renderReceptionistPatientsTable(patients) {
    const tableContainer = document.getElementById('receptionist-patients-table');
    if (!tableContainer) return;
    
    if (patients.length === 0) {
        tableContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-list" style="font-size: 48px; color: var(--gray); margin-bottom: 15px;"></i>
                <h3>No Patients Found</h3>
                <p>Patients will appear here once they are added</p>
            </div>
        `;
        return;
    }
    
    tableContainer.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Last Visit</th>
                </tr>
            </thead>
            <tbody>
                ${patients.map(patient => `
                    <tr onclick="showPatientDetails('${patient.id}')">
                        <td><strong>${patient.name}</strong></td>
                        <td>${patient.age}</td>
                        <td>${patient.gender}</td>
                        <td>${patient.phone}</td>
                        <td>${patient.email || 'N/A'}</td>
                        <td>${patient.lastVisit ? Utils.formatDate(patient.lastVisit) : 'First Visit'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function searchReceptionistPatients() {
    const searchTerm = document.getElementById('receptionist-patient-search').value.toLowerCase();
    FirebaseOps.getPatients().then(patients => {
        const filteredPatients = patients.filter(patient =>
            patient.name.toLowerCase().includes(searchTerm) ||
            patient.phone.includes(searchTerm) ||
            patient.email?.toLowerCase().includes(searchTerm)
        );
        renderReceptionistPatientsTable(filteredPatients);
    });
}

// Billing Functions
function addCharge() {
    const container = document.getElementById('additional-charges');
    const chargeItem = document.createElement('div');
    chargeItem.className = 'charge-item';
    chargeItem.innerHTML = `
        <input type="text" placeholder="Service/Medicine" class="charge-desc">
        <input type="number" placeholder="Amount" class="charge-amount" onchange="calculateTotal()">
        <button type="button" onclick="removeCharge(this)">Remove</button>
    `;
    container.appendChild(chargeItem);
}

function removeCharge(button) {
    button.parentElement.remove();
    calculateTotal();
}

function calculateTotal() {
    const consultationFee = parseFloat(document.getElementById('consultation-fee').value) || 0;
    const additionalCharges = Array.from(document.querySelectorAll('.charge-amount'))
        .reduce((sum, input) => sum + (parseFloat(input.value) || 0), 0);
    
    const total = consultationFee + additionalCharges;
    document.getElementById('total-amount').textContent = total.toFixed(0);
}

async function handleBilling(e) {
    e.preventDefault();
    
    const patientSelect = document.getElementById('billing-patient');
    const patientId = patientSelect.value;
    const patientName = patientSelect.selectedOptions[0]?.dataset.name;
    const consultationFee = parseFloat(document.getElementById('consultation-fee').value);
    const totalAmount = parseFloat(document.getElementById('total-amount').textContent);
    
    if (!patientId) {
        Utils.showToast('Please select a patient', 'warning');
        return;
    }
    
    try {
        const billData = {
            patientId,
            patientName,
            billNumber: `BILL${Date.now()}`,
            consultationFee,
            additionalCharges: Array.from(document.querySelectorAll('.charge-item')).map(item => ({
                description: item.querySelector('.charge-desc').value,
                amount: parseFloat(item.querySelector('.charge-amount').value) || 0
            })).filter(charge => charge.description && charge.amount > 0),
            totalAmount
        };
        
        await FirebaseOps.addBill(billData);
        Utils.showToast('Bill generated successfully!', 'success');
        
        // Reset form
        document.getElementById('billing-form').reset();
        calculateTotal();
        
        // Reload bills
        await loadBills();
        
        Logger.info('Bill generated', { billNumber: billData.billNumber, amount: totalAmount });
    } catch (error) {
        Logger.error('Error generating bill', error);
        Utils.showToast('Error generating bill', 'error');
    }
}

// Patient Management Functions
function showAddPatientModal() {
    document.getElementById('add-patient-modal').classList.remove('hidden');
}

function closeAddPatientModal() {
    document.getElementById('add-patient-modal').classList.add('hidden');
    document.getElementById('add-patient-form').reset();
}

async function handleAddPatient(e) {
    e.preventDefault();
    
    const patientData = {
        name: document.getElementById('patient-name').value,
        age: parseInt(document.getElementById('patient-age').value),
        gender: document.getElementById('patient-gender').value,
        phone: document.getElementById('patient-phone').value,
        email: document.getElementById('patient-email').value,
        address: document.getElementById('patient-address').value,
        emergencyContact: document.getElementById('emergency-contact').value,
        bloodGroup: document.getElementById('blood-group').value,
        medicalHistory: document.getElementById('medical-history').value
    };
    
    // Validate required fields
    if (!patientData.name || !patientData.age || !patientData.gender || !patientData.phone) {
        Utils.showToast('Please fill in all required fields', 'warning');
        return;
    }
    
    if (!Utils.validatePhone(patientData.phone)) {
        Utils.showToast('Please enter a valid phone number', 'error');
        return;
    }
    
    if (patientData.email && !Utils.validateEmail(patientData.email)) {
        Utils.showToast('Please enter a valid email address', 'error');
        return;
    }
    
    try {
        await FirebaseOps.addPatient(patientData);
        Utils.showToast('Patient added successfully!', 'success');
        
        closeAddPatientModal();
        await loadPatients();
        
        Logger.info('Patient added', { patientName: patientData.name });
    } catch (error) {
        Logger.error('Error adding patient', error);
        Utils.showToast('Error adding patient', 'error');
    }
}

async function showPatientDetails(patientId) {
    try {
        const patient = patients.find(p => p.id === patientId);
        if (!patient) {
            Utils.showToast('Patient not found', 'error');
            return;
        }
        
        const modal = document.getElementById('patient-details-modal');
        const content = document.getElementById('patient-details-content');
        
        content.innerHTML = `
            <div class="patient-profile">
                <div class="patient-avatar">
                    ${Utils.getInitials(patient.name)}
                </div>
                <div class="patient-profile-info">
                    <h2>${patient.name}</h2>
                    <p>${patient.age} years • ${patient.gender}</p>
                    <p><i class="fas fa-phone"></i> ${patient.phone}</p>
                    ${patient.email ? `<p><i class="fas fa-envelope"></i> ${patient.email}</p>` : ''}
                </div>
            </div>
            
            <div class="patient-info-sections">
                <div class="patient-section">
                    <h3><i class="fas fa-user"></i> Personal Information</h3>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>Full Name:</label>
                            <span>${patient.name}</span>
                        </div>
                        <div class="info-item">
                            <label>Age:</label>
                            <span>${patient.age} years</span>
                        </div>
                        <div class="info-item">
                            <label>Gender:</label>
                            <span>${patient.gender}</span>
                        </div>
                        <div class="info-item">
                            <label>Blood Group:</label>
                            <span>${patient.bloodGroup || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <label>Phone:</label>
                            <span>${patient.phone}</span>
                        </div>
                        <div class="info-item">
                            <label>Email:</label>
                            <span>${patient.email || 'Not provided'}</span>
                        </div>
                        <div class="info-item">
                            <label>Emergency Contact:</label>
                            <span>${patient.emergencyContact || 'Not provided'}</span>
                        </div>
                        <div class="info-item full-width">
                            <label>Address:</label>
                            <span>${patient.address || 'Not provided'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="patient-section">
                    <h3><i class="fas fa-history"></i> Medical History</h3>
                    <div class="medical-history">
                        ${patient.medicalHistory || 'No medical history recorded'}
                    </div>
                </div>
                
                <div class="patient-section">
                    <h3><i class="fas fa-calendar-alt"></i> Visit History</h3>
                    <div class="visit-history">
                        <p>Registration Date: ${Utils.formatDate(patient.createdAt)}</p>
                        <p>Last Visit: ${patient.lastVisit ? Utils.formatDate(patient.lastVisit) : 'This is the first visit'}</p>
                    </div>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        Logger.info('Patient details displayed', { patientId: patient.id });
        
    } catch (error) {
        Logger.error('Error showing patient details', error);
        Utils.showToast('Error loading patient details', 'error');
    }
}

function closePatientDetailsModal() {
    document.getElementById('patient-details-modal').classList.add('hidden');
}

// Make functions globally available
window.showLoginSelection = showLoginSelection;
window.showLoginForm = showLoginForm;
window.toggleAuthMode = toggleAuthMode;
window.togglePassword = togglePassword;
window.logout = logout;
window.showDoctorSection = showDoctorSection;
window.showReceptionistSection = showReceptionistSection;
window.searchPatients = searchPatients;
window.searchReceptionistPatients = searchReceptionistPatients;
window.generateNewToken = generateNewToken;
window.callNextToken = callNextToken;
window.addCharge = addCharge;
window.removeCharge = removeCharge;
window.calculateTotal = calculateTotal;
window.showAddPatientModal = showAddPatientModal;
window.closeAddPatientModal = closeAddPatientModal;
window.showPatientDetails = showPatientDetails;
window.closePatientDetailsModal = closePatientDetailsModal;