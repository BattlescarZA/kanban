# 📋 Multi-Tenant Kanban Platform

A world-class, enterprise-grade Kanban platform built with Node.js, React, and MongoDB. Designed for multi-tenant architecture with complete data isolation between companies.

## 🌟 Features

### Core Features
- ✅ **Multi-Tenant Architecture** - Complete data isolation per company
- ✅ **Project Management** - Kanban boards with drag-and-drop functionality
- ✅ **Staff Management** - User roles, permissions, and team management
- ✅ **Authentication & Authorization** - JWT-based secure authentication
- ✅ **Real-time Updates** - Instant board and card updates
- ✅ **Role-Based Access Control** - Admin, Manager, and Member roles

### Kanban Features
- 📋 Multiple boards per company
- 📝 Lists and cards with drag-and-drop
- 👥 Assign team members to cards
- 🏷️ Labels and priorities
- 📅 Due dates and time tracking
- ✅ Checklists
- 💬 Comments and activity logs
- 📎 File attachments support

### Staff Management
- 👤 User profiles with departments and positions
- 🔐 Role-based permissions (Admin, Manager, Member)
- 📊 Staff statistics and analytics
- 🔍 Search and filter capabilities
- ✏️ User activation/deactivation

## 🏗️ Architecture

### Multi-Tenant Design
The platform uses a **database-per-tenant** approach:
- Each company gets its own MongoDB database
- Company name is passed via `x-company-name` header
- Middleware automatically routes to the correct database
- Zero data cross-contamination between tenants

### Technology Stack

**Backend:**
- Node.js & Express.js
- MongoDB with Mongoose
- JWT Authentication
- Bcrypt for password hashing
- Helmet for security
- Rate limiting

