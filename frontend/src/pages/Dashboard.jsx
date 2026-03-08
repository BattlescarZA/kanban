import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiGrid, FiStar } from 'react-icons/fi';
import { toast } from 'react-toastify';
import useBoardStore from '../store/useBoardStore';
import useAuthStore from '../store/useAuthStore';
import './Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { boards, fetchBoards, createBoard, loading } = useBoardStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBoard, setNewBoard] = useState({
    title: '',
    description: '',
    color: '#3498db',
    icon: '📋'
  });

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    
    const result = await createBoard(newBoard);
    
    if (result.success) {
      toast.success('Board created successfully!');
      setShowCreateModal(false);
      setNewBoard({ title: '', description: '', color: '#3498db', icon: '📋' });
    } else {
      toast.error(result.error || 'Failed to create board');
    }
  };

  const icons = ['📋', '🎯', '💼', '🚀', '📊', '✅', '🔥', '⚡', '🎨', '📱'];
  const colors = ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c', '#34495e'];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Welcome back, {user?.firstName}! 👋</h1>
          <p>Manage your projects and teams efficiently</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <FiPlus /> Create Board
        </button>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <FiGrid className="stat-icon" />
          <div>
            <h3>{boards.length}</h3>
            <p>Total Boards</p>
          </div>
        </div>
        <div className="stat-card">
          <FiStar className="stat-icon" />
          <div>
            <h3>{boards.filter(b => b.isFavorite).length}</h3>
            <p>Favorites</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="spinner"></div>
      ) : (
        <div className="boards-grid">
          {boards.map((board) => (
            <div
              key={board._id}
              className="board-card"
              style={{ borderLeft: `4px solid ${board.color}` }}
              onClick={(e) => {
                e.stopPropagation();
                console.log('Navigating to board:', board._id, 'Title:', board.title);
                navigate(`/board/${board._id}`);
              }}
            >
              <div className="board-card-header">
                <span className="board-icon">{board.icon}</span>
                <h3>{board.title}</h3>
              </div>
              {board.description && (
                <p className="board-description">{board.description}</p>
              )}
              <div className="board-card-footer">
                <span className="board-members">
                  {board.members?.length || 0} members
                </span>
                {board.isFavorite && <FiStar className="favorite-icon" />}
              </div>
            </div>
          ))}
        </div>
      )}

      {boards.length === 0 && !loading && (
        <div className="empty-state">
          <FiGrid size={64} />
          <h2>No boards yet</h2>
          <p>Create your first board to get started</p>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <FiPlus /> Create Board
          </button>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Create New Board</h2>
            <form onSubmit={handleCreateBoard}>
              <div className="input-group">
                <label>Board Title</label>
                <input
                  type="text"
                  value={newBoard.title}
                  onChange={(e) => setNewBoard({ ...newBoard, title: e.target.value })}
                  required
                  placeholder="Enter board title"
                />
              </div>

              <div className="input-group">
                <label>Description (Optional)</label>
                <textarea
                  value={newBoard.description}
                  onChange={(e) => setNewBoard({ ...newBoard, description: e.target.value })}
                  placeholder="Enter board description"
                  rows="3"
                />
              </div>

              <div className="input-group">
                <label>Icon</label>
                <div className="icon-picker">
                  {icons.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      className={`icon-option ${newBoard.icon === icon ? 'selected' : ''}`}
                      onClick={() => setNewBoard({ ...newBoard, icon })}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label>Color</label>
                <div className="color-picker">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-option ${newBoard.color === color ? 'selected' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setNewBoard({ ...newBoard, color })}
                    />
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
