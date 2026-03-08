# 📚 Complete API Documentation

Comprehensive API reference for the Multi-Tenant Kanban Platform. All endpoints support external application integration.

## 🌐 Base URLs

- **Production API**: `https://bffkanban.quantanova.ai/api`
- **Development API**: `http://localhost:14888/api`
- **Frontend URLs**:
  - `https://kanban.quantanova.ai`
  - `https://kanban2.quantanova.ai`

## 🔑 Authentication

All API requests (except registration and login) require:
1. **JWT Token** in Authorization header
2. **Company Name** in x-company-name header

```bash
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

### Example API Request
```bash
curl -X GET https://bffkanban.quantanova.ai/api/boards \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "x-company-name: testc3" \
  -H "Content-Type: application/json"
```

---

## 📋 Table of Contents

1. [Authentication APIs](#authentication-apis)
2. [User Management APIs](#user-management-apis)
3. [Board Management APIs](#board-management-apis)
4. [List Management APIs](#list-management-apis)
5. [Card/Ticket Management APIs](#cardticket-management-apis)
6. [Analytics APIs](#analytics-apis)
7. [Search APIs](#search-apis)
8. [Activity APIs](#activity-apis)
9. [Card Subtask APIs](#card-subtask-apis)
10. [Integration Examples](#integration-examples)

---

## Authentication APIs

### Register User
Create a new user account.

**Endpoint:** `POST /api/auth/register`

**Headers:**
```
Content-Type: application/json
x-company-name: testc3
```

**Request Body:**
```json
{
  "email": "user@testc3.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "department": "Engineering",
  "position": "Developer",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@testc3.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "role": "member",
      "department": "Engineering",
      "position": "Developer",
      "companyName": "testc3"
    }
  }
}
```

### Login
Authenticate and receive JWT token.

**Endpoint:** `POST /api/auth/login`

**Headers:**
```
Content-Type: application/json
x-company-name: testc3
```

**Request Body:**
```json
{
  "email": "user@testc3.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@testc3.com",
      "fullName": "John Doe",
      "role": "member",
      "companyName": "testc3"
    }
  }
}
```

### Get Current User
Get authenticated user details.

**Endpoint:** `GET /api/auth/me`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@testc3.com",
    "firstName": "John",
    "lastName": "Doe",
    "fullName": "John Doe",
    "role": "member",
    "department": "Engineering",
    "position": "Developer",
    "companyName": "testc3"
  }
}
```

---

## User Management APIs

### Get All Users
Retrieve all users in the company.

**Endpoint:** `GET /api/users`

**Query Parameters:**
- `search` - Search by name or email
- `role` - Filter by role (admin, manager, member)
- `department` - Filter by department
- `isActive` - Filter by status (true/false)

**Example:**
```
GET /api/users?role=member&department=Engineering
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "email": "user@testc3.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "role": "member",
      "department": "Engineering",
      "position": "Developer",
      "isActive": true
    }
  ]
}
```

### Get User by ID
Get specific user details.

**Endpoint:** `GET /api/users/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "user@testc3.com",
    "fullName": "John Doe",
    "role": "member",
    "department": "Engineering"
  }
}
```

### Get User Statistics
Get user statistics (Admin/Manager only).

**Endpoint:** `GET /api/users/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalUsers": 10,
    "activeUsers": 8,
    "inactiveUsers": 2,
    "usersByRole": [
      { "_id": "admin", "count": 1 },
      { "_id": "manager", "count": 2 },
      { "_id": "member", "count": 7 }
    ],
    "usersByDepartment": [
      { "_id": "Engineering", "count": 5 },
      { "_id": "Marketing", "count": 3 }
    ]
  }
}
```

---

## Board Management APIs

### Get All Boards
Retrieve all boards accessible to the user.

**Endpoint:** `GET /api/boards`

