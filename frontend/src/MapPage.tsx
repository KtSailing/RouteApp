import { useState, useCallback, useEffect } from 'react';
import { APIProvider, Map, type MapMouseEvent } from '@vis.gl/react-google-maps';
import { Sidebar } from './Sidebar';
import { Directions } from './Directions';
import { solveMtsp, pollForResult } from './api';
import type { Route } from './types';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const VEHICLE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#9333ea", "#0891b2"];

const INITIAL_ADDRESSES = [
  "東京都庁",
  "東京タワー",
  "浅草寺",
  "渋谷スカイ",
  "東京ドーム"
];

// MapPageとして分離してあれば MapPage.tsx を修正、App.tsx内ならこちらを修正
export const MapPage = () => {
  const [addresses, setAddresses] = useState<string[]>(() => {
    const saved = localStorage.getItem('mtsp_addresses');
    return saved ? JSON.parse(saved) : INITIAL_ADDRESSES;
  });

  const [vehicles, setVehicles] = useState<number>(2);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // log ステートは削除

  useEffect(() => {
    localStorage.setItem('mtsp_addresses', JSON.stringify(addresses));
  }, [addresses]);

  const handleSolve = async () => {
    if (addresses.length < 2) {
      alert("住所を2つ以上入力してください");
      return;
    }

    setIsLoading(true);
    setRoutes([]);
    // ログ設定削除

    try {
      const taskId = await solveMtsp(addresses, vehicles);
      const result = await pollForResult(taskId);
      setRoutes(result.routes);
    } catch (e: any) {
      console.error(e);
      alert(`エラーが発生しました: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMapClick = useCallback((e: MapMouseEvent) => {
    if (!e.detail.latLng) return;
    const { lat, lng } = e.detail.latLng;
    
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.results && data.results[0]) {
          const address = data.results[0].formatted_address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
          setAddresses(prev => [...prev, address]);
        }
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 50px)', width: '100vw' }}>
      <APIProvider apiKey={API_KEY} libraries={['places']}>
        <Sidebar
          addresses={addresses}
          setAddresses={setAddresses}
          vehicles={vehicles}
          setVehicles={setVehicles}
          onSolve={handleSolve}
          isLoading={isLoading}
          resultRoutes={routes}
          colors={VEHICLE_COLORS}
        />
        
        <div style={{ flexGrow: 1 }}>
          <Map
            defaultCenter={{ lat: 35.6895, lng: 139.6917 }}
            defaultZoom={11}
            gestureHandling={'greedy'}
            disableDefaultUI={false}
            onClick={handleMapClick}
            mapId="DEMO_MAP_ID"
          >
            {routes.map((route, index) => (
              <Directions
                key={`${route.vehicle_id}-${index}`}
                routeData={route}
                color={VEHICLE_COLORS[route.vehicle_id % VEHICLE_COLORS.length]}
              />
            ))}
          </Map>
        </div>
      </APIProvider>
    </div>
  );
};