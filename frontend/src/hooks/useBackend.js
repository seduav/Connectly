import { useContext } from 'react';

import BackendContext from '../context/BackendProvider';

export function useBackend() {
  const context = useContext(BackendContext);

  if (!context) {
    throw new Error('useBackend must be used within BackendProvider');
  }

  return context;
}
