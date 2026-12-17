
// API base URL
const API = '/api';

// Helper function to select a single HTML element
const $ = (selector, root = document) => {
    return root.querySelector(selector);
};

// Helper function to select multiple HTML elements
const $$ = (selector, root = document) => {
    return [...root.querySelectorAll(selector)];
};

// Store doctor details fetched from the server
let doctors = [];

// Store the currently logged-in patient's details
let patient = null;


// ------------------------------------------
// Common API Function
// ------------------------------------------

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data.message || data.error || 'Something went wrong. Please try again.'
        );
    }

    return data;
}


// ------------------------------------------
// Initialize Appointment Date
// ------------------------------------------

function initDate() {
    const appointmentDate = $('#appointment-date');
    const today = new Date();

    // Set today's date as the minimum appointment date
    const formattedDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);

    appointmentDate.min = formattedDate;
    appointmentDate.value = formattedDate;

    // Patients cannot select a future date as their date of birth
    $('#patient-dob').max = formattedDate;
}


// ------------------------------------------
// Load Doctors from the Database
// ------------------------------------------

async function loadDoctors() {
    try {
        doctors = await api('/doctors');

        // Get all unique medical specialties
        const specialties = [
            ...new Set(doctors.map(doctor => doctor.specialty))
        ];

        const specialtySelect = $('#specialty-select');

        // Add specialties to the dropdown
        specialtySelect.insertAdjacentHTML(
            'beforeend',
            specialties.map(specialty => `
                <option value="${escapeHtml(specialty)}">
                    ${escapeHtml(specialty)}
                </option>
            `).join('')
        );

        // Create specialty filter buttons
        $('#doctor-filters').insertAdjacentHTML(
            'beforeend',
            specialties.map(specialty => `
                <button class="filter" data-specialty="${escapeHtml(specialty)}">
                    ${escapeHtml(specialty)}
                </button>
            `).join('')
        );

        renderDoctors(doctors);

    } catch (error) {
        $('#doctor-grid').innerHTML = `
            <div class="loading-card">
                Connect to the hospital database to view the care team.
            </div>
        `;
    }
}


// ------------------------------------------
// Display Doctors on the Website
// ------------------------------------------

function renderDoctors(doctorList) {

    if (doctorList.length === 0) {
        $('#doctor-grid').innerHTML = `
            <div class="loading-card">
                No doctors found in this specialty.
            </div>
        `;
        return;
    }

    $('#doctor-grid').innerHTML = doctorList.map(doctor => `
        <article class="doctor-card">

            <div class="doctor-image" style="background:${safeColor(doctor.color)}">

                <span class="doctor-portrait">
                    ${initials(doctor.name)}
                </span>

                <span class="doctor-rating">
                    <span>★</span> ${Number(doctor.rating).toFixed(1)}
                </span>

            </div>

            <div class="doctor-info">

                <h3>${escapeHtml(doctor.name)}</h3>

                <div class="specialty">
                    ${escapeHtml(doctor.specialty)} ·
                    ${escapeHtml(doctor.credentials)}
                </div>

                <p>${escapeHtml(doctor.bio)}</p>

                <div class="doctor-meta">
                    <span>${doctor.experienceYears} years experience</span>

                    <a href="#book" data-book-doctor="${doctor.id}">
                        Book visit →
                    </a>
                </div>

            </div>

        </article>
    `).join('');
}


// ------------------------------------------
// Helper Functions
// ------------------------------------------

// Get the first letter of the doctor's first and last name
function initials(name) {
    return String(name || '')
        .split(/\s+/)
        .map(word => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
}


// Allow only valid hexadecimal color values
function safeColor(color) {
    return /^#[0-9a-f]{6}$/i.test(color || '')
        ? color
        : '#dcefe9';
}


// Prevent HTML injection by escaping special characters
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}


// ------------------------------------------
// Check Available Appointment Slots
// ------------------------------------------

