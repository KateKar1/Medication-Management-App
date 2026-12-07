# Medication Management Assistant

A medication management application developed for the HY469 Human-Computer Interaction course.

The application includes four different interfaces, designed around the needs of four user personas.

## Platforms

- Persona 1 – Desktop
- Persona 2 – Mobile
- Persona 3 – Voice Assistant
- Persona 4 – Smartwatch

## Features

- Medication management and reminders
- Medication schedules and reports
- Medication intake tracking
- Doctor and pharmacy information
- Voice assistant and chatbot
- Barcode scanning
- Emergency assistance

## Technologies

- Angular
- TypeScript
- Node.js
- Express.js
- MongoDB
- Socket.IO
- OpenAI API
- MediaPipe
- Docker

## Installation

Make sure Docker is installed and running.

Navigate to the integration folder:

```bash
cd integration
```

Create the environment file:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Start the application:

```bash
docker compose up --build
```

Open [http://localhost:4200](http://localhost:4200) and select one of the four interfaces.

MongoDB runs locally through Docker. The chatbot can also run in demo mode without an OpenAI API key.

## Contributors

- Maria Sentona
- Katerina Karintzi

## About

This project was developed for educational purposes and is not intended for clinical use or real patient data.
