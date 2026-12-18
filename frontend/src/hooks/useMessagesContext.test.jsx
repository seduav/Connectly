import { describe, it, expect } from 'vitest';

import { renderHook } from '@testing-library/react';

import MessagesContext from '../context/MessagesContext';
import { useMessagesContext } from './useMessagesContext';

describe('useMessagesContext', () => {
  it('throws an error when used outside MessagesProvider', () => {
    expect(() => {
      renderHook(() => useMessagesContext());
    }).toThrow('useMessagesContext must be used within MessagesProvider');
  });

  it('returns messages when used inside MessagesProvider', () => {
    const mockMessages = [
      { id: 1, text: 'Hello' },
      { id: 2, text: 'How are you?' },
    ];

    const wrapper = ({ children }) => (
      <MessagesContext.Provider value={mockMessages}>{children}</MessagesContext.Provider>
    );

    const { result } = renderHook(() => useMessagesContext(), { wrapper });

    expect(result.current).toBe(mockMessages);
  });

  it('returns an empty array when there are no messages', () => {
    const mockMessages = [];

    const wrapper = ({ children }) => (
      <MessagesContext.Provider value={mockMessages}>{children}</MessagesContext.Provider>
    );

    const { result } = renderHook(() => useMessagesContext(), { wrapper });

    expect(result.current).toEqual([]);
  });
});