async function refreshSlots() {

    const doctorId = $('#doctor-select').value;
    const selectedDate = $('#appointment-date').value;
    const slotSelect = $('#slot-select');

    slotSelect.innerHTML = `
        <option value="">Loading available times…</option>
    `;

    slotSelect.disabled = true;

    // A doctor and date must be selected first
    if (!doctorId || !selectedDate) {
        slotSelect.innerHTML = `
            <option value="">Choose doctor and date</option>
        `;
        return;
    }

    try {

        const availableSlots = await api(
            `/doctors/${doctorId}/slots?date=${encodeURIComponent(selectedDate)}`
        );

        if (availableSlots.length === 0) {

            slotSelect.innerHTML = `
                <option value="">No times available</option>
            `;

        } else {

            slotSelect.innerHTML = `
                <option value="">Choose a time</option>
                ${availableSlots.map(time => `
                    <option value="${time}">
                        ${new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit'
                        })}
                    </option>
                `).join('')}
            `;

            slotSelect.disabled = false;
        }

        $('#booking-message').textContent = '';

    } catch (error) {

        slotSelect.innerHTML = `
            <option value="">Availability unavailable</option>
        `;

        $('#booking-message').textContent = error.message;
    }
}


// ------------------------------------------
// Specialty Selection
// ------------------------------------------

$('#specialty-select').addEventListener('change', event => {

    const selectedSpecialty = event.target.value;

    const matchingDoctors = doctors.filter(
        doctor => doctor.specialty === selectedSpecialty
    );

    const doctorSelect = $('#doctor-select');

    doctorSelect.innerHTML = matchingDoctors.length
        ? `
            <option value="">Choose a doctor</option>
            ${matchingDoctors.map(doctor => `
                <option value="${doctor.id}">
                    ${escapeHtml(doctor.name)}
                </option>
            `).join('')}
        `
        : `
            <option value="">Select a specialty first</option>
        `;

    doctorSelect.disabled = matchingDoctors.length === 0;

    $('#slot-select').innerHTML = `
        <option value="">Choose doctor and date</option>
    `;

    $('#slot-select').disabled = true;
});


// Update appointment slots when doctor or date changes
$('#doctor-select').addEventListener('change', refreshSlots);
$('#appointment-date').addEventListener('change', refreshSlots);


// ------------------------------------------
// Filter Doctors by Specialty
// ------------------------------------------

$('#doctor-filters').addEventListener('click', event => {

    const clickedButton = event.target.closest('[data-specialty]');

    if (!clickedButton) return;

    $$('.filter', '#doctor-filters').forEach(button => {
        button.classList.toggle('active', button === clickedButton);
    });

    const selectedSpecialty = clickedButton.dataset.specialty;

    const filteredDoctors = selectedSpecialty === 'All'
        ? doctors
        : doctors.filter(
            doctor => doctor.specialty === selectedSpecialty
        );

    renderDoctors(filteredDoctors);
});


// ------------------------------------------
// Book Appointment from Doctor Card
// ------------------------------------------

$('#doctor-grid').addEventListener('click', event => {

    const bookLink = event.target.closest('[data-book-doctor]');

    if (!bookLink) return;

    const selectedDoctor = doctors.find(
        doctor => String(doctor.id) === bookLink.dataset.bookDoctor
    );

    if (selectedDoctor) {

        $('#specialty-select').value = selectedDoctor.specialty;

        $('#specialty-select').dispatchEvent(
            new Event('change')
        );

        $('#doctor-select').value = selectedDoctor.id;

        refreshSlots();
    }
});


// ------------------------------------------
// Submit Appointment Booking Form
// ------------------------------------------

$('#booking-form').addEventListener('submit', async event => {

    event.preventDefault();

    const specialty = $('#specialty-select').value;
    const doctorId = $('#doctor-select').value;
    const selectedTime = $('#slot-select').value;

    if (!specialty || !doctorId || !selectedTime) return;

    const message = $('#booking-message');

    // Patient must be logged in before booking
    if (!patient) {

        message.textContent =
            'Sign in or create an account to confirm your appointment.';

        $('#register').scrollIntoView({ behavior: 'smooth' });
        $('#login-email').focus();

        return;
    }

    try {

        const appointmentData = {
            doctorId: doctorId,
            date: $('#appointment-date').value,
            time: selectedTime,
            reason: 'General consultation'
        };

        const result = await api('/appointments', {
            method: 'POST',
            body: JSON.stringify(appointmentData)
        });

        message.textContent = result.message;

        // Clear the selected time after successful booking
        $('#slot-select').value = '';

        // Refresh available slots and patient dashboard
        await refreshSlots();
        await loadDashboard();

    } catch (error) {

        message.textContent = error.message;
    }
});


