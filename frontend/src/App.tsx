// src/App.tsx
import { useState, useCallback } from 'react';
import { APIProvider, Map, type MapMouseEvent } from '@vis.gl/react-google-maps';
import { Sidebar } from './Sidebar';
import { Directions } from './Directions';
import { solveMtsp, pollForResult } from './api';
import type { Route } from './types';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const VEHICLE_COLORS = ["#FF0000", "#0000FF", "#008000", "#FFA500", "#800080", "#00CED1"];

function App() {
  const [addresses, setAddresses] = useState<string>(
    "東京都庁\n東京タワー\n浅草寺\n渋谷スカイ\n東京ドーム"
  );
  const [vehicles, setVehicles] = useState<number>(2);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [log, setLog] = useState<string>("準備完了");

  // 計算実行
  const handleSolve = async () => {
    const addrList = addresses.split('\n').map(a => a.trim()).filter(a => a);
    if (addrList.length < 2) {
      alert("住所を2つ以上入力してください");
      return;
    }

    setIsLoading(true);
    setRoutes([]); // 前回の結果をクリア
    setLog("リクエスト送信中...");

    try {
      const taskId = await solveMtsp(addrList, vehicles);
      setLog(`計算タスク開始 (ID: ${taskId})\n処理中...`);
      
      const result = await pollForResult(taskId);
      setLog("計算完了！");
      setRoutes(result.routes);
    } catch (e: any) {
      setLog(`エラー: ${e.message}`);
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // 地図クリック時の逆ジオコーディング
  const handleMapClick = useCallback((e: MapMouseEvent) => {
    if (!e.detail.latLng) return;
    const { lat, lng } = e.detail.latLng;
    
    // Google Maps Geocoding API を直接叩く（ライブラリ経由でも良いが、シンプルにfetchで実装）
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.results && data.results[0]) {
          const address = data.results[0].formatted_address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
          setAddresses(prev => prev + (prev ? "\n" : "") + address);
          setLog(`追加: ${address}`);
        }
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <Sidebar
        addresses={addresses}
        setAddresses={setAddresses}
        vehicles={vehicles}
        setVehicles={setVehicles}
        onSolve={handleSolve}
        isLoading={isLoading}
        statusLog={log}
        resultRoutes={routes}
        colors={VEHICLE_COLORS}
      />
      
      <div style={{ flexGrow: 1 }}>
        <APIProvider apiKey={API_KEY}>
          <Map
            defaultCenter={{ lat: 35.6895, lng: 139.6917 }}
            defaultZoom={11}
            gestureHandling={'greedy'}
            disableDefaultUI={false}
            onClick={handleMapClick}
            mapId="DEMO_MAP_ID" // マーカーのスタイル変更等に必要（適当な文字列でOK）
          >
            {/* 計算結果のルートがある場合、ループして描画 */}
            {routes.map((route, index) => (
              <Directions
                key={`${route.vehicle_id}-${index}`} // ユニークキー
                routeData={route}
                color={VEHICLE_COLORS[route.vehicle_id % VEHICLE_COLORS.length]}
              />
            ))}
          </Map>
        </APIProvider>
      </div>
    </div>
  );
}

export default App;