function ConversationItem({ conversation, selected, onClick }) {
  const {
    otherParticipantUsername,
    otherParticipantProfilePictureUrl,
    lastMessage,
    lastMessageAt,
    unreadCount,
  } = conversation;

  const username = otherParticipantUsername || 'User';

  const initials = username
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const formattedDate = lastMessageAt
    ? new Date(lastMessageAt).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <button
      type="button"
      className={`conversation-item ${selected ? 'selected' : ''}`}
      onClick={onClick}
    >
      <div className="conversation-avatar">
        {otherParticipantProfilePictureUrl ? (
          <img src={otherParticipantProfilePictureUrl} alt={username} />
        ) : (
          initials
        )}
      </div>

      <div className="conversation-info">
        <div className="conversation-top">
          <strong>{username}</strong>
          <span>{formattedDate}</span>
        </div>

        <div className="conversation-bottom">
          <p>{lastMessage || 'Start a conversation'}</p>

          {unreadCount > 0 && (
            <span className="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </div>
      </div>
    </button>
  );
}

export default ConversationItem;
