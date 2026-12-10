import { useState } from 'react';
import ConversationItem from './ConversationItem';

function ConversationList({ conversations, selectedConversation, loading, onSelect }) {
  const [search, setSearch] = useState('');

  const filteredConversations = conversations.filter((conversation) =>
    (conversation.otherParticipantUsername || 'User').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section className="conversation-panel">
      <div className="conversation-panel-header">
        <div>
          <h2>Your conversations</h2>
        </div>
      </div>

      <div className="conversation-search">
        <span>⌕</span>
        <input
          type="search"
          placeholder="Search conversations..."
          aria-label="Search conversations"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="conversation-list">
        {loading ? (
          <p className="messaging-empty">Loading conversations...</p>
        ) : filteredConversations.length === 0 ? (
          <p className="messaging-empty">
            {search
              ? 'No matching conversations found.'
              : 'No conversations yet. Visit someone’s profile to start chatting.'}
          </p>
        ) : (
          filteredConversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              selected={selectedConversation?.id === conversation.id}
              onClick={() => onSelect(conversation)}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default ConversationList;
