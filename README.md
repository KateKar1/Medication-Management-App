# Medication Management Assistant — HY469

An academic full-stack prototype exploring medication management and assistive interfaces for different user personas. The project combines an Angular frontend, a Node.js/Express API and MongoDB with a voice-oriented medication assistant. It is intended for demonstration and human–computer interaction coursework, not for clinical use.

## Features

- Mobile-style medication entry and daily dose views.
- Everyday or custom-day medication schedules, dose confirmation and postponement.
- Medication reports and persona-specific caregiver, doctor and pharmacy interfaces (prototype workflows).
- A voice-oriented assistant for a child persona, with a built-in rule-based demo mode and optional OpenAI integration.
- Camera/barcode and MediaPipe-based safety-monitoring experiments.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | Angular 16, TypeScript, RxJS, SCSS |
| Backend | Node.js, Express, TypeScript, Mongoose |
| Database | MongoDB |
| Additional components | Socket.IO infrastructure, MediaPipe, ZXing, Web Speech APIs, OpenAI SDK |
| Local development | Docker Compose |

## Run locally

Prerequisites: Docker Desktop (or Docker Engine with Docker Compose v2) and internet access for the first image build. No external database, global Angular installation or OpenAI key is required for the default demo.

From the repository root:

```bash
cd integration
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed. Open `.env` and set your own local `DB_ROOT_PASSWORD` before starting. The example password is a placeholder for local testing, not a production secret.

```bash
docker compose up --build
```

Open <http://localhost:4200> in your browser when both application services have started. The API is at `http://localhost:8080/api/v1`. The frontend and API are bound to your local machine; MongoDB is reachable only over Docker's internal network.

### Explore the prototype

| Route | Interface |
| --- | --- |
| `/` | Device selection landing page |
| `/mobile` | Mobile welcome screen |
| `/homepage` | Medication overview |
| `/add-medication` | Medication entry workflow |
| `/reports` | Reports |
| `/persona1` | Desktop medication and care interface |
| `/persona3` | Voice-oriented assistant |
| `/persona4` | Smartwatch interface |

Login and registration screens are UI prototypes, not real authentication. The database initially contains no user records or medication schedules from the original project. Add a test medication through the UI to create local records. Some persona screens also use sample data stored in the frontend. The camera and voice experiments may require browser permissions, supported hardware and external browser/model services.

### Database and API

Docker creates a separate MongoDB instance and a named volume (`database-data`) for each local Compose installation. The backend connects to the `database` service using the local `.env` values. Database credentials and volume contents are not part of the repository.

Medication records and scheduled doses are stored in MongoDB. Creating a medication generates scheduled doses for the following 60 days. Example API requests for a local development instance:

```bash
curl http://localhost:8080/api/v1/doses?date=2026-01-01
```

An empty array is expected for a date without scheduled records.

The local MongoDB root credentials are initialized on first startup; changing the password in `.env` later does not change credentials already stored in the volume. To reset a disposable demo database, stop the stack and delete its volume with `docker compose down -v`. **This permanently deletes the local database contents.**

### Optional OpenAI integration

The default `SOFIA_DEMO_MODE=true` uses rule-based replies and does not instantiate the OpenAI client. For optional live experiments, set `SOFIA_DEMO_MODE=false` and `OPENAI_API_KEY` to your own key in `integration/.env`, then recreate the backend:

```bash
docker compose up -d --force-recreate backend
```

Never commit a real key. Live requests may incur API charges and send chat messages to an external service. Use fictional test data only.

### Useful commands

Run from `integration/`:

```bash
docker compose config --quiet     # Validate Compose configuration
docker compose ps                 # Check services
docker compose logs -f backend    # Read backend logs
docker compose down               # Stop, preserving the database
```

## Project structure

```text
backend/       Express API, models, services and backend Dockerfile
frontend/      Angular pages, components, services and frontend Dockerfile
integration/   Local Docker Compose configuration and environment example
```

## Scope and limitations

This is a course prototype, not a deployed healthcare service. Authentication, authorization, per-user data isolation, production security, clinical validation and reliable emergency notifications are not implemented or verified. Do not enter real patient information or rely on it for medication decisions or emergencies. Do not expose the development stack to the internet. Angular 16 and its original Node 18 frontend runtime are legacy dependencies; a production deployment would require upgrades and a security review.

The GitHub preparation separates local configuration from source code, standardizes the API port, makes chatbot demo mode independent of an API key, and replaces example phone numbers with non-dialable placeholders. Docker images and full end-to-end operation have not been verified in this preparation environment. Backend and frontend dependency lockfiles were not included in the original archive; installation uses the existing package manifests.

## Credits and publication

HY469 academic project, based on the course full-stack template. If this was a team project, retain the original contributors and credit their work. Confirm permission to publish the coursework, example data and visual assets before making the repository public. No new project-wide license is asserted by this preparation; any existing upstream rights still apply.
