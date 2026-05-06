import { useEffect, useState } from 'react';
import { useAuthStore } from '../stores/auth.store';
import { useChatStore } from '../stores/chat.store';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { RoomList } from '../components/RoomList';
import { MessageList } from '../components/MessageList';
import { MessageInput } from '../components/MessageInput';
import { TypingIndicator } from '../components/TypingIndicator';
import api from '../lib/api';

export default function Chat() {
  const { user, logout } = useAuthStore();
  const { setRooms, setMessages, addMessage, setTyping, markDeleted, activeRoomId } = useChatStore();
  const [newRoomName, setNewRoomName] = useState('');

  useEffect(() => {
    const socket = connectSocket();

    socket.on('new-message', (msg: any) => addMessage(msg.roomId, msg));
    socket.on('user:typing', (data: any) => setTyping(data.roomId, { userId: data.userId, username: data.username }, data.isTyping));
    socket.on('message:deleted', (data: any) => markDeleted(data.messageId));

    loadRooms();

    return () => {
      socket.off('new-message');
      socket.off('user:typing');
      socket.off('message:deleted');
    };
  }, []);

  useEffect(() => {
    if (activeRoomId) loadMessages(activeRoomId);
  }, [activeRoomId]);

  const loadRooms = async () => {
    const { data } = await api.get('/rooms');
    setRooms(data);
  };

  const loadMessages = async (roomId: string) => {
    const { data } = await api.get(`/rooms/${roomId}/messages`);
    setMessages(roomId, data);
  };

  const createRoom = async () => {
    if (!newRoomName.trim()) return;
    await api.post('/rooms', { name: newRoomName.trim() });
    setNewRoomName('');
    loadRooms();
  };

  const handleLogout = () => {
    disconnectSocket();
    logout();
  };

  return (
    <div className="chat-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Chat</h2>
          <button className="logout-btn" onClick={handleLogout}>Sign out</button>
        </div>
        <div className="user-info">Logged in as <strong>{user?.username}</strong></div>
        <div className="new-room">
          <input
            placeholder="New room name"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createRoom()}
          />
          <button onClick={createRoom}>+</button>
        </div>
        <RoomList />
      </aside>
      <main className="chat-main">
        <MessageList />
        <TypingIndicator />
        <MessageInput />
      </main>
    </div>
  );
}
