import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ChatWindow from './ChatWindow';

vi.mock('./MessageList', () => ({
  default: ({ messages, currentUserId, loading, onDelete }) => (
    <div data-testid="message-list">
      <span>Messages: {messages.length}</span>
      <span>Current user: {currentUserId}</span>
      {loading && <span>Loading messages...</span>}
      <button onClick={() => onDelete('message-1')}>Delete message</button>
    </div>
  ),
}));

vi.mock('./MessageInput', () => ({
  default: ({ onSend, sending }) => (
    <div data-testid="message-input">
      <button onClick={() => onSend('Hello')} disabled={sending}>
        Send message
      </button>
      {sending && <span>Sending...</span>}
    </div>
  ),
}));

describe('ChatWindow', () => {
  const conversation = {
    otherParticipantUsername: 'janedoe',
    otherParticipantProfilePictureUrl: null,
  };

  const messages = [
    { id: '1', content: 'Hello' },
    { id: '2', content: 'How are you?' },
  ];

  const defaultProps = {
    conversation,
    messages,
    currentUserId: 'user-123',
    loading: false,
    sending: false,
    error: null,
    onSend: vi.fn(),
    onDelete: vi.fn(),
  };

  function renderChat(props = {}) {
    return render(<ChatWindow {...defaultProps} {...props} />);
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Placeholder', () => {
    it('renders the placeholder when no conversation is selected', () => {
      renderChat({ conversation: null });

      expect(screen.getByText('Your messages')).toBeInTheDocument();
      expect(
        screen.getByText('Select a conversation to start connecting with someone.'),
      ).toBeInTheDocument();
    });

    it('renders the placeholder icon', () => {
      renderChat({ conversation: null });

      expect(screen.getByText('✉')).toBeInTheDocument();
    });

    it('does not render the message input without a conversation', () => {
      renderChat({ conversation: null });

      expect(screen.queryByTestId('message-input')).not.toBeInTheDocument();
    });
  });

  describe('Conversation header', () => {
    it('renders the conversation username', () => {
      renderChat();

      expect(screen.getByText('janedoe')).toBeInTheDocument();
    });

    it('renders the conversation subtitle', () => {
      renderChat();

      expect(screen.getByText('Connectly conversation')).toBeInTheDocument();
    });

    it('renders default username when username is missing', () => {
      renderChat({
        conversation: {},
      });

      expect(screen.getByText('User')).toBeInTheDocument();
    });

    it('renders initials when profile picture is missing', () => {
      renderChat();

      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('renders the profile picture when available', () => {
      renderChat({
        conversation: {
          otherParticipantUsername: 'janedoe',
          otherParticipantProfilePictureUrl: 'https://example.com/avatar.jpg',
        },
      });

      const image = screen.getByRole('img', { name: 'janedoe' });

      expect(image).toHaveAttribute('src', 'https://example.com/avatar.jpg');
    });

    it('renders initials using the first two words of the username', () => {
      renderChat({
        conversation: {
          otherParticipantUsername: 'Jane Doe Smith',
          otherParticipantProfilePictureUrl: null,
        },
      });

      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('renders default initials when username is missing', () => {
      const { container } = renderChat({
        conversation: {
          otherParticipantUsername: '',
          otherParticipantProfilePictureUrl: null,
        },
      });

      expect(container.querySelector('.chat-user-avatar')).toHaveTextContent('U');
    });
  });

  describe('Message list', () => {
    it('renders the message list', () => {
      renderChat();

      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    it('passes messages to MessageList', () => {
      renderChat();

      expect(screen.getByText('Messages: 2')).toBeInTheDocument();
    });

    it('passes the current user ID to MessageList', () => {
      renderChat();

      expect(screen.getByText('Current user: user-123')).toBeInTheDocument();
    });

    it('displays loading state', () => {
      renderChat({ loading: true });

      expect(screen.getByText('Loading messages...')).toBeInTheDocument();
    });
  });

  describe('Message deletion', () => {
    it('calls onDelete when deletion is confirmed', () => {
      const onDelete = vi.fn();
      vi.spyOn(window, 'confirm').mockReturnValue(true);

      renderChat({ onDelete });

      fireEvent.click(screen.getByRole('button', { name: 'Delete message' }));

      expect(window.confirm).toHaveBeenCalledWith('Delete this message?');
      expect(onDelete).toHaveBeenCalledWith('message-1');
    });

    it('does not call onDelete when deletion is cancelled', () => {
      const onDelete = vi.fn();
      vi.spyOn(window, 'confirm').mockReturnValue(false);

      renderChat({ onDelete });

      fireEvent.click(screen.getByRole('button', { name: 'Delete message' }));

      expect(window.confirm).toHaveBeenCalled();
      expect(onDelete).not.toHaveBeenCalled();
    });
  });

  describe('Error handling', () => {
    it('displays an error message when error exists', () => {
      renderChat({ error: 'Failed to load messages.' });

      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load messages.');
    });

    it('does not render an error message when error is null', () => {
      renderChat();

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Message input', () => {
    it('renders the message input', () => {
      renderChat();

      expect(screen.getByTestId('message-input')).toBeInTheDocument();
    });

    it('calls onSend when a message is sent', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();

      renderChat({ onSend });

      await user.click(screen.getByRole('button', { name: 'Send message' }));

      expect(onSend).toHaveBeenCalledWith('Hello');
    });

    it('disables the send button when sending', () => {
      renderChat({ sending: true });

      expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    });

    it('displays sending state', () => {
      renderChat({ sending: true });

      expect(screen.getByText('Sending...')).toBeInTheDocument();
    });
  });
});
