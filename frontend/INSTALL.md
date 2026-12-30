Extract into production-devops-capstone/frontend. Keep the existing src/services/api.js and Vite proxy. Start Express, PostgreSQL and Vite as before. Open /shop.html in development. Run node check-basket.mjs from frontend.

To make this page the default after previewing it, first commit your existing frontend or copy src/App.jsx outside the project. Replace the contents of src/App.jsx with the line below and run npm run build.

export { default } from './Store.js'

The basket stores product IDs and quantities in this browser. Stock is checked against the loaded catalogue. Refresh for newer prices and inventory. Orders, payments and reservations are outside this step. The optional preview entry point shop.html is for development only.
