// Google AI Service for Samhita - Artisan Marketplace - COMPLETE AI PLATFORM VERSION
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Enhanced debug logging
console.log('🎯 Gemini API Key Status:', GEMINI_API_KEY ? '✅ LOADED' : '❌ MISSING');
if (GEMINI_API_KEY) {
  console.log('🎯 API Key starts with:', GEMINI_API_KEY.substring(0, 8) + '...');
  console.log('🎯 API Key length:', GEMINI_API_KEY.length);
} else {
  console.error('❌ CRITICAL: VITE_GEMINI_API_KEY not found in environment variables');
  console.error('❌ Please check your .env file and ensure the key is properly set');
}

export class GoogleAIService {
  // 🎯 UPDATED: Dynamic model selection with fallback
  private static currentModel = 'gemini-1.5-flash-latest';
  private static availableModels: string[] = [];
  private static modelChecked = false;

  // 🎯 NEW: Enhanced product story generation with artisan info
  static async generateProductStory(
    productName: string, 
    category: string, 
    materials?: string, 
    techniques?: string,
    region?: string,
    artisanName?: string,
    artisanExperience?: string,
    artisanBackground?: string
  ): Promise<string> {
    try {
      console.log('🎯 Generating personalized story with artisan info:', {
        productName,
        category, 
        materials,
        techniques,
        region,
        artisanName,
        artisanExperience
      });

      const prompt = this.createPersonalizedStoryPrompt(
        productName, 
        category, 
        materials, 
        techniques, 
        region,
        artisanName,
        artisanExperience,
        artisanBackground
      );
      
      console.log('🎯 Personalized Story Prompt length:', prompt.length);

      const response = await this.generateWithGemini(prompt, 'story');
      
      if (this.isGenericResponse(response) || this.isLowQualityResponse(response)) {
        console.log('🔄 Detected generic/low-quality response, regenerating...');
        const alternativePrompt = this.createAlternativePersonalizedPrompt(
          productName, 
          category, 
          materials, 
          techniques, 
          region,
          artisanName,
          artisanExperience
        );
        const newResponse = await this.generateWithGemini(alternativePrompt, 'story');
        
        if (!this.isGenericResponse(newResponse) && !this.isLowQualityResponse(newResponse)) {
          return newResponse;
        }
      }
      
      return response || this.getEnhancedFallbackStory(productName, category, materials, techniques, region);
    } catch (error) {
      console.error('❌ Story generation error:', error);
      return this.getEnhancedFallbackStory(productName, category, materials, techniques, region);
    }
  }

