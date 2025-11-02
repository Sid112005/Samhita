import { useEffect, useRef } from 'react';

interface GoogleMapProps {
  location: { lat: number; lng: number };
  artisanName: string;
  className?: string;
}

const GoogleMapComponent = ({ location, artisanName, className = "h-64 w-full" }: GoogleMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Load Google Maps
    const loadMap = () => {
      const map = new google.maps.Map(mapRef.current!, {
        center: location,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
      });

      new google.maps.Marker({
        position: location,
        map: map,
        title: `Artisan: ${artisanName}`,
        icon: {
          url: '/craft-marker.png', // Custom artisan marker
          scaledSize: new google.maps.Size(40, 40),
        }
      });
    };

    // Load Google Maps script if not already loaded
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = loadMap;
      document.head.appendChild(script);
    } else {
      loadMap();
    }
  }, [location, artisanName]);

  return <div ref={mapRef} className={className} />;
};

export default GoogleMapComponent;