**Frontend:**
- React 18
- React Router v6
- Zustand for state management
- React Beautiful DnD for drag-and-drop
- Axios for API calls
- React Toastify for notifications
- Vite for build tooling

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your MongoDB credentials:
```env
MONGODB_BASE_URL=mongodb://rid:Blankman187*3@10.8.0.12:27017
MONGODB_AUTH_SOURCE=admin
PORT=5000
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

4. Start the backend server:
```bash
npm start
# or for development with auto-reload
npm run dev
```

The API will be available at `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_COMPANY_NAME=testc3
```

4. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 🔐 Multi-Tenant Configuration

### How It Works

1. **Company Header**: All API requests must include the `x-company-name` header
2. **Database Routing**: The middleware automatically connects to the company-specific database
3. **Data Isolation**: Each company's data is stored in a separate MongoDB database

### Example API Request

```javascript
// Using Axios
axios.get('/api/boards', {
  headers: {
    'x-company-name': 'testc3',
    'Authorization': 'Bearer YOUR_JWT_TOKEN'
  }
});
```

### Database Naming Convention

For company name `testc3`, the system connects to database: `testc3` (not `admin_testc3` or `admin`)

This ensures complete isolation between different companies using the platform.

## 📚 API Documentation

**Complete API documentation available in:** [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md)

The platform provides a comprehensive REST API that allows external applications to integrate with the Kanban system. All endpoints support full CRUD operations for tickets, boards, lists, and users.

### Quick API Reference

#### Authentication
```
POST   /api/auth/register           - Register new user
POST   /api/auth/login              - Login user
GET    /api/auth/me                 - Get current user
PUT    /api/auth/profile            - Update profile
PUT    /api/auth/change-password    - Change password
```

#### Boards
```
GET    /api/boards                  - Get all boards
POST   /api/boards                  - Create board
GET    /api/boards/:id              - Get board by ID
PUT    /api/boards/:id              - Update board
DELETE /api/boards/:id              - Delete board
PATCH  /api/boards/:id/archive      - Archive/unarchive board
POST   /api/boards/:id/members      - Add member to board
DELETE /api/boards/:id/members/:userId - Remove member
```

#### Lists
```
GET    /api/lists/board/:boardId    - Get lists by board
POST   /api/lists/board/:boardId    - Create list
PUT    /api/lists/:id               - Update list
DELETE /api/lists/:id               - Delete list
PATCH  /api/lists/board/:boardId/reorder - Reorder lists
```

#### Cards/Tickets (Full Management)
```
GET    /api/cards/board/:boardId           - Get all cards in board
GET    /api/cards/board/:boardId/archived  - Get archived (closed) cards
GET    /api/cards/list/:listId             - Get cards by list
POST   /api/cards/list/:listId             - Create card/ticket
GET    /api/cards/:id                      - Get card by ID
PUT    /api/cards/:id                      - Update card
PATCH  /api/cards/:id/move                 - Move card to different list
DELETE /api/cards/:id                      - Delete card
PATCH  /api/cards/:id/archive              - Close/reopen ticket
POST   /api/cards/:id/assign               - Assign users to card
DELETE /api/cards/:id/assign/:userId       - Unassign user from card
POST   /api/cards/:id/labels               - Add label to card
DELETE /api/cards/:id/labels/:labelId      - Remove label from card
PATCH  /api/cards/:id/priority             - Update card priority
POST   /api/cards/:id/comments             - Add comment
POST   /api/cards/:id/checklist            - Add checklist item
PATCH  /api/cards/:id/checklist/:itemId    - Toggle checklist item
PATCH  /api/cards/bulk-update              - Bulk update multiple cards
```

#### Users
```
GET    /api/users                   - Get all users
GET    /api/users/:id               - Get user by ID
PUT    /api/users/:id               - Update user (admin only)
DELETE /api/users/:id               - Delete user (admin only)
GET    /api/users/stats             - Get user statistics
```

### External Integration Example

```javascript
// Create a ticket from external system
const response = await axios.post(
  'http://localhost:5000/api/cards/list/LIST_ID',
  {
    title: 'Customer Issue #12345',
    description: 'Customer reported login problem',
    priority: 'high',
    assignedTo: ['USER_ID'],
    dueDate: '2026-02-20T00:00:00.000Z'
  },
  {
    headers: {
      'Authorization': 'Bearer YOUR_JWT_TOKEN',
      'x-company-name': 'testc3'
    }
  }
);
```

**See [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md) for complete examples and integration guides.**

## 🔒 Security Features

- **JWT Authentication** - Secure token-based authentication
- **Password Hashing** - Bcrypt with salt rounds
- **Rate Limiting** - Prevent brute force attacks
- **Helmet.js** - Security headers
- **CORS Protection** - Configured CORS policies
- **Input Validation** - Express validator
- **Multi-Tenant Isolation** - Complete data separation

## 👥 User Roles

### Admin
- Full system access
- Manage all users
- Create/delete boards
- Manage company settings

### Manager
- Create and manage boards
- Assign team members
- View staff statistics
- Manage projects

### Member
- Access assigned boards
- Create and manage cards
- Collaborate with team
- Update profile

## 🚀 Deployment

### Backend Deployment

1. Set production environment variables
2. Build and deploy to your Node.js hosting (Heroku, AWS, DigitalOcean, etc.)
3. Ensure MongoDB is accessible from your server
4. Configure proper CORS settings

### Frontend Deployment

1. Build the production bundle:
```bash
npm run build
```

2. Deploy the `dist` folder to your hosting (Netlify, Vercel, AWS S3, etc.)
3. Configure environment variables for production API URL

## 📊 Database Schema

### Collections per Tenant Database

- **users** - User accounts and profiles
- **boards** - Kanban boards
- **lists** - Board lists/columns
- **cards** - Task cards
- **activities** - Activity logs

## 🧪 Testing Multi-Tenant Isolation

To test that data isolation works correctly:

1. Create users in company `testc3`
2. Create users in company `company2`
3. Verify that users from `testc3` cannot see data from `company2`
4. Check MongoDB to confirm separate databases exist

## 🛠️ Development

### Project Structure

```
kanban/
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   └── server.js        # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── store/       # State management
│   │   └── App.jsx      # Main app component
│   └── index.html
└── README.md
```

## 🤝 Contributing

This is a proprietary project. For questions or support, contact the development team.

## 📝 License

Proprietary - All rights reserved

## 🆘 Support

For technical support or questions:
- Check the API documentation
- Review the code comments
- Contact the development team

## 🎯 Roadmap

Future enhancements:
- [ ] Real-time collaboration with WebSockets
- [ ] Advanced analytics and reporting
- [ ] Mobile applications (iOS/Android)
- [ ] Email notifications
- [ ] File upload and storage
- [ ] Advanced search and filtering
- [ ] Custom fields and workflows
- [ ] API webhooks
- [ ] SSO integration
- [ ] Audit logs

---

Built with ❤️ for efficient project and staff management
