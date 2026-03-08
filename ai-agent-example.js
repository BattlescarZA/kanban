#!/usr/bin/env node
/**
 * AI Agent Example for Quanta Kanban Platform (Node.js)
 * This script demonstrates how an AI agent can interact with the Kanban API
 */

const axios = require('axios');

class KanbanAIAgent {
  /**
   * Initialize the AI Agent
   * @param {string} baseUrl - API base URL (e.g., 'http://localhost:14888/api')
   * @param {string} companyName - Your company identifier
   */
  constructor(baseUrl, companyName) {
    this.baseUrl = baseUrl;
    this.companyName = companyName;
    this.token = null;
    this.userId = null;
  }

  /**
   * Get request headers with authentication
   * @returns {Object} Headers object
   */
  _headers() {
    const headers = {
      'Content-Type': 'application/json',
      'x-company-name': this.companyName
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  /**
   * Register a new user
   * @param {string} name - User's full name
   * @param {string} email - User's email address
   * @param {string} password - User's password
   * @param {string} role - User role (Admin, Manager, Member)
   * @returns {Promise<Object>} Registration response
   */
  async register(name, email, password, role = 'Admin') {
    try {
      const response = await axios.post(
        `${this.baseUrl}/auth/register`,
        {
          name,
          email,
          password,
          role,
          department: 'AI Automation'
        },
        { headers: this._headers() }
      );

      if (response.data.success) {
        this.token = response.data.data.token;
        this.userId = response.data.data.user._id;
        console.log(`✅ Registered successfully as ${name}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Registration failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Login and get authentication token
   * @param {string} email - User's email
   * @param {string} password - User's password
   * @returns {Promise<Object>} Login response
   */
  async login(email, password) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/auth/login`,
        { email, password },
        { headers: this._headers() }
      );

      if (response.data.success) {
        this.token = response.data.data.token;
        this.userId = response.data.data.user._id;
        console.log(`✅ Logged in successfully as ${response.data.data.user.name}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Login failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create a new board
   * @param {string} title - Board title
   * @param {string} description - Board description
   * @param {string} color - Board color (hex)
   * @param {string} icon - Board icon (emoji)
   * @returns {Promise<Object>} Created board data
   */
  async createBoard(title, description = '', color = '#4A90E2', icon = '📋') {
    try {
      const response = await axios.post(
        `${this.baseUrl}/boards`,
        {
          title,
          description,
          color,
          icon,
          visibility: 'private'
        },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Created board: ${title}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Create board failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get all boards
   * @returns {Promise<Array>} List of boards
   */
  async getBoards() {
    try {
      const response = await axios.get(
        `${this.baseUrl}/boards`,
        { headers: this._headers() }
      );

      if (response.data.success) {
        const boards = response.data.data || [];
        console.log(`📋 Found ${boards.length} board(s)`);
        return boards;
      }

      return [];
    } catch (error) {
      console.error('❌ Get boards failed:', error.response?.data || error.message);
      return [];
    }
  }

  /**
   * Create a list (column) in a board
   * @param {string} boardId - Board ID
   * @param {string} title - List title
   * @param {number} position - List position
   * @returns {Promise<Object>} Created list data
   */
  async createList(boardId, title, position = 0) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/lists/board/${boardId}`,
        { title, position },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Created list: ${title}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Create list failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create a card (task/ticket)
   * @param {string} listId - List ID
   * @param {string} title - Card title
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} Created card data
   */
  async createCard(listId, title, options = {}) {
    try {
      const data = {
        title,
        description: options.description || '',
        priority: options.priority || 'medium'
      };

      if (options.dueDate) data.dueDate = options.dueDate;
      if (options.labels) data.labels = options.labels;
      if (options.assignedTo) data.assignedTo = options.assignedTo;

      const response = await axios.post(
        `${this.baseUrl}/cards/list/${listId}`,
        data,
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Created card: ${title}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Create card failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get all cards in a board
   * @param {string} boardId - Board ID
   * @returns {Promise<Array>} List of cards
   */
  async getCardsByBoard(boardId) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/cards/board/${boardId}`,
        { headers: this._headers() }
      );

      if (response.data.success) {
        const cards = response.data.data || [];
        console.log(`🎫 Found ${cards.length} card(s)`);
        return cards;
      }

      return [];
    } catch (error) {
      console.error('❌ Get cards failed:', error.response?.data || error.message);
      return [];
    }
  }

  /**
   * Move a card to a different list
   * @param {string} cardId - Card ID
   * @param {string} listId - Target list ID
   * @param {number} position - Position in the list
   * @returns {Promise<Object>} Updated card data
   */
  async moveCard(cardId, listId, position = 0) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/cards/${cardId}/move`,
        { listId, position },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Moved card to new list`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Move card failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Update card priority
   * @param {string} cardId - Card ID
   * @param {string} priority - New priority (low, medium, high, urgent)
   * @returns {Promise<Object>} Updated card data
   */
  async updateCardPriority(cardId, priority) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/cards/${cardId}/priority`,
        { priority },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Updated card priority to ${priority}`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Update priority failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Add a comment to a card
   * @param {string} cardId - Card ID
   * @param {string} text - Comment text
   * @returns {Promise<Object>} Updated card data
   */
  async addComment(cardId, text) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/cards/${cardId}/comments`,
        { text },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Added comment to card`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Add comment failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Add a checklist item to a card
   * @param {string} cardId - Card ID
   * @param {string} text - Checklist item text
   * @returns {Promise<Object>} Updated card data
   */
  async addChecklistItem(cardId, text) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/cards/${cardId}/checklist`,
        { text },
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Added checklist item`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Add checklist item failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Archive (close) a card
   * @param {string} cardId - Card ID
   * @returns {Promise<Object>} Updated card data
   */
  async archiveCard(cardId) {
    try {
      const response = await axios.patch(
        `${this.baseUrl}/cards/${cardId}/archive`,
        {},
        { headers: this._headers() }
      );

      if (response.data.success) {
        console.log(`✅ Archived card`);
      }

      return response.data;
    } catch (error) {
      console.error('❌ Archive card failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Find all overdue tasks in a board
   * @param {string} boardId - Board ID
   * @returns {Promise<Array>} List of overdue cards
   */
  async findOverdueTasks(boardId) {
    const cards = await this.getCardsByBoard(boardId);
    const now = new Date();

    const overdue = cards.filter(card => {
      if (card.dueDate && !card.isArchived) {
        const dueDate = new Date(card.dueDate);
        return dueDate < now;
      }
      return false;
    });

    console.log(`⚠️  Found ${overdue.length} overdue task(s)`);
    return overdue;
  }

  /**
   * Automatically update priority for overdue tasks
   * @param {string} boardId - Board ID
   */
  async autoPrioritizeOverdueTasks(boardId) {
    const overdueTasks = await this.findOverdueTasks(boardId);

    for (const task of overdueTasks) {
      // Update priority to urgent
      await this.updateCardPriority(task._id, 'urgent');

      // Add comment
      await this.addComment(
        task._id,
        '🤖 AI Agent: This task is overdue. Priority automatically updated to urgent.'
      );
    }

    console.log(`✅ Auto-prioritized ${overdueTasks.length} overdue task(s)`);
  }
}

/**
 * Example usage of the AI Agent
 */
async function main() {
  // Initialize agent
  const agent = new KanbanAIAgent(
    'http://localhost:14888/api',
    'mycompany'
  );

  try {
    // Login (or register if first time)
    try {
      await agent.login('ai-agent@mycompany.com', 'secure_password_123');
    } catch (error) {
      await agent.register('AI Agent', 'ai-agent@mycompany.com', 'secure_password_123', 'Admin');
    }

    // Create a project board
    const boardResult = await agent.createBoard(
      'AI Automation Project',
      'Automated task management by AI Agent',
      '#4A90E2',
      '🤖'
    );
    const boardId = boardResult.data._id;

    // Create lists (columns)
    const lists = {};
    const listNames = ['To Do', 'In Progress', 'Done'];
    
    for (let i = 0; i < listNames.length; i++) {
      const listResult = await agent.createList(boardId, listNames[i], i);
      lists[listNames[i]] = listResult.data._id;
    }

    // Create tasks
    const tasks = [
      {
        title: 'Setup development environment',
        description: 'Install required tools and dependencies',
        priority: 'high',
        labels: ['Setup', 'Infrastructure']
      },
      {
        title: 'Implement core features',
        description: 'Build the main functionality',
        priority: 'medium',
        labels: ['Development', 'Feature']
      },
      {
        title: 'Write unit tests',
        description: 'Create comprehensive test coverage',
        priority: 'medium',
        labels: ['Testing', 'Quality']
      },
      {
        title: 'Deploy to production',
        description: 'Deploy the application to production environment',
        priority: 'low',
        labels: ['Deployment', 'Production']
      }
    ];

    const cardIds = [];
    for (const task of tasks) {
      // Set due date 7 days from now
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);

      const cardResult = await agent.createCard(lists['To Do'], task.title, {
        description: task.description,
        priority: task.priority,
        dueDate: dueDate.toISOString(),
        labels: task.labels
      });
      cardIds.push(cardResult.data._id);
    }

    // Simulate workflow: Move first task to "In Progress"
    console.log('\n🔄 Simulating workflow...');
    await agent.moveCard(cardIds[0], lists['In Progress']);
    await agent.addComment(cardIds[0], '🤖 AI Agent: Started working on this task');

    // Add checklist items
    await agent.addChecklistItem(cardIds[0], 'Install Node.js');
    await agent.addChecklistItem(cardIds[0], 'Install MongoDB');
    await agent.addChecklistItem(cardIds[0], 'Clone repository');

    // Complete first task
    await agent.moveCard(cardIds[0], lists['Done']);
    await agent.addComment(cardIds[0], '🤖 AI Agent: Task completed successfully');
    await agent.archiveCard(cardIds[0]);

    // Check for overdue tasks and auto-prioritize
    console.log('\n🔍 Checking for overdue tasks...');
    await agent.autoPrioritizeOverdueTasks(boardId);

    // Get all cards and display summary
    console.log('\n📊 Project Summary:');
    const cards = await agent.getCardsByBoard(boardId);

    const statusCounts = { 'To Do': 0, 'In Progress': 0, 'Done': 0 };
    for (const card of cards) {
      const listTitle = card.list?.title || 'Unknown';
      if (listTitle in statusCounts) {
        statusCounts[listTitle]++;
      }
    }

    console.log(`  To Do: ${statusCounts['To Do']}`);
    console.log(`  In Progress: ${statusCounts['In Progress']}`);
    console.log(`  Done: ${statusCounts['Done']}`);
    console.log(`  Total: ${cards.length}`);

    console.log('\n✅ AI Agent workflow completed successfully!');

  } catch (error) {
    console.error('\n❌ Error in main workflow:', error.message);
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  main();
}

module.exports = KanbanAIAgent;