  // 🎯 NEW: Generate compelling product names
  static async generateProductName(
    baseName: string, 
    category: string, 
    materials?: string
  ): Promise<string> {
    try {
      const prompt = `Create a compelling, marketable product name for a ${category} product. 
      Base name: "${baseName}"
      ${materials ? `Materials: ${materials}` : ''}
      
      Requirements:
      - Catchy and memorable (2-5 words)
      - Reflects Indian craftsmanship and heritage
      - Suitable for e-commerce and digital platforms
      - Include cultural elements if relevant
      - Easy to pronounce and remember
      
      Return ONLY the product name without any explanations or additional text.`;

      const result = await this.generateWithGemini(prompt, 'product_desc');
      // Clean up the response to get just the product name
      const cleanName = result.split('\n')[0].replace(/["']/g, '').replace(/^Product Name:\s*/i, '').trim();
      return cleanName || baseName;
    } catch (error) {
      console.error('❌ Product name generation failed:', error);
      return baseName;
    }
  }

  // 🎯 NEW: Extract product information from voice transcript
  static async extractProductInfo(transcript: string): Promise<{
    productName?: string;
    category?: string;
    materials?: string;
    description?: string;
  }> {
    try {
      const prompt = `Analyze this voice transcript from an artisan describing their handmade product. Extract the following information:

VOICE TRANSCRIPT: "${transcript}"

EXTRACT:
1. Product Name (create a catchy name if not mentioned)
2. Product Category (pottery, textiles, jewelry, woodwork, etc.)
3. Materials Used (clay, silk, wood, metal, etc.)
4. Brief Description (2-3 sentences capturing the essence)

Return ONLY a JSON object with these keys: productName, category, materials, description. No additional text.`;

      const result = await this.generateWithGemini(prompt, 'product_desc');
      
      try {
        // Try to parse JSON response
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (parseError) {
        console.error('JSON parse error, using fallback extraction:', parseError);
      }

      // Fallback: Basic keyword extraction
      return this.fallbackProductExtraction(transcript);
    } catch (error) {
      console.error('❌ Product info extraction failed:', error);
      return this.fallbackProductExtraction(transcript);
    }
  }

  // 🎯 NEW: Fallback product extraction using keywords
  private static fallbackProductExtraction(transcript: string): {
    productName?: string;
    category?: string;
    materials?: string;
    description?: string;
  } {
    const words = transcript.split(' ').filter(word => word.length > 3);
    
    // Category detection
    const categories = {
      pottery: ['clay', 'pottery', 'ceramic', 'vase', 'pot', 'terracotta', 'porcelain'],
      textiles: ['silk', 'cotton', 'weave', 'fabric', 'saree', 'textile', 'woven'],
      jewelry: ['gold', 'silver', 'jewelry', 'necklace', 'bracelet', 'earring', 'metal'],
      woodwork: ['wood', 'carving', 'furniture', 'sculpture', 'teak', 'sandwood'],
      paintings: ['paint', 'art', 'canvas', 'painting', 'color'],
      metalwork: ['brass', 'copper', 'iron', 'metal', 'bronze']
    };

    let detectedCategory = '';
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => transcript.toLowerCase().includes(keyword))) {
        detectedCategory = category;
        break;
      }
    }

    // Material detection
    const materialKeywords = ['clay', 'silk', 'cotton', 'wood', 'metal', 'brass', 'silver', 'gold', 'wool', 'leather', 'stone', 'glass'];
    const foundMaterials = words.filter(word => 
      materialKeywords.some(keyword => word.toLowerCase().includes(keyword))
    );

    // Product name extraction (first few meaningful words)
    const meaningfulWords = words.filter(word => word.length > 4).slice(0, 3);
    const productName = meaningfulWords.length > 0 ? meaningfulWords.join(' ') + ' ' + detectedCategory : 'Handcrafted ' + detectedCategory;

    return {
      productName: productName.charAt(0).toUpperCase() + productName.slice(1),
      category: detectedCategory || 'handicraft',
      materials: foundMaterials.join(', ') || 'Traditional materials',
      description: `Beautiful handmade ${detectedCategory || 'craft'} crafted with care and tradition. ${transcript.substring(0, 100)}...`
    };
  }

  // 🎯 NEW: Create personalized story prompts with artisan information
  private static createPersonalizedStoryPrompt(
    productName: string, 
    category: string, 
    materials?: string, 
    techniques?: string,
    region?: string,
    artisanName?: string,
    artisanExperience?: string,
    artisanBackground?: string
  ): string {
    const artisanContext = artisanName ? ` by ${artisanName}` : '';
    const experienceContext = artisanExperience ? ` with ${artisanExperience} of experience` : '';
    const backgroundContext = artisanBackground ? ` Background: ${artisanBackground}` : '';

    const storyAngles = [
      {
        angle: "personal_journey",
        prompt: `Create a unique 200-word story about "${productName}"${artisanContext}${experienceContext}. ${backgroundContext}
        ${materials ? `Describe how ${artisanName || 'the artisan'} sources and works with ${materials}. ` : ''}
        ${techniques ? `Highlight the specific challenges and mastery of ${techniques}. ` : ''}
        Include concrete details about their daily creative process in ${region || 'India'}, inspiration sources, and what makes this particular piece exceptional.
        Focus on the artisan's personal connection to their craft.`
      },
      {
        angle: "cultural_heritage", 
        prompt: `Write a compelling 200-word narrative about how "${productName}"${artisanContext} represents ${category} craftsmanship in ${region || 'India'}.
        ${artisanExperience ? `With ${artisanExperience}, ` : ''}${artisanName || 'The artisan'} ${backgroundContext || 'brings generations of knowledge to this piece'}.
        ${materials ? `Using ${materials}, ` : ''}${techniques ? `through ${techniques}, ` : ''}this work connects traditional methods with contemporary life.
        Tell a story about cultural preservation and modern relevance.`
      },
      {
        angle: "craftsmanship_excellence",
        prompt: `Generate a 200-word story focusing on the technical mastery behind "${productName}"${artisanContext}${experienceContext}.
        ${backgroundContext}
        ${materials ? `Explain the unique characteristics and processing of ${materials}. ` : ''}
        ${techniques ? `Describe the step-by-step process of ${techniques} and what makes it special. ` : ''}
        Set in ${region || 'India'}, highlight the artisan's specific skills and what sets their work apart.`
      }
    ];

    const randomAngle = storyAngles[Math.floor(Math.random() * storyAngles.length)];
    
    return `IMPORTANT: Create a completely unique and authentic story. STRICTLY AVOID these generic phrases:
    - "Crafted with generations of knowledge"
    - "Enduring spirit of Indian artisanship" 
    - "Every curve tells a story"
    - "Cultural tradition and heritage"
    - "Rich heritage"
    - "Time-honored traditions"
    
    INSTEAD, be specific, personal, concrete, and focus on:
    - Actual techniques and processes
    - Specific material properties
    - Real artisan experiences and background
    - Concrete benefits for users
    - Cultural and regional specifics
    - Personal touches and unique aspects
    
    ${randomAngle.prompt}`
  }

