export interface MapplsLatLng {
  lat: number;
  lng: number;
}

export interface MapplsOverlay {
  remove?: () => void;
}

export interface MapplsMarker extends MapplsOverlay {
  setPosition(position: MapplsLatLng): void;
}

export interface MapplsMap {
  addListener?: (event: string, handler: () => void) => void;
  on?: (event: string, handler: () => void) => void;
  setCenter(center: MapplsLatLng): void;
  setZoom(zoom: number): void;
  resize?: () => void;
  remove?: () => void;
}

export interface MapplsSDK {
  Map: new (
    containerId: string,
    options: { center: MapplsLatLng; zoom: number; zoomControl?: boolean },
  ) => MapplsMap;
  Marker: new (options: { map: MapplsMap; position: MapplsLatLng; icon_url: string }) => MapplsMarker;
  Polyline: new (options: {
    map: MapplsMap;
    path: Array<MapplsLatLng>;
    strokeColor: string;
    strokeWeight: number;
    strokeOpacity: number;
  }) => MapplsOverlay;
}

export interface SpeechRecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  start(): void;
  stop(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;
