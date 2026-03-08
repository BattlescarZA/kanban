import { create } from 'zustand';
import { boardAPI, listAPI, cardAPI } from '../services/api';

const useBoardStore = create((set, get) => ({
  boards: [],
  currentBoard: null,
  lists: [],
  cards: [],
  loading: false,
  error: null,

  // Fetch all boards
  fetchBoards: async () => {
    set({ loading: true, error: null });
    try {
      const response = await boardAPI.getAllBoards();
      set({ boards: response.data.data, loading: false });
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to fetch boards', loading: false });
    }
  },

  // Fetch board by ID with lists and cards
  fetchBoardById: async (id) => {
    console.log('fetchBoardById called with ID:', id);
    set({ loading: true, error: null });
    try {
      const [boardRes, listsRes, cardsRes] = await Promise.all([
        boardAPI.getBoardById(id),
        listAPI.getListsByBoard(id),
        cardAPI.getCardsByBoard(id)
      ]);

      console.log('Board fetched successfully:', boardRes.data.data.title, 'ID:', boardRes.data.data._id);
      console.log('Lists count:', listsRes.data.data.length);
      console.log('Cards count:', cardsRes.data.data.length);

      set({
        currentBoard: boardRes.data.data,
        lists: listsRes.data.data,
        cards: cardsRes.data.data,
        loading: false
      });
    } catch (error) {
      console.error('fetchBoardById error:', error);
      set({ error: error.response?.data?.error || 'Failed to fetch board', loading: false });
    }
  },

  // Create board
  createBoard: async (boardData) => {
    set({ loading: true, error: null });
    try {
      const response = await boardAPI.createBoard(boardData);
      set((state) => ({
        boards: [...state.boards, response.data.data],
        loading: false
      }));
      return { success: true, data: response.data.data };
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to create board';
      set({ error: errorMessage, loading: false });
      return { success: false, error: errorMessage };
    }
  },

  // Update board
  updateBoard: async (id, boardData) => {
    try {
      const response = await boardAPI.updateBoard(id, boardData);
      set((state) => ({
        boards: state.boards.map((b) => (b._id === id ? response.data.data : b)),
        currentBoard: state.currentBoard?._id === id ? response.data.data : state.currentBoard
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Delete board
  deleteBoard: async (id) => {
    try {
      await boardAPI.deleteBoard(id);
      set((state) => ({
        boards: state.boards.filter((b) => b._id !== id)
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Create list
  createList: async (boardId, listData) => {
    try {
      const response = await listAPI.createList(boardId, listData);
      set((state) => ({
        lists: [...state.lists, response.data.data]
      }));
      return { success: true, data: response.data.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Update list
  updateList: async (id, listData) => {
    try {
      const response = await listAPI.updateList(id, listData);
      set((state) => ({
        lists: state.lists.map((l) => (l._id === id ? response.data.data : l))
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Delete list
  deleteList: async (id) => {
    try {
      await listAPI.deleteList(id);
      set((state) => ({
        lists: state.lists.filter((l) => l._id !== id),
        cards: state.cards.filter((c) => c.list._id !== id)
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Create card
  createCard: async (listId, cardData) => {
    try {
      const response = await cardAPI.createCard(listId, cardData);
      set((state) => ({
        cards: [...state.cards, response.data.data]
      }));
      return { success: true, data: response.data.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Update card
  updateCard: async (id, cardData) => {
    try {
      const response = await cardAPI.updateCard(id, cardData);
      set((state) => ({
        cards: state.cards.map((c) => (c._id === id ? response.data.data : c))
      }));
      return { success: true, data: response.data.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Move card
  moveCard: async (cardId, listId, position) => {
    try {
      await cardAPI.moveCard(cardId, { listId, position });
      
      // Update local state
      set((state) => ({
        cards: state.cards.map((c) =>
          c._id === cardId ? { ...c, list: listId, position } : c
        )
      }));
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Delete card
  deleteCard: async (id) => {
    try {
      await cardAPI.deleteCard(id);
      set((state) => ({
        cards: state.cards.filter((c) => c._id !== id)
      }));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error };
    }
  },

  // Clear current board
  clearCurrentBoard: () => {
    set({ currentBoard: null, lists: [], cards: [] });
  }
}));

export default useBoardStore;
