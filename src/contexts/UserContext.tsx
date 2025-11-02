import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface User {
  uid: string;
  email: string | null;
  name: string;
  displayName?: string; // Added this property
  userType: 'buyer' | 'seller';
  createdAt: Date;
}

interface UserContextType {
  user: User | null;
  loading: boolean;
}

const UserContext = createContext<UserContextType>({ user: null, loading: true });

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Get user data from Firestore
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            // User exists in Firestore
            const userData = userDoc.data();
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: userData.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              displayName: firebaseUser.displayName || undefined, // Added this line
              userType: userData.userType || 'buyer',
              createdAt: userData.createdAt?.toDate() || new Date()
            });
          } else {
            // New user - create profile in Firestore
            const newUser = {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              email: firebaseUser.email,
              userType: 'buyer', // Default to buyer
              createdAt: new Date()
            };

            await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
            
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: newUser.name,
              displayName: firebaseUser.displayName || undefined, // Added this line
              userType: 'buyer',
              createdAt: new Date()
            });
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          // Fallback user data
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            displayName: firebaseUser.displayName || undefined, // Added this line
            userType: 'buyer',
            createdAt: new Date()
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <UserContext.Provider value={{ user, loading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};