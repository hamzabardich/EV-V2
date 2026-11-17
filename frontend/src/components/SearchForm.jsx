import { useState, useEffect } from 'react';
import AutocompleteInput from './AutocompleteInput';

const SearchForm = ({ onRouteCalculated }) => {
    const [vehicules, setVehicules] = useState([]);
    const [selectedVehicule, setSelectedVehicule] = useState("");
    const [startPoint, setStartPoint] = useState(null);
    const [endPoint, setEndPoint] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const [isClimActive, setIsClimActive] = useState(false);
    const [chargeUtileKg, setChargeUtileKg] = useState(0);
    const [batterieDepart, setBatterieDepart] = useState(100);

    // 🏎️ NOUVEAU : Le state pour le mode de conduite
    const [modeConduite, setModeConduite] = useState('NORMAL');

    useEffect(() => {
        const fetchAllVehicules = async () => {
            try {
                const resGlobal = await fetch('http://localhost:8080/api/vehicules');
                const globalData = await resGlobal.ok ? await resGlobal.json() : [];

                const token = localStorage.getItem('token');
                let personalData = [];

                if (token) {
                    const resPersonal = await fetch('http://localhost:8080/api/mes-vehicules', {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (resPersonal.ok) {
                        personalData = await resPersonal.json();
                    }
                }

                setVehicules([...globalData, ...personalData]);
            } catch (error) {
                console.error("Erreur de chargement des véhicules:", error);
            }
        };

        fetchAllVehicules();
    }, []);

    const handleSwap = () => {
        if (!startPoint && !endPoint) return;
        const temp = startPoint;
        setStartPoint(endPoint);
        setEndPoint(temp);
    };

    const handleCalculer = async () => {
        if (!selectedVehicule || !startPoint || !endPoint) {
            alert("Veuillez remplir tous les champs principaux !");
            return;
        }

        setIsLoading(true);

        try {
            // 🏎️ On ajoute &modeConduite à l'URL
            const url = `http://localhost:8080/api/routing/trajet?startLon=${startPoint.lon}&startLat=${startPoint.lat}&endLon=${endPoint.lon}&endLat=${endPoint.lat}&vehiculeId=${selectedVehicule}&isClimActive=${isClimActive}&chargeUtileKg=${chargeUtileKg}&batterieDepart=${batterieDepart}&modeConduite=${modeConduite}`;

            const token = localStorage.getItem('token');
            const headers = {};
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const response = await fetch(url, {
                method: 'GET',
                headers: headers
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.erreur || "Erreur lors du calcul de l'itinéraire");
            }

            onRouteCalculated(data, {
                startPoint,
                endPoint,
                selectedVehicule,
                isClimActive,
                chargeUtileKg,
                batterieDepart,
                modeConduite // 👈 Poussé au dashboard
            });

        } catch (error) {
            console.error("Erreur de routage:", error);
            alert(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200 flex flex-col gap-4">
            <h2 className="text-xl font-bold text-slate-800 border-b pb-2">Planificateur Intelligent (V3)</h2>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Véhicule électrique</label>
                <select
                    value={selectedVehicule}
                    onChange={(e) => setSelectedVehicule(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 text-sm"
                >
                    <option value="">Sélectionnez un modèle...</option>
                    {vehicules.map((vehicule) => (
                        <option key={vehicule.id} value={vehicule.id}>
                            {vehicule.marque} {vehicule.modele} {vehicule.utilisateur ? " (Mon Garage)" : ""}
                        </option>
                    ))}
                </select>
            </div>

            <div>
                <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-slate-700">Batterie au départ</label>
                    <span className="text-sm font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">{batterieDepart}%</span>
                </div>
                <input
                    type="range"
                    min="5"
                    max="100"
                    step="1"
                    value={batterieDepart}
                    onChange={(e) => setBatterieDepart(e.target.value)}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
            </div>

            <div className="relative flex flex-col gap-2 mt-1">
                <AutocompleteInput
                    label="Point de départ"
                    placeholder="Ex: Technopark, Casablanca..."
                    onLocationSelect={(coords) => setStartPoint(coords)}
                    showLocateButton={true}
                />

                <button
                    type="button"
                    onClick={handleSwap}
                    className="absolute right-4 top-[42%] bg-white border border-slate-300 rounded-full w-8 h-8 flex justify-center items-center shadow-sm hover:bg-slate-100 transition-colors z-10 text-slate-500 font-bold"
                    title="Inverser le départ et l'arrivée"
                >
                    ⇅
                </button>

                <AutocompleteInput
                    label="Point d'arrivée"
                    placeholder="Ex: Gare de Tanger..."
                    onLocationSelect={(coords) => setEndPoint(coords)}
                />
            </div>

            {/* 🏎️ NOUVEAU : BOUTONS MODE DE CONDUITE */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mt-1 flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Mode de conduite</span>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setModeConduite('ECO')}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${modeConduite === 'ECO' ? 'bg-emerald-100 border-emerald-500 text-emerald-700 shadow-inner' : 'bg-white border-slate-300 text-slate-500 hover:bg-slate-100'}`}
                    >
                        🍃 Éco
                    </button>
                    <button
                        type="button"
                        onClick={() => setModeConduite('NORMAL')}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${modeConduite === 'NORMAL' ? 'bg-blue-100 border-blue-500 text-blue-700 shadow-inner' : 'bg-white border-slate-300 text-slate-500 hover:bg-slate-100'}`}
                    >
                        🚗 Normal
                    </button>
                    <button
                        type="button"
                        onClick={() => setModeConduite('SPORT')}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${modeConduite === 'SPORT' ? 'bg-red-100 border-red-500 text-red-700 shadow-inner' : 'bg-white border-slate-300 text-slate-500 hover:bg-slate-100'}`}
                    >
                        🚀 Sport
                    </button>
                </div>

                <div className="h-px bg-slate-200 w-full my-1"></div>

                <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
                    <input
                        type="checkbox"
                        checked={isClimActive}
                        onChange={(e) => setIsClimActive(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    ❄️ Climatisation (-15% d'autonomie)
                </label>

                <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                        Poids additionnel (Passagers + Bagages en kg)
                    </label>
                    <input
                        type="number"
                        min="0"
                        step="10"
                        value={chargeUtileKg}
                        onChange={(e) => setChargeUtileKg(e.target.value)}
                        placeholder="Ex: 150"
                        className="w-full border border-slate-300 rounded-lg p-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    />
                </div>
            </div>

            <button
                onClick={handleCalculer}
                disabled={isLoading}
                className={`w-full font-semibold py-2.5 mt-2 rounded-lg transition duration-200 shadow-md flex justify-center items-center gap-2
                    ${isLoading
                    ? 'bg-blue-400 text-white cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'}`}
            >
                {isLoading ? (
                    <>
                        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                        Calcul en cours...
                    </>
                ) : (
                    "Calculer le trajet"
                )}
            </button>
        </div>
    );
};

export default SearchForm;