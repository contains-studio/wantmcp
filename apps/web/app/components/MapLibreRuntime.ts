import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { setWorkerUrl } from "maplibre-gl";

// MapLibre v6 looks for maplibre-gl-worker.mjs next to its bundle URL at runtime; point it directly at the Vite asset.
setWorkerUrl(workerUrl);

export { LngLatBounds, Map, Marker } from "maplibre-gl";
