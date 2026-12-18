import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import Messages from './Messages';

import { useAuth } from '../hooks/useAuth';
import { useMessagesContext } from '../hooks/useMessagesContext';
import { useLocation } from 'react-router-dom';

// Mock dependencies
vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../hooks/useMessagesContext', () => ({
  useMessagesContext: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useLocation: vi.fn(),
}));

vi.mock('../components/messaging/ConversationList', () => ({
  default: ({ conversations, selectedConversation, loading, onSelect }) => (
    <div data-testid="conversation-list">
      <span data-testid="conversation-count">{conversations.length}</span>
      <span data-testid="conversation-loading">{String(loading)}</span>
      <span data-testid="selected-conversation">{selectedConversation?.id || 'none'}</span>

      {conversations.map((conversation) => (
        <button key={conversation.id} onClick={() => onSelect(conversation)}>
          {conversation.name}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('../components/messaging/ChatWindow', () => ({
  default: ({
    conversation,
    messages,
    currentUserId,
    loading,
    sending,
    error,
    onSend,
    onDelete,
  }) => (
    <div data-testid="chat-window">
      <span data-testid="chat-conversation">{conversation?.id || 'none'}</span>
      <span data-testid="chat-message-count">{messages.length}</span>
      <span data-testid="current-user">{currentUserId}</span>
      <span data-testid="chat-loading">{String(loading)}</span>
      <span data-testid="chat-sending">{String(sending)}</span>
      <span data-testid="chat-error">{error || 'none'}</span>

      <button onClick={() => onSend('Hello')}>Send message</button>

      <button onClick={() => onDelete('message-1')}>Delete message</button>
    </div>
  ),
}));

describe('Messages component', () => {
  const mockConversation = {
    id: 'conversation-1',
    name: 'John Doe',
  };

  const mockUser = {
    id: 'user-123',
  };

  const mockSelectConversation = vi.fn();
  const mockSendMessage = vi.fn();
  const mockDeleteMessage = vi.fn();

  const mockConversations = [
    mockConversation,
    {
      id: 'conversation-2',
      name: 'Jane Smith',
    },
  ];

  const mockMessages = [
    { id: 'message-1', text: 'Hello' },
    { id: 'message-2', text: 'How are you?' },
  ];

  const defaultContext = {
    conversations: mockConversations,
    messages: mockMessages,
    selectedConversation: null,
    unreadCount: 0,
    loadingConversations: false,
    loadingMessages: false,
    sending: false,
    error: null,
    selectConversation: mockSelectConversation,
    sendMessage: mockSendMessage,
    deleteMessage: mockDeleteMessage,
  };

  beforeEach(() => {
    vi.clearAllMocks();

    useAuth.mockReturnValue({
      user: mockUser,
    });

    useLocation.mockReturnValue({
      state: null,
    });

    useMessagesContext.mockReturnValue(defaultContext);

    mockSelectConversation.mockResolvedValue(undefined);
  });

  // Rendering
  it('renders the Messages page', () => {
    render(<Messages />);

    expect(screen.getByRole('heading', { name: 'Messages' })).toBeInTheDocument();

    expect(screen.getByText('STAY CONNECTED')).toBeInTheDocument();

    expect(screen.getByText('Keep in touch with your community.')).toBeInTheDocument();
  });

  it('sets the document title', () => {
    render(<Messages />);

    expect(document.title).toBe('Messages | Connectly');
  });

  it('renders the conversation list', () => {
    render(<Messages />);

    expect(screen.getByTestId('conversation-list')).toBeInTheDocument();

    expect(screen.getByTestId('conversation-count')).toHaveTextContent('2');
  });

  it('renders the chat window', () => {
    render(<Messages />);

    expect(screen.getByTestId('chat-window')).toBeInTheDocument();
  });

  // Unread count
  it('displays the unread count when unread messages exist', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      unreadCount: 5,
    });

    render(<Messages />);

    expect(screen.getByText('5 unread')).toBeInTheDocument();
  });

  it('does not display the unread count when it is zero', () => {
    render(<Messages />);

    expect(screen.queryByText(/unread/i)).not.toBeInTheDocument();
  });

  it('does not display the unread count when it is negative', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      unreadCount: -1,
    });

    render(<Messages />);

    expect(screen.queryByText(/unread/i)).not.toBeInTheDocument();
  });

  // Conversation selection
  it('renders all available conversations', () => {
    render(<Messages />);

    expect(screen.getByRole('button', { name: 'John Doe' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Jane Smith' })).toBeInTheDocument();
  });

  it('selects a conversation when clicked', async () => {
    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'John Doe' }));

    await waitFor(() => {
      expect(mockSelectConversation).toHaveBeenCalledWith(mockConversation);
    });
  });

  it('opens the mobile chat view after selecting a conversation', async () => {
    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'John Doe' }));

    await waitFor(() => {
      expect(document.querySelector('.messaging-layout')).toHaveClass('mobile-chat-open');
    });
  });

  it('opens the mobile chat view even if conversation selection rejects', async () => {
    mockSelectConversation.mockRejectedValueOnce(new Error('Failed to select conversation'));

    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'John Doe' }));

    await waitFor(() => {
      expect(document.querySelector('.messaging-layout')).toHaveClass('mobile-chat-open');
    });
  });

  // Mobile navigation
  it('renders the mobile back button', () => {
    render(<Messages />);

    expect(screen.getByRole('button', { name: /back to conversations/i })).toBeInTheDocument();
  });

  it('closes the mobile chat view when back is clicked', async () => {
    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'John Doe' }));

    await waitFor(() => {
      expect(document.querySelector('.messaging-layout')).toHaveClass('mobile-chat-open');
    });

    fireEvent.click(screen.getByRole('button', { name: /back to conversations/i }));

    expect(document.querySelector('.messaging-layout')).not.toHaveClass('mobile-chat-open');
  });

  // Navigation state
  it('selects a conversation passed through location state', async () => {
    useLocation.mockReturnValue({
      state: {
        conversation: mockConversation,
      },
    });

    render(<Messages />);

    await waitFor(() => {
      expect(mockSelectConversation).toHaveBeenCalledWith(mockConversation);
    });
  });

  it('opens the mobile chat view when navigating with a conversation', async () => {
    useLocation.mockReturnValue({
      state: {
        conversation: mockConversation,
      },
    });

    render(<Messages />);

    await waitFor(() => {
      expect(document.querySelector('.messaging-layout')).toHaveClass('mobile-chat-open');
    });
  });

  it('does not select a conversation when location state is empty', () => {
    render(<Messages />);

    expect(mockSelectConversation).not.toHaveBeenCalled();
  });

  // ChatWindow props
  it('passes the correct messages to ChatWindow', () => {
    render(<Messages />);

    expect(screen.getByTestId('chat-message-count')).toHaveTextContent('2');
  });

  it('passes the current user ID to ChatWindow', () => {
    render(<Messages />);

    expect(screen.getByTestId('current-user')).toHaveTextContent('user-123');
  });

  it('passes the selected conversation to ChatWindow', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      selectedConversation: mockConversation,
    });

    render(<Messages />);

    expect(screen.getByTestId('chat-conversation')).toHaveTextContent('conversation-1');
  });

  it('passes loading states to child components', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      loadingConversations: true,
      loadingMessages: true,
    });

    render(<Messages />);

    expect(screen.getByTestId('conversation-loading')).toHaveTextContent('true');

    expect(screen.getByTestId('chat-loading')).toHaveTextContent('true');
  });

  it('passes the sending state to ChatWindow', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      sending: true,
    });

    render(<Messages />);

    expect(screen.getByTestId('chat-sending')).toHaveTextContent('true');
  });

  it('passes errors to ChatWindow', () => {
    useMessagesContext.mockReturnValue({
      ...defaultContext,
      error: 'Unable to load messages',
    });

    render(<Messages />);

    expect(screen.getByTestId('chat-error')).toHaveTextContent('Unable to load messages');
  });

  it('handles a missing authenticated user', () => {
    useAuth.mockReturnValue({
      user: null,
    });

    render(<Messages />);

    expect(screen.getByTestId('current-user')).toBeEmptyDOMElement();
  });

  // Message actions
  it('passes the send message handler to ChatWindow', () => {
    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(mockSendMessage).toHaveBeenCalledWith('Hello');
  });

  it('passes the delete message handler to ChatWindow', () => {
    render(<Messages />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete message' }));

    expect(mockDeleteMessage).toHaveBeenCalledWith('message-1');
  });
});
