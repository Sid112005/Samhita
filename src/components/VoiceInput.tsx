import React, { useState, useEffect, useRef } from 'react';
import { IconMicrophone, IconMicrophoneOff, IconSparkles, IconLanguage } from '@tabler/icons-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { GoogleAIService } from '@/lib/google-ai';

interface VoiceInputProps {
  onTranscript: (transcript: string) => void;
  onGeneratedDescription?: (description: string) => void;
  onImageAnalysis?: (analysis: string) => void;
  className?: string;
  placeholder?: string;
  language?: string;
  imageFile?: File | null;
}

// Enhanced language options with proper prompts
const LANGUAGE_OPTIONS = [
  { 
    code: 'hi-IN', 
    name: 'Hindi', 
    nativeName: 'हिन्दी', 
    voicePrompt: 'कृपया अपने उत्पाद के बारे में बताएं',
    listeningText: 'सुन रहे हैं... बंद करने के लिए फिर से टैप करें',
    tapToSpeak: 'बोलने के लिए टैप करें',
    processingText: 'Google AI प्रसंस्करण...'
  },
  { 
    code: 'mr-IN', 
    name: 'Marathi', 
    nativeName: 'मराठी', 
    voicePrompt: 'कृपया आपल्या उत्पादनाबद्दल सांगा',
    listeningText: 'ऐकत आहे... बंद करण्यासाठी पुन्हा टॅप करा',
    tapToSpeak: 'बोलण्यासाठी टॅप करा',
    processingText: 'Google AI प्रक्रिया करत आहे...'
  },
  { 
    code: 'en-IN', 
    name: 'English', 
    nativeName: 'English', 
    voicePrompt: 'Please describe your product',
    listeningText: 'Listening... Tap again to stop',
    tapToSpeak: 'Tap to speak',
    processingText: 'Google AI Processing...'
  }
];

// 🔧 ADDED: Missing fileToBase64 function
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

// Enhanced product information extraction
const extractProductInfo = (userInput: string): {
  productName: string;
  category: string;
  materials: string;
  techniques: string;
} => {
  const input = userInput.toLowerCase().trim();
  
  console.log('🔍 Analyzing user input:', input);

  // Enhanced category detection
  const categories = {
    pottery: ['pottery', 'vase', 'clay', 'ceramic', 'terracotta', 'earthenware', 'pot', 'clay work'],
    textile: ['fabric', 'textile', 'weaving', 'embroidery', 'saree', 'cloth', 'sari', 'weave', 'loom', 'silk', 'cotton'],
    jewelry: ['jewelry', 'necklace', 'earrings', 'bangles', 'bracelet', 'metalwork', 'jewellery', 'ornament', 'ring'],
    woodwork: ['wood', 'carving', 'furniture', 'wooden', 'carpentry', 'woodwork', 'carved', 'teak'],
    painting: ['painting', 'artwork', 'canvas', 'madhubani', 'warli', 'miniature', 'paint', 'art'],
    leather: ['leather', 'chappal', 'bag', 'wallet', 'footwear', 'purse', 'belt', 'jacket']
  };

  // Enhanced material detection
  const materialKeywords = {
    leather: ['leather', 'chamdi', 'leatherwork'],
    silk: ['silk', 'resham', 'silk fabric'],
    cotton: ['cotton', 'suti', 'cotton fabric'],
    wood: ['wood', 'lumber', 'wooden', 'carved wood', 'teak', 'rosewood'],
    metal: ['metal', 'brass', 'copper', 'silver', 'gold', 'bronze'],
    clay: ['clay', 'pottery', 'terracotta', 'ceramic', 'earthen'],
    stone: ['stone', 'marble', 'granite', 'sandstone']
  };

  // Enhanced techniques detection
  const techniqueKeywords = {
    handmade: ['handmade', 'handcrafted', 'handwork', 'hand made'],
    embroidery: ['embroidery', 'thread work', 'zari', 'zardozi', 'kashida', 'chikan'],
    carving: ['carving', 'carved', 'wood carving', 'stone carving', 'intricate carving'],
    weaving: ['weaving', 'woven', 'handloom', 'loom', 'weave', 'tapestry'],
    painting: ['painting', 'painted', 'hand painted', 'miniature', 'folk painting'],
    printing: ['block print', 'printing', 'hand block', 'bagru', 'sanganeri']
  };

  // Extract product name (more intelligent)
  const words = input.split(' ').filter(word => word.length > 2);
  let productName = 'Handcrafted Product';
  
  // Look for descriptive product names
  const descriptiveWords = ['blue', 'red', 'handmade', 'traditional', 'beautiful', 'unique', 'colorful', 'intricate', 'wooden', 'clay', 'silk', 'cotton', 'brass', 'copper', 'embroidered', 'carved', 'woven'];
  const productWords = ['pottery', 'vase', 'scarf', 'painting', 'jewelry', 'statue', 'furniture', 'saree', 'dress', 'kurta', 'necklace', 'earrings', 'bangles', 'carpet', 'rug', 'showpiece', 'bag', 'wallet'];

  for (let i = 0; i < words.length - 1; i++) {
    if ((descriptiveWords.includes(words[i]) || productWords.includes(words[i])) && 
        (descriptiveWords.includes(words[i + 1]) || productWords.includes(words[i + 1]))) {
      productName = words[i] + ' ' + words[i + 1];
      break;
    }
  }

  // If no combination found, use first few meaningful words
  if (productName === 'Handcrafted Product' && words.length >= 2) {
    productName = words.slice(0, 2).join(' ');
  }

  // Determine category with scoring
  let bestCategory = 'handicraft';
  let bestScore = 0;
  
  for (const [cat, keywords] of Object.entries(categories)) {
    const score = keywords.filter(keyword => input.includes(keyword)).length;
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  }

  // Extract materials
  const foundMaterials: string[] = [];
  for (const [material, keywords] of Object.entries(materialKeywords)) {
    if (keywords.some(keyword => input.includes(keyword))) {
      foundMaterials.push(material);
    }
  }

  // Extract techniques
  const foundTechniques: string[] = [];
  for (const [technique, keywords] of Object.entries(techniqueKeywords)) {
    if (keywords.some(keyword => input.includes(keyword))) {
      foundTechniques.push(technique);
    }
  }

  const result = {
    productName: productName.charAt(0).toUpperCase() + productName.slice(1),
    category: bestCategory,
    materials: foundMaterials.length > 0 ? foundMaterials.join(', ') : 'traditional materials',
    techniques: foundTechniques.length > 0 ? foundTechniques.join(', ') : 'handcrafted techniques'
  };

  console.log('🎯 Extracted product info:', result);
  return result;
};

