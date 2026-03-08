import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiX, FiFolder, FiFileText, FiUser } from 'react-icons/fi';
import { searchAPI } from '../services/api';
import { toast } from 'react-toastify';
import './GlobalSearch.css';

const GlobalSearch = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState('all');
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Load recent searches from localStorage
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.trim().length > 0) {
      const debounce = setTimeout(() => {
        performSearch();
      }, 300);
      return () => clearTimeout(debounce);
    } else {
      setResults(null);
    }
  }, [query, selectedType]);

  const performSearch = async () => {
    try {
      setLoading(true);
      const response = await searchAPI.globalSearch(query, selectedType);
      setResults(response.data.data);
      
      // Save to recent searches
      const newRecent = [
        query,
        ...recentSearches.filter(s => s !== query)
      ].slice(0, 5);
      setRecentSearches(newRecent);
      localStorage.setItem('recentSearches', JSON.stringify(newRecent));
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResultClick = (type, item) => {
    if (type === 'boards') {
      navigate(`/board/${item._id}`);
    } else if (type === 'cards') {
      navigate(`/board/${item.board._id}`);
    } else if (type === 'users') {
      // Could navigate to user profile if implemented
      toast.info(`User: ${item.name}`);
    }
    onClose();
  };

  const handleRecentSearchClick = (search) => {
    setQuery(search);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  if (!isOpen) return null;

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-header">
          <FiSearch className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search boards, cards, users..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="search-input"
          />
          <button onClick={onClose} className="search-close">
            <FiX />
          </button>
        </div>

        <div className="search-filters">
          <button
            className={`filter-btn ${selectedType === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedType('all')}
          >
            All
          </button>
          <button
            className={`filter-btn ${selectedType === 'boards' ? 'active' : ''}`}
            onClick={() => setSelectedType('boards')}
          >
            <FiFolder /> Boards
          </button>
          <button
            className={`filter-btn ${selectedType === 'cards' ? 'active' : ''}`}
            onClick={() => setSelectedType('cards')}
          >
            <FiFileText /> Cards
          </button>
          <button
            className={`filter-btn ${selectedType === 'users' ? 'active' : ''}`}
            onClick={() => setSelectedType('users')}
          >
            <FiUser /> Users
          </button>
        </div>

        <div className="search-results">
          {loading && (
            <div className="search-loading">
              <div className="spinner"></div>
              <p>Searching...</p>
            </div>
          )}

          {!loading && !results && query.trim().length === 0 && recentSearches.length > 0 && (
            <div className="recent-searches">
              <div className="recent-header">
                <h4>Recent Searches</h4>
                <button onClick={clearRecentSearches} className="clear-btn">
                  Clear
                </button>
              </div>
              {recentSearches.map((search, index) => (
                <div
                  key={index}
                  className="recent-item"
                  onClick={() => handleRecentSearchClick(search)}
                >
                  <FiSearch />
                  <span>{search}</span>
                </div>
              ))}
            </div>
          )}

          {!loading && results && (
            <>
              {results.boards && results.boards.length > 0 && (
                <div className="result-section">
                  <h4 className="result-title">
                    <FiFolder /> Boards ({results.boards.length})
                  </h4>
                  {results.boards.map((board) => (
                    <div
                      key={board._id}
                      className="result-item"
                      onClick={() => handleResultClick('boards', board)}
                    >
                      <div className="result-icon" style={{ backgroundColor: board.color || '#6366f1' }}>
                        {board.icon || '📋'}
                      </div>
                      <div className="result-content">
                        <div className="result-name">{board.title}</div>
                        {board.description && (
                          <div className="result-description">{board.description}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.cards && results.cards.length > 0 && (
                <div className="result-section">
                  <h4 className="result-title">
                    <FiFileText /> Cards ({results.cards.length})
                  </h4>
                  {results.cards.map((card) => (
                    <div
                      key={card._id}
                      className="result-item"
                      onClick={() => handleResultClick('cards', card)}
                    >
                      <div className="result-icon card-icon">
                        <FiFileText />
                      </div>
                      <div className="result-content">
                        <div className="result-name">{card.title}</div>
                        <div className="result-meta">
                          <span className="board-name">{card.board?.title}</span>
                          {card.priority && (
                            <span className={`priority-badge ${card.priority}`}>
                              {card.priority}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.users && results.users.length > 0 && (
                <div className="result-section">
                  <h4 className="result-title">
                    <FiUser /> Users ({results.users.length})
                  </h4>
                  {results.users.map((user) => (
                    <div
                      key={user._id}
                      className="result-item"
                      onClick={() => handleResultClick('users', user)}
                    >
                      <div className="result-icon user-icon">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="result-content">
                        <div className="result-name">{user.name}</div>
                        <div className="result-description">{user.email}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.total === 0 && (
                <div className="no-results">
                  <FiSearch size={48} />
                  <h3>No results found</h3>
                  <p>Try searching with different keywords</p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="search-footer">
          <div className="search-hint">
            <kbd>↑</kbd> <kbd>↓</kbd> to navigate
            <span className="separator">•</span>
            <kbd>Enter</kbd> to select
            <span className="separator">•</span>
            <kbd>Esc</kbd> to close
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;
