import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '@/constants/config';

/**
 * Generic authenticated Socket.IO connection to one namespace (e.g.
 * `/notifications` here, `/gps` in Module 11). Reconnects whenever the
 * access token changes (silent refresh rotates it every ~14 min) so the
 * socket's auth is never stale for long.
 */
const useSocket = (namespace, { enabled = true } = {}) => {
  const accessToken = useSelector((state) => state.auth.accessToken);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!enabled || !accessToken) {
      setSocket(null);
      return undefined;
    }

    const instance = io(`${SOCKET_URL}${namespace}`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    setSocket(instance);

    return () => {
      instance.disconnect();
    };
  }, [namespace, enabled, accessToken]);

  return socket;
};

export default useSocket;
