// src/PlaceAutocomplete.tsx
import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

interface Props {
  onPlaceSelect: (address: string, latLng?: google.maps.LatLngLiteral) => void;
}

export const PlaceAutocomplete = ({ onPlaceSelect }: Props) => {
  const [placeAutocomplete, setPlaceAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');

  useEffect(() => {
    if (!places || !inputRef.current) return;

    const options = {
      fields: ['geometry', 'name', 'formatted_address'],
      componentRestrictions: { country: 'jp' }, // 日本国内に限定
    };

    setPlaceAutocomplete(new places.Autocomplete(inputRef.current, options));
  }, [places]);

  useEffect(() => {
    if (!placeAutocomplete) return;

    placeAutocomplete.addListener('place_changed', () => {
      const place = placeAutocomplete.getPlace();
      const address = place.formatted_address || place.name;
      const latLng = place.geometry?.location?.toJSON();

      if (address) {
        onPlaceSelect(address, latLng);
        if (inputRef.current) inputRef.current.value = ''; // 入力欄をクリア
      }
    });
  }, [placeAutocomplete, onPlaceSelect]);

  return (
    <div className="autocomplete-container">
      <input
        ref={inputRef}
        className="autocomplete-input"
        placeholder="新しい場所を検索して追加..."
      />
    </div>
  );
};