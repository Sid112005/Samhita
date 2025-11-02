import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { IconX, Icon3dCubeSphere } from '@tabler/icons-react';

interface ARPreviewProps {
  productName: string;
  imageUrls: string[];
  onClose: () => void;
}

export const ARPreview: React.FC<ARPreviewProps> = ({
  productName,
  imageUrls,
  onClose
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            <Icon3dCubeSphere className="h-6 w-6 text-samhita-gold" />
            <h2 className="text-xl font-bold text-samhita-dark">
              AR Preview - {productName}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="hover:bg-gray-100"
          >
            <IconX className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-6">
          <div className="bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl p-8 text-center mb-6">
            <Icon3dCubeSphere className="h-16 w-16 text-purple-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-purple-800 mb-2">
              Augmented Reality Preview
            </h3>
            <p className="text-purple-600 text-sm mb-4">
              View this product in your space using AR technology
            </p>
            
            {/* Simulated AR placeholder */}
            <div className="bg-white rounded-lg border-2 border-dashed border-purple-300 p-8 mb-4">
              <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <Icon3dCubeSphere className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">AR Model Loading...</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                📱 View in AR
              </Button>
              <Button variant="outline" onClick={onClose}>
                Close Preview
              </Button>
            </div>
          </div>

          {/* Product Images */}
          {imageUrls.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-800 mb-3">Product Images</h4>
              <div className="grid grid-cols-3 gap-3">
                {imageUrls.map((url, index) => (
                  <img
                    key={index}
                    src={url}
                    alt={`${productName} view ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg border"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default ARPreview;