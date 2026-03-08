# 🏢 Multi-Tenant Architecture Guide

Complete guide to understanding and testing the multi-tenant isolation in this Kanban platform.

## 🎯 Overview

This platform uses a **database-per-tenant** architecture where each company gets its own isolated MongoDB database. This ensures complete data separation and security between different organizations using the platform.

## 🏗️ Architecture Design

### Key Components

1. **Tenant Middleware** (`backend/middleware/tenantMiddleware.js`)
   - Extracts company name from request headers
   - Creates/retrieves tenant-specific database connection
   - Attaches connection to request object

2. **Database Manager** (`backend/config/database.js`)
   - Manages multiple database connections
   - Connection pooling per tenant
   - Automatic connection cleanup

3. **Dynamic Models** 
   - Models are instantiated per-tenant
   - Each tenant gets isolated collections
   - No shared data between tenants

## 🔒 How Data Isolation Works

### Request Flow

```
Client Request
    ↓
[x-company-name: testc3] header
    ↓
Tenant Middleware
    ↓
Database Connection Manager
    ↓
Connect to 'testc3' database
    ↓
Tenant-specific Model
    ↓
Isolated Data Access
```

### Database Structure

```
MongoDB Server
├── testc3/                    # Company 1 database
│   ├── users
│   ├── boards
│   ├── lists
│   ├── cards
│   └── activities
├── company2/                  # Company 2 database
│   ├── users
│   ├── boards
│   ├── lists
│   ├── cards
│   └── activities
└── acmecorp/                  # Company 3 database
    ├── users
    ├── boards
    ├── lists
    ├── cards
    └── activities
```

## 🧪 Testing Multi-Tenant Isolation

### Test 1: Create Two Companies

#### Step 1: Create Company "testc3"

1. Set frontend environment:
```bash
# frontend/.env
VITE_COMPANY_NAME=testc3
```

2. Register users:
   - admin@testc3.com (Admin)
   - user1@testc3.com (Member)

3. Create boards and cards

#### Step 2: Create Company "company2"

1. Change frontend environment:
```bash
# frontend/.env
VITE_COMPANY_NAME=company2
```

2. Restart frontend:
```bash
npm run dev
```

3. Register users:
   - admin@company2.com (Admin)
   - user1@company2.com (Member)

4. Create boards and cards

### Test 2: Verify Database Isolation

Connect to MongoDB and verify:

```javascript
// Connect to MongoDB
mongo mongodb://rid:Blankman187*3@10.8.0.12:27017/admin

// List all databases
show dbs

// Should see both databases:
// testc3
// company2

// Check testc3 data
use testc3
db.users.find().pretty()
db.boards.find().pretty()

// Check company2 data
use company2
db.users.find().pretty()
db.boards.find().pretty()

// Verify no overlap in data
```

### Test 3: API Cross-Tenant Access Test

Try to access Company A data with Company B credentials:

```bash
# Login to testc3
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "x-company-name: testc3" \
  -d '{"email": "admin@testc3.com", "password": "password123"}'

# Save the token
TOKEN="your_testc3_token"

# Try to access with wrong company header (should fail)
curl -X GET http://localhost:5000/api/boards \
  -H "x-company-name: company2" \
  -H "Authorization: Bearer $TOKEN"

# Expected: 403 Forbidden - Company name mismatch
```

### Test 4: Header Validation

Test missing or invalid company headers:

```bash
# Missing company header
curl -X GET http://localhost:5000/api/boards \
  -H "Authorization: Bearer $TOKEN"

# Expected: 400 Bad Request - Company name header is required

# Invalid company name format
curl -X GET http://localhost:5000/api/boards \
  -H "x-company-name: test@company!" \
  -H "Authorization: Bearer $TOKEN"

# Expected: 400 Bad Request - Invalid company name format
```

## 🔐 Security Features

### 1. Header-Based Tenant Identification

```javascript
// Required header in all requests
headers: {
  'x-company-name': 'testc3'
}
```

### 2. JWT Token Validation

Each JWT token includes the company name:

```javascript
{
  id: "user_id",
  email: "user@testc3.com",
  role: "admin",
  companyName: "testc3"  // Embedded in token
}
```

### 3. Token-Header Matching

The auth middleware verifies:
```javascript
if (req.user.companyName !== headerCompanyName) {
  return 403; // Forbidden
}
```

### 4. Database Connection Isolation