// ------------------------------------------
// Search Health Conditions
// ------------------------------------------

async function loadConditions(search = '') {

    try {

        const conditions = await api(
            `/conditions?search=${encodeURIComponent(search)}`
        );

        if (conditions.length === 0) {

            $('#condition-results').innerHTML = `
                <div class="loading-card">
                    No matching topics. Try another search.
                </div>
            `;

            return;
        }

        $('#condition-results').innerHTML = conditions.map(condition => `
            <article class="condition-card">

                <span class="condition-tag">
                    ${escapeHtml(condition.category)}
                </span>

                <h3>${escapeHtml(condition.name)}</h3>

                <p>${escapeHtml(condition.summary)}</p>

                <p class="condition-guidance">
                    ${escapeHtml(condition.guidance)}
                </p>

            </article>
        `).join('');

    } catch (error) {

        $('#condition-results').innerHTML = `
            <div class="loading-card">
                Connect to the hospital database to explore health topics.
            </div>
        `;
    }
}


// Handle health condition search
$('#condition-form').addEventListener('submit', event => {

    event.preventDefault();

    const searchText = $('#condition-query').value.trim();

    loadConditions(searchText);
});


// ------------------------------------------
// Load Hospital Services
// ------------------------------------------

async function loadServices() {

    try {

        const services = await api('/services');

        $('#service-grid').innerHTML = services.map(service => `
            <article class="service-card">

                <span class="service-hours">
                    ${escapeHtml(service.hours)}
                </span>

                <span class="service-icon">
                    ${escapeHtml(service.icon)}
                </span>

                <h3>${escapeHtml(service.name)}</h3>

                <p>${escapeHtml(service.description)}</p>

            </article>
        `).join('');

    } catch (error) {

        $('#service-grid').innerHTML = `
            <div class="loading-card">
                Connect to the hospital database to view services.
            </div>
        `;
    }
}


// ------------------------------------------
// Patient Registration
// ------------------------------------------

$('#register-form').addEventListener('submit', async event => {

    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = $('.register-submit', form);
    const message = $('#register-message');

    submitButton.disabled = true;
    message.textContent = '';

    try {

        // Collect all registration form values
        const patientDetails = Object.fromEntries(
            new FormData(form)
        );

        await api('/patients', {
            method: 'POST',
            body: JSON.stringify(patientDetails)
        });

        message.textContent =
            'Account created. Sign in above to access your portal.';

        message.classList.add('success');

        form.reset();

        $('.register-details').open = false;

        // Fill the email field to make login easier
        $('#login-email').value = patientDetails.email;

        $('#login-password').focus();

    } catch (error) {

        message.textContent = error.message;
        message.classList.remove('success');

    } finally {

        submitButton.disabled = false;
    }
});


// ------------------------------------------
// Load Patient Dashboard
// ------------------------------------------

async function loadDashboard() {

    try {

        // Fetch medical records and appointments together
        const [records, appointments] = await Promise.all([
            api('/records/mine'),
            api('/appointments/mine')
        ]);


        // Display Patient Medical Records
        $('#my-records').innerHTML = records.length

            ? records.map(record => `
                <article class="record-item">

                    <span class="record-type">
                        ${escapeHtml(record.recordType)}
                    </span>

                    <h4>${escapeHtml(record.title)}</h4>

                    <p>${escapeHtml(record.summary)}</p>

                    <small>
                        ${escapeHtml(record.recordedAt)} ·
                        ${escapeHtml(record.providerName)}
                    </small>

                </article>
            `).join('')

            : `
                <p class="empty-state">
                    No records are available in your portal yet.
                    Your care team can add visit summaries and results here.
                </p>
            `;


        // Display Patient Appointments
        $('#my-appointments').innerHTML = appointments.length

            ? appointments.map(appointment => `
                <article class="record-item appointment-item">

                    <span class="record-type">
                        ${escapeHtml(appointment.status)}
                    </span>

                    <h4>
                        ${escapeHtml(appointment.doctorName)}
                        <small>· ${escapeHtml(appointment.specialty)}</small>
                    </h4>

                    <p>
                        ${escapeHtml(appointment.appointmentDate)}
                        at ${escapeHtml(appointment.appointmentTime)}
                        <br>
                        ${escapeHtml(appointment.reason)}
                    </p>

                    ${appointment.status === 'BOOKED'
                        ? `
                            <button
                                class="cancel-appointment"
                                data-cancel="${appointment.id}">
                                Cancel appointment
                            </button>
                        `
                        : ''
                    }

                </article>
            `).join('')

            : `
                <p class="empty-state">
                    No appointments yet.
                    Choose a doctor and book your first visit.
                </p>
            `;

    } catch (error) {

        const errorMessage = `
            <p class="empty-state">
                ${escapeHtml(error.message)}
            </p>
        `;

        $('#my-records').innerHTML = errorMessage;
        $('#my-appointments').innerHTML = errorMessage;
    }
}


