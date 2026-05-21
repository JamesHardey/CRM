import { useViewerLocation } from "../hooks/useViewerLocation";

export function LocationInitializer() {
  useViewerLocation();
  return null;
}
