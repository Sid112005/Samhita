import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  IconArrowLeft,
  IconHeart,
  IconStar,
  IconShoppingCart,
  IconMapPin,
  IconTruck,
  IconShield,
  IconCamera
} from '@tabler/icons-react';
import { toast } from '@/components/ui/use-toast';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useUser } from '@/contexts/UserContext';
import ARPreview from '@/components/ARPreview';

interface Product {
  id: string;
  productName: string;
  price: number;
  description: string;
  artisanName: string;
  imageUrls: string[];
  category: string;
  createdAt: any;
  materials?: string;
  dimensions?: string;
  location?: string; // Changed to only string for display
}

const ProductDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useUser();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showARPreview, setShowARPreview] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      console.log('🔄 Fetching product details for ID:', id);
      
      if (!id) {
        throw new Error('No product ID provided');
      }

      const docRef = doc(db, 'products', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log('✅ Product data fetched:', data);
        
        // Handle location whether it's string or object - EXTRACT STRING ONLY
        const locationData = data.location;
        let displayLocation = 'India';
        
        if (typeof locationData === 'string') {
          displayLocation = locationData;
        } else if (locationData && typeof locationData === 'object') {
          // Extract address from location object
          displayLocation = locationData.address || 'India';
        }
        
        setProduct({
          id: docSnap.id,
          productName: data.productName || data.name || 'Unnamed Product',
          price: data.price || 0,
          description: data.description || 'No description available',
          artisanName: data.artisanName || data.artisan || 'Unknown Artisan',
          imageUrls: data.imageUrls || data.images || [],
          category: data.category || 'uncategorized',
          createdAt: data.createdAt,
          materials: data.materials || 'Handmade with traditional techniques',
          dimensions: data.dimensions || 'Varies based on product',
          location: displayLocation // Always store as string
        });
      } else {
        console.error('❌ Product not found in database');
        toast({
          title: "Product Not Found",
          description: "This product does not exist or has been removed",
          variant: "destructive"
        });
        navigate('/marketplace');
      }
    } catch (error) {
      console.error('❌ Error fetching product:', error);
      toast({
        title: "Error",
        description: "Failed to load product details",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    
    toast({
      title: "Added to Cart!",
      description: `${quantity}x ${product.productName} added successfully`,
    });
    navigate('/cart');
  };

  const handleBuyNow = () => {
    if (!product) return;
    navigate('/checkout', { state: { product, quantity } });
  };

  const toggleFavorite = () => {
    setIsFavorited(!isFavorited);
    toast({
      title: isFavorited ? "Removed from Favorites" : "Added to Favorites",
      description: isFavorited ? "Item removed from your wishlist" : "Item saved to your wishlist",
    });
  };

  const handleARView = () => {
    setShowARPreview(true);
    toast({
      title: "AR Preview Opened",
      description: "Explore this product in augmented reality",
    });
  };

  const closeARPreview = () => {
    setShowARPreview(false);
  };

  // Mock similar products
  const similarProducts = [
    { name: 'Blue Ceramic Plate', price: '₹1,200', image: '/api/placeholder/300/300' },
    { name: 'Wooden Horse Toy', price: '₹650', image: '/api/placeholder/300/300' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-samhita-gold mx-auto"></div>
          <p className="text-gray-500 mt-4">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg">Product not found</p>
          <Button 
            onClick={() => navigate('/marketplace')}
            className="mt-4 bg-samhita-gold hover:bg-yellow-600"
          >
            Back to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-40">
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/marketplace')}
            className="p-2"
          >
            <IconArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="p-2">
              <IconCamera className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFavorite}
              className="p-2"
            >
              <IconHeart className={`h-5 w-5 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
            </Button>
          </div>
        </div>
      </header>

      <div className="pb-24">
        {/* Product Images */}
        <div className="relative">
          {product.imageUrls && product.imageUrls.length > 0 ? (
            <img 
              src={product.imageUrls[0]} 
              alt={product.productName}
              className="w-full h-80 object-cover"
            />
          ) : (
            <div className="w-full h-80 bg-gray-200 flex items-center justify-center">
              <IconShoppingCart className="h-16 w-16 text-gray-400" />
            </div>
          )}
          <Button
            onClick={handleARView}
            className="absolute bottom-4 left-4 bg-white/90 text-gray-900 hover:bg-white backdrop-blur-sm border border-gray-300 shadow-sm"
          >
            <IconCamera className="h-4 w-4 mr-2" />
            View in AR
          </Button>
        </div>

        <div className="px-4 py-6 space-y-6">
          {/* Product Info */}
          <div>
            <div className="flex items-start justify-between mb-2">
              <h1 className="text-2xl font-bold text-gray-900 flex-1">{product.productName}</h1>
              <div className="flex items-center gap-1 ml-4">
                <IconStar className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium">4.5</span>
                <span className="text-gray-500 text-sm">(12)</span>
              </div>
            </div>
            
            <p className="text-gray-600 mb-2">Handcrafted by {product.artisanName}</p>
            <div className="flex items-center gap-1 mb-4">
              <IconMapPin className="h-4 w-4 text-gray-500" />
              <span className="text-gray-500 text-sm">
                {product.location} {/* Now guaranteed to be a string */}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-gray-900">₹{product.price.toLocaleString()}</span>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                In Stock
              </Badge>
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center gap-4">
            <span className="font-medium text-gray-700">Quantity:</span>
            <div className="flex items-center border border-gray-300 rounded-lg">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-2 text-gray-600 hover:bg-gray-100"
              >
                -
              </button>
              <span className="px-4 py-2 border-x border-gray-300 font-medium">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                className="p-2 text-gray-600 hover:bg-gray-100"
              >
                +
              </button>
            </div>
          </div>

          {/* Product Description */}
          <Card className="p-4 bg-orange-50 border border-orange-200">
            <h3 className="font-bold text-gray-900 mb-2">About this Product</h3>
            <p className="text-gray-700 text-sm leading-relaxed">
              {product.description}
            </p>
          </Card>

          {/* Specifications */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3">Product Details</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Materials:</span>
                <span className="font-medium text-gray-900">{product.materials}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Dimensions:</span>
                <span className="font-medium text-gray-900">{product.dimensions}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Category:</span>
                <span className="font-medium text-gray-900">{product.category}</span>
              </div>
            </div>
          </div>

          {/* Shipping Info */}
          <Card className="p-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <IconTruck className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-gray-900">Free Shipping</p>
                  <p className="text-sm text-gray-600">Delivery in 3-5 business days</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <IconShield className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-gray-900">Authenticity Guaranteed</p>
                  <p className="text-sm text-gray-600">100% handcrafted by verified artisans</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Similar Products */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4">Similar Products</h3>
            <div className="grid grid-cols-2 gap-4">
              {similarProducts.map((item, index) => (
                <Card key={index} className="overflow-hidden">
                  <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                    <IconShoppingCart className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="p-3">
                    <h4 className="font-medium text-gray-900 text-sm mb-1">{item.name}</h4>
                    <p className="text-samhita-gold font-bold">{item.price}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-40">
        <div className="flex gap-3">
          <Button
            onClick={handleAddToCart}
            variant="outline"
            className="flex-1 border-samhita-gold text-samhita-gold hover:bg-samhita-gold hover:text-white"
          >
            <IconShoppingCart className="h-4 w-4 mr-2" />
            Add to Cart
          </Button>
          <Button
            onClick={handleBuyNow}
            className="flex-1 bg-samhita-gold hover:bg-yellow-600 text-samhita-dark font-semibold"
          >
            Buy Now
          </Button>
        </div>
      </div>

      {/* AR Preview Modal - USING YOUR ARPREVIEW COMPONENT */}
      {showARPreview && product && (
        <ARPreview
          productName={product.productName}
          imageUrls={product.imageUrls}
          onClose={closeARPreview}
        />
      )}
    </div>
  );
};

export default ProductDetail;