import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, arrayUnion, arrayRemove, getDocs, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Send, Smile, UserPlus } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';

const ChatRoom = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const messagesEndRef = useRef(null);
  const user = auth.currentUser;

  useEffect(() => {
    const q = query(collection(db, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messagesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(messagesData);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await addDoc(collection(db, 'messages'), {
        text: newMessage,
        createdAt: serverTimestamp(),
        uid: user.uid,
        displayName: user.displayName,
        photoURL: user.photoURL,
        reactions: {}
      });
      setNewMessage('');
      setShowEmojiPicker(false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleReaction = async (messageId, emoji) => {
    const messageRef = doc(db, 'messages', messageId);
    const message = messages.find(m => m.id === messageId);
    
    if (!message) return;

    const userReacted = message.reactions?.[emoji]?.includes(user.uid);

    try {
      if (userReacted) {
        // Remove reaction
        await updateDoc(messageRef, {
          [`reactions.${emoji}`]: arrayRemove(user.uid)
        });
      } else {
        // Add reaction
        await updateDoc(messageRef, {
          [`reactions.${emoji}`]: arrayUnion(user.uid)
        });
      }
      setShowReactionPicker(null);
    } catch (error) {
      console.error('Error updating reaction:', error);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const quickReactions = ['❤️', '😂', '👍', '😮', '😢', '🔥', '🎉', '👏'];

  const sendFriendRequest = async (toUserId, toUserName) => {
    try {
      const existingRequest = await getDocs(
        query(
          collection(db, 'friends'),
          where('users', 'array-contains', user.uid)
        )
      );

      const alreadyExists = existingRequest.docs.some(doc => {
        const data = doc.data();
        return data.users.includes(toUserId);
      });

      if (alreadyExists) {
        alert('Friend request already sent or you are already friends!');
        return;
      }

      await addDoc(collection(db, 'friends'), {
        from: user.uid,
        to: toUserId,
        users: [user.uid, toUserId],
        status: 'pending',
        createdAt: serverTimestamp()
      });

      alert(`Friend request sent to ${toUserName}!`);
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950 dark:via-purple-950 dark:to-pink-950 relative overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-30 dark:opacity-20">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 180, 360]
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute top-20 left-20 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-xl"
        />
        <motion.div
          animate={{
            scale: [1.1, 1, 1.1],
            rotate: [360, 180, 0]
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute bottom-20 right-20 w-24 h-24 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [180, 360, 180]
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-gradient-to-br from-pink-400/20 to-indigo-400/20 rounded-full blur-xl"
        />
      </div>

      <div className="flex flex-col h-full relative z-10 backdrop-blur-sm">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex gap-3 ${message.uid === user.uid ? 'flex-row-reverse' : ''}`}
            >
              <div className="relative group">
                <img
                  src={message.photoURL}
                  alt={message.displayName}
                  className="w-10 h-10 rounded-full"
                />
                {/* Friend Request Button - only show for other users */}
                {message.uid !== user.uid && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileHover={{ scale: 1.1 }}
                    onClick={() => sendFriendRequest(message.uid, message.displayName)}
                    className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300"
                    title={`Send friend request to ${message.displayName}`}
                  >
                    <UserPlus className="w-3 h-3" />
                  </motion.button>
                )}
              </div>
              <div className={`flex flex-col ${message.uid === user.uid ? 'items-end' : 'items-start'} max-w-[70%]`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {message.displayName}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatTime(message.createdAt)}
                  </span>
                </div>
                <div className="relative group">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className={`px-6 py-3 rounded-3xl shadow-lg backdrop-blur-sm border ${
                      message.uid === user.uid
                        ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white border-indigo-400/30'
                        : 'bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-white border-gray-200/50 dark:border-gray-700/50'
                    } transition-all duration-300 hover:shadow-xl`}
                  >
                    <p className="break-words leading-relaxed">{message.text}</p>
                  </motion.div>
                  
                  {/* Reaction Button */}
                  <button
                    onClick={() => setShowReactionPicker(showReactionPicker === message.id ? null : message.id)}
                    className="absolute -bottom-2 right-0 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-200 dark:bg-gray-700 p-1 rounded-full hover:scale-110 transform"
                  >
                    <Smile className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                  </button>

                  {/* Reaction Picker */}
                  {showReactionPicker === message.id && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute bottom-full mb-2 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2 flex gap-1 z-10 border border-gray-200 dark:border-gray-700"
                    >
                      {quickReactions.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => handleReaction(message.id, emoji)}
                          className="hover:scale-125 transform transition-transform text-xl p-1"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  )}

                  {/* Display Reactions */}
                  {message.reactions && Object.keys(message.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(message.reactions).map(([emoji, users]) => {
                        if (!users || users.length === 0) return null;
                        return (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(message.id, emoji)}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${
                              users.includes(user.uid)
                                ? 'bg-blue-100 dark:bg-blue-900 border-2 border-blue-500'
                                : 'bg-gray-100 dark:bg-gray-800 border-2 border-transparent'
                            }`}
                            title={`Reacted by ${users.length} user(s)`}
                          >
                            <span>{emoji}</span>
                            <span className="text-gray-600 dark:text-gray-400">{users.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="border-t border-indigo-200/50 dark:border-indigo-800/50 p-6 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <form onSubmit={handleSendMessage} className="flex gap-3 relative">
          <motion.button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            whileHover={{ scale: 1.1, rotate: 10 }}
            whileTap={{ scale: 0.9 }}
            className="p-3 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 hover:from-indigo-200 hover:to-purple-200 dark:hover:from-indigo-800 dark:hover:to-purple-800 transition-all duration-300 shadow-lg border border-indigo-200/50 dark:border-indigo-700/50"
          >
            <Smile className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </motion.button>

          {showEmojiPicker && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              className="absolute bottom-full left-0 mb-3 z-20"
            >
              <EmojiPicker
                onEmojiClick={(emojiData) => {
                  setNewMessage(prev => prev + emojiData.emoji);
                }}
                theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'}
              />
            </motion.div>
          )}

          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-6 py-3 rounded-2xl border-2 border-indigo-200/50 dark:border-indigo-700/50 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm text-gray-900 dark:text-white placeholder-indigo-400 dark:placeholder-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-300/50 dark:focus:ring-indigo-600/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-all duration-300 shadow-lg"
          />

          <motion.button
            type="submit"
            whileHover={{
              scale: 1.05,
              boxShadow: "0 10px 25px rgba(99, 102, 241, 0.3)"
            }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-2xl flex items-center gap-2 transition-all duration-300 shadow-lg font-semibold"
          >
            <Send className="w-5 h-5" />
            <span className="hidden sm:inline">Send</span>
          </motion.button>
        </form>
      </div>
      </div>
    </div>
  );
};

export default ChatRoom;
