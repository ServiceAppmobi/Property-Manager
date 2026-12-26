# Property Manager amenity UI extension

The production portal loads `portal-amplify/assets/amenity-ui-extension.js` from the existing S3-hosted portal shell.

This is a **front-end-only preview**. It adds the following facility screens to the existing sidebar:

- Community Hall
- Courts & Fields
- Spa & Sauna
- Grill & Garden
- Coworking
- Work Room
- Guest Parking
- EV Charger

Each screen contains sample statistics, a monthly/weekly calendar, sample reservations, and a local-only add-reservation dialog. No API, backend, database, or real booking/payment operation is called. Sample changes exist only in the current page session.

The existing Pool and Gym screens, application bundle, backend, authentication, and other portal functionality are not replaced by this extension.