**Query Parameters:**
- `isArchived` - Filter archived boards (true/false)
- `isFavorite` - Filter favorite boards (true/false)
- `visibility` - Filter by visibility (private, team, company)

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Project Alpha",
      "description": "Main project board",
      "color": "#3498db",
      "icon": "🚀",
      "owner": {
        "_id": "507f1f77bcf86cd799439012",
        "firstName": "John",
        "lastName": "Doe"
      },
      "members": [
        {
          "user": {
            "_id": "507f1f77bcf86cd799439012",
            "firstName": "John",
            "lastName": "Doe"
          },
          "role": "owner"
        }
      ],
      "isArchived": false,
      "isFavorite": false,
      "visibility": "team",
      "createdAt": "2026-02-12T10:00:00.000Z"
    }
  ]
}
```

### Get Board by ID
Get specific board with details.

**Endpoint:** `GET /api/boards/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Project Alpha",
    "description": "Main project board",
    "color": "#3498db",
    "icon": "🚀",
    "owner": { ... },
    "members": [ ... ]
  }
}
```

### Create Board
Create a new board.

**Endpoint:** `POST /api/boards`

**Request Body:**
```json
{
  "title": "New Project",
  "description": "Project description",
  "color": "#3498db",
  "icon": "📋",
  "visibility": "team",
  "tags": ["development", "urgent"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "New Project",
    "description": "Project description",
    "color": "#3498db",
    "icon": "📋",
    "owner": "507f1f77bcf86cd799439012",
    "members": [ ... ],
    "createdAt": "2026-02-12T10:00:00.000Z"
  }
}
```

### Update Board
Update board details.

**Endpoint:** `PUT /api/boards/:id`

**Request Body:**
```json
{
  "title": "Updated Project Name",
  "description": "Updated description",
  "color": "#2ecc71",
  "isFavorite": true
}
```

### Delete Board
Delete a board (Owner only).

**Endpoint:** `DELETE /api/boards/:id`

**Response:**
```json
{
  "success": true,
  "message": "Board deleted successfully"
}
```

### Archive/Unarchive Board
Archive or restore a board.

**Endpoint:** `PATCH /api/boards/:id/archive`

**Request Body:**
```json
{
  "isArchived": true
}
```

### Add Member to Board
Add a user to the board.

**Endpoint:** `POST /api/boards/:id/members`

**Request Body:**
```json
{
  "userId": "507f1f77bcf86cd799439013",
  "role": "member"
}
```

### Remove Member from Board
Remove a user from the board.

**Endpoint:** `DELETE /api/boards/:id/members/:userId`

---

## List Management APIs

### Get Lists by Board
Get all lists in a board.

**Endpoint:** `GET /api/lists/board/:boardId`

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "To Do",
      "board": "507f1f77bcf86cd799439010",
      "position": 0,
      "color": null,
      "wipLimit": null,
      "isArchived": false
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "title": "In Progress",
      "board": "507f1f77bcf86cd799439010",
      "position": 1,
      "color": "#f39c12",
      "wipLimit": 5
    }
  ]
}
```

### Create List
Create a new list in a board.

**Endpoint:** `POST /api/lists/board/:boardId`

**Request Body:**
```json
{
  "title": "Done",
  "color": "#2ecc71",
  "wipLimit": 10
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "title": "Done",
    "board": "507f1f77bcf86cd799439010",
    "position": 2,
    "color": "#2ecc71",
    "wipLimit": 10
  }
}
```

### Update List
Update list details.

**Endpoint:** `PUT /api/lists/:id`

**Request Body:**
```json
{
  "title": "Completed",
  "color": "#27ae60",
  "wipLimit": 15
}
```

### Delete List
Delete a list.

**Endpoint:** `DELETE /api/lists/:id`

**Response:**
```json
{
  "success": true,
  "message": "List deleted successfully"
}
```

### Reorder Lists
Change the order of lists in a board.

**Endpoint:** `PATCH /api/lists/board/:boardId/reorder`

**Request Body:**
```json
{
  "listOrders": [
    { "id": "507f1f77bcf86cd799439011", "position": 0 },
    { "id": "507f1f77bcf86cd799439012", "position": 1 },
    { "id": "507f1f77bcf86cd799439013", "position": 2 }
  ]
}
```

---

## Card/Ticket Management APIs

### Get Cards by Board
Get all cards in a board.

**Endpoint:** `GET /api/cards/board/:boardId`

