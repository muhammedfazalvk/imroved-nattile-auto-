# Nattile Auto — നാട്ടിലെ ഓട്ടോ

A responsive bilingual (English + Malayalam) frontend prototype for an online auto-rickshaw booking service aimed at rural Kerala.

## Run locally
1. Extract the ZIP file.
2. Open `index.html` in a browser.

No build tools or package installation are required.

## Deploy on OpenShift
This is a static frontend. You can deploy the folder using an Nginx or Apache HTTP server image, or import the files into a static-site hosting workflow. The web root should contain `index.html`, `style.css`, and `script.js`.

## Included
- Tracking demo (simulated, no GPS) and a WhatsApp request for live location
- All 14 Kerala districts
- Driver contacts you add yourself (call / WhatsApp)
- Booking history (frontend demo, this device only)
- Safety tips and emergency numbers
- Green and cream theme
- English / Malayalam toggle (choice is remembered)
- Ride request form with swap, scheduled date/time and basic checks
- Send the request on WhatsApp (you pick the contact) or copy it
- Last pickup and drop are remembered on this device
- Mobile navigation, keyboard focus styles, reduced-motion support

## Important limitations
This is a frontend-only demonstration. It does not connect to real auto drivers, save bookings, calculate live fares, track vehicles, process payments, or provide authentication. The form only prepares a message; the user sends it to a driver. A production service would need a backend, database, driver onboarding and verification, maps/geocoding, notifications, privacy/security controls, and operational support.

Replace `hello@nattileauto.example` in `index.html` with a real contact address before publishing.
