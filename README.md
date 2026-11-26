# Warden Student Registry (Expo Go)

A blue-and-black student accommodation register for a school warden.

## Features

- Register a student's full name, dorm/room allocation, and house.
- Houses are fixed to **Makkah**, **Medina**, **Riyadh**, and **Midday**.
- Search by student name as you type.
- Tap a result to view the student's dorm and house.
- Edit or delete a student record.
- Keeps records on the device using AsyncStorage, including after the app is closed.
- Shows total students, distinct dorms in use, and number of houses.

## Run with Expo Go

You need Node.js (Expo SDK 58 requires Node.js 22.13 or newer) and Expo Go installed on your Android phone.

1. Unzip this folder.
2. Open a terminal in the `warden-student-registry` folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start Expo:

   ```bash
   npx expo start
   ```

5. A QR code will appear in the terminal. Open **Expo Go** on Android, choose **Scan QR code**, and scan it.

### Using GitHub Codespaces or another remote workspace

Use the tunnel option so your phone can reach the development server:

```bash
npx expo start --tunnel
```

If Expo asks to install its tunnel helper, approve the installation. Then scan the new QR code with Expo Go.

## Important notes

- Student records are stored locally on the phone that is running the app. They do not automatically sync to another phone or to a central school database.
- AsyncStorage is not encrypted. Use this starter for testing or low-risk records; for real student records, add authenticated staff access, encrypted/server-side storage, backups, and a privacy policy before school-wide use.
- If Expo Go reports an SDK compatibility error, update Expo Go and run `npx expo install --fix` in the project folder.

## Project files

- `App.js` — app interface and student registry logic.
- `app.json` — Expo app configuration.
- `package.json` — dependencies and start scripts.
