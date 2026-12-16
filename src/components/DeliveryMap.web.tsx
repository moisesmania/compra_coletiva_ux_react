import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import type { Entrega } from '../features/entregas/types';
import { waypoints } from '../data/waypoints';

// Corrige os caminhos dos ícones padrão do Leaflet no bundle web.
const markerIcon = (color: string) => L.divIcon({
  className: 'jacynal-map-marker',
  html: `<span style="display:block;width:18px;height:18px;border:3px solid white;border-radius:50%;background:${color};box-shadow:0 1px 6px #555"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});
function FitRoute({ entrega }: { entrega: Entrega }) {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds(waypoints.map(p => [p.latitude, p.longitude] as [number,number]));
    map.fitBounds(bounds, { padding: [24, 24] });
    map.invalidateSize();
  }, [map, entrega.id]);
  return null;
}
export function DeliveryMap({ entrega }: { entrega: Entrega }) {
  const route = waypoints.map(({ latitude, longitude }) => [latitude, longitude] as [number,number]);
  return (
    <div style={{ height: 300, width: '100%', overflow: 'hidden', borderRadius: 16, border: '1px solid #dce6df' }}>
      <MapContainer center={[entrega.posicaoAtual.latitude, entrega.posicaoAtual.longitude]} zoom={14} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Polyline positions={route} pathOptions={{ color: '#176B46', weight: 5 }} />
        <Marker position={[entrega.origem.latitude, entrega.origem.longitude]} icon={markerIcon('#275D9B')} />
        <Marker position={[entrega.destino.latitude, entrega.destino.longitude]} icon={markerIcon('#146C3E')} />
        <Marker position={[entrega.posicaoAtual.latitude, entrega.posicaoAtual.longitude]} icon={markerIcon('#D47A00')} />
        <FitRoute entrega={entrega} />
      </MapContainer>
    </div>
  );
}
