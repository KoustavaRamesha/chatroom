import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, onSnapshot, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Search, UserPlus, Check, X, MessageSquare, Users, Clock } from 'lucide-react';

const Friends = ({ onStartChat }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friends, setFriends] = useState([]);
  const [filteredFriends, setFilteredFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('friends');
  const user = auth.currentUser;

  useEffect(() => {
    const friendsQuery = query(
      collection(db, 'friends'),
      where('users', 'array-contains', user.uid)
    );

    const unsubscribeFriends = onSnapshot(friendsQuery, async (snapshot) => {
      const friendsData = [];
      const requestsData = [];

      for (const docSnap of snapshot.docs) {
        const data = { id: docSnap.id, ...docSnap.data() };

        if (data.status === 'accepted') {
          const otherUserId = data.users.find(uid => uid !== user.uid);
          const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', otherUserId)));
          if (!userDoc.empty) {
            friendsData.push({
              ...data,
              friendInfo: userDoc.docs[0].data()
            });
          }
        } else if (data.status === 'pending') {
          if (data.to === user.uid) {
            // Incoming friend request - show in requests tab
            const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', data.from)));
            if (!userDoc.empty) {
              requestsData.push({
                ...data,
                fromInfo: userDoc.docs[0].data()
              });
            }
          } else if (data.from === user.uid) {
            // Outgoing friend request - show in friends list as pending
            const otherUserId = data.users.find(uid => uid !== user.uid);
            const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', otherUserId)));
            if (!userDoc.empty) {
              friendsData.push({
                ...data,
                friendInfo: userDoc.docs[0].data(),
                pending: true // Mark as pending friendship
              });
            }
          }
        }
      }

      setFriends(friendsData);
      setFriendRequests(requestsData);
    });

    return () => unsubscribeFriends();
  }, [user.uid]);

  // Filter friends based on search query
  useEffect(() => {
    if (activeTab === 'friends' && searchQuery.trim()) {
      const filtered = friends.filter(friend =>
        friend.friendInfo.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        friend.friendInfo.email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredFriends(filtered);
    } else {
      setFilteredFriends(friends);
    }
  }, [friends, searchQuery, activeTab]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef);
      const snapshot = await getDocs(q);
      
      const results = snapshot.docs
        .map(doc => doc.data())
        .filter(u => 
          u.uid !== user.uid && 
          (u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           u.email?.toLowerCase().includes(searchQuery.toLowerCase()))
        );
      
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const sendFriendRequest = async (toUserId) => {
    try {
      const existingRequest = await getDocs(
        query(
          collection(db, 'friends'),
          where('users', 'array-contains', user.uid)
        )
      );

      const existingDoc = existingRequest.docs.find(doc => {
        const data = doc.data();
        return data.users.includes(toUserId);
      });

      if (existingDoc) {
        const data = existingDoc.data();
        if (data.status === 'accepted') {
          alert('You are already friends!');
        } else {
          alert('Friend request already sent and is pending acceptance.');
        }
        return;
      }

      await addDoc(collection(db, 'friends'), {
        from: user.uid,
        to: toUserId,
        users: [user.uid, toUserId],
        status: 'pending',
        createdAt: serverTimestamp()
      });

      alert('Friend request sent!');
      setSearchResults([]);
      setSearchQuery('');
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  const acceptFriendRequest = async (requestId) => {
    try {
      await updateDoc(doc(db, 'friends', requestId), {
        status: 'accepted',
        acceptedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error accepting friend request:', error);
    }
  };

  const rejectFriendRequest = async (requestId) => {
    try {
      await deleteDoc(doc(db, 'friends', requestId));
    } catch (error) {
      console.error('Error rejecting friend request:', error);
    }
  };

  const removeFriend = async (friendshipId) => {
    if (confirm('Are you sure you want to remove this friend?')) {
      try {
        await deleteDoc(doc(db, 'friends', friendshipId));
      } catch (error) {
        console.error('Error removing friend:', error);
      }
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
      <div className="border-b border-indigo-200/50 dark:border-indigo-800/50 p-6">
        <div className="flex gap-3 mb-6">
          <motion.button
            onClick={() => setActiveTab('friends')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex-1 py-3 px-6 rounded-2xl font-semibold transition-all duration-300 shadow-lg ${
              activeTab === 'friends'
                ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-indigo-500/25'
                : 'bg-white/80 dark:bg-gray-800/80 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 border border-indigo-200/50 dark:border-indigo-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Users className="w-5 h-5" />
              <span>Friends</span>
              <span className="bg-indigo-600 text-white text-xs rounded-full px-2 py-1 min-w-[24px] text-center">
                {friends.length}
              </span>
            </div>
          </motion.button>
          <motion.button
            onClick={() => setActiveTab('requests')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex-1 py-3 px-6 rounded-2xl font-semibold transition-all duration-300 shadow-lg relative ${
              activeTab === 'requests'
                ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-indigo-500/25'
                : 'bg-white/80 dark:bg-gray-800/80 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 border border-indigo-200/50 dark:border-indigo-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Clock className="w-5 h-5" />
              <span>Requests</span>
            </div>
            {friendRequests.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-gradient-to-r from-pink-500 to-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-lg">
                {friendRequests.length}
              </span>
            )}
          </motion.button>
          <motion.button
            onClick={() => setActiveTab('search')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex-1 py-3 px-6 rounded-2xl font-semibold transition-all duration-300 shadow-lg ${
              activeTab === 'search'
                ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-indigo-500/25'
                : 'bg-white/80 dark:bg-gray-800/80 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 border border-indigo-200/50 dark:border-indigo-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Search className="w-5 h-5" />
              <span>Search</span>
            </div>
          </motion.button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'search' && (
          <div className="space-y-6">
            <div className="flex gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search by name or email..."
                className="flex-1 px-6 py-3 rounded-2xl border-2 border-indigo-200/50 dark:border-indigo-700/50 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm text-gray-900 dark:text-white placeholder-indigo-400 dark:placeholder-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-300/50 dark:focus:ring-indigo-600/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-all duration-300 shadow-lg"
              />
              <motion.button
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 10px 25px rgba(99, 102, 241, 0.3)"
                }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSearch}
                className="px-6 py-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-2xl flex items-center gap-2 transition-all duration-300 shadow-lg font-semibold"
              >
                <Search className="w-5 h-5" />
                <span className="hidden sm:inline">Search</span>
              </motion.button>
            </div>

            {searchResults.map((result) => (
              <motion.div
                key={result.uid}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.01 }}
                className="flex items-center justify-between p-4 bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-lg backdrop-blur-sm border border-indigo-200/50 dark:border-indigo-700/50 transition-all duration-300 hover:shadow-xl"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={result.photoURL}
                    alt={result.displayName}
                    className="w-12 h-12 rounded-full ring-2 ring-indigo-300 dark:ring-indigo-600"
                  />
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white text-lg">
                      {result.displayName}
                    </p>
                    <p className="text-sm text-indigo-500 dark:text-indigo-400">
                      {result.email}
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{
                    scale: 1.1,
                    boxShadow: "0 8px 20px rgba(99, 102, 241, 0.3)"
                  }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => sendFriendRequest(result.uid)}
                  className="p-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-2xl shadow-lg transition-all duration-300"
                >
                  <UserPlus className="w-6 h-6" />
                </motion.button>
              </motion.div>
            ))}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="space-y-4">
            {friendRequests.length === 0 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-indigo-500 dark:text-indigo-400 py-12 text-lg font-medium"
              >
                No pending friend requests
              </motion.p>
            ) : (
              friendRequests.map((request) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ scale: 1.01 }}
                  className="flex items-center justify-between p-4 bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-lg backdrop-blur-sm border border-indigo-200/50 dark:border-indigo-700/50 transition-all duration-300 hover:shadow-xl"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={request.fromInfo.photoURL}
                      alt={request.fromInfo.displayName}
                      className="w-12 h-12 rounded-full ring-2 ring-indigo-300 dark:ring-indigo-600"
                    />
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white text-lg">
                        {request.fromInfo.displayName}
                      </p>
                      <p className="text-sm text-indigo-500 dark:text-indigo-400">
                        wants to be friends
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{
                        scale: 1.1,
                        boxShadow: "0 8px 20px rgba(34, 197, 94, 0.3)"
                      }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => acceptFriendRequest(request.id)}
                      className="p-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-2xl shadow-lg transition-all duration-300"
                    >
                      <Check className="w-6 h-6" />
                    </motion.button>
                    <motion.button
                      whileHover={{
                        scale: 1.1,
                        boxShadow: "0 8px 20px rgba(239, 68, 68, 0.3)"
                      }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => rejectFriendRequest(request.id)}
                      className="p-3 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white rounded-2xl shadow-lg transition-all duration-300"
                    >
                      <X className="w-6 h-6" />
                    </motion.button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {activeTab === 'friends' && (
          <div className="space-y-6">
            <div className="flex gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search friends by name or email..."
                className="flex-1 px-6 py-3 rounded-2xl border-2 border-indigo-200/50 dark:border-indigo-700/50 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm text-gray-900 dark:text-white placeholder-indigo-400 dark:placeholder-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-300/50 dark:focus:ring-indigo-600/30 focus:border-indigo-400 dark:focus:border-indigo-500 transition-all duration-300 shadow-lg"
              />
              <motion.button
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 10px 25px rgba(99, 102, 241, 0.3)"
                }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSearchQuery('')}
                className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-2xl flex items-center gap-2 transition-all duration-300 shadow-lg font-semibold"
              >
                <X className="w-5 h-5" />
                <span className="hidden sm:inline">Clear</span>
              </motion.button>
            </div>

            <div className="space-y-4">
              {filteredFriends.length === 0 ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center text-indigo-500 dark:text-indigo-400 py-12 text-lg font-medium"
                >
                  {friends.length === 0 ? 'No friends yet. Search for users to add!' : 'No friends match your search.'}
                </motion.p>
              ) : (
                filteredFriends.map((friend) => (
                  <motion.div
                    key={friend.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.01 }}
                    className="flex items-center justify-between p-4 bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-lg backdrop-blur-sm border border-indigo-200/50 dark:border-indigo-700/50 transition-all duration-300 hover:shadow-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img
                          src={friend.friendInfo.photoURL}
                          alt={friend.friendInfo.displayName}
                          className="w-12 h-12 rounded-full ring-2 ring-indigo-300 dark:ring-indigo-600"
                        />
                        {friend.friendInfo.online && (
                          <span className="absolute bottom-0 right-0 w-4 h-4 bg-gradient-to-r from-green-400 to-emerald-400 border-2 border-white dark:border-gray-800 rounded-full shadow-lg"></span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-900 dark:text-white text-lg">
                            {friend.friendInfo.displayName}
                          </p>
                          {friend.pending && (
                            <span className="text-xs bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 px-2 py-1 rounded-full font-medium">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-indigo-500 dark:text-indigo-400 flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${friend.friendInfo.online ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                          {friend.friendInfo.online ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <motion.button
                        whileHover={{
                          scale: 1.1,
                          boxShadow: "0 8px 20px rgba(99, 102, 241, 0.3)"
                        }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onStartChat(friend.friendInfo)}
                        className="p-3 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-2xl shadow-lg transition-all duration-300"
                        title="Send message"
                      >
                        <MessageSquare className="w-6 h-6" />
                      </motion.button>
                      <motion.button
                        whileHover={{
                          scale: 1.1,
                          boxShadow: "0 8px 20px rgba(239, 68, 68, 0.3)"
                        }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => removeFriend(friend.id)}
                        className="p-3 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white rounded-2xl shadow-lg transition-all duration-300"
                        title="Remove friend"
                      >
                        <X className="w-6 h-6" />
                      </motion.button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default Friends;