**Response:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "title": "Implement login feature",
      "description": "Add JWT authentication",
      "list": {
        "_id": "507f1f77bcf86cd799439011",
        "title": "In Progress"
      },
      "board": "507f1f77bcf86cd799439010",
      "position": 0,
      "assignedTo": [
        {
          "_id": "507f1f77bcf86cd799439012",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@testc3.com"
        }
      ],
      "labels": [
        { "name": "Backend", "color": "#3498db" }
      ],
      "priority": "high",
      "dueDate": "2026-02-20T00:00:00.000Z",
      "startDate": "2026-02-10T00:00:00.000Z",
      "estimatedHours": 8,
      "actualHours": 5,
      "isArchived": false,
      "createdAt": "2026-02-10T10:00:00.000Z"
    }
  ]
}
```

### Get Cards by List
Get all cards in a specific list.

**Endpoint:** `GET /api/cards/list/:listId`

### Get Card by ID
Get detailed card information.

**Endpoint:** `GET /api/cards/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439020",
    "title": "Implement login feature",
    "description": "Add JWT authentication with refresh tokens",
    "list": { ... },
    "board": { ... },
    "assignedTo": [ ... ],
    "labels": [ ... ],
    "priority": "high",
    "dueDate": "2026-02-20T00:00:00.000Z",
    "checklist": [
      {
        "_id": "507f1f77bcf86cd799439021",
        "text": "Create login endpoint",
        "completed": true,
        "completedAt": "2026-02-11T10:00:00.000Z"
      },
      {
        "_id": "507f1f77bcf86cd799439022",
        "text": "Add JWT middleware",
        "completed": false
      }
    ],
    "comments": [
      {
        "_id": "507f1f77bcf86cd799439023",
        "user": {
          "_id": "507f1f77bcf86cd799439012",
          "firstName": "John",
          "lastName": "Doe"
        },
        "text": "Started working on this",
        "createdAt": "2026-02-10T11:00:00.000Z"
      }
    ],
    "attachments": []
  }
}
```

### Create Card (Ticket)
Create a new card/ticket.

**Endpoint:** `POST /api/cards/list/:listId`

**Request Body:**
```json
{
  "title": "Fix bug in dashboard",
  "description": "Dashboard not loading properly on mobile",
  "assignedTo": ["507f1f77bcf86cd799439012"],
  "labels": [
    { "name": "Bug", "color": "#e74c3c" },
    { "name": "Frontend", "color": "#9b59b6" }
  ],
  "priority": "urgent",
  "dueDate": "2026-02-15T00:00:00.000Z",
  "startDate": "2026-02-12T00:00:00.000Z",
  "estimatedHours": 4
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439024",
    "title": "Fix bug in dashboard",
    "description": "Dashboard not loading properly on mobile",
    "list": "507f1f77bcf86cd799439011",
    "board": "507f1f77bcf86cd799439010",
    "position": 0,
    "assignedTo": [ ... ],
    "labels": [ ... ],
    "priority": "urgent",
    "dueDate": "2026-02-15T00:00:00.000Z",
    "createdAt": "2026-02-12T10:00:00.000Z"
  }
}
```

### Update Card (Ticket)
Update card details.

**Endpoint:** `PUT /api/cards/:id`

**Request Body:**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "priority": "medium",
  "dueDate": "2026-02-25T00:00:00.000Z",
  "actualHours": 6
}
```

### Move Card (Ticket)
Move a card to a different list or position.

**Endpoint:** `PATCH /api/cards/:id/move`

**Request Body:**
```json
{
  "listId": "507f1f77bcf86cd799439012",
  "position": 2
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439020",
    "title": "Implement login feature",
    "list": "507f1f77bcf86cd799439012",
    "position": 2
  }
}
```

### Archive Card (Close Ticket)
Archive or reopen a card/ticket.

**Endpoint:** `PATCH /api/cards/:id/archive`

**Request Body:**
```json
{
  "isArchived": true
}
```

