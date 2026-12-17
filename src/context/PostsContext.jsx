import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';

const PostsContext = createContext(null);

export function PostsProvider({ children }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(isCmsConfigured());
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const load = useCallback(async (forceRefresh = false) => {
    if (!isCmsConfigured()) {
      setPosts([]);
      setLoading(false);
      setError('');
      return [];
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const list = await fetchPublishedPosts({
        signal: controller.signal,
        forceRefresh,
      });
      setPosts(list);
      return list;
    } catch (err) {
      if (err?.name === 'AbortError') return [];
      setError(err.message || 'Không thể tải bài viết từ Google Sheet.');
      return [];
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    load(false);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return (
    <PostsContext.Provider
      value={{
        posts,
        loading,
        error,
        configured: isCmsConfigured(),
        refresh,
      }}
    >
      {children}
    </PostsContext.Provider>
  );
}

export function usePostsContext() {
  const ctx = useContext(PostsContext);
  if (!ctx) {
    throw new Error('usePostsContext must be used inside <PostsProvider>.');
  }
  return ctx;
}
