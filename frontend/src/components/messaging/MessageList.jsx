import { useEffect, useRef } from 'react';

function MessageList({ messages, currentUserId, loading, onDelete }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages]);

  if (loading) {
    return <div className="message-list-status">Loading messages...</div>;
  }

  if (messages.length === 0) {
    return (
      <div className="message-list-status">
        <span>💬</span>
        <strong>Start a conversation</strong>
        <p>Send your first message!</p>
      </div>
    );
  }

  return (
    <div className="message-list">
      {messages.map((message, index) => {
        const ownMessage = message.senderId === currentUserId;
        const previousMessage = messages[index - 1];

        const showDate =
          !previousMessage ||
          new Date(message.createdAt).toDateString() !==
            new Date(previousMessage.createdAt).toDateString();

        return (
          <div key={message.id}>
            {showDate && (
              <div className="message-date-divider">
                {new Date(message.createdAt).toLocaleDateString([], {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
            )}

            <div className={`message-row ${ownMessage ? 'own-message' : 'received-message'}`}>
              <div className="message-bubble">
                <p>{message.content}</p>

                <div className="message-metadata">
                  <time>
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>

                  {ownMessage && (
                    <span className="message-read-status">{message.read ? '✓✓' : '✓'}</span>
                  )}

                  {ownMessage && (
                    <button
                      type="button"
                      className="message-delete"
                      title="Delete message"
                      aria-label="Delete message"
                      onClick={() => onDelete(message.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
}

export default MessageList;
