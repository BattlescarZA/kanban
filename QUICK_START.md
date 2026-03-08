# 🚀 Quick Start Guide

Get your multi-tenant Kanban platform up and running in minutes!

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js v16+ installed (`node --version`)
- ✅ MongoDB running and accessible
- ✅ npm or yarn installed

## Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

## Step 2: Configure Backend Environment

The `.env` file is already configured with your MongoDB connection:

```env
MONGODB_BASE_URL=mongodb://rid:Blankman187*3@10.8.0.12:27017
MONGODB_AUTH_SOURCE=admin
PORT=5000
JWT_SECRET=kanban-super-secret-jwt-key-2026
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

## Step 3: Start Backend Server

```bash
# From backend directory
npm start

# Or for development with auto-reload
npm run dev
```

You should see:
```
🚀 Kanban Platform API Server
📡 Server running on port: 5000
🌍 Environment: development
🔗 API URL: http://localhost:5000
🏥 Health check: http://localhost:5000/health
📋 Multi-tenant Kanban Platform Ready!
💡 Remember to include "x-company-name" header in all API requests
```

## Step 4: Install Frontend Dependencies

Open a new terminal:

```bash
cd frontend
npm install
```

## Step 5: Start Frontend Application

```bash
# From frontend directory
npm run dev
```

The app will open at: `http://localhost:3000`

## Step 6: Create Your First Account

1. Navigate to `http://localhost:3000`
2. Click "Sign up" 
3. Fill in your details:
   - First Name: John
   - Last Name: Doe
   - Email: john@testc3.com
   - Password: password123
   - Department: Engineering
   - Position: Developer

4. Click "Sign Up"

**Note:** The first user registered automatically becomes an **Admin**!

## Step 7: Create Your First Board

1. After login, click "Create Board"
2. Enter board details:
   - Title: "My First Project"
   - Description: "Getting started with Kanban"
   - Choose an icon and color
3. Click "Create Board"

## Step 8: Add Lists and Cards

1. Click on your board to open it
2. Click "Add List" to create columns:
   - "To Do"
   - "In Progress"
   - "Done"
3. Click "Add Card" in any list to create tasks
4. Drag and drop cards between lists!

## 🎯 Testing Multi-Tenant Isolation

### Test with Company "testc3" (Default)

The frontend is configured to use company `testc3` by default.

### Test with Another Company

1. Change the company in `frontend/.env`:
```env
VITE_COMPANY_NAME=company2
```

2. Restart the frontend:
```bash
npm run dev
```

3. Register a new user - this will create a separate database
4. Verify in MongoDB that two databases exist:
   - `testc3`
   - `company2`

5. Confirm that users from `testc3` cannot see data from `company2`

## 🔍 Verify Installation

### Check Backend Health

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-02-12T13:00:00.000Z"
}
```

### Check Database Connection

After registering a user, check MongoDB:

```bash
# Connect to MongoDB
mongo mongodb://rid:Blankman187*3@10.8.0.12:27017/admin

# List databases
show dbs

# You should see 'testc3' database
use testc3

# Check collections
show collections
# Should show: users, boards, lists, cards, activities
```

## 📱 Using the Platform

### Dashboard
- View all your boards
- See statistics
- Create new boards
- Access favorite boards

### Board View
- Drag and drop cards between lists
- Click cards to view details
- Add comments and checklists
- Assign team members
- Set priorities and due dates

### Staff Management
- View all team members
- Filter by role or department
- Manage user status (Admin only)
- View staff statistics

### Profile
- Update personal information
- Change password
- View account details

## 🔐 API Testing with Postman/cURL

### Register User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -H "x-company-name: testc3" \
  -d '{
    "email": "test@testc3.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User",
    "department": "IT",
    "position": "Developer"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "x-company-name: testc3" \
  -d '{
    "email": "test@testc3.com",
    "password": "password123"
  }'
```

Save the token from the response!

### Create Board

```bash
curl -X POST http://localhost:5000/api/boards \
  -H "Content-Type: application/json" \
  -H "x-company-name: testc3" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "title": "API Test Board",
    "description": "Created via API",
    "color": "#3498db",
    "icon": "🚀"
  }'
```

## ⚠️ Common Issues

### Backend won't start
- Check MongoDB is running and accessible
- Verify MongoDB credentials in `.env`
- Ensure port 5000 is not in use

### Frontend won't connect to backend
- Verify backend is running on port 5000
- Check CORS settings in backend
- Ensure `VITE_API_URL` is correct in frontend `.env`

### "Company name header is required" error
- Ensure `x-company-name` header is included in all API requests
- Check that `VITE_COMPANY_NAME` is set in frontend `.env`

### Database connection fails
- Verify MongoDB URL format
- Check network connectivity to MongoDB server
- Ensure authentication credentials are correct

## 🎓 Next Steps

1. **Invite Team Members**: Register more users to test collaboration
2. **Create Multiple Boards**: Organize different projects
3. **Test Drag & Drop**: Move cards between lists
4. **Explore Staff Management**: View team statistics
5. **Test Multi-Tenancy**: Create another company database

## 📚 Additional Resources

- [Full Documentation](README.md)
- [API Documentation](README.md#-api-documentation)
- [Security Features](README.md#-security-features)

## 🆘 Need Help?

If you encounter issues:
1. Check the console logs (backend and frontend)
2. Verify all environment variables are set correctly
3. Ensure MongoDB is accessible
4. Review the error messages carefully

---

Happy Kanban-ing! 🎉
