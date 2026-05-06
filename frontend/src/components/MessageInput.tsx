import { type KeyboardEvent, useCallback, useRef, useState } from 'react';
import { useChatStore } from '../stores/chat.store';
import { getSocket } from '../lib/socket';

export function MessageInput() {
  const [text, setText] = useState('');
  const { activeRoomId } = useChatStore();
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const sendMessage = useCallback(() => {
    const content = text.trim();
    if (!content || !activeRoomId) return;
    const socket = getSocket();
    socket.emit('send-message', { roomId: activeRoomId, content });
    setText('');
    socket.emit('typing', { roomId: activeRoomId, isTyping: false });
  }, [text, activeRoomId]);

  const handleChange = (value: string) => {
    setText(value);
    if (!activeRoomId) return;
    const socket = getSocket();
    socket.emit('typing', { roomId: activeRoomId, isTyping: true });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.emit('typing', { roomId: activeRoomId, isTyping: false });
    }, 500);
  };

  return (
    <div className="message-input">
      <textarea
        rows={1}
        placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button onClick={sendMessage} disabled={!text.trim()}>
        Send
      </button>
    </div>
  );
}
