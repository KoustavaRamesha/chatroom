import { useState } from 'react';
import { motion } from 'framer-motion';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Check } from 'lucide-react';

const ProfilePictureSelector = ({ user, onComplete }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sample profile pictures - you can replace these with your own URLs
  const sampleImages = [
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Buster',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Bailey',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Daisy',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Max',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Luna',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Coco',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Milo',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Nala',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Oscar'
  ];

  const handleSelectImage = (imageUrl) => {
    setSelectedImage(imageUrl);
  };

  const handleConfirmSelection = async () => {
    if (!selectedImage) return;

    console.log('Saving profile picture selection...');
    setLoading(true);
    try {
      const userRef = doc(db, 'users', user.uid);

      // Save all user data including profile picture selection
      const userData = {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: selectedImage,
        profilePictureSelected: true,
        createdAt: new Date(),
        lastUpdated: new Date()
      };

      console.log('Saving user data:', userData);
      await setDoc(userRef, userData, { merge: true });
      console.log('Profile picture saved successfully');
      onComplete();
    } catch (error) {
      console.error('Error saving profile picture:', error);
      alert('Failed to save profile picture. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-20 w-32 h-32 bg-white rounded-full"></div>
        <div className="absolute bottom-20 right-20 w-24 h-24 bg-white rounded-full"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-white rounded-full"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-8 md:p-12 max-w-2xl w-full relative z-10 border border-white/20"
      >
        {/* Floating Elements */}
        <motion.div
          animate={{
            y: [0, -10, 0],
            rotate: [0, 5, 0]
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -top-6 -right-6 w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg"
        >
          <User className="w-8 h-8 text-white" />
        </motion.div>

        <motion.div
          animate={{
            y: [0, 10, 0],
            rotate: [0, -5, 0]
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1
          }}
          className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg"
        >
          <Check className="w-6 h-6 text-white" />
        </motion.div>

        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          className="flex justify-center mb-8"
        >
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl shadow-xl">
            <User className="w-16 h-16 text-white" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
            Choose Your Avatar
          </h1>
          <p className="text-gray-600 text-lg leading-relaxed">
            Pick a profile picture to represent you in the chatroom
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-3 md:grid-cols-4 gap-6 mb-8"
        >
          {sampleImages.map((imageUrl, index) => (
            <motion.div
              key={index}
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.95 }}
              className={`relative cursor-pointer rounded-2xl overflow-hidden border-4 transition-all duration-300 ${
                selectedImage === imageUrl
                  ? 'border-indigo-500 ring-4 ring-indigo-200 shadow-xl'
                  : 'border-gray-200 hover:border-indigo-300 hover:shadow-lg'
              }`}
              onClick={() => handleSelectImage(imageUrl)}
            >
              <img
                src={imageUrl}
                alt={`Avatar ${index + 1}`}
                className="w-20 h-20 md:w-24 md:h-24 object-cover"
              />
              {selectedImage === imageUrl && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 bg-opacity-90 flex items-center justify-center"
                >
                  <Check className="w-10 h-10 text-white drop-shadow-lg" />
                </motion.div>
              )}
            </motion.div>
          ))}
        </motion.div>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          whileHover={{
            scale: 1.02,
            boxShadow: "0 20px 40px rgba(0,0,0,0.1)"
          }}
          whileTap={{ scale: 0.98 }}
          onClick={handleConfirmSelection}
          disabled={!selectedImage || loading}
          className={`w-full font-semibold py-4 px-6 rounded-2xl transition-all duration-300 shadow-xl mb-6 ${
            selectedImage && !loading
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-3">
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span className="text-lg">Saving Your Avatar...</span>
            </div>
          ) : (
            <span className="text-lg">Continue to Chatroom</span>
          )}
        </motion.button>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-center"
        >
          <p className="text-sm text-gray-500 leading-relaxed">
            You can update your avatar anytime in settings
          </p>
        </motion.div>

        {/* Decorative Elements */}
        <div className="absolute top-4 right-4 w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
        <div className="absolute bottom-4 left-4 w-1 h-1 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute top-1/2 left-4 w-1.5 h-1.5 bg-pink-400 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
      </motion.div>
    </div>
  );
};

export default ProfilePictureSelector;
