import { create } from 'zustand';

interface Message {
  _id: string;
  roomId: string;
  senderId: { _id: string; username: string; avatarUrl?: string };
  content: string;
  type: string;
  deletedAt: string | null;
  createdAt: string;
}

interface Room {
  _id: string;
  name: string;
  description: string;
  memberIds: string[];
}

interface ChatStore {
  rooms: Room[];
  activeRoomId: string | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, { userId: string; username: string }[]>;
  setRooms: (rooms: Room[]) => void;
  setActiveRoom: (id: string) => void;
  addMessage: (roomId: string, msg: Message) => void;
  setMessages: (roomId: string, msgs: Message[]) => void;
  setTyping: (roomId: string, user: { userId: string; username: string }, isTyping: boolean) => void;
  markDeleted: (messageId: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  rooms: [],
  activeRoomId: null,
  messages: {},
  typingUsers: {},
  setRooms: (rooms) => set({ rooms }),
  setActiveRoom: (id) => set({ activeRoomId: id }),
  addMessage: (roomId, msg) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [roomId]: [...(state.messages[roomId] ?? []), msg],
      },
    })),
  setMessages: (roomId, msgs) =>
    set((state) => ({ messages: { ...state.messages, [roomId]: msgs } })),
  setTyping: (roomId, user, isTyping) =>
    set((state) => {
      const current = state.typingUsers[roomId] ?? [];
      const updated = isTyping
        ? current.some((u) => u.userId === user.userId) ? current : [...current, user]
        : current.filter((u) => u.userId !== user.userId);
      return { typingUsers: { ...state.typingUsers, [roomId]: updated } };
    }),
  markDeleted: (messageId) =>
    set((state) => {
      const updated = { ...state.messages };
      for (const roomId in updated) {
        updated[roomId] = updated[roomId].map((m) =>
          m._id === messageId ? { ...m, content: '(deleted)', deletedAt: new Date().toISOString() } : m,
        );
      }
      return { messages: updated };
    }),
}));
