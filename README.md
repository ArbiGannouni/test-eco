# Velnori storefront
[Guide en français](GUIDE-FR.md)

Use Node.js 22 or newer. Run `npm ci` followed by `npm start`. Visit http://localhost:3000. Run `node --test auth.test.mjs` to test account setup in an isolated directory.

## Vercel hosting

The project uses the Other preset, public/ as the static output directory, and api/[route].js for the Node API. Use Node.js 22 or 24. No build command is required. Deploy the project root from a private repository or use the official Vercel CLI after signing in. The source package omits login credentials, local orders and all environment files.

1. Connect a PostgreSQL database from Vercel Storage or your existing provider. Set DATABASE_URL or POSTGRES_URL to a pooled URL using verified TLS. Use separate databases for preview and production. The application creates three tables on first use.
2. Set ADMIN_EMAIL to your email address. Set NUVORA_SETUP_PASSWORD in Vercel's sensitive environment settings to a fresh random password of at least 20 characters. Never put it in the repository. Keep LIVE_CHECKOUT unset during testing.
3. Deploy. Open /#dashboard on the HTTPS deployment, enter your configured admin email and the setup password, and choose a new password. Remove NUVORA_SETUP_PASSWORD from the project settings and redeploy. The saved password hash stays in PostgreSQL. Sessions expire after one hour and can be revoked by signing out or changing the password.
4. Verify the catalog and dashboard on the deployment. Local passwords and orders are not automatically migrated. Without a configured database the hosted storefront shows samples and keeps admin access and real checkout disabled. After replacing samples and checking fulfillment, set LIVE_CHECKOUT=true in production only and redeploy to accept cash-on-delivery orders.

## Local admin access without PostgreSQL

1. Set ADMIN_EMAIL in your environment and start the server. A new installation creates Admin-password.txt in the project folder outside public/. Keep it private.
2. Visit /#dashboard and sign in with your configured admin email and the temporary password from that file.
3. Choose and confirm a unique store password of 12 to 256 characters. The server removes the temporary file when the new password is saved. Delete any downloaded copy.
4. Use Change password in the dashboard to update it later. Sessions last one hour and end on server restart. Use HTTPS and keep .admin.json private on persistent storage alongside store.json. Serve only public/ as static assets.

Checkout remains disabled until you set LIVE_CHECKOUT=true and restart. Then cash-on-delivery orders are stored on the server.

## Supplier products

Choose Dashboard → Products → Import CSV. Choose a UTF-8 CSV with column headings, map product name, category, TND price (up to three decimal places) and a public HTTPS image URL, then check optional original price and description. See example.csv for the format. Replace the illustrative image link with a real product photo. Each import adds rows, including duplicates. Remove samples in Products or replace public/catalog.json with [] before first server use. A supplier feed, stock synchronization and automatic fulfillment are not connected.

## Server mode

Use HTTPS. Orders are cash on delivery with no additional shipping or tax calculations. Confirm orders and arrange delivery with your supplier manually. Mark an order Delivered to include it in sales.

For local file storage, run one server process on a persistent writable disk. Store data, including shipping details, is written to store.json outside public/. Keep this file private and backed up. Only public/ is for static web serving. For production add per-IP limits at the edge for login and checkout, validate customer addresses and inventory, arrange customer privacy and retention policies, and configure applicable taxes, shipping and returns before accepting real orders.

Inter, Lucide and Papa Parse licenses are included in public/licenses.txt.

## Store design

Sign in at /#dashboard and open Design. Choose Banners, Brand & text, Colors & style, Layout or Categories. Use the preview to compare phone and desktop views. Add up to 12 banners, arrange their order, link them to products or the catalog, and use product artwork, side photos or full backgrounds. Blank banner image and subtitle fields fall back to the linked product when one is selected.

Draft settings are saved in this browser. Publish changes updates the storefront for visitors on their next page load. Discard returns to the published version. Restore original design loads the Velnori defaults as a draft. Publishing from another device overwrites the current design.

Upload public store artwork only. JPEG, PNG and WebP images up to 15 MB are optimized in the browser. Images are available at their own public URL immediately after upload, including before publication and after removal from the layout. Product editing supports the same upload control. Local installations should back up .media/ with store.json. PostgreSQL installations store uploads in the database. Existing local files and uploads are not automatically transferred to another host.
