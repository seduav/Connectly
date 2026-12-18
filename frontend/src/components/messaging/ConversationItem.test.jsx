import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import ConversationItem from './ConversationItem';

describe('ConversationItem', () => {
  const defaultConversation = {
    otherParticipantUsername: 'janedoe',
    otherParticipantProfilePictureUrl: null,
    lastMessage: 'Hello, how are you?',
    lastMessageAt: '2026-12-18T10:30:00',
    unreadCount: 2,
  };

  const defaultProps = {
    conversation: defaultConversation,
    selected: false,
    onClick: vi.fn(),
  };

  function renderItem(props = {}) {
    return render(<ConversationItem {...defaultProps} {...props} />);
  }

  describe('Rendering', () => {
    it('renders the conversation item', () => {
      renderItem();

      expect(screen.getByRole('button')).toBeInTheDocument();
    });

    it('renders the participant username', () => {
      renderItem();

      expect(screen.getByText('janedoe')).toBeInTheDocument();
    });

    it('renders the last message', () => {
      renderItem();

      expect(screen.getByText('Hello, how are you?')).toBeInTheDocument();
    });

    it('renders the default username when username is missing', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          otherParticipantUsername: null,
        },
      });

      expect(screen.getByText('User')).toBeInTheDocument();
    });

    it('renders the default message when last message is missing', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          lastMessage: null,
        },
      });

      expect(screen.getByText('Start a conversation')).toBeInTheDocument();
    });
  });

  describe('Avatar', () => {
    it('renders initials when profile picture is missing', () => {
      renderItem();

      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('renders the profile picture when available', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          otherParticipantProfilePictureUrl: 'https://example.com/avatar.jpg',
        },
      });

      const image = screen.getByRole('img', {
        name: 'janedoe',
      });

      expect(image).toHaveAttribute('src', 'https://example.com/avatar.jpg');
    });

    it('renders initials using the first two words of the username', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          otherParticipantUsername: 'Jane Doe Smith',
        },
      });

      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('renders default initials when username is missing', () => {
      const { container } = renderItem({
        conversation: {
          ...defaultConversation,
          otherParticipantUsername: null,
        },
      });

      expect(container.querySelector('.conversation-avatar')).toHaveTextContent('U');
    });
  });

  describe('Selected state', () => {
    it('does not have selected class when not selected', () => {
      renderItem({ selected: false });

      expect(screen.getByRole('button')).not.toHaveClass('selected');
    });

    it('has selected class when selected', () => {
      renderItem({ selected: true });

      expect(screen.getByRole('button')).toHaveClass('selected');
    });
  });

  describe('Click functionality', () => {
    it('calls onClick when conversation is clicked', () => {
      const onClick = vi.fn();

      renderItem({ onClick });

      fireEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('Date formatting', () => {
    it('renders the formatted conversation date', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          lastMessageAt: '2026-12-18T10:30:00',
        },
      });

      const expectedDate = new Date('2026-12-18T10:30:00').toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      });

      expect(screen.getByText(expectedDate)).toBeInTheDocument();
    });

    it('does not render a date when lastMessageAt is missing', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          lastMessageAt: null,
        },
      });

      const dateElement = screen.getByText('janedoe').parentElement.querySelector('span');

      expect(dateElement).toHaveTextContent('');
    });
  });

  describe('Unread messages', () => {
    it('displays the unread count', () => {
      renderItem();

      expect(screen.getByText('2')).toBeInTheDocument();
    });

    it('does not display unread badge when count is zero', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          unreadCount: 0,
        },
      });

      expect(screen.queryByText('0')).not.toBeInTheDocument();
    });

    it('does not display unread badge when count is missing', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          unreadCount: undefined,
        },
      });

      expect(screen.queryByText('2')).not.toBeInTheDocument();
    });

    it('displays 99+ when unread count exceeds 99', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          unreadCount: 120,
        },
      });

      expect(screen.getByText('99+')).toBeInTheDocument();
    });

    it('displays 99 when unread count is exactly 99', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          unreadCount: 99,
        },
      });

      expect(screen.getByText('99')).toBeInTheDocument();
    });

    it('does not display unread badge when count is negative', () => {
      renderItem({
        conversation: {
          ...defaultConversation,
          unreadCount: -1,
        },
      });

      expect(screen.queryByText('-1')).not.toBeInTheDocument();
    });
  });
});
