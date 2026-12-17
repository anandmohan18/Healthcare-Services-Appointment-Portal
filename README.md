# Carepoint Hospital Portal

A complete starter project for a patient-facing hospital portal using HTML, CSS, JavaScript, Spring Boot, JDBC, and MySQL.

See [FLOWCHART.md](FLOWCHART.md) for the patient workflows, application architecture, Docker startup, API routes, and tool responsibilities.

For the short Windows launch instructions, see [START_HERE.md](START_HERE.md).

## Features

- Browse doctors and specialties, search the health library, and explore hospital services.
- Check doctor availability and book or cancel appointments.
- Register and sign in with an email and password. Passwords are stored as BCrypt hashes.
- View personal appointments and medical records after signing in. Patient-specific endpoints use a server-side HTTP session and derive the patient identity from that session rather than trusting an ID supplied by the browser.
- Responsive layout for desktop and mobile screens.

## Requirements

- Java 17 or newer
- Maven 3.9 or newer
- MySQL 8 or newer

## Set up and run

### Fastest option: Docker Desktop

Install and start Docker Desktop. On Windows, double-click `start.bat`, or open a terminal in this project folder and run:

```sh
docker compose up --build
```

On Windows PowerShell, run the same command from the project folder. The first run builds the Spring Boot app, starts MySQL, waits for the database, and applies the schema and sample public content. Then open [http://localhost:8080](http://localhost:8080). Stop with `Ctrl+C`; `docker compose down` stops the containers while keeping the database volume. To change the local database passwords, set `DB_PASSWORD` and `MYSQL_ROOT_PASSWORD` before starting. The compose defaults are for local development only.

The database seed script runs only when the MySQL data volume is first created. If you edit `schema.sql` after startup, apply the changes manually; do not delete a volume containing data you need.

### Run with Java, Maven, and MySQL already installed

1. Create a MySQL user and database with permissions to create tables. Apply the included seed script from the project root:

   ```sh
   mysql -u carepoint_user -p < src/main/resources/schema.sql
   ```

   The script creates the `carepoint` database and sample public content. It does not create sample patient accounts or clinical records.

2. Configure the database connection. PowerShell example:

   ```powershell
   $env:DB_URL = 'jdbc:mysql://localhost:3306/carepoint?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
   $env:DB_USERNAME = 'carepoint_user'
   $env:DB_PASSWORD = 'your-local-password'
   ```

   The application has local development defaults in `application.properties`; use environment variables or a secrets manager outside local development.

3. Start the application:

   ```sh
   mvn spring-boot:run
   ```

4. Open [http://localhost:8080](http://localhost:8080), create a patient account, then sign in to book visits and open the patient dashboard.

For HTTPS deployments set `COOKIE_SECURE=true` so the session cookie is only sent over HTTPS. Keep the frontend and API on the same origin; cross-origin access is not enabled.

## API

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/doctors` | Public | List active doctors; optional `?specialty=` filter |
| GET | `/api/doctors/{id}/slots?date=YYYY-MM-DD` | Public | Available 30-minute appointment slots |
| GET | `/api/conditions?search=` | Public | Search health topics |
| GET | `/api/services` | Public | List hospital services |
| POST | `/api/patients` | Public | Register a patient |
| POST | `/api/auth/login` | Public | Sign in and create a server session |
| GET | `/api/auth/me` | Patient session | Current patient profile |
| POST | `/api/auth/logout` | Patient session | End the session |
| POST | `/api/appointments` | Patient session | Book for the signed-in patient |
| GET | `/api/appointments/mine` | Patient session | List the signed-in patient's appointments |
| POST | `/api/appointments/{id}/cancel` | Patient session | Cancel an upcoming appointment owned by the patient |
| GET | `/api/records/mine` | Patient session | List the signed-in patient's medical records |

Appointment availability currently uses demo hours (9:00 a.m.–4:30 p.m.) every day; configure clinic calendars, holidays, and time zones for a real hospital. Scheduling is stored in the database with an active-slot constraint to prevent double booking while allowing a cancelled slot to be booked again. The medical records table is ready for records entered by an authorized hospital workflow; this starter intentionally provides read-only access to patients and does not expose a public record-entry route.

## Before handling real patient data

This is an educational starter, not a certified hospital information system. Add hospital staff identity and role-based permissions for entering records; audit trails; account recovery and multi-factor authentication; login throttling; production HTTPS; encrypted backups; database migrations; monitoring; and the privacy, retention, consent, and breach-response controls required in your jurisdiction. Have the deployment and data flows reviewed by qualified security and privacy professionals. The sample health-library content is general education and must not be presented as a diagnosis.

## Project structure

```text
src/main/java/com/carepoint/portal/   Spring Boot application and REST API
src/main/resources/application.properties  Database and session settings
src/main/resources/schema.sql          MySQL tables and sample public content
src/main/resources/static/             Portal HTML, CSS, and JavaScript
pom.xml                                Maven dependencies and build
```
