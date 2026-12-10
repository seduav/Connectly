import { createContext } from 'react';
import useMessages from '../hooks/useMessages';

const MessagesContext = createContext(null);

export function MessagesProvider({ children }) {
  const messages = useMessages();

  return <MessagesContext.Provider value={messages}>{children}</MessagesContext.Provider>;
}

export default MessagesContext;
