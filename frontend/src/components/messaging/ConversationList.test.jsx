import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ConversationList from './ConversationList';

vi.mock('./ConversationItem', () => ({
  default: ({ conversation, selected, onClick }) => (
    <button
      type="button"
      data-testid={`conversation-${conversation.id}`}
      className={selected ? 'selected' : ''}
      onClick={onClick}
    >
      {conversation.otherParticipantUsername || 'User'}
    </button>
  ),
}));

describe('ConversationList', () => {
  const conversations = [
    {
      id: '1',
      otherParticipantUsername: 'janedoe',
    },
    {
      id: '2',
      otherParticipantUsername: 'johnsmith',
    },
    {
      id: '3',
      otherParticipantUsername: 'maryjane',
    },
  ];

  const defaultProps = {
    conversations,
    selectedConversation: null,
    loading: false,
    onSelect: vi.fn(),
  };

  function renderList(props = {}) {
    return render(<ConversationList {...defaultProps} {...props} />);
  }

  describe('Rendering', () => {
    it('renders the conversations heading', () => {
      renderList();

      expect(screen.getByText('Your conversations')).toBeInTheDocument();
    });

    it('renders the search input', () => {
      renderList();

      expect(
        screen.getByRole('searchbox', {
          name: 'Search conversations',
        }),
      ).toBeInTheDocument();
    });

    it('renders all conversations', () => {
      renderList();

      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('johnsmith')).toBeInTheDocument();
      expect(screen.getByText('maryjane')).toBeInTheDocument();
    });

    it('renders the conversation panel', () => {
      const { container } = renderList();

      expect(container.querySelector('.conversation-panel')).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('displays loading message when loading is true', () => {
      renderList({ loading: true });

      expect(screen.getByText('Loading conversations...')).toBeInTheDocument();
    });

    it('does not render conversations while loading', () => {
      renderList({ loading: true });

      expect(screen.queryByText('janedoe')).not.toBeInTheDocument();
      expect(screen.queryByText('johnsmith')).not.toBeInTheDocument();
    });

    it('does not display empty message while loading', () => {
      renderList({
        loading: true,
        conversations: [],
      });

      expect(screen.queryByText(/No conversations yet/)).not.toBeInTheDocument();
    });
  });

  describe('Empty state', () => {
    it('displays empty message when there are no conversations', () => {
      renderList({ conversations: [] });

      expect(
        screen.getByText('No conversations yet. Visit someone’s profile to start chatting.'),
      ).toBeInTheDocument();
    });

    it('does not display empty message when conversations exist', () => {
      renderList();

      expect(screen.queryByText(/No conversations yet/)).not.toBeInTheDocument();
    });
  });

  describe('Search functionality', () => {
    it('filters conversations by username', async () => {
      const user = userEvent.setup();

      renderList();

      await user.type(screen.getByRole('searchbox'), 'jane');

      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('maryjane')).toBeInTheDocument();
      expect(screen.queryByText('johnsmith')).not.toBeInTheDocument();
    });

    it('filters conversations without case sensitivity', async () => {
      const user = userEvent.setup();

      renderList();

      await user.type(screen.getByRole('searchbox'), 'JANE');

      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('maryjane')).toBeInTheDocument();
      expect(screen.queryByText('johnsmith')).not.toBeInTheDocument();
    });

    it('displays all conversations when search is cleared', async () => {
      const user = userEvent.setup();

      renderList();

      const searchInput = screen.getByRole('searchbox');

      await user.type(searchInput, 'jane');

      await user.clear(searchInput);

      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('johnsmith')).toBeInTheDocument();
      expect(screen.getByText('maryjane')).toBeInTheDocument();
    });

    it('displays no matching message when search has no results', async () => {
      const user = userEvent.setup();

      renderList();

      await user.type(screen.getByRole('searchbox'), 'unknown');

      expect(screen.getByText('No matching conversations found.')).toBeInTheDocument();
    });

    it('matches conversations with missing usernames using User', async () => {
      const user = userEvent.setup();

      renderList({
        conversations: [
          { id: '4', otherParticipantUsername: null },
          { id: '5', otherParticipantUsername: 'janedoe' },
        ],
      });

      await user.type(screen.getByRole('searchbox'), 'user');

      expect(screen.getByText('User')).toBeInTheDocument();
      expect(screen.queryByText('janedoe')).not.toBeInTheDocument();
    });

    it('updates results as the search query changes', async () => {
      const user = userEvent.setup();

      renderList();

      const searchInput = screen.getByRole('searchbox');

      await user.type(searchInput, 'john');

      expect(screen.getByText('johnsmith')).toBeInTheDocument();
      expect(screen.queryByText('janedoe')).not.toBeInTheDocument();

      await user.clear(searchInput);
      await user.type(searchInput, 'mary');

      expect(screen.getByText('maryjane')).toBeInTheDocument();
      expect(screen.queryByText('johnsmith')).not.toBeInTheDocument();
    });
  });

  describe('Conversation selection', () => {
    it('calls onSelect with the selected conversation', () => {
      const onSelect = vi.fn();

      renderList({ onSelect });

      fireEvent.click(screen.getByText('janedoe'));

      expect(onSelect).toHaveBeenCalledWith(conversations[0]);
      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('selects the correct conversation', () => {
      renderList({
        selectedConversation: conversations[1],
      });

      expect(screen.getByTestId('conversation-2')).toHaveClass('selected');

      expect(screen.getByTestId('conversation-1')).not.toHaveClass('selected');
    });

    it('does not highlight any conversation when none is selected', () => {
      renderList();

      conversations.forEach((conversation) => {
        expect(screen.getByTestId(`conversation-${conversation.id}`)).not.toHaveClass('selected');
      });
    });

    it('highlights no conversation when selected conversation is not in the list', () => {
      renderList({
        selectedConversation: { id: '999' },
      });

      conversations.forEach((conversation) => {
        expect(screen.getByTestId(`conversation-${conversation.id}`)).not.toHaveClass('selected');
      });
    });

    it('calls onSelect with the correct conversation when another item is clicked', () => {
      const onSelect = vi.fn();

      renderList({ onSelect });

      fireEvent.click(screen.getByText('maryjane'));

      expect(onSelect).toHaveBeenCalledWith(conversations[2]);
    });
  });
});
