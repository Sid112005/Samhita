import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';

// Firebase imports
import { auth, db } from '@/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userType = location.state?.userType || 'buyer';
  const { user } = useUser();
  
  const [isLogin, setIsLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  // SIMPLIFIED: Only redirect after successful auth, not automatically
  useEffect(() => {
    // Just mark that we've checked auth state
    setAuthChecked(true);
    console.log('🔐 Auth page loaded - Showing login/signup form');
    console.log('User state:', user);
    console.log('UserType from navigation:', userType);
  }, []);

  // Add timeout to prevent infinite loading
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    if (loading) {
      timeoutId = setTimeout(() => {
        console.log('⏰ Auth timeout - forcing loading to false');
        setLoading(false);
        toast({
          title: "Timeout",
          description: "Authentication is taking too long. Please check your connection and try again.",
          variant: "destructive"
        });
      }, 15000); // 15 second timeout
    }
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [loading]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    console.log('🔄 Starting authentication process...');

    try {
      if (isLogin) {
        // SIGN IN
        console.log('🔐 Attempting sign in with:', formData.email);
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
        
        console.log('✅ Sign in successful');
        toast({
          title: "Welcome Back!",
          description: "Successfully signed in to your account",
        });
      } else {
        // SIGN UP
        console.log('👤 Attempting sign up for:', formData.email);
        
        // Validation
        if (formData.password !== formData.confirmPassword) {
          toast({
            title: "Password Mismatch",
            description: "Passwords don't match!",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }

        if (formData.password.length < 6) {
          toast({
            title: "Weak Password",
            description: "Password should be at least 6 characters",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }

        // Create user in Firebase Auth
        console.log('📧 Creating user in Firebase Auth...');
        const userCredential = await createUserWithEmailAndPassword(
          auth, 
          formData.email, 
          formData.password
        );
        
        console.log('✅ Firebase Auth user created:', userCredential.user.uid);

        // Update user profile with name
        console.log('👤 Updating user profile...');
        await updateProfile(userCredential.user, {
          displayName: formData.name
        });

        // Save user type to Firestore
        console.log('💾 Saving user data to Firestore...');
        try {
          await setDoc(doc(db, 'users', userCredential.user.uid), {
            name: formData.name,
            email: formData.email,
            userType: userType,
            isSeller: userType === 'seller',
            createdAt: new Date(),
            profileCompleted: false,
            lastLogin: new Date()
          });
          console.log('✅ User data saved to Firestore successfully!');
        } catch (firestoreError) {
          console.error('❌ Firestore error:', firestoreError);
          // Continue even if Firestore fails - user is still authenticated
          toast({
            title: "Account Created",
            description: "Your account was created, but there was an issue saving profile data. You can update it later.",
            variant: "default"
          });
        }

        toast({
          title: "🎉 Welcome to Samhita!",
          description: `Account created successfully as ${userType === 'seller' ? 'Artisan' : 'Buyer'}`,
        });
      }

      console.log('🚀 Redirecting user to:', userType === 'seller' ? 'seller-onboarding' : 'marketplace');
      // Redirect based on user type AFTER successful auth
      if (userType === 'seller') {
        navigate('/seller-onboarding');
      } else {
        navigate('/marketplace');
      }

    } catch (error: any) {
      console.error('❌ Authentication error:', error);
      console.error('Error code:', error?.code);
      console.error('Error message:', error?.message);
      
      let errorMessage = 'Authentication failed. Please try again.';
      
      if (error?.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please sign in instead.';
        setIsLogin(true); // Switch to login mode
      } else if (error?.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.';
      } else if (error?.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters.';
      } else if (error?.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email. Please sign up.';
        setIsLogin(false); // Switch to signup mode
      } else if (error?.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (error?.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error?.code === 'auth/too-many-requests') {
        errorMessage = 'Too many attempts. Please try again later.';
      } else if (error?.code === 'auth/operation-not-allowed') {
        errorMessage = 'Email/password accounts are not enabled. Please contact support.';
      }

      toast({
        title: "Authentication Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      console.log('🏁 Authentication process completed');
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    console.log('🔐 Starting Google authentication...');
    
    try {
      const provider = new GoogleAuthProvider();
      // Add scopes if needed
      provider.addScope('profile');
      provider.addScope('email');
      
      const result = await signInWithPopup(auth, provider);
      console.log('✅ Google auth successful:', result.user.uid);
      
      // Check if user already exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      
      if (!userDoc.exists()) {
        // Save user type for new Google sign-in
        try {
          await setDoc(doc(db, 'users', result.user.uid), {
            name: result.user.displayName || result.user.email?.split('@')[0] || 'User',
            email: result.user.email,
            userType: userType,
            isSeller: userType === 'seller',
            createdAt: new Date(),
            profileCompleted: false,
            lastLogin: new Date(),
            photoURL: result.user.photoURL
          });
          console.log('✅ New Google user data saved to Firestore');
        } catch (firestoreError) {
          console.error('❌ Firestore error for Google user:', firestoreError);
          // Continue even if Firestore fails
        }
      } else {
        console.log('✅ Existing Google user found in Firestore');
      }

      toast({
        title: "Welcome to Samhita!",
        description: `Successfully signed in as ${userType === 'seller' ? 'Artisan' : 'Buyer'}`,
      });

      console.log('🚀 Redirecting Google user...');
      // Redirect based on user type AFTER successful auth
      if (userType === 'seller') {
        navigate('/seller-onboarding');
      } else {
        navigate('/marketplace');
      }

    } catch (error: any) {
      console.error('❌ Google auth error:', error);
      console.error('Google error code:', error?.code);
      
      let errorMessage = "Google Sign-In Failed. Please try again or use email/password.";
      
      if (error?.code === 'auth/popup-closed-by-user') {
        errorMessage = "Google sign-in was cancelled.";
      } else if (error?.code === 'auth/popup-blocked') {
        errorMessage = "Popup was blocked. Please allow popups for this site.";
      } else if (error?.code === 'auth/operation-not-allowed') {
        errorMessage = "Google Sign-In is not enabled. Please use email/password.";
      }

      toast({
        title: "Google Sign-In Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 shadow-xl">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-samhita-dark mb-2">
            SAMHITA
          </h1>
          <h2 className="text-xl font-semibold text-gray-800">
            {isLogin ? 'Welcome Back' : `Join as ${userType === 'seller' ? 'Artisan' : 'Buyer'}`}
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            {isLogin 
              ? 'Sign in to your account' 
              : userType === 'seller' 
                ? 'Start selling your handmade crafts' 
                : 'Discover authentic Indian handicrafts'
            }
          </p>
        </div>
        
        {/* Auth Form */}
        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <Input
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required={!isLogin}
                className="w-full"
                disabled={loading}
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <Input
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              className="w-full"
              disabled={loading}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password *
            </label>
            <Input
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
              className="w-full"
              disabled={loading}
              minLength={6}
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password *
              </label>
              <Input
                type="password"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                required={!isLogin}
                className="w-full"
                disabled={loading}
                minLength={6}
              />
            </div>
          )}

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-samhita-gold hover:bg-yellow-600 text-samhita-dark font-semibold py-3 rounded-xl transition-all duration-200"
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-samhita-dark mr-2"></div>
                Please wait...
              </div>
            ) : (
              isLogin ? 'Sign In' : `Sign Up as ${userType === 'seller' ? 'Artisan' : 'Buyer'}`
            )}
          </Button>
        </form>

        {/* Divider - Only show if Google auth is enabled */}
        <div className="my-6 flex items-center">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="px-3 text-gray-500 text-sm">OR</span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        {/* Google Sign In */}
        <div>
          <Button 
            onClick={handleGoogleAuth}
            variant="outline"
            className="w-full border-gray-300 hover:bg-gray-50 py-3"
            disabled={loading}
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 mr-2" />
            Continue with Google
          </Button>
        </div>

        {/* Toggle between Login/Signup */}
        <p className="text-center mt-6 text-sm text-gray-600">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="text-samhita-gold hover:underline font-medium"
            disabled={loading}
          >
            {isLogin ? 'Sign Up' : 'Sign In'}
          </button>
        </p>

        {/* User Type Info */}
        <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
          <h4 className="font-semibold text-amber-800 text-sm mb-1 flex items-center gap-2">
            {userType === 'seller' ? '🎨 For Artisans' : '🛍️ For Buyers'}
          </h4>
          <p className="text-xs text-amber-700">
            {userType === 'seller' 
              ? 'List your handmade crafts, reach global customers, and preserve traditional arts with AI-powered tools.' 
              : 'Discover authentic handmade products directly from Indian artisans with rich cultural stories and heritage.'
            }
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Auth;