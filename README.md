# E-book Payment App

Standalone Express backend for selling e-books using M-Pesa STK Push.

## Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Configure `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, and `MPESA_PASSKEY` if you want real M-Pesa sandbox payments.
3. Place your e-book files in `backend/ebooks/`.
4. Install dependencies:

```bash
cd c:\Users\admin\OneDrive\Desktop\ebook-payment-app\backend
npm install
```

5. Start the app:

```bash
npm run dev
```

## Endpoints

- `POST /api/ebooks/purchase`
  - Starts M-Pesa STK Push for a book purchase.
- `POST /api/ebooks/callback`
  - Receives Safaricom callback and marks order complete.
- `GET /api/ebooks/status/:orderId`
  - Returns payment status and download URL if completed.
- `GET /api/ebooks/download/:token`
  - Downloads the PDF after successful payment.
- `GET /api/ebooks/download-file`
  - Directly downloads the current ebook PDF (fallback route for testing).

## Local payment and order storage

Orders are now stored locally in `backend/data/orders.json`, so the backend works without MongoDB. If M-Pesa sandbox credentials are not configured, the purchase route will complete the order locally and provide a download link immediately.

The `GET /api/ebooks/download-file` route remains available as a direct fallback download for testing.

When using the frontend, submit the purchase form and the response will show either the M-Pesa flow result or the local fallback download link.

## Request example for `/api/ebooks/purchase`

```json
{
  "ebookId": "book-123",
  "ebookTitle": "My Book Title",
  "ebookFileName": "my-book.pdf",
  "buyerName": "Jane Doe",
  "buyerEmail": "jane@example.com",
  "buyerPhone": "254712345678",
  "amount": 300,
  "paybill": "123456",
  "accountReference": "ACC-98765"
}
```

## Notes

- `paybill` is the M-Pesa PayBill number.
- `accountReference` is the account no / order ref used in the payment.
- Download links expire after 24 hours.

## Frontend Demo

A simple client page is available at `frontend/index.html`.

To use it:

1. Start the backend server:

```bash
cd c:\Users\admin\OneDrive\Desktop\ebook-payment-app\backend
npm run dev
```

## Heroku deployment

A stable public URL can be created by deploying to Heroku. The repo already includes a GitHub Actions workflow and a `Procfile`.

1. Create a Heroku app:

```bash
heroku create <your-app-name>
```

2. Set repository secrets in GitHub:

- `HEROKU_API_KEY`
- `HEROKU_APP_NAME`
- `HEROKU_EMAIL`

3. Push to `main`:

```bash
git add .
git commit -m "Add Heroku deployment support"
git push origin main
```

The app will deploy to:

```text
https://<your-app-name>.herokuapp.com
```

## Docker (optional)

You can build and run the app in a container. The Docker image runs the backend which serves the frontend at `/`.

Build the image from the project root:

```bash
docker build -t ebook-payment-app .
```

Run the container (recommended to mount the `backend/data` folder so orders persist on the host):

Linux / macOS:

```bash
docker run -p 5000:5000 --env-file backend/.env -v $(pwd)/backend/data:/app/backend/data ebook-payment-app
```

Windows PowerShell:

```powershell
docker run -p 5000:5000 --env-file backend/.env -v ${PWD}/backend/data:/app/backend/data ebook-payment-app
```

Notes:
- If you want to use a remote MongoDB instead of the local JSON store, set `MONGO_URI` in `backend/.env` and ensure the container can reach that host.
- The `--env-file backend/.env` is optional; set required `MPESA_*` values there if you plan to use the M-Pesa sandbox.


2. Open `frontend/index.html` in your browser.
3. Fill in the purchase form and submit.
4. After the M-Pesa payment completes, enter the returned Order ID in the status form to get the download link.