**Response:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Card closed successfully"
}
```

**To Reopen:**
```json
{
  "isArchived": false
}
```

### Delete Card (Ticket)
Permanently delete a card.

**Endpoint:** `DELETE /api/cards/:id`

**Response:**
```json
{
  "success": true,
  "message": "Card deleted successfully"
}
```

### Assign Users to Card
Assign one or more users to a card.

**Endpoint:** `POST /api/cards/:id/assign`

**Request Body:**
```json
{
  "userIds": [
    "507f1f77bcf86cd799439012",
    "507f1f77bcf86cd799439013"
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439020",
    "assignedTo": [
      {
        "_id": "507f1f77bcf86cd799439012",
        "firstName": "John",
        "lastName": "Doe"
      },
      {
        "_id": "507f1f77bcf86cd799439013",
        "firstName": "Jane",
        "lastName": "Smith"
      }
    ]
  }
}
```

### Unassign User from Card
Remove a user from a card.

**Endpoint:** `DELETE /api/cards/:id/assign/:userId`

### Add Label to Card
Add a label to a card.

**Endpoint:** `POST /api/cards/:id/labels`

**Request Body:**
```json
{
  "name": "Critical",
  "color": "#e74c3c"
}
```

### Remove Label from Card
Remove a label from a card.

**Endpoint:** `DELETE /api/cards/:id/labels/:labelId`

### Update Card Priority
Change the priority of a card.

**Endpoint:** `PATCH /api/cards/:id/priority`

**Request Body:**
```json
{
  "priority": "urgent"
}
```

**Valid priorities:** `low`, `medium`, `high`, `urgent`

### Add Comment to Card
Add a comment to a card.

**Endpoint:** `POST /api/cards/:id/comments`

**Request Body:**
```json
{
  "text": "This is a comment on the card"
}
```

### Add Checklist Item
Add an item to the card's checklist.

**Endpoint:** `POST /api/cards/:id/checklist`

**Request Body:**
```json
{
  "text": "Complete unit tests"
}
```

### Toggle Checklist Item
Mark a checklist item as complete/incomplete.

**Endpoint:** `PATCH /api/cards/:id/checklist/:itemId`

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439020",
    "checklist": [
      {
        "_id": "507f1f77bcf86cd799439021",
        "text": "Complete unit tests",
        "completed": true,
        "completedAt": "2026-02-12T10:00:00.000Z",
        "completedBy": "507f1f77bcf86cd799439012"
      }
    ]
  }
}
```

### Get Archived Cards
Get all archived (closed) cards in a board.

**Endpoint:** `GET /api/cards/board/:boardId/archived`

**Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [ ... ]
}
```

### Bulk Update Cards
Update multiple cards at once.

**Endpoint:** `PATCH /api/cards/bulk-update`

**Request Body:**
```json
{
  "cardIds": [
    "507f1f77bcf86cd799439020",
    "507f1f77bcf86cd799439021",
    "507f1f77bcf86cd799439022"
  ],
  "updates": {
    "priority": "high",
    "dueDate": "2026-02-20T00:00:00.000Z"
  }
}
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [ ... ]
}
```

---

## Integration Examples

### Example 1: Create a Ticket from External System

```javascript
const axios = require('axios');

