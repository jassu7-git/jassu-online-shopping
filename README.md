# Jassu Online Shopping

A complete, full-stack commercial-style e-commerce web application built with **React.js (Vite)**, **Django & Django REST Framework**, and **MySQL 8.0** (with SQLite option for instant zero-config local preview).

---

## Project Architecture

```text
jassu-online-shopping/
├── backend/
│   ├── jassu_project/        # Django settings, URLs, WSGI/ASGI, PyMySQL shim
│   ├── accounts/             # Users, UserProfiles, Addresses, JWT Auth, Password Reset, Admin Customers
│   ├── products/             # Categories (12), Brands, Products (36), Images, Reviews, RecentlyViewed, Newsletter, Contact
│   ├── cart/                 # Cart & CartItems with live stock validation & delivery calculation
│   ├── wishlist/             # Wishlist & atomic Move-to-Cart
│   ├── orders/               # Coupons, Orders, OrderItems, ReturnRequests, Tracking Timeline, Admin Analytics
│   ├── payments/             # Sandbox COD, UPI & Card Payment records (never stores card number or CVV)
│   ├── mysql_setup.sql       # MySQL 8.0 database initialization script
│   ├── .env                  # Active local environment config (SQLite ready out-of-the-box)
│   ├── .env.example          # Template for MySQL 8.0 production/local config
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── assets/           # Studio-generated 16:9 hero banners
    │   ├── components/       # Navbar (with autocomplete), Footer, ProductCard, ToastContainer, ProtectedRoute
    │   ├── context/          # AuthContext (JWT + refresh), StoreContext (cart, wishlist, categories, toasts)
    │   ├── pages/            # Home, Products, ProductDetail, Cart, Wishlist, Checkout, Orders, OrderDetail, Auth, Profile, AdminDashboard, InfoPages
    │   ├── services/         # Axios API client with JWT refresh interceptors
    │   ├── styles/           # Responsive commercial design system (global.css)
    │   └── utils/            # INR currency formatter, date & status badge helpers
    └── package.json
```

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `rahul@jassushop.com` | `Customer@123` |
| **Admin** | `admin@jassushop.com` | `Admin@12345` |

## Active Discount Coupons

- `JASSU10` — 10% off up to ₹1,500 on orders ≥ ₹999
- `WELCOME200` — Flat ₹200 off on orders ≥ ₹1,499
- `FESTIVE20` — 20% off up to ₹3,000 on orders ≥ ₹4,999
- `FREESHIP` — Flat ₹49 delivery waiver on orders ≥ ₹199

---

## Quick Start (Windows PowerShell)

### 1. Run Backend (Terminal 1)
```powershell
cd C:\Users\Jassu_7\.gemini\antigravity\scratch\jassu-online-shopping\backend
.\venv\Scripts\python.exe manage.py runserver 8000
```
API Health Check: http://127.0.0.1:8000/api/health/

### 2. Run Frontend (Terminal 2)
```powershell
cd C:\Users\Jassu_7\.gemini\antigravity\scratch\jassu-online-shopping\frontend
npm run dev
```
Storefront URL: http://localhost:5173

---

## Switching to MySQL Server 8.0

Your machine already has **MySQL Server 8.0** installed (`C:\Program Files\MySQL\MySQL Server 8.0`). To switch from the default local SQLite database to MySQL:

1. Start the **MySQL80** Windows service (from Services or MySQL Workbench).
2. Create the database:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e 'source C:\Users\Jassu_7\OneDrive\Desktop\jassu-online-shopping\backend\mysql_setup.sql'
   ```
3. Update `backend/.env`:
   ```env
   DB_ENGINE=mysql
   DB_NAME=jassu_online_shopping
   DB_USER=root
   DB_PASSWORD=YOUR_MYSQL_ROOT_PASSWORD
   DB_HOST=127.0.0.1
   DB_PORT=3306
   ```
4. Apply migrations and seed data into MySQL:
   ```powershell
   cd backend
   .\venv\Scripts\python.exe manage.py migrate
   .\venv\Scripts\python.exe manage.py seed_data
   ```

---

## Key Security Highlights

- **JWT Authentication + Token Refresh + Blacklist on Logout** via `djangorestframework-simplejwt`
- **Role-Based Access Control (`IsAdminUser`)** protecting every admin endpoint
- **Zero Sensitive Card Persistence**: Card numbers and CVV are validated transiently in memory and immediately discarded; only `card_brand`, `card_last4`, and masked UPI handles are saved in `payments`
- **Atomic Checkout & Stock Validation**: `transaction.atomic()` + `select_for_update()` prevent overselling, and cancelling an order automatically restores stock
