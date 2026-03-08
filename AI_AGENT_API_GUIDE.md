# 🤖 AI Agent API Integration Guide

Complete guide for AI agents to interact with the Quanta Kanban Platform. This guide enables AI agents to perform all operations available in the frontend application.

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Authentication Flow](#authentication-flow)
3. [Common Workflows](#common-workflows)
4. [Complete API Reference](#complete-api-reference)
5. [Error Handling](#error-handling)
6. [Best Practices](#best-practices)

---

## 🚀 Quick Start

### Base Configuration

```javascript
const API_BASE_URL = 'https://bffkanban.quantanova.ai/api';
const COMPANY_NAME = 'your-company-name';

// Store these after login
let AUTH_TOKEN = null;
let USER_DATA = null;
```

### Initial Setup

```javascript
// 1. Login to get authentication token
const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-company-name': COMPANY_NAME
  },
  body: JSON.stringify({
    email: 'user@company.com',
    password: 'password123',
    companyName: COMPANY_NAME
  })
});

const loginData = await loginResponse.json();
AUTH_TOKEN = loginData.data.token;
USER_DATA = loginData.data.user;

// 2. Use token for all subsequent requests
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${AUTH_TOKEN}`,
  'x-company-name': COMPANY_NAME
};
```

---

## 🔐 Authentication Flow

### 1. Register New User (Optional)

```javascript
async function registerUser(userData) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-company-name': COMPANY_NAME
    },
    body: JSON.stringify({
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName,
      lastName: userData.lastName,
      department: userData.department,
      position: userData.position,
      companyName: COMPANY_NAME
    })
  });
  
  const data = await response.json();
  if (data.success) {
    AUTH_TOKEN = data.data.token;
    USER_DATA = data.data.user;
    return { success: true, user: USER_DATA };
  }
  return { success: false, error: data.error };
}
```

### 2. Login Existing User

```javascript
async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-company-name': COMPANY_NAME
    },
    body: JSON.stringify({
      email,
      password,
      companyName: COMPANY_NAME
    })
  });
  
  const data = await response.json();
  if (data.success) {
    AUTH_TOKEN = data.data.token;
    USER_DATA = data.data.user;
    return { success: true, user: USER_DATA };
  }
  return { success: false, error: data.error };
}
```

### 3. Get Current User Profile

```javascript
async function getCurrentUser() {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      'x-company-name': COMPANY_NAME
    }
  });
  
  const data = await response.json();
  return data.success ? data.data.user : null;
}
```

---

## 🔄 Common Workflows

### Workflow 1: Create a Complete Project

```javascript
async function createCompleteProject(projectName, description) {
  // Step 1: Create Board
  const boardResponse = await fetch(`${API_BASE_URL}/boards`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      'x-company-name': COMPANY_NAME
    },
    body: JSON.stringify({
      title: projectName,
      description: description,
      color: '#6366f1',
      visibility: 'private'
    })
  });
  
  const boardData = await boardResponse.json();
  const boardId = boardData.data._id;
  
  // Step 2: Create Lists (To Do, In Progress, Done)
  const lists = ['To Do', 'In Progress', 'Done'];
  const listIds = [];
  
  for (let i = 0; i < lists.length; i++) {
    const listResponse = await fetch(`${API_BASE_URL}/lists/board/${boardId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'x-company-name': COMPANY_NAME
      },
      body: JSON.stringify({
        title: lists[i],
        position: i
      })
    });
    
    const listData = await listResponse.json();
    listIds.push(listData.data._id);
  }
  
  return {
    success: true,
    board: boardData.data,
    lists: listIds
  };
}
```

### Workflow 2: Create Task with Subtasks

```javascript
async function createTaskWithSubtasks(listId, taskData) {
  // Step 1: Create main card
  const cardResponse = await fetch(`${API_BASE_URL}/cards/list/${listId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      'x-company-name': COMPANY_NAME
    },
    body: JSON.stringify({
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority || 'medium',
      dueDate: taskData.dueDate,
      assignedTo: taskData.assignedTo || [],
      labels: taskData.labels || []
    })
  });
  
  const cardData = await cardResponse.json();
  const cardId = cardData.data._id;
  
  // Step 2: Add subtasks
  if (taskData.subtasks && taskData.subtasks.length > 0) {
    for (const subtask of taskData.subtasks) {
      await fetch(`${API_BASE_URL}/cards/${cardId}/subtasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AUTH_TOKEN}`,
          'x-company-name': COMPANY_NAME
        },
        body: JSON.stringify({
          title: subtask.title,
          description: subtask.description,
          priority: subtask.priority || 'medium'
        })
      });
    }
  }
  
  return { success: true, card: cardData.data };
}
```

### Workflow 3: Search and Update Cards

```javascript
async function searchAndUpdateCards(searchQuery, updates) {
  // Step 1: Search for cards
  const searchResponse = await fetch(
    `${API_BASE_URL}/search?q=${encodeURIComponent(searchQuery)}`,
    {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'x-company-name': COMPANY_NAME
      }
    }
  );
  
  const searchData = await searchResponse.json();
  const cards = searchData.data.cards;
  
  // Step 2: Update each found card
  const results = [];
  for (const card of cards) {
    const updateResponse = await fetch(`${API_BASE_URL}/cards/${card._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'x-company-name': COMPANY_NAME
      },
      body: JSON.stringify(updates)
    });
    
    const updateData = await updateResponse.json();
    results.push(updateData.data);
  }
  
  return { success: true, updatedCards: results };
}
```

### Workflow 4: Get Project Analytics

```javascript
async function getProjectAnalytics(boardId) {
  const response = await fetch(`${API_BASE_URL}/analytics/board/${boardId}`, {
    headers: {
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      'x-company-name': COMPANY_NAME
    }
  });
  
  const data = await response.json();
  
  if (data.success) {
    return {
      totalCards: data.data.overview.totalCards,
      completedCards: data.data.overview.completedCards,
      completionRate: data.data.overview.completionRate,
      cardsByList: data.data.cardsByList,
      cardsByPriority: data.data.cardsByPriority,
      cardsByAssignee: data.data.cardsByAssignee
    };
  }
  
  return null;
}
```

### Workflow 5: Manage Team Members

```javascript
async function manageTeamMembers() {
  // Get all users
  const usersResponse = await fetch(`${API_BASE_URL}/users`, {
    headers: {
      'Authorization': `Bearer ${AUTH_TOKEN}`,
      'x-company-name': COMPANY_NAME
    }
  });
  
  const usersData = await usersResponse.json();
  const users = usersData.data.users;
  
  // Add member to board
  async function addMemberToBoard(boardId, userId, role = 'member') {
    const response = await fetch(`${API_BASE_URL}/boards/${boardId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'x-company-name': COMPANY_NAME
      },
      body: JSON.stringify({ userId, role })
    });
    
    return await response.json();
  }
  
  return { users, addMemberToBoard };
}
```

---

## 📚 Complete API Reference

### Board Operations

#### Create Board
```javascript
POST /api/boards
Body: {
  title: "Project Name",
  description: "Project description",
  color: "#6366f1",
  visibility: "private" // or "public"
}
```

#### Get All Boards
```javascript
GET /api/boards
```

#### Get Single Board
```javascript
GET /api/boards/:id
```

#### Update Board
```javascript
PUT /api/boards/:id
Body: {
  title: "Updated Name",
  description: "Updated description"
}
```

#### Delete Board
```javascript
DELETE /api/boards/:id
```

#### Add Board Member
```javascript
POST /api/boards/:id/members
Body: {
  userId: "user_id",
  role: "member" // or "admin"
}
```

### List Operations

#### Create List
```javascript
POST /api/lists/board/:boardId
Body: {
  title: "List Name",
  position: 0
}
```

#### Get Board Lists
```javascript
GET /api/lists/board/:boardId
```

#### Update List
```javascript
PUT /api/lists/:id
Body: {
  title: "Updated Name",
  position: 1
}
```

#### Delete List
```javascript
DELETE /api/lists/:id
```

### Card Operations

#### Create Card
```javascript
POST /api/cards/list/:listId
Body: {
  title: "Card Title",
  description: "Card description",
  priority: "high", // low, medium, high
  dueDate: "2026-12-31",
  assignedTo: ["userId1", "userId2"],
  labels: ["bug", "urgent"],
  estimatedHours: 8
}
```

#### Get List Cards
```javascript
GET /api/cards/list/:listId
```

#### Get Single Card
```javascript
GET /api/cards/:id
```

#### Update Card
```javascript
PUT /api/cards/:id
Body: {
  title: "Updated Title",
  description: "Updated description",
  priority: "medium"
}
```

#### Move Card
```javascript
PATCH /api/cards/:id/move
Body: {
  listId: "new_list_id",
  position: 0
}
```

#### Delete Card
```javascript
DELETE /api/cards/:id
```

#### Add Comment
```javascript
POST /api/cards/:id/comments
Body: {
  text: "Comment text"
}
```

#### Add Attachment
```javascript
POST /api/cards/:id/attachments
Body: FormData with file
```

#### Add Subtask
```javascript
POST /api/cards/:id/subtasks
Body: {
  title: "Subtask title",
  description: "Subtask description",
  priority: "medium"
}
```

#### Toggle Subtask
```javascript
PATCH /api/cards/:id/subtasks/:subtaskId/toggle
```

### Search Operations

#### Global Search
```javascript
GET /api/search?q=search_term
```

#### Advanced Search
```javascript
POST /api/search/advanced
Body: {
  query: "search term",
  boardId: "board_id",
  priority: "high",
  assignee: "user_id",
  labels: ["bug", "urgent"]
}
```

### Analytics Operations

#### Get Board Analytics
```javascript
GET /api/analytics/board/:boardId
```

#### Get User Statistics
```javascript
GET /api/analytics/users
```

### Activity Operations

#### Get Board Activities
```javascript
GET /api/activities/board/:boardId?limit=50&skip=0
```

#### Get All Activities
```javascript
GET /api/activities?limit=50&skip=0
```

#### Get Activity Statistics
```javascript
GET /api/activities/stats
```

### User Operations

#### Get All Users
```javascript
GET /api/users
```

#### Get User by ID
```javascript
GET /api/users/:id
```

#### Update User
```javascript
PUT /api/users/:id
Body: {
  firstName: "John",
  lastName: "Doe",
  department: "Engineering"
}
```

---

## ⚠️ Error Handling

### Standard Error Response

```javascript
{
  "success": false,
  "error": "Error message description"
}
```

### Common Error Codes

- `400` - Bad Request (invalid data)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

### Error Handling Example

```javascript
async function safeApiCall(url, options) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    if (!data.success) {
      console.error('API Error:', data.error);
      return { success: false, error: data.error };
    }
    
    return { success: true, data: data.data };
  } catch (error) {
    console.error('Network Error:', error);
    return { success: false, error: error.message };
  }
}
```

---

## 💡 Best Practices

### 1. Token Management

```javascript
// Store token securely
function storeToken(token) {
  // In Node.js environment
  process.env.AUTH_TOKEN = token;
  
  // Or use a secure storage mechanism
  // Never expose tokens in logs or client-side code
}