async function createTicket() {
  const response = await axios.post(
    'http://localhost:5000/api/cards/list/507f1f77bcf86cd799439011',
    {
      title: 'Customer reported bug',
      description: 'Issue from support ticket #12345',
      priority: 'high',
      assignedTo: ['507f1f77bcf86cd799439012'],
      labels: [
        { name: 'Customer Issue', color: '#e74c3c' }
      ],
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) // 2 days from now
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3',
        'Content-Type': 'application/json'
      }
    }
  );
  
  console.log('Ticket created:', response.data.data._id);
  return response.data.data;
}
```

### Example 2: Move Ticket to Different Status

```javascript
async function moveTicketToInProgress(cardId, inProgressListId) {
  const response = await axios.patch(
    `http://localhost:5000/api/cards/${cardId}/move`,
    {
      listId: inProgressListId,
      position: 0
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log('Ticket moved to In Progress');
  return response.data.data;
}
```

### Example 3: Close Ticket

```javascript
async function closeTicket(cardId) {
  const response = await axios.patch(
    `http://localhost:5000/api/cards/${cardId}/archive`,
    {
      isArchived: true
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log('Ticket closed');
  return response.data.data;
}
```

### Example 4: Update Ticket Priority

```javascript
async function updateTicketPriority(cardId, priority) {
  const response = await axios.patch(
    `http://localhost:5000/api/cards/${cardId}/priority`,
    {
      priority: priority // 'low', 'medium', 'high', 'urgent'
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log(`Ticket priority updated to ${priority}`);
  return response.data.data;
}
```

### Example 5: Assign Ticket to Users

```javascript
async function assignTicket(cardId, userIds) {
  const response = await axios.post(
    `http://localhost:5000/api/cards/${cardId}/assign`,
    {
      userIds: userIds
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log('Users assigned to ticket');
  return response.data.data;
}
```

### Example 6: Add Comment to Ticket

```javascript
async function addCommentToTicket(cardId, commentText) {
  const response = await axios.post(
    `http://localhost:5000/api/cards/${cardId}/comments`,
    {
      text: commentText
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log('Comment added');
  return response.data.data;
}
```

### Example 7: Get All Open Tickets

```javascript
async function getOpenTickets(boardId) {
  const response = await axios.get(
    `http://localhost:5000/api/cards/board/${boardId}`,
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log(`Found ${response.data.count} open tickets`);
  return response.data.data;
}
```

### Example 8: Bulk Update Tickets

```javascript
async function bulkUpdateTickets(cardIds, updates) {
  const response = await axios.patch(
    'http://localhost:5000/api/cards/bulk-update',
    {
      cardIds: cardIds,
      updates: updates
    },
    {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'x-company-name': 'testc3'
      }
    }
  );
  
  console.log(`Updated ${response.data.count} tickets`);
  return response.data.data;
}
```

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "message": "Detailed error description"
}
```

### Common HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (invalid input)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Analytics APIs

### Get Board Analytics
Get comprehensive analytics for a specific board.

**Endpoint:** `GET /api/analytics/board/:boardId`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalCards": 45,
      "completedCards": 23,
      "inProgressCards": 15,
      "todoCards": 7,
      "completionRate": 51.11
    },
    "cardsByList": [
      {
        "listName": "To Do",
        "count": 7
      },
      {
        "listName": "In Progress",
        "count": 15
      },
      {
        "listName": "Done",
        "count": 23
      }
    ],
    "cardsByPriority": [
      {
        "priority": "high",
        "count": 12
      },
      {
        "priority": "medium",
        "count": 20
      },
      {
        "priority": "low",
        "count": 13
      }
    ],
    "cardsByAssignee": [
      {
        "assignee": "John Doe",
        "count": 18
      },
      {
        "assignee": "Jane Smith",
        "count": 15
      }
    ],
    "recentActivity": [
      {
        "action": "created_card",
        "user": "John Doe",
        "timestamp": "2026-02-12T10:30:00Z",
        "details": {
          "cardTitle": "New Feature"
        }
      }
    ]
  }
}
```

### Get User Statistics
Get statistics for all users in the company.

**Endpoint:** `GET /api/analytics/users`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalUsers": 25,
    "activeUsers": 18,
    "usersByDepartment": [
      {
        "department": "Engineering",
        "count": 12
      },
      {
        "department": "Design",
        "count": 5
      }
    ]
  }
}
```

---

## Search APIs

### Global Search
Search across boards, cards, and users.

**Endpoint:** `GET /api/search?q=searchterm`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Query Parameters:**
- `q` (required): Search query string

**Response:**
```json
{
  "success": true,
  "data": {
    "boards": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "title": "Project Alpha",
        "description": "Main project board"
      }
    ],
    "cards": [
      {
        "_id": "507f1f77bcf86cd799439012",
        "title": "Implement search feature",
        "description": "Add global search functionality",
        "board": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Project Alpha"
        },
        "priority": "high"
      }
    ],
    "users": [
      {
        "_id": "507f1f77bcf86cd799439013",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@testc3.com",
        "department": "Engineering"
      }
    ]
  }
}
```

### Advanced Search
Search with filters for cards.

**Endpoint:** `POST /api/search/advanced`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
Content-Type: application/json
```

**Request Body:**
```json
{
  "query": "bug fix",
  "boardId": "507f1f77bcf86cd799439011",
  "assignee": "507f1f77bcf86cd799439013",
  "priority": "high",
  "labels": ["urgent", "backend"],
  "startDate": "2026-01-01",
  "endDate": "2026-12-31"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "cards": [
      {
        "_id": "507f1f77bcf86cd799439014",
        "title": "Fix critical bug",
        "description": "Bug in authentication",
        "priority": "high",
        "labels": ["urgent", "backend"],
        "assignedTo": ["507f1f77bcf86cd799439013"],
        "board": {
          "title": "Project Alpha"
        }
      }
    ],
    "total": 1
  }
}
```

---

## Activity APIs

### Get Board Activities
Get activity log for a specific board.

**Endpoint:** `GET /api/activities/board/:boardId`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Query Parameters:**
- `limit` (optional): Number of activities to return (default: 50)
- `skip` (optional): Number of activities to skip (default: 0)

**Response:**
```json
{
  "success": true,
  "data": {
    "activities": [
      {
        "_id": "507f1f77bcf86cd799439015",
        "action": "created_card",
        "user": {
          "_id": "507f1f77bcf86cd799439013",
          "firstName": "John",
          "lastName": "Doe"
        },
        "board": "507f1f77bcf86cd799439011",
        "card": "507f1f77bcf86cd799439014",
        "details": {
          "cardTitle": "New Feature"
        },
        "timestamp": "2026-02-12T10:30:00Z"
      }
    ],
    "total": 150
  }
}
```

### Get All Activities
Get all activities across all boards.

**Endpoint:** `GET /api/activities`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Query Parameters:**
- `limit` (optional): Number of activities to return (default: 50)
- `skip` (optional): Number of activities to skip (default: 0)

**Response:**
```json
{
  "success": true,
  "data": {
    "activities": [
      {
        "_id": "507f1f77bcf86cd799439015",
        "action": "created_card",
        "user": {
          "firstName": "John",
          "lastName": "Doe"
        },
        "board": {
          "title": "Project Alpha"
        },
        "timestamp": "2026-02-12T10:30:00Z"
      }
    ],
    "total": 500
  }
}
```

### Get Activity Statistics
Get statistics about activities.

**Endpoint:** `GET /api/activities/stats`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalActivities": 500,
    "activitiesByAction": [
      {
        "action": "created_card",
        "count": 150
      },
      {
        "action": "updated_card",
        "count": 200
      },
      {
        "action": "moved_card",
        "count": 100
      }
    ],
    "activitiesByUser": [
      {
        "user": "John Doe",
        "count": 85
      }
    ]
  }
}
```

---

## Card Subtask APIs

### Add Subtask to Card
Add a subtask to an existing card.

**Endpoint:** `POST /api/cards/:id/subtasks`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Write unit tests",
  "description": "Add comprehensive test coverage",
  "assignedTo": "507f1f77bcf86cd799439013",
  "dueDate": "2026-02-20",
  "priority": "medium",
  "estimatedHours": 4
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439016",
    "title": "Implement search feature",
    "subtasks": [
      {
        "_id": "507f1f77bcf86cd799439017",
        "title": "Write unit tests",
        "description": "Add comprehensive test coverage",
        "completed": false,
        "assignedTo": "507f1f77bcf86cd799439013",
        "dueDate": "2026-02-20",
        "priority": "medium",
        "estimatedHours": 4,
        "position": 0,
        "createdAt": "2026-02-12T10:30:00Z"
      }
    ]
  }
}
```

### Update Subtask
Update an existing subtask.

**Endpoint:** `PUT /api/cards/:id/subtasks/:subtaskId`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Write comprehensive unit tests",
  "description": "Add test coverage for all functions",
  "priority": "high",
  "estimatedHours": 6,
  "actualHours": 5
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439016",
    "subtasks": [
      {
        "_id": "507f1f77bcf86cd799439017",
        "title": "Write comprehensive unit tests",
        "description": "Add test coverage for all functions",
        "completed": false,
        "priority": "high",
        "estimatedHours": 6,
        "actualHours": 5
      }
    ]
  }
}
```

### Toggle Subtask Completion
Mark a subtask as completed or incomplete.

**Endpoint:** `PATCH /api/cards/:id/subtasks/:subtaskId/toggle`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439016",
    "subtasks": [
      {
        "_id": "507f1f77bcf86cd799439017",
        "title": "Write comprehensive unit tests",
        "completed": true,
        "completedAt": "2026-02-12T15:30:00Z",
        "completedBy": "507f1f77bcf86cd799439013"
      }
    ]
  }
}
```

### Delete Subtask
Remove a subtask from a card.

**Endpoint:** `DELETE /api/cards/:id/subtasks/:subtaskId`

**Headers:**
```
Authorization: Bearer YOUR_JWT_TOKEN
x-company-name: testc3
```

**Response:**
```json
{
  "success": true,
  "message": "Subtask deleted successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439016",
    "subtasks": []
  }
}
```

---

## Rate Limiting

- **Limit:** 100 requests per 15 minutes per IP
- **Headers:** Rate limit info included in response headers

---

## Best Practices

1. **Always include both headers:**
   - `Authorization: Bearer TOKEN`
   - `x-company-name: COMPANY`

2. **Store JWT tokens securely**
   - Don't expose tokens in client-side code
   - Refresh tokens before expiry

3. **Handle errors gracefully**
   - Check `success` field in responses
   - Implement retry logic for 500 errors

4. **Use bulk operations when possible**
   - More efficient than multiple single requests

5. **Validate data before sending**
   - Check required fields
   - Validate formats (dates, priorities, etc.)

---

## Support

For API support or questions:
- Review this documentation
- Check error messages carefully
- Verify authentication headers
- Ensure company name matches your database

---

**Last Updated:** 2026-02-12
**API Version:** 1.0.0