```javascript
// Each tenant gets its own connection
const connection = mongoose.createConnection(
  `mongodb://host:port/${tenantId}?authSource=admin`
);
```

## 📊 Monitoring Multi-Tenant Activity

### View Active Connections

```javascript
// In backend, add this endpoint for monitoring
GET /api/admin/connections

// Returns:
{
  activeConnections: ['testc3', 'company2', 'acmecorp'],
  connectionCount: 3
}
```

### Database Size Monitoring

```bash
# Check database sizes
mongo mongodb://rid:Blankman187*3@10.8.0.12:27017/admin

db.adminCommand({ listDatabases: 1 })
```

## 🚀 Adding New Tenants

### Automatic Tenant Creation

New tenants are created automatically when:
1. First user registers with a new company name
2. Database is created on-the-fly
3. Collections are created as needed

### Manual Tenant Setup

```bash
# No manual setup required!
# Just use a new company name in the header:
x-company-name: newcompany
```

## ⚙️ Configuration

### Company Name Rules

Valid company names must:
- Be lowercase
- Contain only alphanumeric characters and underscores
- Match regex: `^[a-z0-9_]+$`

Examples:
- ✅ `testc3`
- ✅ `company_2`
- ✅ `acme_corp_2024`
- ❌ `Test-Company` (uppercase, hyphen)
- ❌ `company@123` (special character)

### Connection Pooling

Each tenant connection uses:
```javascript
{
  maxPoolSize: 10,      // Max connections per tenant
  minPoolSize: 2,       // Min connections per tenant
  socketTimeoutMS: 45000,
  serverSelectionTimeoutMS: 5000
}
```

## 🔧 Troubleshooting

### Issue: "Company name header is required"

**Cause:** Missing `x-company-name` header

**Solution:**
```javascript
// Add header to all requests
headers: {
  'x-company-name': 'testc3'
}
```

### Issue: "Company name mismatch"

**Cause:** JWT token company doesn't match header company

**Solution:** 
- Logout and login with correct company
- Ensure frontend `.env` has correct `VITE_COMPANY_NAME`

### Issue: Connection pool exhausted

**Cause:** Too many concurrent requests for one tenant

**Solution:**
- Increase `maxPoolSize` in database config
- Implement request queuing
- Scale horizontally

### Issue: Database not created

**Cause:** MongoDB permissions or connection issues

**Solution:**
- Verify MongoDB user has `dbAdmin` role
- Check `authSource=admin` in connection string
- Ensure network connectivity

## 📈 Performance Considerations

### Connection Caching

Connections are cached per tenant:
```javascript
// First request: Creates connection
// Subsequent requests: Reuses connection
```

### Connection Cleanup

Inactive connections are cleaned up:
```javascript
// On server shutdown
closeAllConnections();

// On connection error
delete connections[tenantId];
```

### Scaling Strategies

1. **Vertical Scaling**: Increase server resources
2. **Horizontal Scaling**: Multiple app servers, shared MongoDB
3. **Database Sharding**: Distribute tenants across MongoDB shards
4. **Read Replicas**: For read-heavy workloads

## 🎓 Best Practices

### 1. Always Include Company Header

```javascript
// Good
api.defaults.headers['x-company-name'] = 'testc3';

// Bad
// Forgetting the header
```

### 2. Validate Company Names

```javascript
// Sanitize and validate
const companyName = req.headers['x-company-name']
  .trim()
  .toLowerCase();

if (!/^[a-z0-9_]+$/.test(companyName)) {
  throw new Error('Invalid company name');
}
```

### 3. Monitor Connection Pools

```javascript
// Log active connections
console.log('Active tenants:', getActiveConnections());
```

### 4. Implement Rate Limiting Per Tenant

```javascript
// Prevent one tenant from overwhelming the system
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => req.tenant.id
});
```

## 🔍 Verification Checklist

- [ ] Each company has its own database
- [ ] Users from Company A cannot see Company B data
- [ ] JWT tokens include company name
- [ ] Token-header matching is enforced
- [ ] Invalid company names are rejected
- [ ] Missing headers return appropriate errors
- [ ] Connection pooling works correctly
- [ ] Database connections are cleaned up properly

## 📚 Additional Resources

- [MongoDB Multi-Tenancy Patterns](https://www.mongodb.com/blog/post/multi-tenant-applications-with-mongodb)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [Node.js Connection Pooling](https://mongoosejs.com/docs/connections.html)

---

🎉 Your platform is now fully multi-tenant with complete data isolation!
