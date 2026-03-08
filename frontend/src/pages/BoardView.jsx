import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { FiPlus, FiMoreVertical, FiArrowLeft, FiTrash2, FiEdit, FiSave, FiX, FiSettings, FiImage, FiPaperclip, FiDownload, FiUserPlus, FiUsers } from 'react-icons/fi';
import { toast } from 'react-toastify';
import useBoardStore from '../store/useBoardStore';
import useAuthStore from '../store/useAuthStore';
import { userAPI, boardAPI, cardAPI } from '../services/api';
import './BoardView.css';

const BoardView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentBoard, lists, cards, fetchBoardById, createList, createCard, moveCard, deleteCard, updateCard, loading } = useBoardStore();
  
  const [showAddList, setShowAddList] = useState(false);
  const [showAddCard, setShowAddCard] = useState(null);
  const [newListTitle, setNewListTitle] = useState('');
  const [newCardTitle, setNewCardTitle] = useState('');
  const [selectedCard, setSelectedCard] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editedCard, setEditedCard] = useState(null);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [editedListTitle, setEditedListTitle] = useState('');
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [showManageMembers, setShowManageMembers] = useState(false);
  const [selectedUsersToAdd, setSelectedUsersToAdd] = useState([]);
  const [memberRole, setMemberRole] = useState('member');

  useEffect(() => {
    console.log('BoardView mounted with ID:', id);
    // Clear any previous board data before fetching new one
    useBoardStore.getState().clearCurrentBoard();
    fetchBoardById(id);
    fetchUsers();
    
    // Cleanup on unmount
    return () => {
      console.log('BoardView unmounting, clearing board data');
      useBoardStore.getState().clearCurrentBoard();
    };
  }, [id]);

  // Debug background image
  useEffect(() => {
    if (currentBoard) {
      console.log('Current Board:', currentBoard);
      console.log('Background Image:', currentBoard.backgroundImage);
      console.log('Background Image Length:', currentBoard.backgroundImage?.length);
    }
  }, [currentBoard]);

  const fetchUsers = async () => {
    try {
      const response = await userAPI.getAllUsers();
      setAvailableUsers(response.data.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleEditCard = (card) => {
    setEditMode(true);
    setEditedCard({
      ...card,
      assignedTo: card.assignedTo?.map(u => u._id) || []
    });
  };

  const handleSaveCard = async () => {
    if (!editedCard) return;

    const updateData = {
      title: editedCard.title,
      description: editedCard.description,
      priority: editedCard.priority,
      assignedTo: editedCard.assignedTo
    };

    const result = await updateCard(editedCard._id, updateData);
    if (result.success) {
      toast.success('Card updated!');
      setSelectedCard(result.data);
      setEditMode(false);
      setEditedCard(null);
    } else {
      toast.error(result.error || 'Failed to update card');
    }
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditedCard(null);
  };

  const toggleUserAssignment = (userId) => {
    setEditedCard(prev => ({
      ...prev,
      assignedTo: prev.assignedTo.includes(userId)
        ? prev.assignedTo.filter(id => id !== userId)
        : [...prev.assignedTo, userId]
    }));
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    const result = await createList(id, { title: newListTitle });
    if (result.success) {
      toast.success('List created!');
      setNewListTitle('');
      setShowAddList(false);
    } else {
      toast.error(result.error);
    }
  };

  const handleCreateCard = async (e, listId) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;

    const result = await createCard(listId, { title: newCardTitle });
    if (result.success) {
      toast.success('Card created!');
      setNewCardTitle('');
      setShowAddCard(null);
    } else {
      toast.error(result.error);
    }
  };

  const handleEditList = (list) => {
    setEditingList(list._id);
    setEditedListTitle(list.title);
  };

  const handleSaveList = async (listId) => {
    if (!editedListTitle.trim()) return;
    
    try {
      const result = await useBoardStore.getState().updateList(listId, { title: editedListTitle });
      if (result.success) {
        toast.success('List updated successfully');
        setEditingList(null);
        setEditedListTitle('');
      }
    } catch (error) {
      toast.error('Failed to update list');
    }
  };

  const handleCancelEditList = () => {
    setEditingList(null);
    setEditedListTitle('');
  };

  const handleDeleteList = async (listId) => {
    if (!window.confirm('Are you sure you want to delete this list? All cards in this list will be deleted.')) {
      return;
    }
    
    try {
      const result = await useBoardStore.getState().deleteList(listId);
      if (result.success) {
        toast.success('List deleted successfully');
      }
    } catch (error) {
      toast.error('Failed to delete list');
    }
  };

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const cardId = draggableId;
    const newListId = destination.droppableId;
    const newPosition = destination.index;

    await moveCard(cardId, newListId, newPosition);
  };

  const handleDeleteCard = async (cardId) => {
    if (window.confirm('Are you sure you want to delete this card?')) {
      const result = await deleteCard(cardId);
      if (result.success) {
        toast.success('Card deleted!');
        setSelectedCard(null);
      } else {
        toast.error(result.error);
      }
    }
  };

  const handleUploadAttachment = async (cardId, file) => {
    if (!file) return;

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setUploadingAttachment(true);
    try {
      const response = await cardAPI.uploadAttachment(cardId, file);
      if (response.data.success) {
        toast.success('Attachment uploaded successfully!');
        // Update the selected card with new attachment
        setSelectedCard(response.data.data);
        // Refresh board data
        await fetchBoardById(id);
      }
    } catch (error) {
      console.error('Upload attachment error:', error);
      toast.error(error.response?.data?.error || 'Failed to upload attachment');
    } finally {
      setUploadingAttachment(false);
      // Reset file input
      document.getElementById('attachment-upload').value = '';
    }
  };

  const handleDeleteAttachment = async (cardId, attachmentId) => {
    if (!window.confirm('Are you sure you want to delete this attachment?')) {
      return;
    }

    try {
      const response = await cardAPI.deleteAttachment(cardId, attachmentId);
      if (response.data.success) {
        toast.success('Attachment deleted successfully!');
        // Update the selected card
        setSelectedCard(response.data.data);
        // Refresh board data
        await fetchBoardById(id);
      }
    } catch (error) {
      console.error('Delete attachment error:', error);
      toast.error(error.response?.data?.error || 'Failed to delete attachment');
    }
  };

  const getCardsByList = (listId) => {
    return cards.filter(card => card.list === listId || card.list._id === listId)
      .sort((a, b) => a.position - b.position);
  };

  const handleBackgroundImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setUploadingImage(true);

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result;
        
        // Update board with background image
        const result = await boardAPI.updateBoard(id, { backgroundImage: base64Image });
        
        if (result.data.success) {
          toast.success('Background image updated!');
          await fetchBoardById(id); // Refresh board data
          setShowSettings(false);
        } else {
          toast.error('Failed to update background image');
        }
        setUploadingImage(false);
      };
      
      reader.onerror = () => {
        toast.error('Failed to read image file');
        setUploadingImage(false);
      };
      
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to upload background image');
      setUploadingImage(false);
    }
  };

  const handleRemoveBackground = async () => {
    try {
      const result = await boardAPI.updateBoard(id, { backgroundImage: null });
      if (result.data.success) {
        toast.success('Background image removed!');
        await fetchBoardById(id);
        setShowSettings(false);
      }
    } catch (error) {
      toast.error('Failed to remove background image');
    }
  };

  // Check if current user is admin or owner
  const isAdminOrOwner = () => {
    if (!currentBoard || !user) return false;
    const isOwner = currentBoard.owner?._id === user._id || currentBoard.owner === user._id;
    const isAdmin = currentBoard.members?.some(m =>
      (m.user?._id === user._id || m.user === user._id) && (m.role === 'admin' || m.role === 'owner')
    );
    return isOwner || isAdmin;
  };

  // Handle adding members to board
  const handleAddMembers = async () => {
    if (selectedUsersToAdd.length === 0) {
      toast.error('Please select at least one user');
      return;
    }

    try {
      for (const userId of selectedUsersToAdd) {
        await boardAPI.addMember(id, { userId, role: memberRole });
      }
      toast.success(`Added ${selectedUsersToAdd.length} member(s) successfully!`);
      setSelectedUsersToAdd([]);
      setMemberRole('member');
      setShowManageMembers(false);
      await fetchBoardById(id);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add members');
    }
  };

  // Handle removing member from board
  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) {
      return;
    }

    try {
      await boardAPI.removeMember(id, userId);
      toast.success('Member removed successfully!');
      await fetchBoardById(id);
    } catch (error) {
      toast.error('Failed to remove background image');
    }
  };

  if (loading) {
    return <div className="spinner"></div>;
  }

  if (!currentBoard) {
    return <div>Board not found</div>;
  }

  return (
    <div className="board-view" style={{
      backgroundImage: currentBoard.backgroundImage ? `url(${currentBoard.backgroundImage})` : 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }}>
      <div className="board-header">
        <div className="board-header-left">
          <button className="btn btn-outline" onClick={() => navigate('/')}>
            <FiArrowLeft /> Back
          </button>
          <span className="board-icon-large">{currentBoard.icon}</span>
          <div>
            <h1>{currentBoard.title}</h1>
            {currentBoard.description && <p>{currentBoard.description}</p>}
          </div>
        </div>
        <div className="board-header-right">
          {isAdminOrOwner() && (
            <button className="btn btn-outline" onClick={() => setShowManageMembers(true)} style={{ marginRight: '10px' }}>
              <FiUserPlus /> Manage Members
            </button>
          )}
          <button className="btn btn-outline" onClick={() => setShowSettings(true)}>
            <FiSettings /> Settings
          </button>
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="board-lists">
          {lists.map((list) => (
            <div key={list._id} className="list-container">
              <div className="list-header">
                {editingList === list._id ? (
                  <div style={{ display: 'flex', gap: '5px', flex: 1 }}>
                    <input
                      type="text"
                      value={editedListTitle}
                      onChange={(e) => setEditedListTitle(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveList(list._id)}
                      autoFocus
                      style={{ flex: 1, padding: '5px', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                    />
                    <button className="btn btn-success btn-sm" onClick={() => handleSaveList(list._id)}>
                      <FiSave />
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={handleCancelEditList}>
                      <FiX />
                    </button>
                  </div>
                ) : (
                  <>
                    <h3>{list.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span className="card-count">{getCardsByList(list._id).length}</span>
                      <button
                        className="btn-icon"
                        onClick={() => handleEditList(list)}
                        title="Edit list"
                      >
                        <FiEdit size={14} />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleDeleteList(list._id)}
                        title="Delete list"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>

              <Droppable droppableId={String(list._id)}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`list-cards ${snapshot.isDraggingOver ? 'dragging-over' : ''}`}
                  >
                    {getCardsByList(list._id).map((card, index) => (
                      <Draggable key={card._id} draggableId={String(card._id)} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`card-item ${snapshot.isDragging ? 'dragging' : ''}`}
                            onDoubleClick={() => setSelectedCard(card)}
                          >
                            <h4>{card.title}</h4>
                            {card.description && (
                              <p className="card-description">{card.description}</p>
                            )}
                            <div className="card-meta">
                              {card.priority && (
                                <span className={`priority-badge priority-${card.priority}`}>
                                  {card.priority}
                                </span>
                              )}
                              {card.assignedTo && card.assignedTo.length > 0 && (
                                <div className="card-avatars">
                                  {card.assignedTo.slice(0, 3).map((user) => (
                                    <div key={user._id} className="avatar-small" title={user.fullName}>
                                      {user.avatar ? (
                                        <img src={user.avatar} alt={user.fullName} />
                                      ) : (
                                        <span>{user.firstName?.[0]}{user.lastName?.[0]}</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              {showAddCard === list._id ? (
                <form onSubmit={(e) => handleCreateCard(e, list._id)} className="add-card-form">
                  <input
                    type="text"
                    value={newCardTitle}
                    onChange={(e) => setNewCardTitle(e.target.value)}
                    placeholder="Enter card title..."
                    autoFocus
                  />
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary btn-sm">Add</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddCard(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button className="add-card-btn" onClick={() => setShowAddCard(list._id)}>
                  <FiPlus /> Add Card
                </button>
              )}
            </div>
          ))}

          {showAddList ? (
            <div className="list-container add-list-form">
              <form onSubmit={handleCreateList}>
                <input
                  type="text"
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="Enter list title..."
                  autoFocus
                />
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary btn-sm">Add List</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddList(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <button className="add-list-btn" onClick={() => setShowAddList(true)}>
              <FiPlus /> Add List
            </button>
          )}
        </div>
      </DragDropContext>

      {selectedCard && (
        <div className="modal-overlay" onClick={() => { setSelectedCard(null); setEditMode(false); setEditedCard(null); }}>
          <div className="modal-content card-modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-modal-header">
              <h2>{editMode ? 'Edit Card' : selectedCard.title}</h2>
              <div className="modal-actions">
                {!editMode ? (
                  <>
                    <button className="btn btn-primary" onClick={() => handleEditCard(selectedCard)}>
                      <FiEdit /> Edit
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDeleteCard(selectedCard._id)}>
                      <FiTrash2 /> Delete
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-success" onClick={handleSaveCard}>
                      <FiSave /> Save
                    </button>
                    <button className="btn btn-outline" onClick={handleCancelEdit}>
                      <FiX /> Cancel
                    </button>
                  </>
                )}
              </div>
            </div>

            {editMode ? (
              <>
                <div className="card-section">
                  <label><strong>Title</strong></label>
                  <input
                    type="text"
                    className="input-group"
                    value={editedCard.title}
                    onChange={(e) => setEditedCard({ ...editedCard, title: e.target.value })}
                  />
                </div>

                <div className="card-section">
                  <label><strong>Description</strong></label>
                  <textarea
                    className="input-group"
                    rows="4"
                    value={editedCard.description || ''}
                    onChange={(e) => setEditedCard({ ...editedCard, description: e.target.value })}
                    placeholder="Add a description..."
                  />
                </div>

                <div className="card-section">
                  <label><strong>Priority</strong></label>
                  <select
                    className="input-group"
                    value={editedCard.priority}
                    onChange={(e) => setEditedCard({ ...editedCard, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div className="card-section">
                  <label><strong>Assign Users</strong></label>
                  <div className="user-selection">
                    {availableUsers.map((user) => (
                      <div key={user._id} className="user-checkbox">
                        <input
                          type="checkbox"
                          id={`user-${user._id}`}
                          checked={editedCard.assignedTo.includes(user._id)}
                          onChange={() => toggleUserAssignment(user._id)}
                        />
                        <label htmlFor={`user-${user._id}`}>
                          <div className="avatar-small">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.fullName} />
                            ) : (
                              <span>{user.firstName?.[0]}{user.lastName?.[0]}</span>
                            )}
                          </div>
                          <span>{user.fullName || `${user.firstName} ${user.lastName}`}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                {selectedCard.description && (
                  <div className="card-section">
                    <h3>Description</h3>
                    <p>{selectedCard.description}</p>
                  </div>
                )}

                <div className="card-section">
                  <h3>Details</h3>
                  <div className="card-details">
                    <div className="detail-item">
                      <strong>Priority:</strong>
                      <span className={`priority-badge priority-${selectedCard.priority}`}>
                        {selectedCard.priority}
                      </span>
                    </div>
                    {selectedCard.dueDate && (
                      <div className="detail-item">
                        <strong>Due Date:</strong>
                        <span>{new Date(selectedCard.dueDate).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedCard.assignedTo && selectedCard.assignedTo.length > 0 && (
                  <div className="card-section">
                    <h3>Assigned To</h3>
                    <div className="assigned-users">
                      {selectedCard.assignedTo.map((user) => (
                        <div key={user._id} className="user-item">
                          <div className="avatar-small">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.fullName} />
                            ) : (
                              <span>{user.firstName?.[0]}{user.lastName?.[0]}</span>
                            )}
                          </div>
                          <span>{user.fullName || `${user.firstName} ${user.lastName}`}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Attachments Section */}
                <div className="card-section">
                  <h3><FiPaperclip /> Attachments</h3>
                  
                  {selectedCard.attachments && selectedCard.attachments.length > 0 ? (
                    <div className="attachments-list">
                      {selectedCard.attachments.map((attachment) => (
                        <div key={attachment._id} className="attachment-item">
                          <div className="attachment-info">
                            <FiPaperclip />
                            <div className="attachment-details">
                              <a
                                href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:14888'}${attachment.url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="attachment-name"
                              >
                                {attachment.name}
                              </a>
                              <span className="attachment-meta">
                                {(attachment.size / 1024).toFixed(2)} KB • {new Date(attachment.uploadedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="attachment-actions">
                            <a
                              href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:14888'}${attachment.url}`}
                              download
                              className="btn-icon"
                              title="Download"
                            >
                              <FiDownload />
                            </a>
                            <button
                              className="btn-icon btn-danger"
                              onClick={() => handleDeleteAttachment(selectedCard._id, attachment._id)}
                              title="Delete"
                            >
                              <FiTrash2 />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No attachments yet</p>
                  )}

                  <div className="attachment-upload">
                    <input
                      type="file"
                      id="attachment-upload"
                      onChange={(e) => handleUploadAttachment(selectedCard._id, e.target.files[0])}
                      style={{ display: 'none' }}
                      disabled={uploadingAttachment}
                    />
                    <label htmlFor="attachment-upload" className="btn btn-outline" style={{ cursor: uploadingAttachment ? 'not-allowed' : 'pointer' }}>
                      <FiPaperclip /> {uploadingAttachment ? 'Uploading...' : 'Add Attachment'}
                    </label>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Board Settings Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="card-modal-header">
              <h2><FiSettings /> Board Settings</h2>
              <button className="btn btn-outline" onClick={() => setShowSettings(false)}>
                <FiX /> Close
              </button>
            </div>

            <div className="card-section">
              <label><strong><FiImage /> Background Image</strong></label>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Upload a custom background image for this board (JPG, PNG, WebP, GIF - max 2MB)
              </p>
              
              {currentBoard.backgroundImage && (
                <div style={{ marginBottom: '15px' }}>
                  <img
                    src={currentBoard.backgroundImage}
                    alt="Current background"
                    style={{
                      width: '100%',
                      maxHeight: '200px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      marginBottom: '10px'
                    }}
                  />
                  <button
                    className="btn btn-danger"
                    onClick={handleRemoveBackground}
                    style={{ width: '100%' }}
                  >
                    <FiTrash2 /> Remove Background
                  </button>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={handleBackgroundImageUpload}
                disabled={uploadingImage}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '2px dashed var(--border-color)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  backgroundColor: 'var(--bg-secondary)'
                }}
              />
              
              {uploadingImage && (
                <div style={{ marginTop: '10px', textAlign: 'center' }}>
                  <div className="spinner"></div>
                  <p>Uploading image...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manage Members Modal */}
      {showManageMembers && isAdminOrOwner() && (
        <div className="modal-overlay" onClick={() => setShowManageMembers(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="card-modal-header">
              <h2><FiUsers /> Manage Board Members</h2>
              <button className="btn btn-outline" onClick={() => setShowManageMembers(false)}>
                <FiX /> Close
              </button>
            </div>

            {/* Current Members */}
            <div className="card-section">
              <h3>Current Members ({currentBoard.members?.length || 0})</h3>
              <div style={{ marginTop: '15px' }}>
                {currentBoard.members?.map((member) => (
                  <div key={member.user?._id || member.user} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px',
                    borderBottom: '1px solid var(--border-color)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="avatar-small">
                        {member.user?.avatar ? (
                          <img src={member.user.avatar} alt={member.user.fullName} />
                        ) : (
                          <span>{member.user?.firstName?.[0]}{member.user?.lastName?.[0]}</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: '500' }}>
                          {member.user?.fullName || `${member.user?.firstName} ${member.user?.lastName}`}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {member.user?.email}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`priority-badge priority-${member.role === 'owner' ? 'high' : member.role === 'admin' ? 'medium' : 'low'}`}>
                        {member.role}
                      </span>
                      {member.role !== 'owner' && (
                        <button
                          className="btn-icon btn-danger"
                          onClick={() => handleRemoveMember(member.user?._id || member.user)}
                          title="Remove member"
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add New Members */}
            <div className="card-section">
              <h3><FiUserPlus /> Add New Members</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '15px' }}>
                Select users to add to this board
              </p>

              <div className="input-group">
                <label>Select Users</label>
                <div className="user-selection" style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px' }}>
                  {availableUsers
                    .filter(u => !currentBoard.members?.some(m => (m.user?._id || m.user) === u._id))
                    .map((user) => (
                      <div key={user._id} className="user-checkbox">
                        <input
                          type="checkbox"
                          id={`add-user-${user._id}`}
                          checked={selectedUsersToAdd.includes(user._id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUsersToAdd([...selectedUsersToAdd, user._id]);
                            } else {
                              setSelectedUsersToAdd(selectedUsersToAdd.filter(id => id !== user._id));
                            }
                          }}
                        />
                        <label htmlFor={`add-user-${user._id}`}>
                          <div className="avatar-small">
                            {user.avatar ? (
                              <img src={user.avatar} alt={user.fullName} />
                            ) : (
                              <span>{user.firstName?.[0]}{user.lastName?.[0]}</span>
                            )}
                          </div>
                          <span>{user.fullName || `${user.firstName} ${user.lastName}`} ({user.email})</span>
                        </label>
                      </div>
                    ))}
                </div>
              </div>

              <div className="input-group" style={{ marginTop: '15px' }}>
                <label>Role</label>
                <select
                  className="input-group"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleAddMembers}
                disabled={selectedUsersToAdd.length === 0}
                style={{ width: '100%', marginTop: '15px' }}
              >
                <FiUserPlus /> Add {selectedUsersToAdd.length} Member(s)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BoardView;
