import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapplsLoader } from './useMapplsLoader';
import type { RouteResult } from '../services/mapService';
import type { LatLng, WaypointStop } from '../types';
import type { MapplsMap, MapplsMarker, MapplsOverlay } from '../types/sdk';

const INDIA_CENTRE: LatLng = { lat: 22.9734, lng: 78.6569 };

// Map pins as inline SVG, so they do not depend on any third-party image host.
const pin = (fill: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40"><path d="M16 1C8 1 2 7 2 15c0 10 14 24 14 24s14-14 14-24C30 7 24 1 16 1z" fill="${fill}" stroke="#14170f" stroke-width="2"/><circle cx="16" cy="15" r="5" fill="#fafaf7"/></svg>`,
  )}`;
const dot = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11" fill="#1d5fd1" stroke="#fff" stroke-width="3"/></svg>',
)}`;

interface UseMapOptions {
  containerId: string;
  route: RouteResult | null;
  waypoints: Array<WaypointStop>;
  position: LatLng | null;
}

/** Manages the Mappls map canvas, route polyline/markers, and live user marker. */
export function useMap({ containerId, route, waypoints, position }: UseMapOptions) {
  const { isLoaded, loadError: sdkError } = useMapplsLoader();
  const [mapError, setMapError] = useState<Error | null>(null);
  const [followUser, setFollowUser] = useState(true);

  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<MapplsMap | null>(null);
  const userMarker = useRef<MapplsMarker | null>(null);
  const overlays = useRef<Array<MapplsOverlay>>([]);
  const positionRef = useRef(position);
  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  const loadError = sdkError ?? mapError;
  const mapReady = isLoaded && !loadError;

  // Map canvas
  useEffect(() => {
    if (!isLoaded || !mapEl.current || !window.mappls) { return; }
    // The SDK looks the container up by id; a map failure must fall back to the
    // directions list instead of taking the whole screen down.
    let instance: MapplsMap;
    try {
      instance = new window.mappls.Map(containerId, { center: INDIA_CENTRE, zoom: 5, zoomControl: false });
      if (typeof instance.addListener === 'function') { instance.addListener('dragstart', () => setFollowUser(false)); }
      else if (typeof instance.on === 'function') { instance.on('dragstart', () => setFollowUser(false)); }
    } catch (error) {
      console.error('Mappls map failed to start', error);
      setMapError(new Error('The map could not start.'));
      return;
    }
    map.current = instance;
    // Adding a stop shrinks the map's box on phones, and the canvas does not notice by itself.
    const box = new ResizeObserver(() => instance.resize?.());
    box.observe(mapEl.current);
    return () => {
      box.disconnect();
      userMarker.current = null;
      overlays.current = [];
      instance.remove?.();
      map.current = null;
    };
  }, [containerId, isLoaded]);

  // Draw the route and its markers
  useEffect(() => {
    const instance = map.current;
    if (!instance || !route || !window.mappls) { return; }
    overlays.current.forEach((o) => o.remove?.());
    const next: Array<MapplsOverlay> = [];

    next.push(
      new window.mappls.Polyline({
        map: instance,
        path: route.path,
        strokeColor: '#1f7a4d',
        strokeWeight: 6,
        strokeOpacity: 0.95,
      }),
    );
    const first = route.path[0];
    const last = route.path.at(-1) ?? first;
    next.push(
      new window.mappls.Marker({ map: instance, position: first, icon_url: pin('#fafaf7') }),
      new window.mappls.Marker({ map: instance, position: last, icon_url: pin('#f4c20d') }),
    );
    for (const w of waypoints) {
      next.push(new window.mappls.Marker({ map: instance, position: { lat: w.lat, lng: w.lng }, icon_url: pin('#8a9181') }));
    }
    overlays.current = next;

    if (!positionRef.current) {
      instance.setCenter(first);
      instance.setZoom(11);
    }
  }, [route, waypoints, isLoaded]);

  // Own-position marker and following
  useEffect(() => {
    const instance = map.current;
    if (!instance || !position || !window.mappls) { return; }
    if (userMarker.current) { userMarker.current.setPosition(position); }
    else { userMarker.current = new window.mappls.Marker({ map: instance, position, icon_url: dot }); }
    if (followUser) {
      instance.setCenter(position);
      instance.setZoom(16);
    }
  }, [position, followUser, isLoaded]);

  const recenter = useCallback(() => {
    if (map.current && position) {
      map.current.setCenter(position);
      map.current.setZoom(16);
      setFollowUser(true);
    }
  }, [position]);

  return { mapEl, mapReady, loadError, followUser, recenter };
}
