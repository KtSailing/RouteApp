// src/Directions.tsx
import { useEffect, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import type { Route } from './types';

interface Props {
  routeData: Route;
  color: string;
}

export const Directions = ({ routeData, color }: Props) => {
  const map = useMap();
  const routesLibrary = useMapsLibrary('routes');
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService>();
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer>();

  // 1. ServiceとRendererの初期化
  useEffect(() => {
    if (!routesLibrary || !map) return;

    const ds = new routesLibrary.DirectionsService();
    const dr = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: false,
      preserveViewport: true, // 他のルート描画時に勝手にズームが変わらないようにする
      polylineOptions: {
        strokeColor: color,
        strokeWeight: 6,
        strokeOpacity: 0.7,
      },
    });

    setDirectionsService(ds);
    setDirectionsRenderer(dr);

    // クリーンアップ: コンポーネントが消えるときに地図上の線を消す
    return () => {
      dr.setMap(null);
    };
  }, [routesLibrary, map, color]);

  // 2. ルート計算と描画
  useEffect(() => {
    if (!directionsService || !directionsRenderer || !routeData) return;

    const coords = routeData.coordinates.map((c) => ({ lat: c[0], lng: c[1] }));
    const origin = coords[0];
    const destination = coords[coords.length - 1];
    // 無料枠の上限を考慮しつつ中継地点を作成
    const waypoints = coords.slice(1, -1).map((loc) => ({
      location: loc,
      stopover: true,
    }));

    directionsService.route(
      {
        origin,
        destination,
        waypoints,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (response, status) => {
        if (status === 'OK') {
          directionsRenderer.setDirections(response);
        } else {
          console.error(`Directions request failed: ${status}`);
        }
      }
    );
  }, [directionsService, directionsRenderer, routeData]);

  return null; // このコンポーネント自体はDOMを描画しない
};