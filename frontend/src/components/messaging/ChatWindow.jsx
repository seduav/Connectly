import MessageList from './MessageList';
import MessageInput from './MessageInput';

function ChatWindow({
  conversation,
  messages,
  currentUserId,
  loading,
  sending,
  error,
  onSend,
  onDelete,
}) {
  if (!conversation) {
    return (
      <section className="chat-window chat-placeholder">
        <div className="chat-placeholder-icon">✉</div>
        <h2>Your messages</h2>
        <p>Select a conversation to start connecting with someone.</p>
      </section>
    );
  }

  const username = conversation.otherParticipantUsername || 'User';

  const initials = username
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="chat-window">
      <header className="chat-header">
        <div className="chat-user-avatar">
          {conversation.otherParticipantProfilePictureUrl ? (
            <img src={conversation.otherParticipantProfilePictureUrl} alt={username} />
          ) : (
            initials
          )}
        </div>

        <div className="chat-user-info">
          <strong>{username}</strong>
          <span>Connectly conversation</span>
        </div>
      </header>

      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        loading={loading}
        onDelete={(messageId) => {
          if (window.confirm('Delete this message?')) {
            onDelete(messageId);
          }
        }}
      />

      {error && (
        <p className="messaging-error" role="alert">
          {error}
        </p>
      )}

      <MessageInput onSend={onSend} sending={sending} />
    </section>
  );
}

export default ChatWindow;
