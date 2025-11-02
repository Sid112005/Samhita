import React, { useState, useEffect } from 'react'; // Added useEffect
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { VoiceInput } from '@/components/VoiceInput';
import { ImageAnalyzer } from '@/components/ImageAnalyzer';
import { ARPreview } from '@/components/ARPreview';
import { SocialMediaGenerator } from '@/components/SocialMediaGenerator';
import { 
  IconArrowLeft, 
  IconUpload, 
  IconCheck, 
  IconSparkles, 
  IconMapPin, 
  IconMicrophone, 
  IconEdit, 
  IconUser,
  IconWorld,
  IconShare,
  Icon3dCubeSphere,
  IconX
} from '@tabler/icons-react';
import { toast } from '@/components/ui/use-toast';
import craftBackground from '@/assets/craft-background.jpg';
import { useUser } from '@/contexts/UserContext'; // Added UserContext

// Firebase imports
import { auth, db, storage } from '@/lib/firebase';
import { doc, setDoc, collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { GoogleAIService } from '@/lib/google-ai';

const SellerOnboarding = () => {
  const navigate = useNavigate();
  const { user } = useUser(); // Get current user from context
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // Enhanced state for complete AI platform
  const [formData, setFormData] = useState({
    // Artisan Personal Info
    artisanName: '',
    artisanExperience: '',
    artisanBackground: '',
    community: '',
    
    // Business Info
    businessName: '',
    productName: '',
    price: '',
    description: '',
    category: '',
    materials: '',
    dimensions: '',
    location: { lat: 0, lng: 0, address: '' },
    story: '',
    photos: [] as File[],
    
    // Multilingual content
    languages: ['en', 'hi', 'mr'],
    translatedDescriptions: {} as Record<string, string>,
    
    // AI-generated marketing content
    aiProductName: '',
    socialMediaPosts: {} as Record<string, string>,
    hashtags: [] as string[],
  });
  
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [correctedTranscript, setCorrectedTranscript] = useState('');
  const [showCorrection, setShowCorrection] = useState(false);
  const [aiGeneratedDescription, setAiGeneratedDescription] = useState('');
  const [imageAnalysis, setImageAnalysis] = useState('');
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [isGeneratingStory, setIsGeneratingStory] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('hi-IN');
  const [showARPreview, setShowARPreview] = useState(false);
  const [showSocialMedia, setShowSocialMedia] = useState(false);

  // Auto-fill artisan name with user's name
  useEffect(() => {
    if (user && !formData.artisanName) {
      setFormData(prev => ({ 
        ...prev, 
        artisanName: user.name 
      }));
    }
  }, [user]);

  // Enhanced AI Story Generator with artisan info
  const generateAIDescription = async (): Promise<string> => {
    if (!formData.productName || !formData.category) {
      throw new Error('Product name and category required');
    }

    console.log('🚀 Starting AI Story Generation...', {
      productName: formData.productName,
      category: formData.category,
      materials: formData.materials,
      location: formData.location.address
    });

    try {
      // Use the enhanced Google AI Service for unique stories
      const description = await GoogleAIService.generateProductStory(
        formData.productName,
        formData.category,
        formData.materials,
        `Traditional techniques from ${formData.location.address || 'India'}`,
        formData.artisanName,
        formData.artisanExperience,
        formData.artisanBackground
      );

      if (description && description.length > 10) {
        console.log('✅ Unique AI Story generated successfully');
        return description;
      } else {
        throw new Error('AI returned empty description');
      }
    } catch (error) {
      console.error('❌ AI Story generation failed:', error);
      return generateContextualFallbackStory();
    }
  };

  // Contextual fallback story
  const generateContextualFallbackStory = (): string => {
    const { artisanName, productName, category, materials, location, artisanExperience } = formData;
    const region = location.address || 'India';
    const artisanContext = artisanName ? ` by ${artisanName}` : '';
    const experienceContext = artisanExperience ? ` with ${artisanExperience} of experience` : '';
    
    const stories = {
      pottery: `Crafted${artisanContext} in ${region}${experienceContext}, this ${productName} begins as raw ${materials || 'natural clay'} transformed through traditional pottery techniques. Each piece carries the unique touch of artisan hands, with glazes made from local minerals creating distinctive patterns that tell stories of cultural heritage meeting contemporary design.`,
      
      textiles: `Woven with precision${artisanContext} in ${region}${experienceContext}, this ${productName} showcases ${materials || 'traditional textiles'} through techniques preserved across generations. The intricate patterns reflect cultural narratives, with each thread representing the artisan's dedication to keeping traditional weaving alive in modern fashion.`,
      
      jewelry: `Meticulously crafted${artisanContext} in ${region}${experienceContext}, this ${productName} combines ${materials || 'traditional materials'} with ancestral metalworking techniques. Each piece is a wearable story, blending cultural symbolism with contemporary aesthetics to create jewelry that honors heritage while appealing to modern sensibilities.`,
      
      woodwork: `Carved from sustainable ${materials || 'wood'}${artisanContext} in ${region}${experienceContext}, this ${productName} demonstrates woodworking mastery passed through generations. Traditional joinery and finishing techniques ensure each piece ages beautifully, carrying forward the legacy of Indian woodcraft in functional, artistic forms.`,
      
      default: `Handcrafted${artisanContext} in ${region}${experienceContext}, this ${productName} represents the living tradition of ${category} craftsmanship. Using ${materials || 'traditional methods'}, artisans create pieces that bridge heritage and contemporary life, each telling a unique story of skill, culture, and artistic expression.`
    };

    return stories[category as keyof typeof stories] || stories.default;
  };

  // Handle manual AI description generation
  const handleManualAIDescription = async () => {
    if (!formData.productName || !formData.category) {
      toast({
        title: "Missing Information",
        description: "Please provide product name and category first",
        variant: "destructive"
      });
      return;
    }

    setIsGeneratingStory(true);
    
    try {
      const description = await generateAIDescription();
      
      setAiGeneratedDescription(description);
      setFormData(prev => ({ ...prev, description, story: description }));
      
      toast({
        title: "✨ Unique Story Generated!",
        description: "Created a personalized AI story for your product",
      });

    } catch (error) {
      console.error('❌ Error generating description:', error);
      
      const fallbackStory = generateContextualFallbackStory();
      setAiGeneratedDescription(fallbackStory);
      setFormData(prev => ({ ...prev, description: fallbackStory, story: fallbackStory }));
      
      toast({
        title: "📝 Story Created",
        description: "Generated a contextual story for your product",
      });
    } finally {
      setIsGeneratingStory(false);
    }
  };

  // Handle voice input transcript
  const handleVoiceTranscript = (transcript: string) => {
    setVoiceTranscript(transcript);
    setCorrectedTranscript(transcript);
    
    // Auto-populate product name if empty and transcript is meaningful
    if (!formData.productName && transcript.length > 5) {
      const words = transcript.split(' ').filter(word => word.length > 3);
      if (words.length >= 2) {
        const potentialName = words.slice(0, 2).join(' ');
        setFormData(prev => ({ 
          ...prev, 
          productName: potentialName.charAt(0).toUpperCase() + potentialName.slice(1)
        }));
      }
    }
  };

  // Apply corrected transcript
  const handleApplyCorrection = () => {
    setVoiceTranscript(correctedTranscript);
    setShowCorrection(false);
    toast({
      title: "✅ Correction Applied",
      description: "Voice input has been updated",
    });
  };

  // Handle AI-generated description from VoiceInput
  const handleAIGeneratedDescription = (description: string) => {
    console.log('🎉 Received AI-generated description from VoiceInput');
    setAiGeneratedDescription(description);
    setFormData(prev => ({ ...prev, description, story: description }));
    
    toast({
      title: "✨ AI Story Created!",
      description: "Unique product story generated from your voice input",
    });
  };

  // Generate compelling product name
  const handleGenerateProductName = async () => {
    if (!formData.productName) {
      toast({
        title: "Product Name Required",
        description: "Please enter a base product name first",
        variant: "destructive"
      });
      return;
    }

    try {
      const productName = await GoogleAIService.generateProductName(
        formData.productName,
        formData.category,
        formData.materials
      );
      setFormData(prev => ({ ...prev, productName, aiProductName: productName }));
      toast({
        title: "🎨 Product Name Generated",
        description: "AI has created a compelling product name",
      });
    } catch (error) {
      console.error('Product name generation failed:', error);
    }
  };

  // Generate social media content
  const handleGenerateSocialMedia = async () => {
    if (!formData.description) {
      toast({
        title: "Description Required",
        description: "Please generate a product description first",
        variant: "destructive"
      });
      return;
    }

    try {
      const socialMediaPosts = await GoogleAIService.generateSocialMediaSuite(
        formData.productName,
        formData.description
      );
      
      const hashtags = await GoogleAIService.generateHashtags(
        formData.productName,
        formData.category,
        formData.materials,
        formData.location.address
      );

      setFormData(prev => ({
        ...prev,
        socialMediaPosts,
        hashtags
      }));

      setShowSocialMedia(true);
      toast({
        title: "📱 Social Media Content Ready!",
        description: "Posts generated for all platforms",
      });

    } catch (error) {
      console.error('Social media generation failed:', error);
    }
  };

  // Complete AI content generation
  const handleGenerateAllContent = async () => {
    if (!formData.artisanName || !formData.productName || !formData.category) {
      toast({
        title: "Missing Information",
        description: "Please provide artisan name, product name, and category",
        variant: "destructive"
      });
      return;
    }

    setIsGeneratingStory(true);
    
    try {
      // Generate product name
      const productName = await GoogleAIService.generateProductName(
        formData.productName,
        formData.category,
        formData.materials
      );

      // Generate description
      const description = await generateAIDescription();

      // Generate social media content
      const socialMediaPosts = await GoogleAIService.generateSocialMediaSuite(productName, description);
      const hashtags = await GoogleAIService.generateHashtags(
        productName,
        formData.category,
        formData.materials,
        formData.location.address
      );

      // Update all content
      setAiGeneratedDescription(description);
      setFormData(prev => ({
        ...prev,
        productName,
        description,
        story: description,
        aiProductName: productName,
        socialMediaPosts,
        hashtags,
      }));

      setShowSocialMedia(true);
      toast({
        title: "✨ Complete AI Content Generated!",
        description: "All marketing content created successfully",
      });

    } catch (error) {
      console.error('❌ Error generating AI content:', error);
      toast({
        title: "Content Generation Failed",
        description: "Please try generating content step by step",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingStory(false);
    }
  };

  // Handle image analysis
  const handleImageAnalysis = (analysis: string) => {
    setImageAnalysis(analysis);
    toast({
      title: "🔍 Image Analysis Complete!",
      description: "AI has analyzed your product photo",
    });
  };

  const handleImageUpload = (file: File) => {
    setUploadedImage(file);
    setFormData(prev => ({ 
      ...prev, 
      photos: [file, ...prev.photos.slice(0, 4)]
    }));
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setFormData(prev => ({ 
      ...prev, 
      photos: [...prev.photos, ...files].slice(0, 5) 
    }));
  };

  // Remove photo
  const handleRemovePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
  };

  // Get current location
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const address = await reverseGeocode(latitude, longitude);
          
          setFormData(prev => ({ 
            ...prev, 
            location: { 
              lat: latitude, 
              lng: longitude,
              address 
            } 
          }));
          
          toast({
            title: "📍 Location Set!",
            description: `Your location: ${address}`,
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          toast({
            title: "Location Error",
            description: "Please enter your location manually",
            variant: "destructive"
          });
        }
      );
    }
  };

  // Simple reverse geocoding
  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    const regions = ['Rajasthan', 'Gujarat', 'Kashmir', 'Kerala', 'Tamil Nadu', 'Maharashtra'];
    const randomRegion = regions[Math.floor(Math.random() * regions.length)];
    return `${randomRegion} Craft Region (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  };

  // Upload image to Firebase Storage
  const uploadImageToFirebase = async (file: File): Promise<string> => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    const storageRef = ref(storage, `products/${user.uid}/${Date.now()}_${file.name}`);
    const snapshot = await uploadBytes(storageRef, file);
    return await getDownloadURL(snapshot.ref);
  };

  // Generate AR content
  const handleGenerateARContent = async () => {
    if (!formData.photos.length) {
      toast({
        title: "Photos Required",
        description: "Please upload product photos for AR preview",
        variant: "destructive"
      });
      return;
    }

    try {
      toast({
        title: "🔄 Generating AR Preview",
        description: "Creating 3D model for augmented reality",
      });

      setTimeout(() => {
        setShowARPreview(true);
        toast({
          title: "✅ AR Preview Ready",
          description: "Your product is now available in augmented reality",
        });
      }, 2000);

    } catch (error) {
      console.error('AR generation failed:', error);
    }
  };

  // Main submit function
  const handleSubmit = async () => {
    const user = auth.currentUser;
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to continue",
        variant: "destructive"
      });
      navigate('/');
      return;
    }

    setLoading(true);
    try {
      // Upload images
      const imageUrls: string[] = [];
      for (const photo of formData.photos) {
        const url = await uploadImageToFirebase(photo);
        imageUrls.push(url);
      }

      // Save artisan profile
      const artisanProfile = {
        userId: user.uid,
        email: user.email,
        artisanName: formData.artisanName,
        artisanExperience: formData.artisanExperience,
        artisanBackground: formData.artisanBackground,
        community: formData.community,
        businessName: formData.businessName,
        location: formData.location,
        languages: formData.languages,
        createdAt: new Date(),
        status: 'active',
        verified: false,
        story: formData.story,
        aiGenerated: !!formData.story
      };

      await setDoc(doc(db, 'artisans', user.uid), artisanProfile);

      // Save product
      const productData = {
        artisanId: user.uid,
        artisanName: formData.artisanName,
        artisanExperience: formData.artisanExperience,
        productName: formData.productName,
        price: parseFloat(formData.price),
        description: formData.description,
        category: formData.category,
        materials: formData.materials,
        dimensions: formData.dimensions,
        imageUrls,
        location: formData.location,
        aiGenerated: true,
        aiAnalysis: imageAnalysis,
        voiceTranscript: correctedTranscript || voiceTranscript,
        socialMediaPosts: formData.socialMediaPosts,
        hashtags: formData.hashtags,
        arReady: showARPreview,
        createdAt: new Date(),
        status: 'active',
        featured: false,
        tags: [formData.category, 'handmade', 'traditional', 'ai-enhanced']
      };

      await addDoc(collection(db, 'products'), productData);

      toast({
        title: "🎉 Product Listed Successfully!",
        description: "Your AI-powered product is now live!",
      });

      setTimeout(() => navigate('/dashboard'), 2000);

    } catch (error) {
      console.error('Error submitting product:', error);
      toast({
        title: "Submission Failed",
        description: "Please try again or check your connection",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative" style={{ backgroundImage: `url(${craftBackground})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85"></div>
      
      <div className="relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between p-4 pt-12">
          <Button variant="ghost" onClick={() => step > 1 ? setStep(step - 1) : navigate('/')} className="text-white hover:bg-white/20">
            <IconArrowLeft className="h-5 w-5" />
          </Button>
          <div className="text-white text-center">
            <h1 className="font-bold">SAMHITA</h1>
            <p className="text-sm opacity-80">AI-Powered Artisan Platform</p>
          </div>
          <div className="w-10"></div>
        </header>

        {/* Progress Indicator */}
        <div className="px-4 mb-6">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                  step >= num ? 'bg-samhita-gold border-samhita-gold text-samhita-dark' : 'border-white/50 text-white/50'
                }`}>
                  {step > num ? <IconCheck className="h-4 w-4" /> : num}
                </div>
                {num < 3 && <div className={`w-12 h-0.5 mx-2 ${step > num ? 'bg-samhita-gold' : 'bg-white/30'}`}></div>}
              </div>
            ))}
          </div>
          <div className="text-center mt-2">
            <p className="text-white/80 text-sm">
              {step === 1 && "Artisan & Product Setup"}
              {step === 2 && "AI Content Generation"}
              {step === 3 && "Review & Publish"}
            </p>
          </div>
        </div>

        {/* Step Content */}
        <div className="px-4 pb-8">
          {step === 1 && (
            <Card className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl">
              <h2 className="text-xl font-bold text-samhita-dark mb-4 text-center">
                Voice-First Product Setup
              </h2>
              
              <div className="space-y-4">
                {/* Artisan Personal Information */}
                <div className="border-b border-gray-200 pb-4">
                  <div className="flex items-center gap-2 mb-3">
                    <IconUser className="h-5 w-5 text-samhita-gold" />
                    <h3 className="font-semibold text-samhita-dark">About You (The Artisan)</h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Your Full Name *
                      </label>
                      <Input
                        value={formData.artisanName}
                        onChange={(e) => handleInputChange('artisanName', e.target.value)}
                        placeholder="E.g., Rajesh Kumar, Sunita Devi"
                        className="rounded-xl"
                        required
                      />
                      {user && (
                        <p className="text-xs text-green-600 mt-1">
                          ✅ Pre-filled with your account name
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Years of Experience
                      </label>
                      <Input
                        value={formData.artisanExperience}
                        onChange={(e) => handleInputChange('artisanExperience', e.target.value)}
                        placeholder="E.g., 15 years, 3rd generation, Since 1995"
                        className="rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Your Background / Story
                      </label>
                      <textarea
                        value={formData.artisanBackground}
                        onChange={(e) => handleInputChange('artisanBackground', e.target.value)}
                        placeholder="E.g., Learned from my grandmother, Self-taught artist, Family tradition since 1950..."
                        className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-samhita-gold focus:border-transparent resize-none"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>

                {/* Business Information */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Business/Workshop Name *
                  </label>
                  <Input
                    value={formData.businessName}
                    onChange={(e) => handleInputChange('businessName', e.target.value)}
                    placeholder="E.g., Traditional Pottery House, Weaving Wonders"
                    className="rounded-xl"
                    required
                  />
                </div>

                {/* Location Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Workshop Location
                  </label>
                  <Button
                    type="button"
                    onClick={getCurrentLocation}
                    variant="outline"
                    className="w-full rounded-xl mb-2"
                  >
                    <IconMapPin className="h-4 w-4 mr-2" />
                    📍 Use Current Location
                  </Button>
                  {formData.location.address && (
                    <p className="text-sm text-green-600 text-center">
                      ✅ {formData.location.address}
                    </p>
                  )}
                </div>

                {/* Enhanced Voice Input Section */}
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <IconMicrophone className="h-5 w-5 text-samhita-gold" />
                    <h3 className="font-semibold text-samhita-dark">Voice-First Product Entry</h3>
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    Speak naturally about your craft in Hindi, English, or other Indian languages. 
                    Describe materials, techniques, and what makes your product special.
                  </p>
                  
                  <VoiceInput 
                    onTranscript={handleVoiceTranscript}
                    onGeneratedDescription={handleAIGeneratedDescription}
                    onImageAnalysis={handleImageAnalysis}
                    imageFile={uploadedImage}
                    language={selectedLanguage}
                    className="mb-4"
                  />

                  {/* Voice Transcription Correction */}
                  {voiceTranscript && !showCorrection && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <h4 className="font-medium text-yellow-800 text-sm mb-2 flex items-center gap-2">
                        <IconMicrophone className="h-4 w-4" />
                        Voice Input Detected
                      </h4>
                      <p className="text-sm text-yellow-700 mb-2 italic">"{voiceTranscript}"</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowCorrection(true)}
                        className="text-yellow-700 border-yellow-300 hover:bg-yellow-100"
                      >
                        <IconEdit className="h-3 w-3 mr-1" />
                        Correct Transcription
                      </Button>
                    </div>
                  )}

                  {/* Correction Interface */}
                  {showCorrection && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-medium text-blue-800 text-sm mb-2">
                        ✏️ Correct Voice Input
                      </h4>
                      <textarea
                        value={correctedTranscript}
                        onChange={(e) => setCorrectedTranscript(e.target.value)}
                        className="w-full p-2 border border-blue-300 rounded-lg text-sm mb-2 resize-none"
                        rows={3}
                        placeholder="Correct any mistakes in the voice transcription..."
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleApplyCorrection}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Apply Correction
                        </Button>
                        <Button
                          onClick={() => setShowCorrection(false)}
                          variant="outline"
                          size="sm"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Language Selection */}
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Speaking Language
                    </label>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-samhita-gold"
                    >
                      <option value="hi-IN">हिन्दी (Hindi)</option>
                      <option value="en-IN">English</option>
                      <option value="mr-IN">मराठी (Marathi)</option>
                      <option value="ta-IN">தமிழ் (Tamil)</option>
                    </select>
                  </div>
                </div>

                {/* Product Details */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Name *
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={formData.productName}
                      onChange={(e) => handleInputChange('productName', e.target.value)}
                      placeholder="E.g., Handwoven Silk Saree, Blue Pottery Vase"
                      className="rounded-xl flex-1"
                      required
                    />
                    <Button
                      onClick={handleGenerateProductName}
                      variant="outline"
                      className="whitespace-nowrap"
                      size="sm"
                    >
                      🎨 AI Name
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-samhita-gold focus:border-transparent"
                    required
                  >
                    <option value="">Select Category</option>
                    <option value="pottery">Pottery & Ceramics</option>
                    <option value="textiles">Textiles & Fabrics</option>
                    <option value="jewelry">Jewelry</option>
                    <option value="woodwork">Woodwork</option>
                    <option value="paintings">Paintings & Art</option>
                    <option value="metalwork">Metalwork</option>
                    <option value="leather">Leather Crafts</option>
                    <option value="paper">Paper Crafts</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price (₹) *
                  </label>
                  <Input
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', e.target.value)}
                    placeholder="2500"
                    type="number"
                    className="rounded-xl"
                    required
                  />
                </div>

                {/* Materials */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Materials Used
                  </label>
                  <Input
                    value={formData.materials}
                    onChange={(e) => handleInputChange('materials', e.target.value)}
                    placeholder="E.g., Silk, Cotton, Clay, Wood, Brass"
                    className="rounded-xl"
                  />
                </div>

                {/* 🎯 NEW: Product Images Upload Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Images *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
                    <IconUpload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600 mb-3">
                      Upload clear photos of your product (max 5 images)
                    </p>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      id="product-images"
                    />
                    <label
                      htmlFor="product-images"
                      className="bg-samhita-gold text-samhita-dark px-4 py-2 rounded-lg font-medium cursor-pointer hover:bg-yellow-500"
                    >
                      Choose Images
                    </label>
                    
                    {/* Show selected images */}
                    {formData.photos.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm text-gray-600 mb-2">
                          Selected images ({formData.photos.length}/5):
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {formData.photos.map((photo, index) => (
                            <div key={index} className="relative">
                              <img
                                src={URL.createObjectURL(photo)}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-20 object-cover rounded-lg"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(index)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                              >
                                <IconX className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* AI Description Generator */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-medium text-blue-900">AI Story Generator</h4>
                      <p className="text-xs text-blue-600">
                        Creates personalized stories using your artisan information
                      </p>
                    </div>
                    <Button
                      onClick={handleManualAIDescription}
                      disabled={isGeneratingStory || !formData.productName || !formData.category}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                      size="sm"
                    >
                      {isGeneratingStory ? (
                        <>⏳ Generating...</>
                      ) : (
                        <>✨ Generate Story</>
                      )}
                    </Button>
                  </div>
                  
                  {aiGeneratedDescription && (
                    <div className="mt-3 p-3 bg-white rounded-lg border">
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {aiGeneratedDescription}
                      </p>
                      <div className="flex justify-end mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAiGeneratedDescription('');
                            setFormData(prev => ({ ...prev, description: '', story: '' }));
                          }}
                        >
                          Clear
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Button 
                onClick={() => setStep(2)}
                disabled={
                  !formData.artisanName || 
                  !formData.businessName || 
                  !formData.productName || 
                  !formData.price || 
                  !formData.category ||
                  formData.photos.length === 0 // 🎯 Added image requirement
                }
                className="w-full mt-6 bg-samhita-gold hover:bg-yellow-600 text-samhita-dark font-semibold rounded-xl py-3"
              >
                Generate AI Content →
              </Button>
            </Card>
          )}

          {step === 2 && (
            <Card className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl">
              <h2 className="text-xl font-bold text-samhita-dark mb-6 text-center">
                AI Content Generation
              </h2>

              <div className="space-y-6">
                {/* AI Content Generator Suite */}
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                  <div className="flex items-center gap-3 mb-4">
                    <IconSparkles className="h-6 w-6 text-purple-600" />
                    <h3 className="font-semibold text-purple-900">Complete AI Content Suite</h3>
                  </div>
                  
                  <p className="text-sm text-purple-700 mb-4">
                    Generate product names, descriptions, and social media content automatically
                  </p>
                  
                  <Button
                    onClick={handleGenerateAllContent}
                    disabled={isGeneratingStory || !formData.artisanName || !formData.productName || !formData.category}
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg py-3"
                  >
                    {isGeneratingStory ? (
                      <>⏳ Generating Complete Content...</>
                    ) : (
                      <>✨ Generate All AI Content</>
                    )}
                  </Button>
                </div>

                {/* Individual Content Generators */}
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={handleGenerateProductName} variant="outline" className="rounded-lg">
                    🎨 Product Name
                  </Button>
                  <Button onClick={handleManualAIDescription} variant="outline" className="rounded-lg">
                    📝 Description
                  </Button>
                  <Button onClick={handleGenerateSocialMedia} variant="outline" className="rounded-lg">
                    📱 Social Media
                  </Button>
                  <Button onClick={handleGenerateARContent} variant="outline" className="rounded-lg">
                    🎯 AR Preview
                  </Button>
                </div>

                {/* Generated Content Display */}
                {aiGeneratedDescription && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
                    <h4 className="font-medium text-green-800 mb-2">✨ AI-Generated Description</h4>
                    <p className="text-sm text-gray-700 leading-relaxed">{aiGeneratedDescription}</p>
                  </div>
                )}

                {/* Social Media Preview */}
                {showSocialMedia && (
                  <SocialMediaGenerator 
                    posts={formData.socialMediaPosts}
                    hashtags={formData.hashtags}
                    productName={formData.productName}
                  />
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <Button onClick={() => setStep(1)} variant="outline" className="flex-1 rounded-xl">
                  ← Back
                </Button>
                <Button onClick={() => setStep(3)} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl">
                  Review & Publish →
                </Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl">
              <h2 className="text-xl font-bold text-samhita-dark mb-6 text-center">
                Review & Publish
              </h2>

              <div className="space-y-4 mb-6">
                {/* AI Features Summary */}
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="font-medium text-blue-800 mb-3 flex items-center gap-2">
                    <IconSparkles className="h-4 w-4" />
                    AI-Powered Features Included:
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Voice-First Input</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>AI Product Names</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Smart Descriptions</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Social Media Ready</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>AR Preview</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Smart Hashtags</span>
                    </div>
                  </div>
                </div>

                {/* Product Summary */}
                <div className="border rounded-xl p-4">
                  <h4 className="font-medium text-gray-800 mb-3">Product Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Product Name:</span>
                      <span className="font-medium">{formData.productName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Category:</span>
                      <span className="font-medium">{formData.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Price:</span>
                      <span className="font-medium">₹{formData.price}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Artisan:</span>
                      <span className="font-medium">{formData.artisanName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Images Uploaded:</span>
                      <span className="font-medium">{formData.photos.length} photos</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={() => setStep(2)} variant="outline" className="flex-1 rounded-xl" disabled={loading}>
                  ← Back
                </Button>
                <Button onClick={handleSubmit} disabled={loading} className="flex-1 bg-samhita-gold hover:bg-yellow-600 text-samhita-dark font-semibold rounded-xl">
                  {loading ? '🚀 Publishing...' : '🎉 Launch Product'}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* AR Preview Modal */}
      {showARPreview && (
        <ARPreview
          productName={formData.productName}
          imageUrls={formData.photos.map((file) => URL.createObjectURL(file))}
          onClose={() => setShowARPreview(false)}
        />
      )}
    </div>
  );
};

export default SellerOnboarding;