# Unified Bus Tracking Frontend

This app combines passenger and driver frontends into one React application.

## Main routes

- `/` landing page (Passenger or Driver selection)
- `/passenger/*` passenger module
- `/driver/*` driver module

Compatibility redirects are included for common existing paths such as `/home`, `/tracking`, `/routes`, `/profile`.

## Environment variables

Create `.env` based on `.env.example`.

- `REACT_APP_API_BASE_URL=http://localhost:4000`
- `REACT_APP_DRIVER_API_BASE_URL=http://localhost:4000/api/driver`

## Run

```bash
npm install
npm start
```

Build:

```bash
npm run build
```
