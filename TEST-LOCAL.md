# L’Expert Eco’Lav local test

Use Node.js 22.13 or later. From this folder, run `node local-test.mjs`. The launcher waits for a new local server, creates a temporary SQLite database and signs up a fictional customer. It does not inherit cloud database or AI provider credentials. It listens only on [127.0.0.1 port 4180](http://127.0.0.1:4180/). This launcher is for local tests only.

Every launch starts fresh. Use fictional information. Test data from the previous run may remain in the operating system's temporary directory. Stop the server with Ctrl+C before starting another run.

## Try a reward

1. Open the [customer area](http://127.0.0.1:4180/?client=1&loyalty=1). If prompted, enter phone `00000001` and password `Demo2026`. Choose **Fidélité**.
2. The account starts with 112 points at the Argent level. Three sample payments of 70, 70 and 20 DT credited 49, 49 and 14 points.
3. Choose **Utiliser** under **Lavage extérieur offert** and confirm. The wallet should show 12 points, Bronze and an available voucher with an ECO code. Reload the page to verify it persists.
4. Open [administration](http://127.0.0.1:4180/?admin=1) in a separate private browser window. The local administrator password is `EcoLav-Demo-Admin-26`. In **Contacts**, open Camille Test, then **Fidélité**. Match the code and choose **Valider le bon** to simulate handing over the reward. Each voucher can be validated once.
5. Return to the customer wallet. Refresh or wait up to 15 seconds with the page visible. The voucher should move to the history as used.

## Try a booking

- Choose **Prestations** and select **Lavage moteur**. The 30 TND price should show 21 projected points. Choose an available time and complete the reservation.
- Check **Mes réservations**. The balance should stay unchanged until the station records payment. Simulate payment for the reservation from the local administrator's planning view. A payment of 30 TND should add 21 points exactly once.
- Try the French and Italian language selector. The wallet, estimates and reward names follow the selection.

## Rules used for this preview

The standalone Lavage Pro demo adds its own fixed points at booking. Eco’Lav keeps the station catalogue and calendar. A confirmed payment for a customer with a verified account credits 0.7 points per dinar on the final discounted amount, rounded to a whole point per booking. Guest payments, payments for unverified contacts, unpaid cancellations and prior payments made before the feature was installed earn no new points.

The spendable balance sets the level. Bronze starts at 0, Argent at 100 and Or at 250. Issuing a voucher deducts its cost. Staff apply any benefit in person. The exterior wash and Premium labels are voucher names and do not create new services. Tier benefits do not automatically alter prices or priority. Referral and birthday bonuses are not automated.

## Automated checks

Run `node local-test.mjs --verify` to test with a second, disposable SQLite database at 127.0.0.1 port 18771. This includes account separation, payments, rounding, duplicate requests, cancellation, reward issue and staff validation. The test leaves the preview on port 4180 untouched. The PostgreSQL snapshot test in `test-cloud.mjs` uses an in-memory mock.
