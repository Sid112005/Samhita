import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { IconCopy, IconShare } from '@tabler/icons-react';
import { toast } from '@/components/ui/use-toast';

interface SocialMediaGeneratorProps {
  posts: Record<string, string>;
  hashtags: string[];
  productName: string;
}

export const SocialMediaGenerator: React.FC<SocialMediaGeneratorProps> = ({
  posts,
  hashtags,
  productName
}) => {
  const copyToClipboard = (text: string, platform: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "📋 Copied!",
      description: `${platform} post copied to clipboard`,
    });
  };

  const sharePost = async (text: string, platform: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${productName} - Social Media Post`,
          text: text
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    } else {
      copyToClipboard(text, platform);
    }
  };

  return (
    <Card className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl">
      <h3 className="text-lg font-bold text-samhita-dark mb-4 flex items-center gap-2">
        <IconShare className="h-5 w-5 text-samhita-gold" />
        Social Media Content
      </h3>

      <div className="space-y-4">
        {Object.entries(posts).map(([platform, post]) => (
          <div key={platform} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-800 capitalize">
                {platform}
              </h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(post, platform)}
                >
                  <IconCopy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => sharePost(post, platform)}
                >
                  <IconShare className="h-3 w-3 mr-1" />
                  Share
                </Button>
              </div>
            </div>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {post}
            </p>
          </div>
        ))}

        {hashtags.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-gray-800 mb-2">Recommended Hashtags</h4>
            <div className="flex flex-wrap gap-2">
              {hashtags.map((tag, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};