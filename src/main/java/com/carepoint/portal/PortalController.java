
package com.carepoint.portal;

// Java utility and date classes
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

// Servlet classes for handling patient sessions
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.HttpServletResponse;

// Spring Boot and database imports
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;


@RestController
@RequestMapping("/api")
public class PortalController {

    // ------------------------------------------
    // Database and Session Configuration
    // ------------------------------------------

    private static final String PATIENT_SESSION_KEY = "patientId";

    private final JdbcTemplate db;

    // Used to securely encrypt patient passwords
    private final BCryptPasswordEncoder encoder =
            new BCryptPasswordEncoder();


    // Constructor injection to connect the database
    public PortalController(JdbcTemplate db) {
        this.db = db;
    }


    // ------------------------------------------
    // Get All Doctors
    // ------------------------------------------

    @GetMapping("/doctors")
    public List<Map<String, Object>> doctors(
            @RequestParam(required = false) String specialty) {

        String sql = """
                SELECT id, name, specialty, credentials,
                       experience_years experienceYears,
                       rating, bio, color
                FROM doctors
                WHERE active = TRUE
                """;

        // If no specialty is selected, return all active doctors
        if (specialty == null || specialty.isBlank()) {

            return db.queryForList(sql + " ORDER BY name");
        }

        // Otherwise, return doctors from the selected specialty
        return db.queryForList(
                sql + " AND specialty = ? ORDER BY name",
                specialty
        );
    }


    // ------------------------------------------
    // Get Available Appointment Slots
    // ------------------------------------------