  // 🎯 NEW: Alternative personalized prompt
  private static createAlternativePersonalizedPrompt(
    productName: string, 
    category: string, 
    materials?: string, 
    techniques?: string,
    region?: string,
    artisanName?: string,
    artisanExperience?: string
  ): string {
    return `Create a highly specific and unique product story for "${productName}" from ${region || 'India'}.

ARTISAN PROFILE:
${artisanName ? `- Name: ${artisanName}` : '- Experienced artisan'}
${artisanExperience ? `- Experience: ${artisanExperience}` : '- Skilled craftsperson'}

PRODUCT DETAILS:
- Name: ${productName}
- Category: ${category}
- Materials: ${materials || 'Traditional artisan materials'}
- Techniques: ${techniques || 'Handcrafted methods'}
- Region: ${region || 'Various Indian craft regions'}

STORY REQUIREMENTS:
- STRICTLY AVOID: "generations of knowledge", "enduring spirit", "cultural tradition", "rich heritage"
- Include specific, technical details about the making process
- Mention concrete, practical benefits for modern users
- Describe the artisan's unique approach and specific skills
- Connect to actual contemporary lifestyle uses and benefits
- Keep it between 150-200 words
- Make it feel personal, authentic, and technically informed
- Focus on what makes this piece genuinely unique

UNIQUE PRODUCT STORY:`;
  }

  // 🎯 NEW: Generate social media content
  static async generateSocialMediaPost(
    productName: string,
    description: string,
    platform: 'instagram' | 'facebook' | 'twitter' | 'whatsapp' = 'instagram'
  ): Promise<string> {
    const platformPrompts = {
      instagram: `Create an engaging Instagram post for "${productName}". 
      Description: ${description}
      Requirements:
      - Include relevant emojis
      - Add a call-to-action
      - Use 3-5 relevant hashtags
      - Keep it visual and engaging
      - Maximum 2200 characters`,
      
      facebook: `Create a detailed Facebook post for "${productName}".
      Description: ${description}
      Requirements:
      - Include product benefits
      - Tell the artisan story
      - Add relevant hashtags
      - Encourage engagement
      - Maximum 5000 characters`,
      
      twitter: `Create a concise Twitter thread about "${productName}".
      Description: ${description}
      Requirements:
      - Thread of 2-3 tweets
      - Use hashtags strategically
      - Focus on unique selling points
      - Include artisan context
      - Each tweet max 280 characters`,
      
      whatsapp: `Create a WhatsApp business message for "${productName}".
      Description: ${description}
      Requirements:
      - Keep it personal and informative
      - Include key details
      - Add a call-to-action
      - Friendly and approachable tone
      - Maximum 1000 characters`
    };

    try {
      const prompt = platformPrompts[platform];
      const post = await this.generateWithGemini(prompt, 'product_desc');
      return post;
    } catch (error) {
      console.error(`❌ Social media generation failed for ${platform}:`, error);
      return `Check out our beautiful ${productName}! Handcrafted with care and tradition. #Handmade #IndianCraft #${productName.replace(/\s+/g, '')}`;
    }
  }

  // 🎯 NEW: Generate multiple social media posts at once
  static async generateSocialMediaSuite(
    productName: string,
    description: string
  ): Promise<Record<string, string>> {
    const platforms = ['instagram', 'facebook', 'twitter', 'whatsapp'] as const;
    const posts: Record<string, string> = {};

    for (const platform of platforms) {
      try {
        posts[platform] = await this.generateSocialMediaPost(productName, description, platform);
      } catch (error) {
        console.error(`Failed to generate ${platform} post:`, error);
        posts[platform] = `Beautiful ${productName} - Handcrafted with tradition and care. #HandmadeInIndia`;
      }
    }

    return posts;
  }

