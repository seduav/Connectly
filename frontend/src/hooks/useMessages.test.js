import { describe, it, expect, vi, beforeEach } from 'vitest';

import { renderHook, waitFor, act } from '@testing-library/react';

import useMessages from './useMessages';
import messageService from '../services/messageService';

vi.mock('../services/messageService', () => ({
  default: {
    getConversations: vi.fn(),
    getUnreadCount: vi.fn(),
    getMessages: vi.fn(),
    markMessageAsRead: vi.fn(),
    createConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteMessage: vi.fn(),
  },
}));

describe('useMessages', () => {
  const mockConversation = {
    id: 1,
    recipientId: 2,
    username: 'john',
  };

  const mockConversations = [
    mockConversation,
    {
      id: 2,
      recipientId: 3,
      username: 'jane',
    },
  ];

  const mockMessages = [
    {
      id: 1,
      content: 'First message',
      senderId: 2,
      read: true,
    },
    {
      id: 2,
      content: 'Second message',
      senderId: 1,
      read: true,
    },
  ];

  const waitForInitialization = async (result) => {
    await waitFor(() => {
      expect(result.current.loadingConversations).toBe(false);
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();

    messageService.getConversations.mockResolvedValue(mockConversations);

    messageService.getUnreadCount.mockResolvedValue(3);

    messageService.getMessages.mockResolvedValue({
      content: mockMessages,
    });

    messageService.markMessageAsRead.mockResolvedValue({});
    messageService.createConversation.mockResolvedValue(mockConversation);

    messageService.sendMessage.mockResolvedValue({
      id: 3,
      content: 'New message',
      senderId: 1,
      read: true,
    });

    messageService.deleteMessage.mockResolvedValue({});
  });

  // Initial state

  it('initializes with the correct default state', () => {
    const { result } = renderHook(() => useMessages());

    expect(result.current.conversations).toEqual([]);
    expect(result.current.messages).toEqual([]);
    expect(result.current.selectedConversation).toBeNull();
    expect(result.current.unreadCount).toBe(0);

    expect(result.current.loadingConversations).toBe(true);
    expect(result.current.loadingMessages).toBe(false);
    expect(result.current.sending).toBe(false);

    expect(result.current.error).toBe('');
  });

  // Initial loading

  it('fetches conversations when the hook mounts', async () => {
    const { result } = renderHook(() => useMessages());

    await waitFor(() => {
      expect(result.current.conversations).toEqual(mockConversations);
    });

    expect(messageService.getConversations).toHaveBeenCalledTimes(1);
    expect(result.current.loadingConversations).toBe(false);
  });

  it('fetches unread count when the hook mounts', async () => {
    const { result } = renderHook(() => useMessages());

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(3);
    });

    expect(messageService.getUnreadCount).toHaveBeenCalled();
  });

  // Fetch conversations

  it('fetches conversations successfully', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    const updatedConversations = [
      {
        id: 3,
        username: 'alex',
      },
    ];

    messageService.getConversations.mockResolvedValue(updatedConversations);

    let response;

    await act(async () => {
      response = await result.current.fetchConversations();
    });

    expect(response).toEqual(updatedConversations);
    expect(result.current.conversations).toEqual(updatedConversations);
    expect(result.current.error).toBe('');
  });

  it('returns an empty array when conversations response is invalid', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getConversations.mockResolvedValue(null);

    await act(async () => {
      await result.current.fetchConversations();
    });

    expect(result.current.conversations).toEqual([]);
  });

  it('sets an error when fetching conversations fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getConversations.mockRejectedValue({
      response: {
        data: {
          message: 'Conversation loading failed',
        },
      },
    });

    await act(async () => {
      await expect(result.current.fetchConversations()).rejects.toBeDefined();
    });

    expect(result.current.error).toBe('Conversation loading failed');

    expect(result.current.loadingConversations).toBe(false);
  });

  it('uses the default error when the API provides no message', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getConversations.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await expect(result.current.fetchConversations()).rejects.toThrow('Network error');
    });

    expect(result.current.error).toBe('Unable to load conversations.');
  });

  // Fetch unread count

  it('fetches the unread message count', async () => {
    const { result } = renderHook(() => useMessages());

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(3);
    });

    messageService.getUnreadCount.mockResolvedValue(8);

    await act(async () => {
      await result.current.fetchUnreadCount();
    });

    expect(result.current.unreadCount).toBe(8);
  });

  it('converts unread count to a number', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getUnreadCount.mockResolvedValue('5');

    await act(async () => {
      await result.current.fetchUnreadCount();
    });

    expect(result.current.unreadCount).toBe(5);
  });

  it('sets unread count to zero for an invalid response', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getUnreadCount.mockResolvedValue('invalid');

    await act(async () => {
      await result.current.fetchUnreadCount();
    });

    expect(result.current.unreadCount).toBe(0);
  });

  it('does not throw when fetching unread count fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    messageService.getUnreadCount.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await expect(result.current.fetchUnreadCount()).resolves.toBeUndefined();
    });

    expect(result.current.unreadCount).toBe(3);

    consoleSpy.mockRestore();
  });

  // Fetch messages

  it('fetches messages for a conversation', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.fetchMessages(1);
    });

    expect(messageService.getMessages).toHaveBeenCalledWith(1);

    expect(result.current.messages).toEqual([...mockMessages].reverse());

    expect(result.current.loadingMessages).toBe(false);
  });

  it('does not fetch messages without a conversation ID', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.fetchMessages(null);
    });

    expect(messageService.getMessages).not.toHaveBeenCalled();
  });

  it('marks unread messages as read', async () => {
    const unreadMessage = {
      id: 3,
      content: 'Unread message',
      senderId: 2,
      read: false,
    };

    messageService.getMessages.mockResolvedValue({
      content: [unreadMessage],
    });

    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.fetchMessages(1);
    });

    expect(messageService.markMessageAsRead).toHaveBeenCalledWith(1, 3);

    expect(result.current.messages[0].read).toBe(true);
  });

  it('continues loading messages when marking a message as read fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    messageService.getMessages.mockResolvedValue({
      content: [
        {
          id: 3,
          content: 'Unread message',
          senderId: 2,
          read: false,
        },
      ],
    });

    messageService.markMessageAsRead.mockRejectedValue(new Error('Unable to mark as read'));

    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.fetchMessages(1);
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].read).toBe(false);
    expect(result.current.loadingMessages).toBe(false);

    consoleSpy.mockRestore();
  });

  it('sets an error when fetching messages fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getMessages.mockRejectedValue({
      response: {
        data: {
          message: 'Messages unavailable',
        },
      },
    });

    await act(async () => {
      await result.current.fetchMessages(1);
    });

    expect(result.current.error).toBe('Messages unavailable');
    expect(result.current.loadingMessages).toBe(false);
  });

  it('uses the default error when fetching messages fails without an API message', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.getMessages.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await result.current.fetchMessages(1);
    });

    expect(result.current.error).toBe('Unable to load messages.');
  });

  // Select conversation

  it('selects a conversation and loads its messages', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    expect(result.current.selectedConversation).toEqual(mockConversation);

    expect(messageService.getMessages).toHaveBeenCalledWith(1);

    expect(result.current.messages).toEqual([...mockMessages].reverse());
  });

  it('clears previous messages when selecting another conversation', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    expect(result.current.messages).toHaveLength(2);

    await act(async () => {
      await result.current.selectConversation({
        id: 2,
        username: 'jane',
      });
    });

    expect(result.current.selectedConversation.id).toBe(2);

    expect(messageService.getMessages).toHaveBeenLastCalledWith(2);
  });

  // Start conversation

  it('starts a new conversation successfully', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    const newConversation = {
      id: 5,
      username: 'alex',
    };

    messageService.createConversation.mockResolvedValue(newConversation);

    let response;

    await act(async () => {
      response = await result.current.startConversation(10);
    });

    expect(messageService.createConversation).toHaveBeenCalledWith(10);

    expect(response).toEqual(newConversation);

    expect(result.current.selectedConversation).toEqual(newConversation);

    expect(messageService.getMessages).toHaveBeenCalledWith(5);
  });

  it('sets an error when starting a conversation fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    messageService.createConversation.mockRejectedValue({
      response: {
        data: {
          message: 'Unable to create conversation',
        },
      },
    });

    await act(async () => {
      await expect(result.current.startConversation(10)).rejects.toBeDefined();
    });

    expect(result.current.error).toBe('Unable to create conversation');
  });

  // Send message

  it('sends a message successfully', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    const newMessage = {
      id: 3,
      content: 'New message',
      senderId: 1,
      read: true,
    };

    messageService.sendMessage.mockResolvedValue(newMessage);

    let response;

    await act(async () => {
      response = await result.current.sendMessage('  New message  ');
    });

    expect(messageService.sendMessage).toHaveBeenCalledWith(1, 'New message');

    expect(response).toEqual(newMessage);

    expect(result.current.messages).toContainEqual(newMessage);

    expect(result.current.sending).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('does not send an empty message', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.sendMessage('   ');
    });

    expect(messageService.sendMessage).not.toHaveBeenCalled();
  });

  it('does not send a message without a selected conversation', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.sendMessage('Hello');
    });

    expect(messageService.sendMessage).not.toHaveBeenCalled();
  });

  it('sets an error when sending a message fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    messageService.sendMessage.mockRejectedValue({
      response: {
        data: {
          message: 'Message sending failed',
        },
      },
    });

    await act(async () => {
      await expect(result.current.sendMessage('Hello')).rejects.toBeDefined();
    });

    expect(result.current.error).toBe('Message sending failed');

    expect(result.current.sending).toBe(false);
  });

  // Delete message

  it('deletes a message successfully', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    expect(result.current.messages).toHaveLength(2);

    await act(async () => {
      await result.current.deleteMessage(1);
    });

    expect(messageService.deleteMessage).toHaveBeenCalledWith(1, 1);

    expect(result.current.messages).toHaveLength(1);

    expect(result.current.messages.some((message) => message.id === 1)).toBe(false);
  });

  it('does not delete a message without a selected conversation', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.deleteMessage(1);
    });

    expect(messageService.deleteMessage).not.toHaveBeenCalled();
  });

  it('sets an error when deleting a message fails', async () => {
    const { result } = renderHook(() => useMessages());

    await waitForInitialization(result);

    await act(async () => {
      await result.current.selectConversation(mockConversation);
    });

    messageService.deleteMessage.mockRejectedValue({
      response: {
        data: {
          message: 'Message deletion failed',
        },
      },
    });

    await act(async () => {
      await expect(result.current.deleteMessage(1)).rejects.toBeDefined();
    });

    expect(result.current.error).toBe('Message deletion failed');
  });
});
