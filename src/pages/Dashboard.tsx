import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/use-toast';
import { useUser } from '@/contexts/UserContext';
import { 
  IconArrowLeft, 
  IconUser, 
  IconEdit, 
  IconClipboardList, 
  IconMapPin,
  IconSettings,
  IconHome,
  IconBookmark,
  IconShoppingCart,
  IconPlus,
  IconLogout
} from '@tabler/icons-react';
import bluePottery from '@/assets/blue-pottery.jpg';
import { auth, db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, limit, where } from 'firebase/firestore';

interface Product {
  id: string;
  productName: string;
  price: number;
  description: string;
  artisanName: string;
  imageUrls: string[];
  category: string;
  createdAt: any;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProducts, setUserProducts] = useState<Product[]>([]);

  // ADD DEBUG LOGS
  useEffect(() => {
    console.log('🔍 DASHBOARD USER DATA:', user);
    console.log('🔍 Firebase Auth Current User:', auth.currentUser);
    console.log('🔍 User Name:', user?.name);
    console.log('🔍 User Email:', user?.email);
  }, [user]);

  useEffect(() => {
    fetchProducts();
    if (user?.userType === 'seller') {
      fetchUserProducts();
    }
  }, [user]);

  const fetchProducts = async () => {
    try {
      console.log('🔄 Fetching products from Firestore...');
      
      const productsQuery = query(
        collection(db, 'products'),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc'),
        limit(6)
      );
      
      const querySnapshot = await getDocs(productsQuery);
      console.log(`📦 Found ${querySnapshot.size} products`);
      
      const productsData: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        console.log('Product data:', data);
        
        productsData.push({
          id: doc.id,
          productName: data.productName || data.name || 'Unnamed Product',
          price: data.price || 0,
          description: data.description || '',
          artisanName: data.artisanName || data.artisan || 'Unknown Artisan',
          imageUrls: data.imageUrls || data.images || [],
          category: data.category || 'uncategorized',
          createdAt: data.createdAt
        });
      });
      
      console.log('✅ Processed products:', productsData);
      setProducts(productsData);
      
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      toast({
        title: "Error",
        description: "Failed to load products",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProducts = async () => {
    if (!user) return;
    
    try {
      console.log(`🔄 Fetching products for user: ${user.uid}`);
      
      const userProductsQuery = query(
        collection(db, 'products'),
        where('artisanId', '==', user.uid),
        where('status', '==', 'active'),
        orderBy('createdAt', 'desc'),
        limit(3)
      );
      
      const querySnapshot = await getDocs(userProductsQuery);
      console.log(`🎨 Found ${querySnapshot.size} user products`);
      
      const userProductsData: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        userProductsData.push({
          id: doc.id,
          productName: data.productName || data.name || 'Unnamed Product',
          price: data.price || 0,
          description: data.description || '',
          artisanName: data.artisanName || data.artisan || 'Unknown Artisan',
          imageUrls: data.imageUrls || data.images || [],
          category: data.category || 'uncategorized',
          createdAt: data.createdAt
        });
      });
      
      setUserProducts(userProductsData);
    } catch (error) {
      console.error('❌ Error fetching user products:', error);
    }
  };

  const handleLogout = async () => {
    try {
      console.log('🚪 Logging out user...');
      await auth.signOut();
      console.log('✅ User logged out');
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        title: "Logout failed",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const stats = [
    { value: products.length, label: 'Products', color: 'text-samhita-gold' },
    { value: 2000, label: 'Livelihoods', color: 'text-green-500' },
    { value: 27, label: 'Artforms', color: 'text-blue-500' }
  ];

  const menuItems = [
    { icon: IconEdit, label: 'Edit Profile', action: () => navigate('/profile/edit') },
    { icon: IconClipboardList, label: 'Order History', action: () => navigate('/orders') },
    { icon: IconMapPin, label: 'Shipping Address', action: () => navigate('/address') }
  ];

  const getInitials = (name: string) => {
    return name ? name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U';
  };

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${bluePottery})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85"></div>
      
      <div className="relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between p-4 pt-12">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/marketplace')}
            className="text-white hover:bg-white/20"
          >
            <IconArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            {/* ADD PRODUCT BUTTON FOR SELLERS */}
            {user?.userType === 'seller' && (
              <Button 
                onClick={() => navigate('/seller-onboarding')}
                className="bg-samhita-gold hover:bg-yellow-600 text-samhita-dark font-semibold"
                size="sm"
              >
                <IconPlus className="h-4 w-4 mr-1" />
                Add Product
              </Button>
            )}
            {/* FORCE LOGOUT BUTTON */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="p-2 text-white hover:bg-white/20 border border-white/30"
              onClick={async () => {
                console.log('🔄 FORCE LOGOUT - Clearing everything...');
                await auth.signOut();
                localStorage.clear();
                sessionStorage.clear();
                window.location.href = '/'; // Hard redirect
              }}
            >
              <IconLogout className="h-5 w-5" />
              <span className="ml-1 text-xs">Force Logout</span>
            </Button>
          </div>
        </header>

        <div className="px-4 pb-8 space-y-6">
          {/* Profile Section - FIXED */}
          <div className="text-center text-white">
            <div className="w-20 h-20 bg-gradient-to-br from-samhita-gold to-yellow-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-samhita-dark font-bold text-2xl">
                {getInitials(user?.name || user?.displayName || 'User')}
              </span>
            </div>
            <h1 className="text-2xl font-bold mb-1">
              Hi, {user?.name || user?.displayName || 'User'}
            </h1>
            <div className="flex items-center justify-center gap-1 text-white/80 text-sm">
              <IconMapPin className="h-4 w-4" />
              <span>{user?.userType === 'seller' ? 'ARTISAN' : 'ART ENTHUSIAST'}</span>
            </div>
            <p className="text-white/60 text-sm capitalize">
              {user?.userType || 'User'}
            </p>
          </div>

          {/* Followers/Following */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
            <div className="grid grid-cols-2 gap-4 text-center text-white">
              <div>
                <p className="text-sm text-white/60">FOLLOWERS</p>
                <p className="text-xl font-bold">95</p>
              </div>
              <div>
                <p className="text-sm text-white/60">FOLLOWING</p>
                <p className="text-xl font-bold">100</p>
              </div>
            </div>
          </Card>

          {/* Swadeshi Points */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
            <div className="text-white">
              <p className="text-sm text-white/80 mb-2">YOU HAVE <span className="font-bold text-samhita-gold">300/500</span> SWADESHI POINTS</p>
              <Progress value={60} className="h-2 bg-white/20" />
            </div>
          </Card>

          {/* Seller Section */}
          {user?.userType === 'seller' && (
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
              <div className="text-white mb-4">
                <h3 className="font-semibold text-lg mb-2">Your Crafts</h3>
                <p className="text-sm text-white/80">
                  {userProducts.length} products listed
                </p>
              </div>
              
              {userProducts.length > 0 ? (
                <div className="space-y-3">
                  {userProducts.map((product) => (
                    <div key={product.id} className="flex items-center gap-3 bg-white/5 rounded-lg p-3">
                      {product.imageUrls && product.imageUrls.length > 0 ? (
                        <img
                          src={product.imageUrls[0]}
                          alt={product.productName}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-white/10 rounded flex items-center justify-center">
                          <IconUser className="h-6 w-6 text-white/40" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className="text-white font-medium text-sm">{product.productName}</h4>
                        <p className="text-samhita-gold text-sm">₹{product.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-white/60 text-sm mb-3">No products listed yet</p>
                  <Button 
                    onClick={() => navigate('/seller-onboarding')}
                    className="bg-samhita-gold hover:bg-yellow-600 text-samhita-dark"
                    size="sm"
                  >
                    <IconPlus className="h-4 w-4 mr-1" />
                    Add First Product
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Featured Products - FIXED */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
            <div className="text-white mb-4">
              <h3 className="font-semibold text-lg mb-2">Featured Crafts</h3>
              <p className="text-sm text-white/80">
                Discover beautiful handmade products
              </p>
            </div>
            
            {loading ? (
              <div className="text-center text-white/60 py-4">
                Loading products...
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {products.slice(0, 4).map((product) => (
                  <div 
                    key={product.id} 
                    className="bg-white/5 rounded-lg overflow-hidden cursor-pointer hover:bg-white/10 transition-colors"
                    onClick={() => navigate(`/product/${product.id}`)}
                  >
                    {product.imageUrls && product.imageUrls.length > 0 ? (
                      <img
                        src={product.imageUrls[0]}
                        alt={product.productName}
                        className="w-full h-20 object-cover"
                      />
                    ) : (
                      <div className="w-full h-20 bg-white/10 flex items-center justify-center">
                        <IconUser className="h-8 w-8 text-white/30" />
                      </div>
                    )}
                    <div className="p-2">
                      <h4 className="text-white font-medium text-xs line-clamp-1">{product.productName}</h4>
                      <p className="text-samhita-gold text-xs">₹{product.price}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-white/60 py-4">
                No products available yet
              </div>
            )}
          </Card>

          {/* Impact Stats */}
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-4">
            <div className="text-white mb-3">
              <p className="text-sm text-white/80">WITH YOUR HELP WE HAVE</p>
              <div className="flex items-center gap-2 text-xs text-white/60">
                <span className="bg-green-500 w-2 h-2 rounded-full"></span>
                <span>1650 Impacted</span>
                <span className="bg-blue-500 w-2 h-2 rounded-full ml-4"></span>
                <span>Supported</span>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              {stats.map((stat, index) => (
                <div key={index} className="text-white">
                  <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-sm text-white/80">{stat.label}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Menu Items */}
          <div className="space-y-3">
            {menuItems.map((item, index) => (
              <Button
                key={index}
                variant="ghost"
                onClick={item.action}
                className="w-full justify-start text-white hover:bg-white/20 h-12 rounded-2xl"
              >
                <item.icon className="h-5 w-5 mr-3" />
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-black/50 backdrop-blur-sm border-t border-white/20 px-4 py-2 z-40">
        <div className="flex justify-around items-center">
          <Button 
            variant="ghost" 
            className="flex flex-col items-center gap-1 p-2"
            onClick={() => navigate('/marketplace')}
          >
            <IconHome className="h-5 w-5 text-white/60" />
            <span className="text-xs text-white/60">Home</span>
          </Button>
          <Button 
            variant="ghost" 
            className="flex flex-col items-center gap-1 p-2"
            onClick={() => navigate('/discover')}
          >
            <IconBookmark className="h-5 w-5 text-white/60" />
            <span className="text-xs text-white/60">Discover</span>
          </Button>
          <Button 
            variant="ghost" 
            className="flex flex-col items-center gap-1 p-2"
            onClick={() => navigate('/cart')}
          >
            <IconShoppingCart className="h-5 w-5 text-white/60" />
            <span className="text-xs text-white/60">Cart</span>
          </Button>
          <Button 
            variant="ghost" 
            className="flex flex-col items-center gap-1 p-2"
          >
            <IconUser className="h-5 w-5 text-samhita-gold" />
            <span className="text-xs text-samhita-gold font-medium">Profile</span>
          </Button>
        </div>
      </nav>
    </div>
  );
};

export default Dashboard;