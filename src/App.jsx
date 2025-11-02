import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from './firebase';
import { doc, updateDoc, serverTimestamp, getDoc, setDoc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { MessageCircle, Users, LogOut } from 'lucide-react';
import LoginPage from './components/LoginPage';
import ChatRoom from './components/ChatRoom';
import Friends from './components/Friends';
import DirectChat from './components/DirectChat';
import ThemeToggle from './components/ThemeToggle';
import ProfilePictureSelector from './components/ProfilePictureSelector';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState('chatroom'); // chatroom, friends, directchat
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [needsProfilePicture, setNeedsProfilePicture] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      // Update online status and check profile picture selection
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);

        // Ensure user document exists with basic info
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            console.log('Creating user document for:', currentUser.displayName);
            await setDoc(userRef, {
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL,
              createdAt: serverTimestamp(),
              online: true,
              lastSeen: serverTimestamp()
            });
            console.log('User document created successfully');
          } else {
            // Update online status
            await setDoc(userRef, {
              online: true,
              lastSeen: serverTimestamp()
            }, { merge: true });
          }
        } catch (error) {
          console.error('Error ensuring user document exists:', error);
        }

        // Check if user has selected a profile picture and fetch user profile
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            console.log('User data from Firestore:', userData);
            console.log('Profile picture selected:', userData.profilePictureSelected);
            console.log('Has photoURL:', !!userData.photoURL);
            setUserProfile(userData);
            // Check if user has both selected a profile picture AND has a photoURL
            const hasSelectedProfile = userData.profilePictureSelected === true && userData.photoURL;
            setNeedsProfilePicture(!hasSelectedProfile);
            console.log('Needs profile picture:', !hasSelectedProfile);
          } else {
            // New user, will need to select profile picture
            console.log('New user - no document found, needs profile picture');
            setUserProfile(null);
            setNeedsProfilePicture(true);
          }
        } catch (error) {
          console.error('Error checking profile picture status:', error);
          setUserProfile(null);
          setNeedsProfilePicture(true); // Default to needing selection on error
        }
      } else {
        setUserProfile(null);
        setNeedsProfilePicture(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Update online status on window close/unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        updateDoc(userRef, {
          online: false,
          lastSeen: serverTimestamp()
        }).catch(() => {});
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [user]);

  const handleLogout = async () => {
    if (loggingOut) return; // Prevent multiple clicks

    setLoggingOut(true);
    try {
      // Update offline status (don't fail logout if this fails)
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            online: false,
            lastSeen: serverTimestamp()
          });
        } catch (firestoreError) {
          console.warn('Failed to update user status, but continuing with logout:', firestoreError);
        }
      }

      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
      alert('Failed to log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleStartChat = (friend) => {
    setSelectedFriend(friend);
    setActiveView('directchat');
  };

  const handleBackFromChat = () => {
    setSelectedFriend(null);
    setActiveView('friends');
  };

  const handleProfilePictureComplete = async () => {
    setNeedsProfilePicture(false);
    // Refresh user profile data to show the new profile picture
    if (user) {
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setUserProfile(userSnap.data());
        }
      } catch (error) {
        console.error('Error refreshing user profile:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (needsProfilePicture) {
    return <ProfilePictureSelector user={user} onComplete={handleProfilePictureComplete} />;
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950 dark:via-purple-950 dark:to-pink-950">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-indigo-200/50 dark:border-indigo-800/50 px-6 py-4 shadow-lg">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4"
          >
            <div className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-3 rounded-2xl shadow-lg">
              <MessageCircle className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Chatroom
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-6"
          >
            <ThemeToggle />

            <div className="flex items-center gap-4">
              <img
                src={userProfile?.photoURL || user.photoURL}
                alt={user.displayName}
                className="w-12 h-12 rounded-full ring-3 ring-indigo-300 dark:ring-indigo-600 shadow-lg"
              />
              <div className="hidden sm:block">
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {user.displayName}
                </p>
                <p className="text-xs text-indigo-500 dark:text-indigo-400">
                  {user.email}
                </p>
              </div>
            </div>

            <motion.button
              whileHover={!loggingOut ? { scale: 1.05 } : {}}
              whileTap={!loggingOut ? { scale: 0.95 } : {}}
              onClick={handleLogout}
              disabled={loggingOut}
              className={`p-3 rounded-2xl text-white transition-all duration-300 shadow-lg ${
                loggingOut
                  ? 'bg-red-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600'
              }`}
              title={loggingOut ? 'Logging out...' : 'Logout'}
            >
              {loggingOut ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogOut className="w-6 h-6" />
              )}
            </motion.button>
          </motion.div>
        </div>
      </header>

      {/* Navigation Tabs */}
      {activeView !== 'directchat' && (
        <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm border-b border-indigo-200/30 dark:border-indigo-800/30 px-6 py-2">
          <div className="flex gap-4 max-w-7xl mx-auto">
            <motion.button
              onClick={() => setActiveView('chatroom')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-3 px-6 py-4 font-semibold transition-all duration-300 relative rounded-2xl ${
                activeView === 'chatroom'
                  ? 'text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-lg'
                  : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white hover:bg-indigo-50 dark:hover:bg-indigo-900/50'
              }`}
            >
              <MessageCircle className="w-6 h-6" />
              <span className="hidden sm:inline">Public Chat</span>
              {activeView === 'chatroom' && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-white rounded-full"
                  initial={false}
                />
              )}
            </motion.button>

            <motion.button
              onClick={() => setActiveView('friends')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-3 px-6 py-4 font-semibold transition-all duration-300 relative rounded-2xl ${
                activeView === 'friends'
                  ? 'text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-lg'
                  : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white hover:bg-indigo-50 dark:hover:bg-indigo-900/50'
              }`}
            >
              <Users className="w-6 h-6" />
              <span className="hidden sm:inline">Friends</span>
              {activeView === 'friends' && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-white rounded-full"
                  initial={false}
                />
              )}
            </motion.button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <div className="h-full max-w-7xl mx-auto">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeView === 'chatroom' && <ChatRoom />}
            {activeView === 'friends' && <Friends onStartChat={handleStartChat} />}
            {activeView === 'directchat' && selectedFriend && (
              <DirectChat friend={selectedFriend} onBack={handleBackFromChat} />
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default App;