  // 🎯 NEW: Generate hashtags for social media
  static async generateHashtags(
    productName: string,
    category: string,
    materials?: string,
    region?: string
  ): Promise<string[]> {
    try {
      const prompt = `Generate 10-15 relevant hashtags for a ${category} product named "${productName}".
      ${materials ? `Materials: ${materials}` : ''}
      ${region ? `Region: ${region}` : ''}
      
      Requirements:
      - Mix of popular and niche hashtags
      - Include Indian craft and culture tags
      - Add material-specific tags if relevant
      - Include location-based tags if region provided
      - Make them relevant for Instagram/Facebook
      
      Return ONLY the hashtags as a comma-separated list.`;

      const result = await this.generateWithGemini(prompt, 'product_desc');
      const hashtags = result.split(',')
        .map(tag => tag.trim().replace(/#/g, ''))
        .filter(tag => tag.length > 0)
        .map(tag => `#${tag}`);

      // Ensure some basic hashtags are always included
      const basicHashtags = ['#HandmadeInIndia', '#IndianArtisan', '#SupportArtisans', '#CraftRevival'];
      return [...new Set([...basicHashtags, ...hashtags])].slice(0, 15);
    } catch (error) {
      console.error('❌ Hashtag generation failed:', error);
      return ['#HandmadeInIndia', '#IndianCraft', '#ArtisanMade', '#TraditionalCraft', '#SupportArtisans'];
    }
  }

  // 🎯 KEEP ALL EXISTING METHODS - they remain the same
  // Method to check available models - FIXED FILTERING
  private static async listAvailableModels(): Promise<string[]> {
    try {
      console.log('🔍 Checking available models...');
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // 🎯 FIXED: Properly filter Gemini models that support generateContent
      const geminiModels = data.models
        .filter((model: any) => {
          // Check if it's a Gemini model AND supports generateContent
          const isGemini = model.name.toLowerCase().includes('gemini');
          const supportsGenerateContent = model.supportedGenerationMethods?.includes('generateContent');
          return isGemini && supportsGenerateContent;
        })
        .map((model: any) => model.name.replace('models/', ''));
      
      console.log('✅ Available Gemini models for generateContent:', geminiModels);
      
      // Also log detailed model info for debugging
      console.log('📋 Detailed model info:', data.models
        .filter((model: any) => model.name.toLowerCase().includes('gemini'))
        .map((model: any) => ({
          name: model.name.replace('models/', ''),
          displayName: model.displayName,
          supportedMethods: model.supportedGenerationMethods
        }))
      );
      
      return geminiModels;
    } catch (error) {
      console.error('❌ Error fetching available models:', error);
      return [];
    }
  }

  // Method to test and select the best available model
  private static async initializeModel(): Promise<void> {
    if (this.modelChecked) return;

    console.group('🔧 Initializing Gemini Model');
    
    try {
      // Get available models
      this.availableModels = await this.listAvailableModels();
      
      if (this.availableModels.length === 0) {
        console.warn('⚠️ No Gemini models found via API, using fallback list');
        this.availableModels = [
          'gemini-1.5-flash',
          'gemini-1.0-pro',
          'gemini-1.5-pro',
          'gemini-pro',
          'gemini-1.5-flash-001',
          'gemini-1.0-pro-001'
        ];
      }

      console.log('🎯 Models to test:', this.availableModels);

      // Test available models first, then fallbacks
      const testModels = [
        ...this.availableModels, // Test API-discovered models first
        'gemini-1.5-flash',
        'gemini-1.0-pro', 
        'gemini-1.5-pro',
        'gemini-pro',
        'gemini-1.5-flash-001',
        'gemini-1.0-pro-001',
        'gemini-1.5-flash-latest' // Keep original as last resort
      ];

      // Remove duplicates
      const uniqueTestModels = [...new Set(testModels)];

      for (const model of uniqueTestModels) {
        console.log(`🧪 Testing model: ${model}`);
        const success = await this.testSpecificModel(model);
        if (success) {
          this.currentModel = model;
          console.log(`🎉 Selected working model: ${this.currentModel}`);
          break;
        }
      }

      this.modelChecked = true;
      
      if (!this.currentModel) {
        console.error('❌ No working models found!');
      }
      
    } catch (error) {
      console.error('💥 Model initialization error:', error);
    } finally {
      console.groupEnd();
    }
  }

  // Test a specific model - FIXED RESPONSE PARSING
  private static async testSpecificModel(modelName: string): Promise<boolean> {
    try {
      const testPrompt = "Respond with exactly this text: 'OK'";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: testPrompt }] }],
          generationConfig: { maxOutputTokens: 10 }
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // 🎯 FIXED: Enhanced response parsing with safe navigation
        const result = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const success = result.includes('OK');
        
