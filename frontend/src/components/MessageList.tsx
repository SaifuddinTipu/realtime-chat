import { useEffect, useRef } from 'react';
import { useChatStore } from '../stores/chat.store';
import { useAuthStore } from '../stores/auth.store';

function getInitials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

export function MessageList() {
  const { activeRoomId, messages } = useChatStore();
  const { user } = useAuthStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  const roomMessages = activeRoomId ? (messages[activeRoomId] ?? []) : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages.length]);

  if (!activeRoomId) {
    return <div className="no-room">Select a room to start chatting</div>;
  }

  return (
    <div className="message-list">
      {roomMessages.map((msg) => {
        const isOwn = user?.userId === msg.senderId?._id;
        const senderName = msg.senderId?.username ?? 'Unknown';
        return (
          <div key={msg._id} className={`message ${isOwn ? 'own' : 'other'}`}>
            {!isOwn && (
              <div className="avatar">{getInitials(senderName)}</div>
            )}
            <div className="bubble">
              {!isOwn && <div className="sender-name">{senderName}</div>}
              {msg.deletedAt ? (
                <em className="deleted">(deleted)</em>
              ) : (
                <span>{msg.content}</span>
              )}
              <div className="msg-time">
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
