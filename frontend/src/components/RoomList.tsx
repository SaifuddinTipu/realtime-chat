import { useChatStore } from '../stores/chat.store';

export function RoomList() {
  const { rooms, activeRoomId, setActiveRoom, messages } = useChatStore();

  return (
    <div className="room-list">
      {rooms.map((room) => {
        const roomMessages = messages[room._id] ?? [];
        const lastMsg = roomMessages[roomMessages.length - 1];
        return (
          <div
            key={room._id}
            className={`room-item ${activeRoomId === room._id ? 'active' : ''}`}
            onClick={() => setActiveRoom(room._id)}
          >
            <div className="room-name"># {room.name}</div>
            {lastMsg && (
              <div className="room-preview">
                {lastMsg.content.slice(0, 60)}{lastMsg.content.length > 60 ? '…' : ''}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
