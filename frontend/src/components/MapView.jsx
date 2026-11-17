import { MapContainer, TileLayer, GeoJSON, Marker, Popup, useMap } from 'react-leaflet';
import { useEffect } from 'react';
import L from 'leaflet';

const startIcon = L.divIcon({ className: 'custom-icon', html: `<div style="font-size: 24px;">🟢</div>`, iconSize: [24, 24], iconAnchor: [12, 12] });
const endIcon = L.divIcon({ className: 'custom-icon', html: `<div style="font-size: 26px;">🏁</div>`, iconSize: [26, 26], iconAnchor: [6, 26] });
const stationIcon = L.divIcon({ className: 'custom-icon', html: `<div style="background: white; border: 2px solid #3b82f6; border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2); font-size: 14px;">⚡</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });
const recommendedIcon = L.divIcon({ className: 'custom-icon', html: `<div style="font-size: 34px; filter: drop-shadow(0px 4px 4px rgba(0,0,0,0.6));">🎯</div>`, iconSize: [34, 34], iconAnchor: [17, 17] });

const MapUpdater = ({ geoJsonData }) => {
    const map = useMap();
    useEffect(() => {
        if (geoJsonData) {
            const layer = L.geoJSON(geoJsonData);
            const bounds = layer.getBounds();
            if (bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [geoJsonData, map]);
    return null;
};

const getStartEndCoordinates = (geoJson) => {
    if (!geoJson || !geoJson.coordinates || geoJson.coordinates.length === 0) return { start: null, end: null };
    let coords = geoJson.coordinates;
    if (geoJson.type === "MultiLineString") coords = coords[0];
    return { start: [coords[0][1], coords[0][0]], end: [coords[coords.length - 1][1], coords[coords.length - 1][0]] };
};

const MapView = ({ routeData }) => {
    const routeGeom = routeData ? routeData.geometrieTrajet : null;
    const { start: startCoord, end: endCoord } = getStartEndCoordinates(routeGeom);

    const etapesRecharge = routeData?.etapesRecharge || [];
    const bornesClassiques = routeData?.bornesAProximite || [];

    // 🎯 L'ASTUCE EST ICI : On crée une clé unique basée sur la distance du trajet !
    const geoJsonKey = routeData
        ? `${routeData.distanceTotaleKm}-${routeData.detourApplique ? "detour" : "direct"}`
        : "empty";

    return (
        <div className="w-full h-[600px] rounded-xl overflow-hidden shadow-lg border border-slate-200 z-0 relative">
            <MapContainer center={[31.7917, -7.0926]} zoom={6} className="w-full h-full">
                <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                {routeGeom && <MapUpdater geoJsonData={routeGeom} />}

                {/* On utilise la nouvelle clé 100% unique ici 👇 */}
                {routeGeom && (
                    <GeoJSON
                        key={geoJsonKey}
                        data={routeGeom}
                        style={{ color: '#2563eb', weight: 6, opacity: 0.8 }}
                    />
                )}

                {startCoord && <Marker position={startCoord} icon={startIcon}><Popup>Départ</Popup></Marker>}
                {endCoord && <Marker position={endCoord} icon={endIcon}><Popup>Arrivée</Popup></Marker>}

                {bornesClassiques.map((borne, index) => {
                    if (etapesRecharge.some(etape => etape.borne.id === borne.id)) return null;
                    return (
                        <Marker key={`borne-${index}`} position={[borne.latitude, borne.longitude]} icon={stationIcon}>
                            <Popup>
                                <div className="text-sm">
                                    <strong className="block text-slate-800">{borne.nom || "Borne"}</strong>
                                    <span className="text-xs text-blue-700 font-bold">{borne.puissanceKw || "??"} kW</span>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}

                {etapesRecharge.map((etape, index) => (
                    <Marker key={`etape-${index}`} position={[etape.borne.latitude, etape.borne.longitude]} icon={recommendedIcon} zIndexOffset={1000}>
                        <Popup>
                            <div className="text-center">
                                <strong className="block text-red-600 text-base mb-1">⚠️ Arrêt #{index + 1}</strong>
                                <strong className="block text-slate-800">{etape.borne.nom}</strong>
                                <div className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 mt-2 rounded">
                                    ⏱️ {etape.tempsRechargeMinutes} min de charge
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
};

export default MapView;