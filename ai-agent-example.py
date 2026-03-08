#!/usr/bin/env python3
"""
AI Agent Example for Quanta Kanban Platform
This script demonstrates how an AI agent can interact with the Kanban API
"""

import requests
import json
from datetime import datetime, timedelta
from typing import Optional, Dict, List

class KanbanAIAgent:
    """AI Agent for interacting with Quanta Kanban Platform"""
    
    def __init__(self, base_url: str, company_name: str):
        """
        Initialize the AI Agent
        
        Args:
            base_url: API base URL (e.g., 'http://localhost:14888/api')
            company_name: Your company identifier
        """
        self.base_url = base_url
        self.company_name = company_name
        self.token: Optional[str] = None
        self.user_id: Optional[str] = None
        
    def _headers(self) -> Dict[str, str]:
        """Get request headers with authentication"""
        headers = {
            'Content-Type': 'application/json',
            'x-company-name': self.company_name
        }
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        return headers
    
    def register(self, name: str, email: str, password: str, role: str = 'Admin') -> Dict:
        """
        Register a new user
        
        Args:
            name: User's full name
            email: User's email address
            password: User's password
            role: User role (Admin, Manager, Member)
            
        Returns:
            Registration response with token and user data
        """
        url = f'{self.base_url}/auth/register'
        data = {
            'name': name,
            'email': email,
            'password': password,
            'role': role,
            'department': 'AI Automation'
        }
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            self.token = result['data']['token']
            self.user_id = result['data']['user']['_id']
            print(f"✅ Registered successfully as {name}")
        
        return result
    
    def login(self, email: str, password: str) -> Dict:
        """
        Login and get authentication token
        
        Args:
            email: User's email
            password: User's password
            
        Returns:
            Login response with token and user data
        """
        url = f'{self.base_url}/auth/login'
        data = {
            'email': email,
            'password': password
        }
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            self.token = result['data']['token']
            self.user_id = result['data']['user']['_id']
            print(f"✅ Logged in successfully as {result['data']['user']['name']}")
        
        return result
    
    def create_board(self, title: str, description: str = '', color: str = '#4A90E2', icon: str = '📋') -> Dict:
        """
        Create a new board
        
        Args:
            title: Board title
            description: Board description
            color: Board color (hex)
            icon: Board icon (emoji)
            
        Returns:
            Created board data
        """
        url = f'{self.base_url}/boards'
        data = {
            'title': title,
            'description': description,
            'color': color,
            'icon': icon,
            'visibility': 'private'
        }
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Created board: {title}")
        
        return result
    
    def get_boards(self) -> List[Dict]:
        """Get all boards"""
        url = f'{self.base_url}/boards'
        response = requests.get(url, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            boards = result.get('data', [])
            print(f"📋 Found {len(boards)} board(s)")
            return boards
        
        return []
    
    def create_list(self, board_id: str, title: str, position: int = 0) -> Dict:
        """
        Create a list (column) in a board
        
        Args:
            board_id: Board ID
            title: List title
            position: List position
            
        Returns:
            Created list data
        """
        url = f'{self.base_url}/lists/board/{board_id}'
        data = {
            'title': title,
            'position': position
        }
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Created list: {title}")
        
        return result
    
    def create_card(self, list_id: str, title: str, description: str = '', 
                   priority: str = 'medium', due_date: Optional[str] = None,
                   labels: Optional[List[str]] = None) -> Dict:
        """
        Create a card (task/ticket)
        
        Args:
            list_id: List ID
            title: Card title
            description: Card description
            priority: Priority (low, medium, high, urgent)
            due_date: Due date (ISO format)
            labels: List of labels
            
        Returns:
            Created card data
        """
        url = f'{self.base_url}/cards/list/{list_id}'
        data = {
            'title': title,
            'description': description,
            'priority': priority
        }
        
        if due_date:
            data['dueDate'] = due_date
        if labels:
            data['labels'] = labels
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Created card: {title}")
        
        return result
    
    def get_cards_by_board(self, board_id: str) -> List[Dict]:
        """Get all cards in a board"""
        url = f'{self.base_url}/cards/board/{board_id}'
        response = requests.get(url, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            cards = result.get('data', [])
            print(f"🎫 Found {len(cards)} card(s)")
            return cards
        
        return []
    
    def move_card(self, card_id: str, list_id: str, position: int = 0) -> Dict:
        """
        Move a card to a different list
        
        Args:
            card_id: Card ID
            list_id: Target list ID
            position: Position in the list
            
        Returns:
            Updated card data
        """
        url = f'{self.base_url}/cards/{card_id}/move'
        data = {
            'listId': list_id,
            'position': position
        }
        
        response = requests.patch(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Moved card to new list")
        
        return result
    
    def update_card_priority(self, card_id: str, priority: str) -> Dict:
        """
        Update card priority
        
        Args:
            card_id: Card ID
            priority: New priority (low, medium, high, urgent)
            
        Returns:
            Updated card data
        """
        url = f'{self.base_url}/cards/{card_id}/priority'
        data = {'priority': priority}
        
        response = requests.patch(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Updated card priority to {priority}")
        
        return result
    
    def add_comment(self, card_id: str, text: str) -> Dict:
        """
        Add a comment to a card
        
        Args:
            card_id: Card ID
            text: Comment text
            
        Returns:
            Updated card data
        """
        url = f'{self.base_url}/cards/{card_id}/comments'
        data = {'text': text}
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Added comment to card")
        
        return result
    
    def add_checklist_item(self, card_id: str, text: str) -> Dict:
        """
        Add a checklist item to a card
        
        Args:
            card_id: Card ID
            text: Checklist item text
            
        Returns:
            Updated card data
        """
        url = f'{self.base_url}/cards/{card_id}/checklist'
        data = {'text': text}
        
        response = requests.post(url, json=data, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Added checklist item")
        
        return result
    
    def archive_card(self, card_id: str) -> Dict:
        """Archive (close) a card"""
        url = f'{self.base_url}/cards/{card_id}/archive'
        response = requests.patch(url, headers=self._headers())
        result = response.json()
        
        if result.get('success'):
            print(f"✅ Archived card")
        
        return result
    
    def find_overdue_tasks(self, board_id: str) -> List[Dict]:
        """Find all overdue tasks in a board"""
        cards = self.get_cards_by_board(board_id)
        now = datetime.now()
        
        overdue = []
        for card in cards:
            if card.get('dueDate') and not card.get('isArchived'):
                due_date = datetime.fromisoformat(card['dueDate'].replace('Z', '+00:00'))
                if due_date < now:
                    overdue.append(card)
        
        print(f"⚠️  Found {len(overdue)} overdue task(s)")
        return overdue
    
    def auto_prioritize_overdue_tasks(self, board_id: str):
        """Automatically update priority for overdue tasks"""
        overdue_tasks = self.find_overdue_tasks(board_id)
        
        for task in overdue_tasks:
            # Update priority to urgent
            self.update_card_priority(task['_id'], 'urgent')
            
            # Add comment
            self.add_comment(
                task['_id'],
                f"🤖 AI Agent: This task is overdue. Priority automatically updated to urgent."
            )
        
        print(f"✅ Auto-prioritized {len(overdue_tasks)} overdue task(s)")


def main():
    """Example usage of the AI Agent"""
    
    # Initialize agent
    agent = KanbanAIAgent(
        base_url='http://localhost:14888/api',
        company_name='mycompany'
    )
    
    # Login (or register if first time)
    try:
        agent.login('ai-agent@mycompany.com', 'secure_password_123')
    except:
        agent.register('AI Agent', 'ai-agent@mycompany.com', 'secure_password_123', 'Admin')
    
    # Create a project board
    board_result = agent.create_board(
        title='AI Automation Project',
        description='Automated task management by AI Agent',
        color='#4A90E2',
        icon='🤖'
    )
    board_id = board_result['data']['_id']
    
    # Create lists (columns)
    lists = {}
    for i, list_name in enumerate(['To Do', 'In Progress', 'Done']):
        list_result = agent.create_list(board_id, list_name, i)
        lists[list_name] = list_result['data']['_id']
    
    # Create tasks
    tasks = [
        {
            'title': 'Setup development environment',
            'description': 'Install required tools and dependencies',
            'priority': 'high',
            'labels': ['Setup', 'Infrastructure']
        },
        {
            'title': 'Implement core features',
            'description': 'Build the main functionality',
            'priority': 'medium',
            'labels': ['Development', 'Feature']
        },
        {
            'title': 'Write unit tests',
            'description': 'Create comprehensive test coverage',
            'priority': 'medium',
            'labels': ['Testing', 'Quality']
        },
        {
            'title': 'Deploy to production',
            'description': 'Deploy the application to production environment',
            'priority': 'low',
            'labels': ['Deployment', 'Production']
        }
    ]
    
    card_ids = []
    for task in tasks:
        # Set due date 7 days from now
        due_date = (datetime.now() + timedelta(days=7)).isoformat()
        
        card_result = agent.create_card(
            list_id=lists['To Do'],
            title=task['title'],
            description=task['description'],
            priority=task['priority'],
            due_date=due_date,
            labels=task['labels']
        )
        card_ids.append(card_result['data']['_id'])
    
    # Simulate workflow: Move first task to "In Progress"
    print("\n🔄 Simulating workflow...")
    agent.move_card(card_ids[0], lists['In Progress'])
    agent.add_comment(card_ids[0], "🤖 AI Agent: Started working on this task")
    
    # Add checklist items
    agent.add_checklist_item(card_ids[0], "Install Node.js")
    agent.add_checklist_item(card_ids[0], "Install MongoDB")
    agent.add_checklist_item(card_ids[0], "Clone repository")
    
    # Complete first task
    agent.move_card(card_ids[0], lists['Done'])
    agent.add_comment(card_ids[0], "🤖 AI Agent: Task completed successfully")
    agent.archive_card(card_ids[0])
    
    # Check for overdue tasks and auto-prioritize
    print("\n🔍 Checking for overdue tasks...")
    agent.auto_prioritize_overdue_tasks(board_id)
    
    # Get all cards and display summary
    print("\n📊 Project Summary:")
    cards = agent.get_cards_by_board(board_id)
    
    status_counts = {'To Do': 0, 'In Progress': 0, 'Done': 0}
    for card in cards:
        list_title = card.get('list', {}).get('title', 'Unknown')
        if list_title in status_counts:
            status_counts[list_title] += 1
    
    print(f"  To Do: {status_counts['To Do']}")
    print(f"  In Progress: {status_counts['In Progress']}")
    print(f"  Done: {status_counts['Done']}")
    print(f"  Total: {len(cards)}")
    
    print("\n✅ AI Agent workflow completed successfully!")


if __name__ == '__main__':
    main()
