import { describe, it, expect, beforeEach, vi } from 'vitest';

import { render, screen } from '@testing-library/react';

import { useContext } from 'react';
import { MessagesProvider } from './MessagesContext';
import MessagesContext from './MessagesContext';

import useMessages from '../hooks/useMessages';

vi.mock('../hooks/useMessages', () => ({
  default: vi.fn(),
}));

function MessagesConsumer() {
  const messages = useContext(MessagesContext);

  return <div data-testid="messages">{JSON.stringify(messages)}</div>;
}

function renderMessagesProvider() {
  return render(
    <MessagesProvider>
      <MessagesConsumer />
    </MessagesProvider>,
  );
}

describe('MessagesProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls useMessages on initialization', () => {
    useMessages.mockReturnValue([]);

    renderMessagesProvider();

    expect(useMessages).toHaveBeenCalledTimes(1);
  });

  it('renders children', () => {
    useMessages.mockReturnValue([]);

    render(
      <MessagesProvider>
        <div>Test child</div>
      </MessagesProvider>,
    );

    expect(screen.getByText('Test child')).toBeInTheDocument();
  });

  it('provides messages through context', () => {
    const mockMessages = [
      { id: 1, text: 'Hello' },
      { id: 2, text: 'How are you?' },
    ];

    useMessages.mockReturnValue(mockMessages);

    renderMessagesProvider();

    expect(screen.getByTestId('messages')).toHaveTextContent(JSON.stringify(mockMessages));
  });

  it('provides an empty array when useMessages returns an empty array', () => {
    useMessages.mockReturnValue([]);

    renderMessagesProvider();

    expect(screen.getByTestId('messages')).toHaveTextContent('[]');
  });
});
