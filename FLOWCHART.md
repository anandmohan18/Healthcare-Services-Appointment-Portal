# Hospital Portal: Flowchart and Technology Guide

This document explains how a patient uses the portal and how the application components work together.

## 1. Application architecture

```mermaid
flowchart LR
    P[Patient in browser]
    UI[HTML pages<br/>CSS layout and styling<br/>JavaScript interactions]
    API[Spring Boot REST API<br/>PortalController]
    JDBC[Spring JdbcTemplate]
    DB[(MySQL carepoint database)]

    P --> UI
    UI -->|HTTP /api requests<br/>session cookie for patient routes| API
    API --> JDBC
    JDBC --> DB
    DB --> JDBC
    JDBC --> API
    API -->|JSON response| UI
```

Spring Boot serves the static frontend and the `/api` endpoints from the same origin. The browser JavaScript makes `fetch` requests to the API. The controller validates input and uses `JdbcTemplate` to run parameterized SQL against MySQL. Patient routes get the patient identity from the server-side HTTP session.

## 2. Patient journey

```mermaid
flowchart TD
    Start([Open Carepoint portal]) --> Public[Browse doctors, services, and health topics]
    Public --> Decision{What does the patient need?}
    Decision -->|Learn about a condition| Search[Search health library]
    Search --> Conditions[API searches condition name and category]
    Conditions --> Info[Show summary and care guidance]
    Decision -->|Find a doctor| Doctors[Load doctors and specialties]
    Doctors --> Choose[Select specialty, doctor, and date]
    Choose --> Slots[API checks booked appointments in MySQL]
    Slots --> Available{Available time?}
    Available -->|No| Choose
    Available -->|Yes| AuthCheck{Signed in?}
    AuthCheck -->|No| Register[Create account]
    Register --> Hash[Validate input and BCrypt-hash password]
    Hash --> SavePatient[Insert patient into MySQL]
    SavePatient --> SignIn[Sign in with email and password]
    AuthCheck -->|Yes| Confirm[Submit appointment request]
    SignIn --> Confirm
    Confirm --> Verify[Validate session, doctor, date, and time]
    Verify --> SaveAppointment[Insert appointment; database prevents active double-booking]
    SaveAppointment --> Dashboard[Refresh patient dashboard]
    Dashboard --> Appointments[View or cancel eligible appointments]
    Dashboard --> Records[View this patient's medical records]
    Decision -->|View existing patient data| AuthCheck
```

New accounts must sign in before booking. On successful login, the server changes the session ID and stores the patient's database ID in the session. Appointment and medical-record queries use that session ID, so the browser does not choose whose private data is returned. Records are read-only in the patient portal; the project does not currently include a clinician interface for entering them.

## 3. Start-up and container flow

```mermaid
flowchart TD
    User[Run start.bat or docker compose up --build]
    Compose[Docker Compose project: hospital-portal]
    Image[Build hospital-portal-app:latest]
    Build[Dockerfile build stage<br/>Maven + Java 17<br/>package Spring Boot JAR]
    Runtime[Dockerfile runtime stage<br/>Java 17 JRE runs JAR]
    MySQL[MySQL 8.4 container]
    Seed[First database-volume start<br/>apply schema.sql and public sample data]
    Health{MySQL health check passes?}
    App[Start Spring Boot app on port 8080]
    Browser[Open http://localhost:8080]

    User --> Compose
    Compose --> Image
    Image --> Build
    Build --> Runtime
    Compose --> MySQL
    MySQL --> Seed
    MySQL --> Health
    Health -->|Yes| App
    Runtime --> App
    App --> Browser
```

The Compose file pins the project and app image names so they do not depend on the Windows folder name. It waits for MySQL's health check before starting the app. The named `carepoint-db` volume preserves database data across container restarts. The schema seed script runs automatically only when that database volume is initialized for the first time.

## 4. Technology and tool responsibilities

| Tool or technology | Role in this project |
| --- | --- |
| HTML | Defines the portal sections, forms, navigation, and patient dashboard. |
| CSS | Styles the responsive desktop and mobile experience. |
| JavaScript | Loads doctors, slots, services, and health topics; submits forms; updates the dashboard. |
| Java 17 | Runs the application code. |
| Spring Boot 3 | Serves the website and exposes REST endpoints under `/api`. |
| Spring Web | Maps HTTP requests to controller methods and returns JSON. |
| Spring JDBC (`JdbcTemplate`) | Runs SQL queries and updates using bound parameters. |
| Spring Security Crypto | Hashes and verifies passwords using BCrypt; it is not a full staff-role/security configuration. |
| MySQL 8.4 | Stores doctors, patients, appointments, conditions, services, and medical records. |
| Maven | Resolves Java dependencies and packages the Spring Boot application. |
| Docker | Builds and runs the application and MySQL in containers. |
| Docker Compose | Coordinates the app and database, environment variables, health check, network, and persistent volume. |
| Mermaid | Renders the flowcharts embedded in this Markdown file. |

## 5. Main API calls

| Patient action | API route | What happens |
| --- | --- | --- |
| Browse doctors | `GET /api/doctors` | Reads active doctors; optional `?specialty=` filter. |
| Check appointment times | `GET /api/doctors/{id}/slots?date=YYYY-MM-DD` | Returns open 30-minute slots for the selected doctor and date. |
| Search conditions | `GET /api/conditions?search=...` | Searches condition names and categories. |
| Browse services | `GET /api/services` | Returns hospital service information. |
| Register | `POST /api/patients` | Validates input, hashes the password, and creates a patient. |
| Sign in | `POST /api/auth/login` | Verifies credentials and creates a server-side session. |
| Book a visit | `POST /api/appointments` | Uses the signed-in patient, validates the selected slot, and stores the booking. |
| View own appointments | `GET /api/appointments/mine` | Returns appointments for the signed-in patient. |
| Cancel a visit | `POST /api/appointments/{id}/cancel` | Cancels an eligible upcoming booking owned by the signed-in patient. |
| View own records | `GET /api/records/mine` | Returns medical records for the signed-in patient. |
| Sign out | `POST /api/auth/logout` | Invalidates the current session. |

## 6. Project files

- `src/main/resources/static/index.html`, `styles.css`, `portal.css`, `app.js` — patient-facing frontend.
- `src/main/java/com/carepoint/portal/PortalApplication.java` — Spring Boot entry point.
- `src/main/java/com/carepoint/portal/PortalController.java` — REST API and patient workflows.
- `src/main/java/com/carepoint/portal/ApiExceptionHandler.java` — consistent API error responses.
- `src/main/resources/schema.sql` — MySQL tables and sample public data.
- `src/main/resources/application.properties` — database and session settings.
- `Dockerfile`, `compose.yaml`, `start.bat` — container build and Windows startup.
- `pom.xml` — Java dependencies and Spring Boot packaging.
