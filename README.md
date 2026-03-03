# MegaStore Global

A full-stack data management system for MegaStore Global, built with **Node.js + Express**,
**MySQL** (via Sequelize ORM), **MongoDB** (via Mongoose), and a vanilla JS frontend.
Supports bulk CSV data migration, full CRUD operations, business intelligence queries,
and audit logging.

---

## Table of Contents

- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Database Setup](#-database-setup)
- [Running the Project](#-running-the-project)
- [Data Migration](#-data-migration)
- [API Reference](#-api-reference)
  - [Products](#products)
  - [Suppliers](#suppliers)
  - [Orders](#orders)
  - [Analytics](#analytics)
  - [Migration](#migration)
- [Frontend](#-frontend)
- [Project Architecture](#-project-architecture)
- [Data Models](#-data-models)
  - [SQL Schema](#sql-schema)
  - [MongoDB Collections](#mongodb-collections)
- [Error Handling](#-error-handling)
- [Audit Logging](#-audit-logging)
- [Sample Data](#-sample-data)

---

## Tech Stack

| Layer       | Technologies                          |
|-------------|-------------------------------------|
| Runtime     | Node.js 18+                         |
| Framework   | Express.js 4                        |
| SQL DB      | MySQL 8 / PostgreSQL 14             |
| SQL ORM     | Sequelize 6                         |
| NoSQL DB    | MongoDB 6                           |
| NoSQL ODM   | Mongoose 7                          |
| CSV Parsing | csv-parser                          |
| File Upload | Multer                              |
| Frontend    | HTML5 + CSS3 + Vanilla JS           |
| Dev Tools   | Nodemon, dotenv                     |

---

## Project Structure

megastore-global/
│
├── src/
│ ├── config/
│ │ ├── db.sql.js # Sequelize connection (MySQL/PostgreSQL)
│ │ ├── db.mongo.js # Mongoose connection (MongoDB)
│ │ └── env.js # Environment variables loader & validator
│ │
│ ├── models/
│ │ ├── sql/
│ │ │ ├── Category.js
│ │ │ ├── Customer.js
│ │ │ ├── Supplier.js
│ │ │ ├── Product.js
│ │ │ ├── Order.js
│ │ │ ├── OrderItem.js
│ │ │ └── index.js # All associations / foreign keys
│ │ └── mongo/
│ │ ├── Order.model.js # Embedded orders with items
│ │ └── AuditLog.model.js # Audit trail with TTL index
│ │
│ ├── controllers/
│ │ ├── product.controller.js
│ │ ├── order.controller.js
│ │ ├── supplier.controller.js
│ │ └── analytics.controller.js
│ │
│ ├── routes/
│ │ ├── product.routes.js
│ │ ├── order.routes.js
│ │ ├── supplier.routes.js
│ │ ├── analytics.routes.js
│ │ └── migration.routes.js
│ │
│ ├── services/
│ │ ├── product.service.js # Business logic + stock control
│ │ ├── audit.service.js # MongoDB audit trail writer
│ │ └── migration.service.js # CSV bulk migration logic
│ │
│ ├── middlewares/
│ │ ├── errorHandler.js # Global error handler
│ │ └── validateRequest.js # Body, param, type & query validators
│ │
│ └── app.js # Express app instance
│
├── public/ # Vanilla JS frontend (served by Express)
│ ├── index.html
│ ├── css/
│ │ └── styles.css
│ └── js/
│ └── app.js
│
├── scripts/
│ └── migrate.js # Standalone CLI migration script
│
├── docs/
│ ├── megastore_sql_der.drawio # SQL Entity-Relationship Diagram
│ ├── megastore_mongodb_collections.drawio # MongoDB collections diagram
│ ├── megastore_data_sample.csv # Raw CSV sample data
│ ├── ddl_sql.sql # SQL CREATE TABLE statements
│ └── MegaStore_Postman.json # Postman collection export
│
├── uploads/ # Temporary CSV uploads (git-ignored)
│
├── .env # Environment variables (DO NOT commit)
├── .env.example # Environment variables template
├── .gitignore
├── package.json
├── server.js # Entry point — connects DBs and starts server
└── README.md

text

---

## Prerequisites

Make sure you have the following installed before running the project:

- [Node.js](https://nodejs.org/) v18 or higher
- [npm](https://www.npmjs.com/) v9 or higher
- [MySQL](https://www.mysql.com/) v8+ **or** [PostgreSQL](https://www.postgresql.org/) v14+
- [MongoDB](https://www.mongodb.com/) v6+ (local or Atlas)
- [Git](https://git-scm.com/)

Verify your versions:
```bash
node -v     
npm -v      
mysql -V     
mongod --version 

Installation

1. Clone the repository

bash
git clone https://github.com/your-username/megastore-global.git
cd megastore-global

2. Install dependencies

bash
npm install

3. Copy the environment variables template

bash
cp .env.example .env

4. Fill in your .env values (see Environment Variables)
Environment Variables

Copy .env.example to .env and fill in your values:

text
DB_SQL_HOST=localhost
DB_SQL_PORT=3306
DB_SQL_NAME=db_megastore_exam
DB_SQL_USER=root
DB_SQL_PASS=your_password_here
DB_SQL_DIALECT=mysql #This changes if you decide to use PostgreSQL, this makes the .env file understand it

DB_MONGO_URI=mongodb://localhost:27017/db_megastore_exam

PORT=3000
NODE_ENV=development

Variable	Required	Description
DB_SQL_HOST	SQL database host
DB_SQL_PORT	SQL database port (3307 MySQL / 5432 PostgreSQL)
DB_SQL_NAME	SQL database name
DB_SQL_USER	SQL database user
DB_SQL_PASS	SQL database password
DB_SQL_DIALECT	mysql or postgres
DB_MONGO_URI Full MongoDB connection string
PORT Server port (default: 3000)
NODE_ENV development or production

Never commit your .env file to Git. It is already listed in .gitignore.

Database Setup
MySQL

sql
-- Create the database before running the app
CREATE DATABASE db_megastore_exam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

Sequelize will automatically create all tables on first run via sequelize.sync({ alter: true }).
To inspect the generated DDL manually, see docs/ddl_sql.sql.
PostgreSQL

sql
CREATE DATABASE db_megastore_exam;

Then change DB_SQL_DIALECT=postgres and DB_SQL_PORT=5432 in your .env.
MongoDB

No setup needed. Mongoose will create the db_megastore_exam database and collections automatically on first insert.

If using MongoDB Atlas, replace DB_MONGO_URI with your Atlas connection string:

text
DB_MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/db_megastore_exam

Running the Project
Development (with auto-reload)

bash
npm run dev

Production

bash
npm start

Expected output

text
Connecting to SQL database...
SQL database connected & synced.
Connecting to MongoDB...
MongoDB connected.

========================================
Server running on port 3000
Environment: development
URL: http://localhost:3000
========================================

Available endpoints:
   GET    http://localhost:3000/api/products
   POST   http://localhost:3000/api/products
   ...
========================================

Open your browser at http://localhost:3000 to access the frontend dashboard.
Data Migration

The migration process reads the raw CSV file and populates all SQL tables and MongoDB collections in 4 ordered steps, with full idempotency (safe to run multiple times — no duplicate data).
Option A — CLI script (terminal)

bash
Place your CSV at docs/megastore_data_sample.csv first
npm run migrate

Option B — HTTP endpoint (Postman or frontend)

text
POST http://localhost:3000/api/migrate
Content-Type: multipart/form-data
Body: file = <your_csv_file.csv>

Migration steps
Step	What it migrates	Idempotency key
1	Customers, Categories, Suppliers	email / name
2	Products	sku
3	Orders + Order Items (SQL)	transaction_ref
4	Orders with embedded items (MongoDB)	transaction_ref
Expected CSV columns
Column	Alternates
Email Cliente	email_cliente
Nombre Cliente	nombre_cliente
Dirección	Direccion, address
Categoría Producto	Categoria_Producto, categoria_producto
Nombre Proveedor	nombre_proveedor
Contacto Proveedor	contacto_proveedor
SKU	sku
Nombre Producto	nombre_producto
Precio Unitario	precio_unitario
Cantidad	cantidad
Fecha	fecha
ID Transacción	ID_Transaccion, id_transaccion
API Reference

All endpoints return JSON in this format:

json
{
  "success": true,
  "data": { ... },
  "pagination": { ... }
}

Base URL: http://localhost:3000/api
Products
Method	Endpoint	Description
GET	/products	List all products (paginated)
GET	/products/:id	Get product by ID
POST	/products	Create a new product
PUT	/products/:id	Update a product
DELETE	/products/:id	Delete a product

Query Parameters — GET /products
Param	Type	Description
page	integer	Page number (default: 1)
limit	integer	Items per page (default: 10)
category	string	Filter by category name
search	string	Search by name or SKU

Request Body — POST /products

json
{
  "sku":            "SKU-001",
  "name":           "Wireless Headphones",
  "unit_price":     49.99,
  "stock_quantity": 100,
  "category_id":    1,
  "supplier_id":    2
}

Response — 201 Created

json
{
  "success": true,
  "message": "Product created successfully.",
  "data": {
    "product_id":     1,
    "sku":            "SKU-001",
    "name":           "Wireless Headphones",
    "unit_price":     "49.99",
    "stock_quantity": 100,
    "category_id":    1,
    "supplier_id":    2
  }
}

Suppliers
Method	Endpoint	Description
GET	/suppliers	List all suppliers (paginated)
GET	/suppliers/:id	Get supplier by ID (with products)
POST	/suppliers	Create a new supplier
PUT	/suppliers/:id	Update a supplier
DELETE	/suppliers/:id	Delete a supplier

Request Body — POST /suppliers

json
{
  "name":         "TechDistributors S.A.",
  "contact_info": "contact@techdist.com"
}

Orders
Method	Endpoint	Description
GET	/orders	List all orders (paginated)
GET	/orders/:id	Get order by ID with items
GET	/orders/customer/:customerId	Get all orders from a customer
Analytics
Method	Endpoint	Description
GET	/analytics/suppliers	Suppliers ranked by items sold & revenue
GET	/analytics/customer/:id	Full purchase history for a customer
GET	/analytics/top-products	Top products by revenue
GET	/analytics/audit-logs	Audit logs from MongoDB

Query Parameters — GET /analytics/top-products
Param	Type	Description
category	string	Filter by category name (optional)
limit	integer	Number of results (default: 10)

Query Parameters — GET /analytics/audit-logs
Param	Type	Description
entity	string	Filter by entity type: product, supplier, etc.
limit	integer	Number of results (default: 20)
Migration
Method	Endpoint	Description
POST	/migrate	Upload a CSV and migrate all data

Request

text
Content-Type: multipart/form-data
Body:
  file = <csv_file>   (max 10 MB, .csv only)

Response — 200 OK

json
{
  "success": true,
  "message": "Migration completed successfully.",
  "stats": {
    "customers":   { "created": 45, "skipped": 0 },
    "categories":  { "created": 8,  "skipped": 0 },
    "suppliers":   { "created": 12, "skipped": 0 },
    "products":    { "created": 60, "skipped": 0 },
    "orders":      { "created": 150,"skipped": 0 },
    "orderItems":  { "created": 150 },
    "mongoOrders": { "created": 150,"skipped": 0 },
    "errors":      []
  }
}

Health Check

text
GET http://localhost:3000/health

json
{
  "status": "ok",
  "timestamp": "2026-03-02T17:30:00.000Z",
  "environment": "development"
}

Frontend

The project includes a built-in dashboard served directly by Express from the /public folder.

Access: http://localhost:3000
Section	Features
Products	Paginated table, filter by category, Create/Edit/Delete via modal
Suppliers	Full CRUD with modal forms
Orders	Order list with status badge and calculated totals
Analytics	Top suppliers, top products by category, customer history search
Migration	CSV drag & drop upload with live result display

No build step required — pure HTML, CSS, and Vanilla JS.
Project Architecture

The project follows a layered architecture with clear separation of concerns:

text
Request → Route → Middleware (validation) → Controller → Service → Model → Database
                                                    ↓
                                             AuditService → MongoDB

Layer	Responsibility
Routes	Define HTTP methods and paths, apply middleware chains
Middleware	Validate request body, params, types, and query params
Controllers	Handle HTTP request/response cycle only
Services	Contain all business logic, call models and audit service
Models	Define schema, validations, hooks, and associations
Data Models
SQL Schema

text
categories
  category_id  PK  INT AUTO_INCREMENT
  name             VARCHAR(100) UNIQUE NOT NULL
  description      TEXT

suppliers
  supplier_id  PK  INT AUTO_INCREMENT
  name             VARCHAR(255) UNIQUE NOT NULL
  contact_info     VARCHAR(255)
  created_at       DATETIME

customers
  customer_id  PK  INT AUTO_INCREMENT
  email            VARCHAR(255) UNIQUE NOT NULL
  full_name        VARCHAR(255) NOT NULL
  address          TEXT
  created_at       DATETIME
  updated_at       DATETIME

products
  product_id   PK  INT AUTO_INCREMENT
  sku              VARCHAR(100) UNIQUE NOT NULL
  name             VARCHAR(255) NOT NULL
  unit_price       DECIMAL(10,2) NOT NULL
  stock_quantity   INT DEFAULT 0
  category_id  FK → categories.category_id
  supplier_id  FK → suppliers.supplier_id
  created_at       DATETIME

orders
  order_id     PK  INT AUTO_INCREMENT
  customer_id  FK → customers.customer_id
  transaction_ref  VARCHAR(100) UNIQUE
  order_date       DATE NOT NULL
  status           ENUM('pending','completed','cancelled')

order_items
  order_item_id PK INT AUTO_INCREMENT
  order_id      FK → orders.order_id
  product_id    FK → products.product_id
  quantity          INT NOT NULL
  unit_price_at_sale DECIMAL(10,2) NOT NULL
  subtotal          DECIMAL(10,2) NOT NULL

MongoDB Collections

orders — Full order document with embedded items:

json
{
  "_id":             "ObjectId",
  "transaction_ref": "TXN-0001",
  "order_date":      "2024-01-15T00:00:00.000Z",
  "status":          "completed",
  "customer": {
    "customer_id": 1,
    "full_name":   "John Doe",
    "email":       "john@example.com"
  },
  "items": [
    {
      "sku":          "SKU-001",
      "product_name": "Wireless Headphones",
      "category":     "Electronics",
      "quantity":     2,
      "unit_price":   49.99,
      "subtotal":     99.98
    }
  ],
  "total_amount": 99.98
}

audit_logs — Operation trail (TTL: 90 days):

json
{
  "_id":          "ObjectId",
  "entity_type":  "product",
  "action":       "DELETE",
  "entity_id":    42,
  "snapshot":     { "product_id": 42, "sku": "SKU-042", "name": "..." },
  "performed_by": "system",
  "ip_address":   "127.0.0.1",
  "reason":       null,
  "timestamp":    "2024-01-15T17:30:00.000Z"
}

Error Handling

All errors are handled globally by src/middlewares/errorHandler.js.
HTTP Status	Meaning
400	Validation error (missing/invalid fields)
404	Resource not found
409	Conflict (duplicate SKU, email, etc.)
500	Internal server error

Error response format:

json
{
  "success": false,
  "message": "A product with SKU 'SKU-001' already exists.",
  "stack": "..." // only in development mode
}

Audit Logging

Every CREATE, UPDATE, and DELETE operation on products and suppliers is automatically logged
to the MongoDB audit_logs collection via src/services/audit.service.js.

    Logs include the full snapshot of the document before the operation

    Logs are automatically deleted after 90 days via a MongoDB TTL index

    Failed audit writes never crash the main request — they are caught silently

To query audit logs:

text
GET /api/analytics/audit-logs?entity=product&limit=20

Sample Data

The raw CSV file used for testing the migration is located at:

text
docs/megastore_data_sample.csv

To run the migration with this file via CLI:

bash
npm run migrate

To run it via HTTP:

text
POST http://localhost:3000/api/migrate
Content-Type: multipart/form-data
Body: file = docs/megastore_data_sample.csv

Testing with Postman

Import the collection from docs/MegaStore_Postman.json into Postman.

The collection includes pre-configured requests for all endpoints with example bodies and query params.
Available Scripts:


Command	Description
npm run dev	Start server in development mode with auto-reload
npm start	Start server in production mode
npm run migrate	Run CSV migration from CLI (standalone script)
Author:

Juan Eduardo Zorrilla Chavez
Github: HeroLeni
Full-Stack Development — Medellín, Colombia
