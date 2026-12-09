import { io } from "socket.io-client";

/**
 * Socket.IO lives at the API origin, without the /api path.
 * "https://api.example.com/api" -> "https://api.example.com".
 * Only a trailing "/api" is removed, so hosts that contain "api" survive.
 * A relative API URL ("/api") means same origin, which io() expresses as "".
 */
export function deriveSocketUrl(socketUrl, apiUrl) {
  if (socketUrl) return socketUrl.replace(/\/+$/, "");
  if (!apiUrl || apiUrl.startsWith("/")) return "";
  return apiUrl.replace(/\/+$/, "").replace(/\/api$/, "");
}

const SOCKET_URL = deriveSocketUrl(
  import.meta.env.VITE_APP_SOCKET_URL,
  import.meta.env.VITE_APP_NAPS_URL
);

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.listeners = {};
    // Thread rooms this client wants to be in: threadId -> userId.
    // Re-joined on every (re)connect, because the server forgets rooms when
    // a connection drops and the first join usually happens before the
    // socket has finished connecting.
    this.rooms = new Map();
  }

  connect() {
    // Reuse a socket that is connected *or still connecting*. Creating a new
    // one while the first is connecting leaks connections (StrictMode, fast
    // navigation) whose listeners never fire.
    if (this.socket) {
      return this.socket;
    }

    try {
      this.socket = io(SOCKET_URL, {
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on("connect", () => {
        this.connected = true;
        for (const [threadId, userId] of this.rooms) {
          this.socket.emit("join_thread", { thread_id: threadId, user_id: userId });
        }
      });

      this.socket.on("disconnect", () => {
        this.connected = false;
      });

      this.socket.on("connect_error", (error) => {
        console.error("Socket connection error:", error.message);
        this.connected = false;
      });

      return this.socket;
    } catch (error) {
      console.error("Failed to initialize socket:", error);
      return null;
    }
  }

  disconnect() {
    this.rooms.clear();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  isConnected() {
    return this.connected && this.socket?.connected;
  }

  /**
   * Join a thread room to receive real-time updates
   * @param {number} threadId - Thread ID to join
   * @param {number} userId - Current user ID
   */
  joinThread(threadId, userId) {
    this.rooms.set(threadId, userId);
    // If not connected yet, the "connect" handler joins for us.
    if (this.socket?.connected) {
      this.socket.emit("join_thread", {
        thread_id: threadId,
        user_id: userId,
      });
    }
  }

  /**
   * Leave a thread room
   * @param {number} threadId - Thread ID to leave
   * @param {number} userId - Current user ID
   */
  leaveThread(threadId, userId) {
    this.rooms.delete(threadId);
    if (this.socket?.connected) {
      this.socket.emit("leave_thread", {
        thread_id: threadId,
        user_id: userId,
      });
    }
  }

  /**
   * Subscribe to new messages in a thread
   * @param {Function} callback - Callback function(data) where data contains thread_id and message
   */
  onNewMessage(callback) {
    if (this.socket) {
      this.socket.on("new_message", callback);
    }
  }

  /**
   * Unsubscribe from new messages
   * @param {Function} callback - The same callback function used in onNewMessage
   */
  offNewMessage(callback) {
    if (this.socket) {
      this.socket.off("new_message", callback);
    }
  }

  /**
   * Subscribe to user joined events
   * @param {Function} callback - Callback function(data) where data contains user_id and thread_id
   */
  onUserJoined(callback) {
    if (this.socket) {
      this.socket.on("user_joined", callback);
    }
  }

  /**
   * Unsubscribe from user joined events
   * @param {Function} callback - The same callback function used in onUserJoined
   */
  offUserJoined(callback) {
    if (this.socket) {
      this.socket.off("user_joined", callback);
    }
  }

  /**
   * Subscribe to user left events
   * @param {Function} callback - Callback function(data) where data contains user_id and thread_id
   */
  onUserLeft(callback) {
    if (this.socket) {
      this.socket.on("user_left", callback);
    }
  }

  /**
   * Unsubscribe from user left events
   * @param {Function} callback - The same callback function used in onUserLeft
   */
  offUserLeft(callback) {
    if (this.socket) {
      this.socket.off("user_left", callback);
    }
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners("new_message");
      this.socket.removeAllListeners("user_joined");
      this.socket.removeAllListeners("user_left");
    }
  }
}

const socketService = new SocketService();

export default socketService;