// Refresh token before expiry (12 hours)
function scheduleTokenRefresh() {
  setTimeout(async () => {
    // Re-login to get new token
    await login(email, password);
  }, 11 * 60 * 60 * 1000); // 11 hours
}
```

### 2. Rate Limiting

```javascript
// Respect rate limits: 100 requests per 15 minutes
const rateLimiter = {
  requests: [],
  maxRequests: 100,
  timeWindow: 15 * 60 * 1000, // 15 minutes
  
  canMakeRequest() {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.timeWindow);
    return this.requests.length < this.maxRequests;
  },
  
  recordRequest() {
    this.requests.push(Date.now());
  }
};

async function makeApiCall(url, options) {
  if (!rateLimiter.canMakeRequest()) {
    await new Promise(resolve => setTimeout(resolve, 60000)); // Wait 1 minute
  }
  
  rateLimiter.recordRequest();
  return await fetch(url, options);
}
```

### 3. Batch Operations

```javascript
// Instead of creating cards one by one
async function createMultipleCards(listId, cards) {
  const promises = cards.map(card => 
    fetch(`${API_BASE_URL}/cards/list/${listId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'x-company-name': COMPANY_NAME
      },
      body: JSON.stringify(card)
    })
  );
  
  const responses = await Promise.all(promises);
  const results = await Promise.all(responses.map(r => r.json()));
  
  return results;
}
```

### 4. Data Validation

```javascript
function validateCardData(cardData) {
  const errors = [];
  
  if (!cardData.title || cardData.title.trim().length === 0) {
    errors.push('Title is required');
  }
  
  if (cardData.priority && !['low', 'medium', 'high'].includes(cardData.priority)) {
    errors.push('Invalid priority value');
  }
  
  if (cardData.dueDate && new Date(cardData.dueDate) < new Date()) {
    errors.push('Due date cannot be in the past');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
```

### 5. Logging and Monitoring

```javascript
class ApiLogger {
  static log(action, data) {
    console.log(`[${new Date().toISOString()}] ${action}:`, JSON.stringify(data, null, 2));
  }
  
  static error(action, error) {
    console.error(`[${new Date().toISOString()}] ERROR in ${action}:`, error);
  }
  
  static success(action, result) {
    console.log(`[${new Date().toISOString()}] SUCCESS ${action}:`, result);
  }
}

// Usage
ApiLogger.log('Creating board', { title: 'New Project' });
```

---

## 🎯 Complete Example: AI Agent Task Manager

```javascript
class KanbanAIAgent {
  constructor(apiUrl, companyName) {
    this.apiUrl = apiUrl;
    this.companyName = companyName;
    this.token = null;
    this.user = null;
  }
  
  async login(email, password) {
    const response = await fetch(`${this.apiUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-company-name': this.companyName
      },
      body: JSON.stringify({ email, password, companyName: this.companyName })
    });
    
    const data = await response.json();
    if (data.success) {
      this.token = data.data.token;
      this.user = data.data.user;
      return true;
    }
    return false;
  }
  
  async createProject(name, description, tasks) {
    // Create board
    const board = await this.apiCall('POST', '/boards', {
      title: name,
      description,
      color: '#6366f1'
    });
    
    // Create lists
    const todoList = await this.apiCall('POST', `/lists/board/${board._id}`, {
      title: 'To Do',
      position: 0
    });
    
    // Create tasks
    for (const task of tasks) {
      await this.apiCall('POST', `/cards/list/${todoList._id}`, task);
    }
    
    return board;
  }
  
  async apiCall(method, endpoint, body = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`,
        'x-company-name': this.companyName
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${this.apiUrl}${endpoint}`, options);
    const data = await response.json();
    
    return data.success ? data.data : null;
  }
}

// Usage
const agent = new KanbanAIAgent('https://bffkanban.quantanova.ai/api', 'mycompany');
await agent.login('ai@mycompany.com', 'password123');

await agent.createProject('AI Project', 'Automated project management', [
  { title: 'Task 1', description: 'First task', priority: 'high' },
  { title: 'Task 2', description: 'Second task', priority: 'medium' }
]);
```

---

## 📞 Support

For API support or questions:
- Review this documentation
- Check error messages carefully
- Verify authentication headers
- Ensure company name matches your database

---

**Last Updated:** 2026-02-13  
**API Version:** 1.0.0  
**Compatible with:** All AI agents and automation tools