    @GetMapping("/doctors/{id}/slots")
    public List<String> slots(
            @PathVariable long id,
            @RequestParam LocalDate date) {

        // Check whether the selected doctor exists and is active
        int doctorCount = db.queryForObject(
                "SELECT COUNT(*) FROM doctors WHERE id = ? AND active = TRUE",
                Integer.class,
                id
        );

        if (doctorCount != 1) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Doctor not found"
            );
        }

        // Patients cannot book appointments for past dates
        if (date.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose today or a future date"
            );
        }


        // Get appointment times that are already booked
        List<String> bookedSlots = db.queryForList(
                """
                SELECT TIME_FORMAT(appointment_time, '%H:%i')
                FROM appointments
                WHERE doctor_id = ?
                  AND appointment_date = ?
                  AND status = 'BOOKED'
                """,
                String.class,
                id,
                date
        );

        Set<String> bookedTimes = new HashSet<>(bookedSlots);


        // Generate available appointment times
        List<String> availableSlots = new ArrayList<>();

        for (int hour = 9; hour < 17; hour++) {

            for (int minute : new int[]{0, 30}) {

                String appointmentTime = String.format(
                        "%02d:%02d",
                        hour,
                        minute
                );

                // Add the time only if it is not already booked
                if (!bookedTimes.contains(appointmentTime)) {
                    availableSlots.add(appointmentTime);
                }
            }
        }

        return availableSlots;
    }


    // ------------------------------------------
    // Register a New Patient
    // ------------------------------------------

    @PostMapping(value = "/patients", consumes = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(
            @RequestBody Map<String, String> body) {

        // Get patient details from the registration form
        String name = required(body, "name");

        String email = required(body, "email")
                .toLowerCase(Locale.ROOT);

        String phone = required(body, "phone");

        String dob = required(body, "dateOfBirth");

        String password = required(body, "password");


        // Check whether the email format is valid
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid email address"
            );
        }


        // Password must contain at least 10 characters
        if (password.length() < 10) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 10 characters"
            );
        }


        // Convert the date of birth into LocalDate
        LocalDate birthDate;

        try {

            birthDate = LocalDate.parse(dob);

        } catch (Exception error) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid date of birth"
            );
        }


        // Check whether the date of birth is reasonable
        if (birthDate.isAfter(LocalDate.now())
                || birthDate.isBefore(LocalDate.now().minusYears(120))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid date of birth"
            );
        }


        try {

            // Encrypt the password before saving it
            String encryptedPassword = encoder.encode(password);

            // Save the new patient in the database
            db.update(
                    """
                    INSERT INTO patients
                    (name, email, phone, date_of_birth, password_hash)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    name,
                    email,
                    phone,
                    birthDate,
                    encryptedPassword
            );

        } catch (DuplicateKeyException error) {

            // Email must be unique for every patient
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account already uses this email"
            );
        }

        return Map.of(
                "message",
                "Account created. Please sign in to continue."
        );
    }


    // ------------------------------------------
    // Patient Login
    // ------------------------------------------

    @PostMapping(value = "/auth/login", consumes = "application/json")
    public Map<String, Object> login(
            @RequestBody Map<String, String> body,
            HttpServletRequest request) {

        String email = required(body, "email")
                .toLowerCase(Locale.ROOT);

        String password = required(body, "password");


        // Find the patient account using the email address
        List<Map<String, Object>> patients = db.queryForList(
                """
                SELECT id, name, email, password_hash
                FROM patients
                WHERE email = ?
                """,
                email
        );


        // Check whether the account exists and password matches
        if (patients.isEmpty()
                || !encoder.matches(
                        password,
                        (String) patients.get(0).get("password_hash")
                )) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Email or password is incorrect"
            );
        }


        // Create a session for the logged-in patient
        HttpSession session = request.getSession();

        // Change the session ID for security
        request.changeSessionId();

        // Store the patient's ID inside the session
        session.setAttribute(
                PATIENT_SESSION_KEY,
                ((Number) patients.get(0).get("id")).longValue()
        );


        // Return basic patient details
        return Map.of(
                "id", patients.get(0).get("id"),
                "name", patients.get(0).get("name"),
                "email", patients.get(0).get("email")
        );
    }


    // ------------------------------------------
    // Get Logged-in Patient Details
    // ------------------------------------------

    @GetMapping("/auth/me")
    public Map<String, Object> me(
            HttpSession session,
            HttpServletResponse response) {

        // Prevent browsers from caching patient information
        response.setHeader("Cache-Control", "no-store");

        long patientId = getPatientId(session);


        // Get the patient's details from the database
        return db.query(
                """
                SELECT id, name, email, phone,
                       date_of_birth dateOfBirth
                FROM patients
                WHERE id = ?
                """,

                (resultSet, rowNumber) -> Map.<String, Object>of(
                        "id", resultSet.getLong("id"),
                        "name", resultSet.getString("name"),
                        "email", resultSet.getString("email"),
                        "phone", resultSet.getString("phone"),
                        "dateOfBirth",
                        resultSet.getDate("dateOfBirth").toLocalDate()
                ),

                patientId

        ).stream()
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Please sign in again"
                ));
    }


    // ------------------------------------------
    // Patient Logout
    // ------------------------------------------

    @PostMapping(value = "/auth/logout", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpSession session) {

        // Destroy the current patient session
        session.invalidate();
    }


    // ------------------------------------------
    // Book a Doctor Appointment
    // ------------------------------------------

    @PostMapping(value = "/appointments", consumes = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> book(
            @RequestBody Map<String, String> body,
            HttpSession session) {

        // Get the logged-in patient's ID
        long patientId = getPatientId(session);

        long doctorId;


        // Read and validate the selected doctor ID
        try {

            doctorId = Long.parseLong(
                    required(body, "doctorId")
            );

        } catch (Exception error) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a doctor"
            );
        }


        // Read appointment date and time
        LocalDate appointmentDate;
        LocalTime appointmentTime;

        try {

            appointmentDate = LocalDate.parse(
                    required(body, "date")
            );

            appointmentTime = LocalTime.parse(
                    required(body, "time")
            );

        } catch (Exception error) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose a valid appointment date and time"
            );
        }


        // Get appointment reason
        String reason = body.getOrDefault(
                "reason",
                "General consultation"
        ).trim();

        if (reason.isBlank()) {
            reason = "General consultation";
        }


        // Reason cannot exceed 400 characters
        if (reason.length() > 400) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Reason must be 400 characters or fewer"
            );
        }


        // Validate appointment date and time
        if (appointmentDate.isBefore(LocalDate.now())
                || appointmentTime.isBefore(LocalTime.of(9, 0))
                || appointmentTime.isAfter(LocalTime.of(16, 30))
                || (appointmentTime.getMinute() != 0
                    && appointmentTime.getMinute() != 30)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "That appointment time is unavailable"
            );
        }


        // Check whether the selected doctor is active
        int doctorCount = db.queryForObject(
                "SELECT COUNT(*) FROM doctors WHERE id = ? AND active = TRUE",
                Integer.class,
                doctorId
        );

        if (doctorCount != 1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Doctor is not available"
            );
        }


        try {

            // Save the appointment in the database
            db.update(
                    """
                    INSERT INTO appointments
                    (patient_id, doctor_id, appointment_date, appointment_time, reason)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    patientId,
                    doctorId,
                    appointmentDate,
                    appointmentTime,
                    reason
            );

        } catch (DuplicateKeyException error) {

            // Another patient may have booked this slot
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "That slot was just booked. Please choose another."
            );
        }


        return Map.of(
                "message",
                "Your appointment is confirmed."
        );
    }


    // ------------------------------------------
    // Get Patient Appointments
    // ------------------------------------------

    @GetMapping("/appointments/mine")
    public List<Map<String, Object>> myAppointments(
            HttpSession session,
            HttpServletResponse response) {

        response.setHeader("Cache-Control", "no-store");

        long patientId = getPatientId(session);


        // Get appointments along with doctor information
        return db.queryForList(
                """
                SELECT
                    a.id,
                    d.name doctorName,
                    d.specialty,
                    a.appointment_date appointmentDate,
                    TIME_FORMAT(a.appointment_time, '%H:%i') appointmentTime,
                    a.reason,
                    a.status
                FROM appointments a
                JOIN doctors d ON d.id = a.doctor_id
                WHERE a.patient_id = ?
                ORDER BY a.appointment_date DESC,
                         a.appointment_time DESC
                """,
                patientId
        );
    }


    // ------------------------------------------
    // Cancel Patient Appointment
    // ------------------------------------------

    @PostMapping(value = "/appointments/{id}/cancel", consumes = "application/json")
    public Map<String, Object> cancelAppointment(
            @PathVariable long id,
            @RequestBody(required = false) Map<String, Object> ignored,
            HttpSession session) {

        long patientId = getPatientId(session);


        // Cancel only the logged-in patient's eligible appointment
        int updatedRows = db.update(
                """
                UPDATE appointments
                SET status = 'CANCELLED'
                WHERE id = ?
                  AND patient_id = ?
                  AND status = 'BOOKED'
                  AND appointment_date >= CURRENT_DATE
                """,
                id,
                patientId
        );


        if (updatedRows == 0) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Appointment cannot be cancelled"
            );
        }


        return Map.of(
                "message",
                "Appointment cancelled."
        );
    }


    // ------------------------------------------
    // Get Patient Medical Records
    // ------------------------------------------

    @GetMapping("/records/mine")
    public List<Map<String, Object>> myRecords(
            HttpSession session,
            HttpServletResponse response) {

        response.setHeader("Cache-Control", "no-store");

        long patientId = getPatientId(session);


        // Retrieve medical records belonging to this patient
        return db.queryForList(
                """
                SELECT
                    id,
                    record_type recordType,
                    title,
                    summary,
                    recorded_at recordedAt,
                    provider_name providerName
                FROM medical_records
                WHERE patient_id = ?
                ORDER BY recorded_at DESC, id DESC
                """,
                patientId
        );
    }


    // ------------------------------------------
    // Search Health Conditions
    // ------------------------------------------

    @GetMapping("/conditions")
    public List<Map<String, Object>> conditions(
            @RequestParam(required = false, defaultValue = "") String search) {

        // Search conditions by name or category
        return db.queryForList(
                """
                SELECT id, name, category, summary, guidance
                FROM conditions
                WHERE name LIKE ? OR category LIKE ?
                ORDER BY name
                """,
                "%" + search + "%",
                "%" + search + "%"
        );
    }


    // ------------------------------------------
    // Get Hospital Services
    // ------------------------------------------

    @GetMapping("/services")
    public List<Map<String, Object>> services() {

        // Retrieve all available hospital services
        return db.queryForList(
                """
                SELECT id, name, description, icon, hours
                FROM services
                ORDER BY id
                """
        );
    }


    // ------------------------------------------
    // Get Logged-in Patient ID
    // ------------------------------------------

    private long getPatientId(HttpSession session) {

        Object patientId = session.getAttribute(
                PATIENT_SESSION_KEY
        );

        // Only logged-in patients can access protected features
        if (patientId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please sign in to access your patient portal"
            );
        }

        return (long) patientId;
    }


    // ------------------------------------------
    // Validate Required Form Fields
    // ------------------------------------------

    private String required(
            Map<String, String> body,
            String key) {

        String value = body.get(key);

        // Check whether the field is missing or empty
        if (value == null || value.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Missing required field: " + key
            );
        }

        return value.trim();
    }

}