export const VoiceInput: React.FC<VoiceInputProps> = ({ 
  onTranscript, 
  onGeneratedDescription, 
  onImageAnalysis,
  className,
  placeholder = "Tap to speak in your language...",
  language = "hi-IN",
  imageFile
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [translatedText, setTranslatedText] = useState('');
  const recognitionRef = useRef<any>(null);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState(''); // Store final transcript separately

  // Get current language details
  const currentLanguage = LANGUAGE_OPTIONS.find(lang => lang.code === selectedLanguage) || LANGUAGE_OPTIONS[0];

  // Check if browser supports speech recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Enhanced translation function
  const translateText = async (text: string, targetLanguage: string): Promise<string> => {
    if (!text.trim()) return text;
    
    try {
      const languageCode = targetLanguage.split('-')[0];
      console.log(`🔄 Translating to ${languageCode}:`, text.substring(0, 50));
      const translated = await GoogleAIService.translateText(text, languageCode);
      return translated || text;
    } catch (error) {
      console.error('Translation failed:', error);
      return text;
    }
  };

  // 🎯 FIXED: Enhanced product description generation
  const generateProductDescription = async (userInput: string) => {
    if (!userInput.trim() || userInput.length < 5) {
      console.log('Input too short for story generation');
      return;
    }
    
    console.log('🚀 Starting AI story generation with input:', userInput);
    setIsProcessing(true);
    
    try {
      // Extract product information from user input
      const productInfo = extractProductInfo(userInput);
      
      console.log('🎯 Product info for AI:', productInfo);

      // Use AI to generate unique story based on actual user input
      console.log('🤖 Calling Google AI Service...');
      const aiDescription = await GoogleAIService.generateProductStory(
        productInfo.productName,
        productInfo.category, 
        productInfo.materials,
        productInfo.techniques
      );
      
      console.log('✅ AI Generated Story:', aiDescription);

      if (aiDescription && aiDescription.length > 10) {
        // Translate back to selected language if needed
        let finalDescription = aiDescription;
        if (selectedLanguage !== 'en-IN') {
          console.log('🔄 Translating story to', selectedLanguage);
          finalDescription = await translateText(aiDescription, selectedLanguage);
        }
        
        console.log('🎉 Final story ready:', finalDescription.substring(0, 100));
        onGeneratedDescription?.(finalDescription);
      } else {
        throw new Error('AI returned empty story');
      }
      
    } catch (error) {
      console.error('❌ Error generating AI description:', error);
      
      // Enhanced fallback with user's actual input
      const productInfo = extractProductInfo(userInput);
      const fallbackDescriptions = {
        'hi-IN': `यह ${productInfo.productName} पारंपरिक भारतीय शिल्प कौशल का एक उत्कृष्ट उदाहरण है। ${productInfo.materials} से निर्मित और ${productInfo.techniques} तकनीक से सज्जित, यह उत्पाद सांस्कृतिक विरासत और आधुनिक उपयोगिता का अनूठा समन्वय प्रस्तुत करता है।`,
        'mr-IN': `ही ${productInfo.productName} पारंपरिक भारतीय कारागिरीचे एक उत्कृष्ट उदाहरण आहे. ${productInfo.materials} पासून तयार केलेले आणि ${productInfo.techniques} तंत्रज्ञानाने सजवलेले, हे उत्पादन सांस्कृतिक वारसा आणि आधुनिक उपयुक्ततेचे अद्वितीय समन्वय सादर करते.`,
        'en-IN': `This ${productInfo.productName} is an excellent example of traditional Indian craftsmanship. Made from ${productInfo.materials} and adorned with ${productInfo.techniques} techniques, this product offers a unique blend of cultural heritage and modern utility.`
      };
      
      const fallbackDescription = fallbackDescriptions[selectedLanguage as keyof typeof fallbackDescriptions] || fallbackDescriptions['en-IN'];
      console.log('🔄 Using fallback story');
      onGeneratedDescription?.(fallbackDescription);
    } finally {
      setIsProcessing(false);
    }
  };

  // Analyze product image using AI
  const analyzeProductImage = async () => {
    if (!imageFile) return;
    
    setIsProcessing(true);
    try {
      const base64Image = await fileToBase64(imageFile);
      const imageAnalysis = await GoogleAIService.analyzeCraftImage(
        base64Image,
        imageFile.name
      );
      
      // Translate analysis to selected language
      const translatedAnalysis = await translateText(imageAnalysis, selectedLanguage);
      
      onImageAnalysis?.(translatedAnalysis);
    } catch (error) {
      console.error('Error analyzing image:', error);
      const fallbackAnalysis = "AI analysis: This handmade craft showcases traditional techniques with cultural significance.";
      onImageAnalysis?.(fallbackAnalysis);
    } finally {
      setIsProcessing(false);
    }
  };

  // 🎯 FIXED: Start voice recognition
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('Speech recognition not supported');
      return;
    }

    // Stop any existing recognition
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = selectedLanguage;

    recognition.onstart = () => {
      console.log('🎤 Started listening...');
      setIsListening(true);
      setTranscript('');
      setFinalTranscript('');
      setInterimTranscript('');
      setTranslatedText('');
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }
      
      // Update interim transcript for real-time display
      if (interimTranscript) {
        setInterimTranscript(interimTranscript);
      }
      
      // Update final transcript when speech is finalized
      if (finalTranscript.trim()) {
        const cleanedTranscript = finalTranscript.trim();
        setFinalTranscript(cleanedTranscript); // Store final transcript
        setTranscript(cleanedTranscript);
        onTranscript(cleanedTranscript);

        console.log('🎯 Final transcript captured:', cleanedTranscript);

        // Auto-translate to English for display
        if (selectedLanguage !== 'en-IN') {
          translateText(cleanedTranscript, 'en').then(translated => {
            setTranslatedText(translated);
          });
        } else {
          setTranslatedText(cleanedTranscript);
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'no-speech') {
        return;
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      console.log('🛑 Listening ended');
      if (isListening) {
        setTimeout(() => {
          if (isListening && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (error) {
              console.log('Recognition restart prevented');
            }
          }
        }, 100);
      }
    };

    try {
      recognition.start();
    } catch (error) {
      console.log('Recognition already started');
    }
  };

  // 🎯 FIXED: Stop voice recognition with story generation
  const stopListening = () => {
    console.log('🛑 Stopping listening...');
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    setInterimTranscript('');
    
    // 🚀 CRITICAL FIX: Generate story when stopping
    if (finalTranscript.trim() && onGeneratedDescription) {
      console.log('🎯 Triggering story generation with:', finalTranscript);
      setTimeout(() => {
        generateProductDescription(finalTranscript);
      }, 500);
    } else {
      console.log('❌ No transcript found for story generation');
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Auto-analyze image when uploaded
  useEffect(() => {
    if (imageFile && onImageAnalysis) {
      analyzeProductImage();
    }
  }, [imageFile]);

  if (!isSupported) {
    return (
      <div className={cn("text-center p-6 bg-gradient-to-r from-red-50 to-orange-50 rounded-2xl border border-red-200", className)}>
        <IconMicrophoneOff className="h-12 w-12 text-red-400 mx-auto mb-3" />
        <h3 className="font-semibold text-red-800 mb-2">Voice Input Not Supported</h3>
        <p className="text-red-600 text-sm mb-4">
          Your browser doesn't support voice recognition. Please use Chrome, Edge, or Safari.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Language Selection */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
        <div className="flex items-center gap-3 mb-3">
          <IconLanguage className="h-5 w-5 text-blue-600" />
          <div className="flex-1">
            <h4 className="font-semibold text-blue-900 text-sm">Select Your Language</h4>
            <p className="text-blue-700 text-xs">Choose from Indian languages</p>
          </div>
        </div>
        
        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          className="w-full p-2 border border-blue-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {LANGUAGE_OPTIONS.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName} ({lang.name})
            </option>
          ))}
        </select>
        
        <div className="mt-2 flex flex-wrap gap-1 text-xs text-blue-600">
          <span>🎯 Manual Voice Control</span>
          <span>•</span>
          <span>🔄 AI Translation</span>
          <span>•</span>
          <span>✨ AI Story Generation</span>
        </div>
      </div>

      {/* Voice Input Button */}
      <div className="relative">
        <Button
          onClick={toggleListening}
          variant={isListening ? "destructive" : "default"}
          size="lg"
          className={cn(
            "w-full h-24 rounded-2xl transition-all duration-300",
            "bg-gradient-to-r from-samhita-gold to-yellow-400",
            "hover:from-yellow-400 hover:to-samhita-gold",
            "text-samhita-dark font-semibold",
            "shadow-lg hover:shadow-xl",
            isListening && "animate-pulse bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
          )}
          disabled={isProcessing}
        >
          <div className="flex flex-col items-center gap-2">
            {isListening ? (
              <IconMicrophoneOff className="h-8 w-8" />
            ) : isProcessing ? (
              <IconSparkles className="h-8 w-8 animate-spin" />
            ) : (
              <IconMicrophone className="h-8 w-8" />
            )}
            <span className="text-sm">
              {isListening 
                ? `${currentLanguage.listeningText}` 
                : isProcessing 
                ? `${currentLanguage.processingText}`
                : `${currentLanguage.tapToSpeak}`
              }
            </span>
          </div>
        </Button>
        
        {isListening && (
          <div className="absolute inset-0 rounded-2xl animate-ping bg-red-400/20 pointer-events-none" />
        )}
      </div>

      {/* Instructions */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
        <h4 className="font-medium text-green-900 text-sm mb-2">💡 How to get great stories:</h4>
        <div className="text-xs text-green-700 space-y-1">
          <p>• <strong>Describe materials:</strong> "blue pottery", "silk fabric", "wood carving"</p>
          <p>• <strong>Mention techniques:</strong> "hand embroidery", "block printing", "wheel throwing"</p>
          <p>• <strong>Include details:</strong> "traditional designs", "natural colors", "intricate patterns"</p>
          <p>• <strong>Example:</strong> "<em>blue pottery vase from Rajasthan with traditional designs</em>"</p>
        </div>
      </div>

      {/* Google AI Status */}
      <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-200">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <IconSparkles className="h-5 w-5 text-purple-600" />
            </div>
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-purple-900 text-sm">Google AI Powered</h4>
            <p className="text-purple-700 text-xs">
              Manual voice control → AI translation → Smart product stories
            </p>
            <div className="mt-1 text-xs text-purple-600">
              <span>Selected: <strong>{currentLanguage.nativeName}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Transcript Display */}
      {(transcript || interimTranscript) && (
        <div className="space-y-3">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <IconMicrophone className="h-4 w-4 text-green-600" />
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-medium text-green-900 text-sm mb-1">
                  You Said ({currentLanguage.nativeName}):
                </h4>
                <p className="text-green-800 text-sm leading-relaxed">
                  {transcript}
                  {interimTranscript && (
                    <span className="text-green-600 opacity-70">
                      {interimTranscript}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Translation Display */}
          {translatedText && selectedLanguage !== 'en-IN' && (
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <IconLanguage className="h-4 w-4 text-blue-600" />
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-blue-900 text-sm mb-1">AI Translation (English):</h4>
                  <p className="text-blue-800 text-sm leading-relaxed">{translatedText}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-orange-900 text-sm">Google AI is Working</h4>
              <p className="text-orange-700 text-xs">
                {imageFile 
                  ? `Analyzing your product image...` 
                  : `Creating unique AI story based on your input...`
                }
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};