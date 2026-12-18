import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import MessageList from './MessageList';

describe('MessageList', () => {
  const currentUserId = 'user-123';

  const messages = [
    {
      id: '1',
      senderId: 'user-123',
      content: 'Hello there!',
      createdAt: '2026-12-18T10:00:00',
      read: true,
    },
    {
      id: '2',
      senderId: 'user-456',
      content: 'Hi! How are you?',
      createdAt: '2026-12-18T10:05:00',
      read: false,
    },
  ];

  const defaultProps = {
    messages,
    currentUserId,
    loading: false,
    onDelete: vi.fn(),
  };

  function renderList(props = {}) {
    return render(<MessageList {...defaultProps} {...props} />);
  }

  beforeEach(() => {
    vi.clearAllMocks();

    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Loading state', () => {
    it('displays loading message when loading is true', () => {
      renderList({ loading: true });

      expect(screen.getByText('Loading messages...')).toBeInTheDocument();
    });

    it('does not render messages while loading', () => {
      renderList({ loading: true });

      expect(screen.queryByText('Hello there!')).not.toBeInTheDocument();
    });

    it('does not render empty state while loading', () => {
      renderList({
        loading: true,
        messages: [],
      });

      expect(screen.queryByText('Start a conversation')).not.toBeInTheDocument();
    });
  });

  describe('Empty state', () => {
    it('displays empty state when there are no messages', () => {
      renderList({ messages: [] });

      expect(screen.getByText('Start a conversation')).toBeInTheDocument();
    });

    it('displays the first message prompt', () => {
      renderList({ messages: [] });

      expect(screen.getByText('Send your first message!')).toBeInTheDocument();
    });

    it('displays the empty state icon', () => {
      renderList({ messages: [] });

      expect(screen.getByText('💬')).toBeInTheDocument();
    });

    it('does not render the message list when empty', () => {
      const { container } = renderList({ messages: [] });

      expect(container.querySelector('.message-list')).not.toBeInTheDocument();
    });
  });

  describe('Message rendering', () => {
    it('renders all messages', () => {
      renderList();

      expect(screen.getByText('Hello there!')).toBeInTheDocument();
      expect(screen.getByText('Hi! How are you?')).toBeInTheDocument();
    });

    it('renders own messages with own-message class', () => {
      const { container } = renderList();

      expect(container.querySelector('.own-message')).toBeInTheDocument();
    });

    it('renders received messages with received-message class', () => {
      const { container } = renderList();

      expect(container.querySelector('.received-message')).toBeInTheDocument();
    });

    it('renders the correct message content', () => {
      renderList();

      expect(screen.getByText('Hello there!')).toBeInTheDocument();
      expect(screen.getByText('Hi! How are you?')).toBeInTheDocument();
    });

    it('renders the message list container', () => {
      const { container } = renderList();

      expect(container.querySelector('.message-list')).toBeInTheDocument();
    });
  });

  describe('Message dates', () => {
    it('renders a date divider for the first message', () => {
      const { container } = renderList();

      expect(container.querySelector('.message-date-divider')).toBeInTheDocument();
    });

    it('renders only one date divider for messages on the same day', () => {
      const sameDayMessages = [
        ...messages,
        {
          id: '3',
          senderId: 'user-456',
          content: 'Another message',
          createdAt: '2026-12-18T11:00:00',
          read: false,
        },
      ];

      const { container } = renderList({
        messages: sameDayMessages,
      });

      expect(container.querySelectorAll('.message-date-divider')).toHaveLength(1);
    });

    it('renders separate date dividers for different days', () => {
      const differentDayMessages = [
        messages[0],
        {
          id: '2',
          senderId: 'user-456',
          content: 'Next day message',
          createdAt: '2026-12-19T10:00:00',
          read: false,
        },
      ];

      const { container } = renderList({
        messages: differentDayMessages,
      });

      expect(container.querySelectorAll('.message-date-divider')).toHaveLength(2);
    });

    it('formats the date correctly', () => {
      renderList();

      const expectedDate = new Date(messages[0].createdAt).toLocaleDateString([], {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

      expect(screen.getByText(expectedDate)).toBeInTheDocument();
    });
  });

  describe('Message metadata', () => {
    it('renders message timestamps', () => {
      renderList();

      const expectedTime = new Date(messages[0].createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      expect(screen.getByText(expectedTime)).toBeInTheDocument();
    });

    it('renders read status for own read messages', () => {
      renderList();

      expect(screen.getByText('✓✓')).toBeInTheDocument();
    });

    it('renders unread status for own unread messages', () => {
      renderList({
        messages: [
          {
            ...messages[0],
            read: false,
          },
        ],
      });

      expect(screen.getByText('✓')).toBeInTheDocument();
    });

    it('does not display read status for received messages', () => {
      renderList({
        messages: [messages[1]],
      });

      expect(screen.queryByText('✓')).not.toBeInTheDocument();
      expect(screen.queryByText('✓✓')).not.toBeInTheDocument();
    });
  });

  describe('Message deletion', () => {
    it('renders delete button for own messages', () => {
      renderList();

      expect(
        screen.getAllByRole('button', {
          name: 'Delete message',
        }),
      ).toHaveLength(1);
    });

    it('does not render delete button for received messages', () => {
      renderList({
        messages: [messages[1]],
      });

      expect(
        screen.queryByRole('button', {
          name: 'Delete message',
        }),
      ).not.toBeInTheDocument();
    });

    it('calls onDelete with the correct message ID', () => {
      const onDelete = vi.fn();

      renderList({ onDelete });

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Delete message',
        }),
      );

      expect(onDelete).toHaveBeenCalledWith('1');
      expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it('renders delete button with correct title', () => {
      renderList();

      expect(screen.getByTitle('Delete message')).toBeInTheDocument();
    });
  });

  describe('Automatic scrolling', () => {
    it('scrolls to the bottom when messages are rendered', () => {
      renderList();

      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
      });
    });

    it('scrolls to the bottom when messages change', () => {
      const { rerender } = renderList();

      Element.prototype.scrollIntoView.mockClear();

      rerender(
        <MessageList
          {...defaultProps}
          messages={[
            ...messages,
            {
              id: '3',
              senderId: 'user-123',
              content: 'New message',
              createdAt: '2026-12-18T11:00:00',
              read: false,
            },
          ]}
        />,
      );

      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
      });
    });
  });
});