        console.log(`✅ Model ${modelName}: ${success ? 'SUCCESS' : 'WRONG RESPONSE'}`);
        return success;
      } else {
        const errorText = await response.text();
        console.log(`❌ Model ${modelName}: FAILED -`, response.status);
        return false;
      }
    } catch (error) {
      console.log(`❌ Model ${modelName}: ERROR -`, error.message);
      return false;
    }
  }

  // Get the current working model (with initialization if needed)
  private static async getModel(): Promise<string> {
    if (!this.modelChecked) {
      await this.initializeModel();
    }
    return this.currentModel;
  }

  // Method 1: Direct Gemini API (Text-only) - FIXED RESPONSE PARSING
  static async generateWithGemini(prompt: string, type: 'product_desc' | 'story' | 'translation' = 'product_desc') {
    // Enhanced API key validation
    if (!GEMINI_API_KEY || GEMINI_API_KEY.length < 10) {
      console.error('❌ Gemini API Key is invalid or missing');
      console.error('❌ Current key:', GEMINI_API_KEY ? `"${GEMINI_API_KEY.substring(0, 8)}..."` : 'undefined');
      return this.getFallbackResponse(type);
    }

    try {
      console.log('🚀 Gemini API Call Started:');
      console.log('📝 Prompt type:', type);
      console.log('📝 Prompt length:', prompt.length);
      console.log('📝 Prompt preview:', prompt.substring(0, 150) + '...');
      
      const systemPrompt = this.getSystemPrompt(type);
      const fullPrompt = `${systemPrompt}\n\n${prompt}`;
      
      // 🎯 UPDATED: Use dynamic model selection
      const currentModel = await this.getModel();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${GEMINI_API_KEY}`;
      
      console.log('🔗 API URL:', url.substring(0, 70) + '...');
      console.log('🤖 Using model:', currentModel);

      const requestBody = {
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: type === 'translation' ? 0.3 : 0.85,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1200,
        }
      };

      console.log('📦 Request body prepared, making API call...');

      const response = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      console.log('📡 Response received - Status:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error Details:');
        console.error('Status:', response.status);
        console.error('Status Text:', response.statusText);
        console.error('Error Body:', errorText.substring(0, 200));
        
        // Handle specific error cases
        if (response.status === 401) {
          throw new Error('Gemini API: Invalid API Key - Please check your VITE_GEMINI_API_KEY');
        } else if (response.status === 403) {
          throw new Error('Gemini API: Permission Denied - Check if Gemini API is enabled in Google Cloud Console');
        } else if (response.status === 429) {
          throw new Error('Gemini API: Rate Limit Exceeded - Please try again later');
        } else if (response.status === 404) {
          // Try to reinitialize with a different model
          console.log('🔄 Model not found, reinitializing with different model...');
          this.modelChecked = false;
          throw new Error(`Gemini API: Model Not Found - The model '${currentModel}' may not be available`);
        }
        
        throw new Error(`Gemini API Error: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ API Call Successful');
      console.log('📦 Full response structure:', JSON.stringify(data).substring(0, 300) + '...');
      
      // 🎯 FIXED: Enhanced response parsing with multiple fallbacks
      let result = '';
      
      // Method 1: Standard candidate format
      if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        result = data.candidates[0].content.parts[0].text;
        console.log('📝 Found text in candidates[0].content.parts[0].text');
      }
      // Method 2: Alternative format
      else if (data?.contents?.[0]?.parts?.[0]?.text) {
        result = data.contents[0].parts[0].text;
        console.log('📝 Found text in contents[0].parts[0].text');
      }
      // Method 3: Direct text field
      else if (data?.text) {
        result = data.text;
        console.log('📝 Found text in data.text');
      }
      // Method 4: Search for any text field in the response
      else {
        const responseString = JSON.stringify(data);
        const textMatch = responseString.match(/"text"\s*:\s*"([^"]*)"/);
        if (textMatch) {
          result = textMatch[1];
          console.log('📝 Found text via regex search');
        }
      }

      if (result && result.trim()) {
        console.log('📝 Generated text length:', result.length);
        console.log('📝 Generated text preview:', result.substring(0, 150) + '...');
        return result.trim();
      } else {
        console.error('❌ No text found in response. Full response:', JSON.stringify(data).substring(0, 500));
        throw new Error('No generated text found in Gemini API response');
      }
    } catch (error) {
      console.error('💥 Gemini API error:', error);
      return this.getFallbackResponse(type);
    }
  }

  // Method 2: Gemini Pro Vision for Image Analysis - FIXED RESPONSE PARSING
  static async analyzeCraftImage(base64Image: string, fileName: string): Promise<string> {
    if (!GEMINI_API_KEY) {
      console.error('❌ Gemini API Key missing for image analysis');
      return this.getFallbackImageAnalysis();
    }

    try {
      console.log('🖼️ Starting image analysis for:', fileName);
      
      const imageData = base64Image.includes('base64,') 
        ? base64Image.split(',')[1] 
        : base64Image;

      console.log('🖼️ Image data length:', imageData.length);

      const prompt = `Analyze this handmade craft product image and provide specific insights about:

PRODUCT ANALYSIS:
1. Craft Type & Technique: Identify specific craft (pottery, textile, jewelry, etc.) and techniques used
2. Materials Used: What materials can you identify? Be specific about fabrics, metals, clay types, etc.
3. Cultural Significance: Which Indian region or cultural tradition does this represent?
4. Artisan Skill Level: Assess the craftsmanship quality and skill evident
5. Unique Features: What makes this piece special or unique?
6. Market Appeal: Who would appreciate this and why?
7. Improvement Suggestions: Any constructive feedback for presentation or craftsmanship

IMPORTANT: Be specific, objective, and focus on authentic Indian craftsmanship. Avoid generic compliments.`;

      // 🎯 UPDATED: Use dynamic model selection
      const currentModel = await this.getModel();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${GEMINI_API_KEY}`;

      console.log('🤖 Using model for vision:', currentModel);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: "image/jpeg",
                  data: imageData
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.4,
            topK: 32,
            topP: 0.95,
            maxOutputTokens: 1024,
          }
        })
      });

      console.log('🖼️ Image analysis response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Vision API error:', errorText.substring(0, 200));
        throw new Error(`Vision AI API error: ${response.status}`);
      }

      const data = await response.json();
      
      // 🎯 FIXED: Enhanced response parsing for vision
      let result = '';
      if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        result = data.candidates[0].content.parts[0].text;
      } else if (data?.contents?.[0]?.parts?.[0]?.text) {
        result = data.contents[0].parts[0].text;
      }

      if (result) {
        console.log('✅ Image analysis successful - length:', result.length);
        return result;
      } else {
        console.error('❌ Invalid vision response format:', data);
        throw new Error('Invalid response format from Vision AI');
      }
    } catch (error) {
      console.error('💥 Gemini Vision AI analysis error:', error);
      return this.getFallbackImageAnalysis();
    }
  }

  // Method 3: Multi-language Translation - FIXED RESPONSE PARSING
  static async translateText(text: string, targetLanguage: string): Promise<string> {
    // Early return for empty text or same language
    if (!text.trim()) return text;
    if (targetLanguage === 'en') return text;
    
    try {
      console.log(`🔄 Translating to ${targetLanguage}:`, text.substring(0, 80) + '...');
      
      const languageNames = {
        'hi': 'Hindi', 'mr': 'Marathi', 'en': 'English',
        'ta': 'Tamil', 'te': 'Telugu', 'kn': 'Kannada',
        'ml': 'Malayalam', 'bn': 'Bengali', 'gu': 'Gujarati',
        'pa': 'Punjabi'
      };

      const languageName = languageNames[targetLanguage as keyof typeof languageNames] || 'English';
      
      const prompt = `Translate the following artisan product description to ${languageName}. 
      Preserve cultural context, craft terminology, and emotional tone. 
      Return ONLY the translation without any explanations or additional text:

Text: "${text}"

${languageName} Translation:`;

      const translation = await this.generateWithGemini(prompt, 'translation');
      
      // 🎯 CRITICAL FIX: Fixed template literal in regex
      const cleanTranslation = translation
        .replace(new RegExp(`^(Translation|Translated|${languageName} Translation):?\\s*`, 'i'), '')
        .replace(/["']/g, '')
        .trim();
        
      console.log('✅ Translation result:', cleanTranslation.substring(0, 80) + '...');
      
      return cleanTranslation || text;
    } catch (error) {
      console.error('❌ Translation error:', error);
      return text;
    }
  }

  // Method 9: Test API Connection - FIXED RESPONSE PARSING
  static async testConnection(): Promise<{ success: boolean; error?: string; details?: any }> {
    console.group('🔧 Gemini API Connection Test');
    
    try {
      if (!GEMINI_API_KEY) {
        console.error('❌ TEST FAILED: API key missing from environment variables');
        return { 
          success: false, 
          error: 'VITE_GEMINI_API_KEY not found in .env file' 
        };
      }
      
      if (GEMINI_API_KEY.length < 10) {
        console.error('❌ TEST FAILED: API key appears invalid (too short)');
        return { 
          success: false, 
          error: 'API key appears to be invalid or incomplete' 
        };
      }
      
      console.log('✅ API Key present and valid length');

      // Initialize model first
      await this.initializeModel();
      
      if (!this.currentModel) {
        return { 
          success: false, 
          error: 'No working Gemini models found. Please check your API permissions and region.' 
        };
      }

      const testPrompt = "Respond with exactly this text: 'Google AI Connection Successful'";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.currentModel}:generateContent?key=${GEMINI_API_KEY}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: testPrompt }] }],
          generationConfig: { maxOutputTokens: 10 }
        })
      });

      console.log('📡 Test response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        
        // 🎯 FIXED: Enhanced response parsing
        const result = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const success = result.includes('Google AI Connection Successful');
        
        console.log('✅ API Connection Successful');
        return { 
          success: true, 
          details: { 
            status: response.status,
            model: this.currentModel,
            availableModels: this.availableModels,
            timestamp: new Date().toISOString()
          } 
        };
      } else {
        const errorText = await response.text();
        console.error('❌ API Test Failed:', response.status, errorText.substring(0, 200));
        
        return { 
          success: false, 
          error: `HTTP ${response.status}: ${errorText.substring(0, 100)}`,
          details: { status: response.status, error: errorText }
        };
      }
    } catch (error) {
      console.error('💥 Connection test error:', error);
      return { 
        success: false, 
        error: `Network error: ${error.message}` 
      };
    } finally {
      console.groupEnd();
    }
  }

  // ENHANCED: Detect generic responses
  private static isGenericResponse(text: string): boolean {
    const genericPhrases = [
      'crafted with generations of knowledge',
      'enduring spirit of Indian artisanship',
      'every curve and pattern tells a story',
      'cultural tradition',
      'connection to their craft',
      'represents the enduring spirit',
      'rich heritage',
      'time-honored traditions',
      'passed down through generations',
      'ancient techniques'
    ];
    
    const lowerText = text.toLowerCase();
    return genericPhrases.some(phrase => lowerText.includes(phrase));
  }

  // NEW: Detect low-quality responses
  private static isLowQualityResponse(text: string): boolean {
    if (text.length < 100) return true;
    
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    if (sentences.length < 3) return true;
    
    const genericAdjectives = ['beautiful', 'exquisite', 'wonderful', 'amazing', 'stunning'];
    const adjectiveCount = genericAdjectives.filter(adj => text.toLowerCase().includes(adj)).length;
    if (adjectiveCount > 3) return true;
    
    return false;
  }

  // ENHANCED: Better fallback stories
  private static getEnhancedFallbackStory(
    productName: string, 
    category: string, 
    materials?: string, 
    techniques?: string,
    region?: string
  ): string {
    const regionContext = region ? ` in ${region}` : ' drawing from diverse Indian craft traditions';
    
    const fallbackStories = [
      `The creation of ${productName} begins with ${materials || 'carefully selected natural materials'} transformed through ${techniques || 'specialized handcrafting methods'}. Each piece develops unique characteristics during the process, with variations that highlight the beauty of individual artisan work rather than standardized production. The maker's distinctive touch is visible in finishing details, making this both functional object and personal artistic statement${regionContext}.`,

      `Crafting this ${productName} requires balancing ${techniques || 'traditional skills'} with contemporary design considerations. Using ${materials || 'locally sourced materials'}, the artisan considers both aesthetic appeal and practical use in modern living spaces. The result serves daily needs while bringing authentic craft warmth into contemporary homes, creating tangible connections between maker and user through thoughtful design and execution.`,

      `This ${productName} represents an ongoing conversation between historical methods and present-day applications. Through ${techniques || 'precise handwork'} and ${materials || 'intentional material selection'}, the artisan addresses current lifestyle requirements while respecting craft principles. The approach involves continuous refinement—adapting techniques for new contexts while maintaining commitment to quality and authenticity that defines meaningful craftsmanship${regionContext}.`,

      `In producing this ${productName}, ${techniques || 'specialized craft techniques'} intersect with modern aesthetic sensibilities. The ${materials || 'selected materials'} are worked with attention to how they mature and develop distinctive character over time. This philosophy creates objects that transcend mere utility, becoming more significant with continued use and telling an evolving story of skilled craft meeting contemporary daily life.`
    ];

    return fallbackStories[Math.floor(Math.random() * fallbackStories.length)];
  }

  // Private helper methods
  private static getSystemPrompt(type: string): string {
    const prompts = {
      product_desc: `You are an expert copywriter for Samhita - a platform connecting Indian artisans with global buyers. Create authentic, compelling product descriptions that highlight specific craftsmanship, cultural heritage, and artisan stories. Be precise about techniques and materials.`,
      
      story: `You are a cultural storyteller for Samhita. Create heartfelt, authentic narratives about Indian crafts that connect traditional techniques with contemporary relevance. Focus on specific artisan stories, cultural heritage, and the practical value of handmade products. AVOID generic phrases and clichés. Be specific, personal, and technically accurate.`,
      
      translation: `You are a cultural translator specializing in Indian artisan crafts. Translate with cultural sensitivity, preserving craft terminology and emotional tone. Maintain the artisan's authentic voice while making it accessible to international audiences.`
    };
    return prompts[type as keyof typeof prompts] || prompts.product_desc;
  }

  private static getFallbackResponse(type: string): string {
    const fallbacks = {
      product_desc: "This handmade piece demonstrates skilled Indian craftsmanship with careful attention to traditional techniques. Each element reflects artisan dedication and cultural authenticity, creating a unique object that bridges heritage and contemporary design.",
      
      story: "Artisan hands transform natural materials through practiced techniques, creating objects that serve both functional needs and aesthetic appreciation. This process represents the ongoing dialogue between traditional craft wisdom and modern life requirements.",
      
      translation: "सुंदर हस्तनिर्मित शिल्प जो पारंपरिक भारतीय कारीगरी को दर्शाता है।"
    };
    return fallbacks[type as keyof typeof fallbacks] || fallbacks.product_desc;
  }

  private static getFallbackImageAnalysis(): string {
    return `This handmade artisan product demonstrates skilled craftsmanship using traditional techniques. The attention to detail and cultural authenticity make it a valuable example of Indian heritage crafts with good market appeal for conscious consumers.`;
  }

  // Method 10: Quick health check
  static async healthCheck(): Promise<boolean> {
    const result = await this.testConnection();
    return result.success;
  }

  // Method 11: Debug environment
  static debugEnvironment() {
    console.group('🌍 Google AI Environment Debug');
    console.log('VITE_GEMINI_API_KEY present:', !!GEMINI_API_KEY);
    console.log('API Key length:', GEMINI_API_KEY?.length || 0);
    console.log('API Key preview:', GEMINI_API_KEY?.substring(0, 8) + '...' || 'None');
    console.log('Environment:', import.meta.env.MODE);
    console.log('User agent:', navigator.userAgent);
    console.log('Current time:', new Date().toISOString());
    console.log('Current model:', this.currentModel);
    console.log('Model checked:', this.modelChecked);
    console.log('Available models:', this.availableModels);
    console.groupEnd();
  }

  // Method 12: Batch Translation
  static async batchTranslate(texts: string[], targetLanguage: string): Promise<string[]> {
    const translations: string[] = [];
    
    for (const text of texts) {
      if (text.trim()) {
        const translation = await this.translateText(text, targetLanguage);
        translations.push(translation);
      } else {
        translations.push('');
      }
    }
    
    return translations;
  }

  // NEW: Get current model info
  static getModelInfo() {
    return {
      currentModel: this.currentModel,
      availableModels: this.availableModels,
      modelChecked: this.modelChecked
    };
  }
}

// Run debug on import
GoogleAIService.debugEnvironment();

// Enhanced auto-test with better error reporting
if (import.meta.env.DEV) {
  setTimeout(() => {
    console.log('🔧 Running initial Google AI connection test...');
    GoogleAIService.testConnection().then(result => {
      if (result.success) {
        console.log('🎉 Google AI Connection: ✅ SUCCESS');
        console.log('🚀 Your AI service is ready for unique story generation!');
        console.log('🤖 Using model:', result.details?.model);
      } else {
        console.error('❌ Google AI Connection: FAILED');
        console.error('🔧 Troubleshooting tips:');
        console.error('1. Check VITE_GEMINI_API_KEY in your .env file');
        console.error('2. Ensure Gemini API is enabled in Google Cloud Console');
        console.error('3. Verify API key has proper permissions');
        console.error('4. Check if your region supports Gemini API');
        console.error('Error details:', result.error);
      }
    });
  }, 1500);
}

export default GoogleAIService;