// ------------------------------------------
// Check Patient Login Session
// ------------------------------------------

async function checkSession() {

    try {

        patient = await api('/auth/me');

        // Show patient's first name
        $('#patient-greeting').textContent =
            patient.name.split(' ')[0];

        // Make the patient dashboard visible
        $('#portal').hidden = false;

        $('#portal-link').href = '#portal';

        await loadDashboard();

    } catch (error) {

        patient = null;

        // Hide the dashboard when the patient is not logged in
        $('#portal').hidden = true;

        $('#portal-link').href = '#register';
    }
}


// ------------------------------------------
// Patient Login
// ------------------------------------------

$('#login-form').addEventListener('submit', async event => {

    event.preventDefault();

    const form = event.currentTarget;
    const submitButton = $('.register-submit', form);
    const message = $('#login-message');

    submitButton.disabled = true;
    message.textContent = '';

    try {

        const loginDetails = Object.fromEntries(
            new FormData(form)
        );

        await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify(loginDetails)
        });

        form.reset();

        message.textContent = 'Signed in successfully.';
        message.classList.add('success');

        // Verify login and load the dashboard
        await checkSession();

        $('#portal').scrollIntoView({ behavior: 'smooth' });

    } catch (error) {

        message.textContent = error.message;
        message.classList.remove('success');

    } finally {

        submitButton.disabled = false;
    }
});


// ------------------------------------------
// Patient Logout
// ------------------------------------------

$('#logout-button').addEventListener('click', async () => {

    const message = $('#login-message');

    try {

        await api('/auth/logout', {
            method: 'POST'
        });

        patient = null;

        $('#portal').hidden = true;

        message.textContent = 'You have signed out.';
        message.classList.add('success');

    } catch (error) {

        message.textContent = error.message;
        message.classList.remove('success');
    }
});


// ------------------------------------------
// Cancel Appointment
// ------------------------------------------

$('#my-appointments').addEventListener('click', async event => {

    const cancelButton = event.target.closest('[data-cancel]');

    if (!cancelButton) return;

    const appointmentId = cancelButton.dataset.cancel;

    try {

        await api(
            `/appointments/${appointmentId}/cancel`,
            { method: 'POST' }
        );

        // Refresh dashboard after cancellation
        await loadDashboard();

    } catch (error) {

        $('#my-appointments').insertAdjacentHTML(
            'afterbegin',
            `
                <p class="empty-state">
                    ${escapeHtml(error.message)}
                </p>
            `
        );
    }
});


// ------------------------------------------
// Mobile Navigation Menu
// ------------------------------------------

$('.menu-button').addEventListener('click', event => {

    const navigation = $('.nav');

    const isOpen = navigation.classList.toggle('open');

    event.currentTarget.setAttribute(
        'aria-expanded',
        String(isOpen)
    );
});


// Close mobile menu after clicking a navigation link
$$('.nav a').forEach(link => {

    link.addEventListener('click', () => {

        $('.nav').classList.remove('open');

        $('.menu-button').setAttribute(
            'aria-expanded',
            'false'
        );
    });
});


// ------------------------------------------
// Start the Application
// ------------------------------------------

// Display the current year in the footer
$('#year').textContent = new Date().getFullYear();

// Initialize all website features
initDate();
loadDoctors();
loadConditions();
loadServices();
checkSession();