import { useState } from 'react';

const BoutonUrgence = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState(null);
    const [status, setStatus] = useState('idle'); // 'idle', 'loading', 'success', 'error'

    const handleUrgenceClick = () => {
        setIsOpen(true);
        setStatus('loading');

        // Récupération de la position GPS en temps réel via le navigateur
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setPosition({
                        lat: pos.coords.latitude.toFixed(5),
                        lon: pos.coords.longitude.toFixed(5)
                    });
                    setStatus('success');
                },
                (err) => {
                    console.error("Erreur GPS:", err);
                    setStatus('error');
                },
                { enableHighAccuracy: true, timeout: 10000 }
            );
        } else {
            setStatus('error');
        }
    };

    const fermerModal = () => {
        setIsOpen(false);
        setPosition(null);
        setStatus('idle');
    };

    return (
        <>
            {/* 🔴 BOUTON FLOTTANT SOS */}
            <button
                onClick={handleUrgenceClick}
                className="fixed bottom-6 left-6 z-50 bg-red-600 hover:bg-red-700 text-white font-black w-16 h-16 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.5)] border-4 border-white flex items-center justify-center text-xl transition-transform hover:scale-110 animate-bounce"
                title="Urgence / Panne"
            >
                SOS
            </button>

            {/* 🚨 FENÊTRE MODALE D'URGENCE */}
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fade-in">
                    {/* Ajout de max-h-[90vh] et overflow-y-auto pour que tout rentre et défile proprement */}
                    <div className="bg-white w-full max-w-md max-h-[90vh] rounded-3xl shadow-2xl overflow-y-auto border border-red-100 flex flex-col">

                        {/* En-tête de la modale */}
                        <div className="bg-red-600 p-5 text-center relative sticky top-0 z-10 shadow-md">
                            <h2 className="text-xl font-black text-white uppercase tracking-wider">Assistance Urgence</h2>
                            <p className="text-red-100 font-medium text-xs mt-0.5">Immobilisation du véhicule</p>

                            {/* Bouton croix bien visible en haut à droite */}
                            <button
                                onClick={fermerModal}
                                className="absolute top-4 right-4 bg-red-800 hover:bg-red-900 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold shadow"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Corps de la modale */}
                        <div className="p-5 flex flex-col gap-4">

                            {/* Bloc Coordonnées GPS */}
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                                <p className="text-slate-500 font-bold text-xs uppercase mb-1">Vos coordonnées GPS exactes</p>

                                {status === 'loading' && (
                                    <div className="text-slate-700 font-bold animate-pulse py-2 text-sm">
                                        🛰️ Localisation en cours...
                                    </div>
                                )}

                                {status === 'error' && (
                                    <div className="text-red-500 font-bold py-2 text-xs">
                                        Impossible d'obtenir votre position GPS.
                                    </div>
                                )}

                                {status === 'success' && position && (
                                    <div className="flex flex-col gap-0.5">
                                        <div className="font-mono text-xl font-black text-slate-800 tracking-tight">
                                            {position.lat}
                                        </div>
                                        <div className="font-mono text-xl font-black text-slate-800 tracking-tight">
                                            {position.lon}
                                        </div>
                                        <p className="text-[10px] text-slate-400 mt-1 italic">Dictez ces chiffres à l'opérateur.</p>
                                    </div>
                                )}
                            </div>

                            {/* Consignes de sécurité */}
                            <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                                <ul className="text-xs font-semibold text-orange-800 flex flex-col gap-1">
                                    <li>1. Allumez vos feux de détresse.</li>
                                    <li>2. Mettez votre gilet jaune.</li>
                                    <li>3. Placez-vous derrière la glissière de sécurité.</li>
                                </ul>
                            </div>

                            {/* Numéros d'urgence */}
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                <p className="text-slate-500 font-bold text-xs uppercase mb-2 text-center border-b border-slate-200 pb-1.5">Numéros d'urgence (Maroc)</p>
                                <ul className="flex flex-col gap-2">
                                    <li className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">🚑</span>
                                            <span className="text-slate-700 font-bold text-xs">Protection Civile</span>
                                        </div>
                                        <span className="text-red-600 font-black text-base">15</span>
                                    </li>
                                    <li className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">🚓</span>
                                            <span className="text-slate-700 font-bold text-xs">Police Secours</span>
                                        </div>
                                        <span className="text-blue-600 font-black text-base">19</span>
                                    </li>
                                    <li className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">👮</span>
                                            <span className="text-slate-700 font-bold text-xs">Gendarmerie Royale</span>
                                        </div>
                                        <span className="text-slate-800 font-black text-base">177</span>
                                    </li>
                                </ul>
                            </div>

                            {/* Gros bouton de fermeture en bas */}
                            <button
                                onClick={fermerModal}
                                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 rounded-xl transition-colors shadow"
                            >
                                Fermer et retourner à la carte
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default BoutonUrgence;