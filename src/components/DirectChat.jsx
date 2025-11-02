import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, where, doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Send, Smile, ArrowLeft } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';

const DirectChat = ({ friend, onBack }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const user = auth.currentUser;

  // Create a unique chat ID based on both user IDs (sorted to ensure consistency)
  const chatId = [user.uid, friend.uid].sort().join('_');

  useEffect(() => {
    const q = query(
      collection(db, 'privateMessages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messagesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(messagesData);
    }, (error) => {
      console.error('Error listening to messages:', error);
    });

    return () => unsubscribe();
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for typing indicator
  useEffect(() => {
    const typingRef = doc(db, 'typing', chatId);
    const unsubscribe = onSnapshot(typingRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data && data.userId === friend.uid && data.isTyping) {
          setIsTyping(true);
          // Auto-clear typing indicator after 3 seconds
          setTimeout(() => setIsTyping(false), 3000);
        } else {
          setIsTyping(false);
        }
      } else {
        setIsTyping(false);
      }
    }, (error) => {
      console.error('Error listening to typing:', error);
    });

    return () => unsubscribe();
  }, [chatId, friend.uid]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await addDoc(collection(db, 'privateMessages'), {
        chatId,
        text: newMessage,
        createdAt: serverTimestamp(),
        senderId: user.uid,
        receiverId: friend.uid,
        senderName: user.displayName,
        senderPhoto: user.photoURL,
        read: false
      });
      setNewMessage('');
      setShowEmojiPicker(false);

      // Clear typing indicator using setDoc
      const typingRef = doc(db, 'typing', chatId);
      await setDoc(typingRef, {
        userId: user.uid,
        isTyping: false,
        timestamp: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = async (e) => {
    setNewMessage(e.target.value);

    // Update typing indicator using setDoc (creates if doesn't exist)
    const typingRef = doc(db, 'typing', chatId);
    try {
      await setDoc(typingRef, {
        userId: user.uid,
        isTyping: true,
        timestamp: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error('Error updating typing indicator:', error);
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to clear typing indicator
    typingTimeoutRef.current = setTimeout(async () => {
      try {
        await setDoc(typingRef, {
          userId: user.uid,
          isTyping: false,
          timestamp: serverTimestamp()
        }, { merge: true });
      } catch (err) {
        console.error('Error clearing typing indicator:', err);
      }
    }, 2000);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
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
      {/* Header */}
      <div className="border-b border-indigo-200/50 dark:border-indigo-800/50 p-6 flex items-center gap-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <motion.button
          onClick={onBack}
          whileHover={{ scale: 1.1, x: -2 }}
          whileTap={{ scale: 0.9 }}
          className="p-3 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-2xl transition-all duration-300 shadow-lg"
        >
          <ArrowLeft className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
        </motion.button>
        <img
          src={friend.photoURL}
          alt={friend.displayName}
          className="w-12 h-12 rounded-full ring-2 ring-indigo-300 dark:ring-indigo-600"
        />
        <div>
          <h3 className="font-bold text-lg text-gray-900 dark:text-white bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            {friend.displayName}
          </h3>
          <p className="text-sm text-indigo-500 dark:text-indigo-400 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${friend.online ? 'bg-green-500' : 'bg-gray-400'}`}></span>
            {friend.online ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence>
          {messages.map((message, index) => {
            const isSender = message.senderId === user.uid;
            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`flex gap-3 ${isSender ? 'flex-row-reverse' : ''}`}
              >
                <img
                  src={isSender ? user.photoURL : friend.photoURL}
                  alt={isSender ? user.displayName : friend.displayName}
                  className="w-8 h-8 rounded-full"
                />
                <div className={`flex flex-col ${isSender ? 'items-end' : 'items-start'} max-w-[70%]`}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className={`px-6 py-3 rounded-3xl shadow-lg backdrop-blur-sm border ${
                      isSender
                        ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white border-indigo-400/30'
                        : 'bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-white border-gray-200/50 dark:border-gray-700/50'
                    } transition-all duration-300 hover:shadow-xl`}
                  >
                    <p className="break-words leading-relaxed">{message.text}</p>
                  </motion.div>
                  <span className="text-xs text-indigo-500 dark:text-indigo-400 mt-2 font-medium">
                    {formatTime(message.createdAt)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        
        {/* Typing Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-3"
          >
            <img
              src={friend.photoURL}
              alt={friend.displayName}
              className="w-8 h-8 rounded-full"
            />
            <div className="bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-2xl">
              <div className="flex gap-1">
                <motion.span
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: 0 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
                <motion.span
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
                <motion.span
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }}
                  className="w-2 h-2 bg-gray-400 rounded-full"
                />
              </div>
            </div>
          </motion.div>
        )}
        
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
            onChange={handleTyping}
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

export default DirectChat;
