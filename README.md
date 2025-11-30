# E-Commerce Backend API

Node.js/Express backend API for coffee business e-commerce platform with SQLite database.

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Initialize Database
```bash
npm run init-db
```

This will create the database and all tables, plus a default admin user:
- **Email:** admin@coffee.com
- **Password:** admin123

### 3. Start Server

**Development mode (with nodemon):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

Server will run on `http://localhost:3001`

## API Documentation

### Base URL
```
http://localhost:3001/api
```

### Authentication

#### Login
```
POST /api/auth/login
Body: { "email": "admin@coffee.com", "password": "admin123" }
```

#### Register New Admin (requires authentication)
```
POST /api/auth/register
Headers: { "Authorization": "Bearer <token>" }
Body: { "username": "newadmin", "email": "new@example.com", "password": "password123" }
```

### Coffee Beans
- `GET /api/coffee-beans` - Get all coffee beans
- `GET /api/coffee-beans/:id` - Get single coffee bean
- `POST /api/coffee-beans` - Create (Admin)
- `PUT /api/coffee-beans/:id` - Update (Admin)
- `DELETE /api/coffee-beans/:id` - Delete (Admin)

### Accessories
- `GET /api/accessories` - Get all accessories
- `GET /api/accessories/:id` - Get single accessory with options
- `POST /api/accessories` - Create (Admin)
- `PUT /api/accessories/:id` - Update (Admin)
- `DELETE /api/accessories/:id` - Delete (Admin)

### Barista Tools
- `GET /api/barista-tools` - Get all barista tools
- `GET /api/barista-tools/:id` - Get single tool with colors
- `POST /api/barista-tools` - Create (Admin)
- `PUT /api/barista-tools/:id` - Update (Admin)
- `DELETE /api/barista-tools/:id` - Delete (Admin)

### Coffee Machines (Display Only)
- `GET /api/coffee-machines` - Get all machines
- `GET /api/coffee-machines/:id` - Get single machine
- `POST /api/coffee-machines` - Create (Admin)
- `PUT /api/coffee-machines/:id` - Update (Admin)
- `DELETE /api/coffee-machines/:id` - Delete (Admin)

### Coffee Grinders (Display Only)
- `GET /api/coffee-grinders` - Get all grinders
- `GET /api/coffee-grinders/:id` - Get single grinder
- `POST /api/coffee-grinders` - Create (Admin)
- `PUT /api/coffee-grinders/:id` - Update (Admin)
- `DELETE /api/coffee-grinders/:id` - Delete (Admin)

### Orders
- `POST /api/orders` - Create order (Public)
- `GET /api/orders` - Get all orders (Admin)
- `GET /api/orders/stats` - Get statistics (Admin)
- `GET /api/orders/:id` - Get single order (Admin)
- `PATCH /api/orders/:id/status` - Update order status (Admin)

## Environment Variables

Create a `.env` file with:
```
PORT=3001
JWT_SECRET=your-secret-key-here
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## Database Schema

See DESIGN_DOCUMENT.md for complete database schema and API documentation.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** SQLite3
- **Authentication:** JWT
- **Password Hashing:** bcryptjs
