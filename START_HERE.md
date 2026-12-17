# Integrated Healthcare & Patient Services Portal

A web-based hospital management system that provides patients with a centralized platform to access hospital services, manage their accounts, and book doctor appointments.

---

# 1. For My Existing Setup

Use these instructions whenever you want to run the project again on your computer.

### Prerequisites
- Docker Desktop installed.
- Docker Engine running.

### Steps to Start

........................................

1. Open VS Code → Open your Hospital Portal project folder.
2. Start Docker Desktop and wait for Engine Running.
3. Open VS Code Terminal (`Ctrl + Shift + ~`).
4. **Start application:** `docker compose up` 
5. **Rebuild after code changes:** `docker compose up --build`
6. Open `http://localhost:8080` in your browser.
7. **Stop:** `Ctrl + C` 
8. **Remove containers:** `docker compose down`

........................................

1. Open **Docker Desktop** and wait until the status shows `Engine Running`.
2. Open your project folder:

   `Integrated Healthcare & Patient Services Portal_`

3. Double-click the `start.bat` file.
4. Wait for the application and database containers to start.
5. Open your browser and visit:

   **http://localhost:8080**

6. Log in using your existing patient account or create a new account.

### To Stop the Application

- Go to the terminal window running `start.bat`.
- Press `Ctrl + C`.
- Your database data will be preserved between stops.

### To Start Again

Simply open Docker Desktop and run `start.bat` again.

---

# 2. For New Users (Fresh Setup)

Follow these instructions if you are downloading or cloning this project for the first time.

## Prerequisites

Install the following software:

| Software | Purpose |
|---|---|
| Git | Clone the project repository |
| Docker Desktop | Run the application and database |
| Web Browser | Access the portal |

**Note:** With the Docker setup, you do not need to install Java, Maven, or MySQL separately.

## Step 1: Clone the Repository

Open PowerShell or Command Prompt and execute:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the actual GitHub repository URL.

## Step 2: Open the Project

Navigate to the downloaded project folder:

```bash
cd "Integrated Healthcare & Patient Services Portal_"
```

## Step 3: Start Docker Desktop

1. Open Docker Desktop.
2. Wait until Docker Engine shows `Engine Running`.

## Step 4: Start the Application

Run:

```bash
.\start.bat
```

On the first run:
- Docker downloads the required images.
- The application and database containers are initialized.
- The Spring Boot application is started.

This process may take a few minutes.

## Step 5: Access the Portal

Once the application starts successfully, open:

**http://localhost:8080**

Create a patient account, log in, and explore the available hospital services.

## Step 6: Stop the Application

Press `Ctrl + C` in the terminal running the application.

To run it again, execute `.\start.bat`.

---

# 3. Alternative: Run Without Docker

If you prefer running the application directly on your computer, install:

- Java JDK
- Apache Maven
- MySQL Server 8.0 or later

### Initialize the Database

```powershell
cmd /c "mysql -u root -p < src\main\resources\schema.sql"
```

Enter your MySQL password when prompted.

### Configure Database Connection

```powershell
$env:DB_URL = 'jdbc:mysql://localhost:3306/carepoint?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'

$env:DB_USERNAME = 'root'

$env:DB_PASSWORD = 'your-mysql-password'
```

Replace the password with your actual MySQL password.

### Run the Application

```powershell
mvn spring-boot:run
```

Open **http://localhost:8080** in your browser.

Press `Ctrl + C` to stop the application.

---

# Important Notes

- The Docker setup manages the application and database containers.
- Database data is preserved between normal application stops.
- Never commit database passwords or other sensitive credentials to GitHub.
- The local setup uses the database configuration defined in `schema.sql`.
- Environment variables configured in PowerShell apply only to the current session.

---

**Project:** Integrated Healthcare & Patient Services Portal  
**Application URL:** http://localhost:8080