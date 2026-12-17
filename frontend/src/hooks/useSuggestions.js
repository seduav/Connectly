import { useCallback, useEffect, useState } from 'react';

import userService from '../services/userService';

export default function useSuggestions() {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSuggestions = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await userService.getSuggestions();
      setSuggestions(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error('Unable to load suggestions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSuggestions() {
      try {
        const response = await userService.getSuggestions();

        if (active) {
          setSuggestions(Array.isArray(response) ? response : []);
        }
      } catch (error) {
        console.error('Unable to load suggestions:', error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSuggestions();

    return () => {
      active = false;
    };
  }, []);

  return {
    suggestions,
    loading,
    fetchSuggestions,
  };
}
