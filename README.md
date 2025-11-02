# Chatroom App

A modern, responsive public chatroom application built with React, Firebase, and Tailwind CSS.

## Features

### 🔐 Authentication
- Google Sign-In authentication
- User profile management with display name and avatar
- Automatic user registration on first login

### 💬 Public Chatroom
- Real-time messaging with Firebase Firestore
- Message reactions with emojis (❤️😂👍😮😢 etc.)
- Message timestamps and sender information
- Emoji picker for message input

### 👥 Friends System
- Search users by display name or email
- Send and receive friend requests
- Accept/reject friend requests
- View friends list with online status
- Remove friends

### 💬 Direct Messaging
- Private 1-to-1 chats between friends
- Real-time messaging
- Typing indicators
- Message timestamps

### 🎨 UI & Themes
- Clean, modern design with Tailwind CSS
- Light and Dark theme toggle
- Responsive design for mobile and desktop
- Smooth animations with Framer Motion

## Tech Stack

- **Frontend**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Backend**: Firebase (Auth + Firestore)
- **Emojis**: Emoji Picker React

## Firebase Setup

1. Create a new Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Enable Authentication with Google provider
3. Enable Firestore Database
4. Get your Firebase config from Project Settings
5. Replace the placeholder values in `src/firebase.js`

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd chatroom-app
```

2. Install dependencies:
```bash
npm install
```

3. Configure Firebase:
   - Update `src/firebase.js` with your Firebase project credentials

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:5173](http://localhost:5173) in your browser

## Firebase Collections

### users
```javascript
{
  uid: "user_id",
  displayName: "User Name",
  email: "user@example.com",
  photoURL: "https://...",
  createdAt: Timestamp,
  lastSeen: Timestamp,
  online: boolean
}
```

### messages (Public chat)
```javascript
{
  text: "Hello world!",
  createdAt: Timestamp,
  uid: "user_id",
  displayName: "User Name",
  photoURL: "https://...",
  reactions: {
    "❤️": ["user_id1", "user_id2"],
    "👍": ["user_id3"]
  }
}
```

### friends
```javascript
{
  from: "sender_uid",
  to: "receiver_uid",
  users: ["sender_uid", "receiver_uid"],
  status: "pending" | "accepted",
  createdAt: Timestamp,
  acceptedAt: Timestamp
}
```

### privateMessages
```javascript
{
  chatId: "user1_user2",
  text: "Private message",
  createdAt: Timestamp,
  senderId: "sender_uid",
  receiverId: "receiver_uid",
  senderName: "Sender Name",
  senderPhoto: "https://...",
  read: boolean
}
```

## Deployment

### Vercel
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Deploy automatically

### Render
1. Create a new Static Site on Render
2. Connect your GitHub repository
3. Set build command: `npm run build`
4. Set publish directory: `dist`
5. Deploy

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for your own purposes.
