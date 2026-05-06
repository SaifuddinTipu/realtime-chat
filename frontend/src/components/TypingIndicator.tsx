import { useChatStore } from '../stores/chat.store';

export function TypingIndicator() {
  const { activeRoomId, typingUsers } = useChatStore();
  const typing = activeRoomId ? (typingUsers[activeRoomId] ?? []) : [];

  if (!typing.length) return null;

  const names = typing.map((u) => u.username).join(', ');
  return (
    <div className="typing-indicator">
      <span>{names} {typing.length === 1 ? 'is' : 'are'} typing</span>
      <span className="dots">
        <span>.</span><span>.</span><span>.</span>
      </span>
    </div>
  );
}
