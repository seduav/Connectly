import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import { useMessagesContext } from '../hooks/useMessagesContext';

import ConversationList from '../components/messaging/ConversationList';
import ChatWindow from '../components/messaging/ChatWindow';

import './Messages.css';

function Messages() {
  const { user } = useAuth();
  const location = useLocation();

  const {
    conversations,
    messages,
    selectedConversation,
    unreadCount,
    loadingConversations,
    loadingMessages,
    sending,
    error,
    selectConversation,
    sendMessage,
    deleteMessage,
  } = useMessagesContext();

  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  useEffect(() => {
    document.title = 'Messages | Connectly';
  }, []);

  // Handle navigation from another page.
  useEffect(() => {
    const conversation = location.state?.conversation;

    if (!conversation) return;

    let cancelled = false;

    const timeoutId = setTimeout(() => {
      if (cancelled) return;

      selectConversation(conversation);
      setMobileChatOpen(true);
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [location.state?.conversation, selectConversation]);

  async function handleSelectConversation(conversation) {
    try {
      await selectConversation(conversation);
    } catch (error) {
      console.error('Failed to select conversation:', error);
    } finally {
      setMobileChatOpen(true);
    }
  }

  return (
    <div className="messages-page">
      <div className="messages-heading">
        <div>
          <span className="messages-eyebrow">STAY CONNECTED</span>
          <h1>Messages</h1>
          <p>Keep in touch with your community.</p>
        </div>

        {unreadCount > 0 && <span className="messages-total-unread">{unreadCount} unread</span>}
      </div>

      <div className={`messaging-layout ${mobileChatOpen ? 'mobile-chat-open' : ''}`}>
        <ConversationList
          conversations={conversations}
          selectedConversation={selectedConversation}
          loading={loadingConversations}
          onSelect={handleSelectConversation}
        />

        <div className="chat-area">
          <button
            type="button"
            className="mobile-back-button"
            onClick={() => setMobileChatOpen(false)}
          >
            ← Back to conversations
          </button>

          <ChatWindow
            conversation={selectedConversation}
            messages={messages}
            currentUserId={user?.id}
            loading={loadingMessages}
            sending={sending}
            error={error}
            onSend={sendMessage}
            onDelete={deleteMessage}
          />
        </div>
      </div>
    </div>
  );
}

export default Messages;
