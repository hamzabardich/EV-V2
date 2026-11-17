import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const Historique = () => {
    const [trajets, setTrajets] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [erreur, setErreur] = useState('');
    const navigate = useNavigate();

    const COUT_THERMIQUE_PAR_KM = 0.98;

    // 💰 Fonction de calcul dynamique selon la puissance de la borne
    const calculerCoutEtape = (energieKwh, puissanceKw) => {
        if (!energieKwh) return 0;
        let tarifParKwh = 1.5;
        if (puissanceKw >= 50) tarifParKwh = 4.5;
        else if (puissanceKw >= 22) tarifParKwh = 3.5;
        else if (puissanceKw > 0) tarifParKwh = 2.0;
        return energieKwh * tarifParKwh;
    };

    useEffect(() => {
        const fetchHistorique = async () => {
            const token = localStorage.getItem('token');
            if (!token) return navigate('/login');
            try {
                const response = await fetch('http://localhost:8080/api/trajets/historique', {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!response.ok) throw new Error("Impossible de charger votre historique.");
                setTrajets(await response.json());
            } catch (err) {
                setErreur(err.message);
            } finally {
                setIsLoading(false);
            }
        };
        fetchHistorique();
    }, [navigate]);

    const handleRechargerTrajet = (trajet) => {
        navigate('/', { state: { rechargeTrajet: trajet } });
    };

    const formatTime = (totalMinutes) => {
        if (!totalMinutes) return "0 min";
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        return h > 0 ? `${h}h ${m}min` : `${m} min`;
    };

    const exporterEnCSV = () => {
        if (trajets.length === 0) return toast.warning("Aucun trajet à exporter.");
        let csvContent = "ID Trajet,Depart (Lat/Lon),Arrivee (Lat/Lon),Distance (km),Duree (min),Batterie Depart (%),Vehicule,Cout Essence (MAD),Cout Elec (MAD),Economie (MAD)\n";

        trajets.forEach(trajet => {
            const vehiculeNom = trajet.vehicule ? `${trajet.vehicule.marque} ${trajet.vehicule.modele}` : "Aucun";
            const batterie = trajet.batterieDepart ? `${trajet.batterieDepart}%` : "100%";

            const bornes = trajet.bornesSuggerees || [];
            let coutElecNum = 0;
            if (bornes.length === 0) {
                coutElecNum = trajet.distanceKm * 0.18 * 1.5;
            } else {
                const energieParBorne = (trajet.distanceKm * 0.18) / bornes.length;
                coutElecNum = bornes.reduce((sum, borne) => sum + calculerCoutEtape(energieParBorne, borne.puissanceKw), 0);
            }

            const coutEssenceNum = trajet.distanceKm * COUT_THERMIQUE_PAR_KM;
            const ecoNum = coutEssenceNum - coutElecNum;

            csvContent += `${trajet.id},"${trajet.startLatitude},${trajet.startLongitude}","${trajet.endLatitude},${trajet.endLongitude}",${trajet.distanceKm},${trajet.dureeMinutes},${batterie},${vehiculeNom},${coutEssenceNum.toFixed(2)},${coutElecNum.toFixed(2)},${ecoNum.toFixed(2)}\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "mon_historique_trajets.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("📥 Fichier CSV téléchargé !");
    };

    // 🌍 CALCULS GLOBAUX (Avec les Arbres !)
    const totalDistance = trajets.reduce((acc, trajet) => acc + (trajet.distanceKm || 0), 0);
    const co2Economise = (totalDistance * 0.12).toFixed(1);
    const arbresEquivalents = Math.floor(co2Economise / 21); // 🌳 Le retour du calcul des arbres
    const coutTotalThermique = (totalDistance * COUT_THERMIQUE_PAR_KM).toFixed(0);

    const coutTotalElectrique = trajets.reduce((acc, trajet) => {
        const bornes = trajet.bornesSuggerees || [];
        if (bornes.length === 0) return acc + (trajet.distanceKm * 0.18 * 1.5);
        const energieParBorne = (trajet.distanceKm * 0.18) / bornes.length;
        return acc + bornes.reduce((sum, borne) => sum + calculerCoutEtape(energieParBorne, borne.puissanceKw), 0);
    }, 0).toFixed(0);

    const argentEconomiseTotal = (coutTotalThermique - coutTotalElectrique).toFixed(0);

    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden pb-12">
            <div className="absolute top-[10%] left-[-10%] w-[500px] h-[500px] bg-emerald-400/20 rounded-full mix-blend-multiply filter blur-[120px] animate-pulse"></div>

            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-sm mb-10">
                <div className="max-w-7xl mx-auto px-4 md:px-8 h-20 flex justify-between items-center">
                    <Link to="/" className="flex items-center gap-3 group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        </div>
                        <span className="text-2xl font-black tracking-tighter text-slate-800 hidden sm:block">
                            FindYour<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-500">Way</span>
                        </span>
                    </Link>
                    <div className="flex gap-3">
                        <button onClick={exporterEnCSV} className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 font-bold py-2 px-5 rounded-xl transition-all shadow-sm border border-emerald-200 flex items-center gap-2">
                            📥 <span className="hidden sm:inline">CSV</span>
                        </button>
                        <Link to="/" className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-5 rounded-xl transition-all shadow-sm flex items-center gap-2">
                            <span>←</span> <span className="hidden sm:inline">Retour carte</span>
                        </Link>
                    </div>
                </div>
            </header>

            <div className="max-w-6xl mx-auto px-4 relative z-10">
                <div className="mb-8 text-center md:text-left">
                    <h1 className="text-4xl font-extrabold tracking-tight text-slate-800 mb-2">Mon Historique 📜</h1>
                    <p className="text-slate-500 font-medium text-lg">Retrouvez vos itinéraires, votre impact écologique et vos économies.</p>
                </div>

                {isLoading ? (
                    <div className="text-center p-12 text-slate-500 font-bold animate-pulse">Chargement de l'historique...</div>
                ) : erreur ? (
                    <div className="bg-red-50/80 backdrop-blur-md border border-red-200 text-red-600 p-6 rounded-2xl font-medium">{erreur}</div>
                ) : trajets.length === 0 ? (
                    <div className="bg-white/60 backdrop-blur-md p-12 rounded-[2rem] border border-dashed border-slate-300 text-center flex flex-col items-center justify-center min-h-[300px]">
                        <span className="text-6xl mb-4 opacity-50">🌍</span>
                        <h3 className="text-xl font-bold text-slate-700 mb-2">Aucun trajet pour le moment</h3>
                        <p className="text-slate-500 mb-6">Planifiez votre premier itinéraire électrique sur la carte.</p>
                        <Link to="/" className="bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-1">
                            Planifier un trajet
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* 🌟 BANDEAU GLOBAL : ÉCOLOGIE + ÉCONOMIE */}
                        <div className="mb-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[2rem] shadow-xl shadow-emerald-500/20 p-8 flex flex-col lg:flex-row items-center gap-8 text-white relative overflow-hidden">
                            <div className="absolute top-[-50%] right-[-10%] w-64 h-64 bg-white/20 rounded-full blur-3xl"></div>

                            {/* Section Écologie avec les arbres 🌳 */}
                            <div className="flex-1 text-center lg:text-left z-10 w-full">
                                <h2 className="text-3xl font-black mb-4 tracking-tight">Bilan de vos Trajets</h2>
                                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                                    <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 backdrop-blur-md flex items-center gap-3">
                                        <span className="text-3xl">🍃</span>
                                        <div className="text-left">
                                            <div className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">CO₂ Évité</div>
                                            <div className="font-black text-xl">{co2Economise} kg</div>
                                        </div>
                                    </div>
                                    {arbresEquivalents > 0 && (
                                        <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 backdrop-blur-md flex items-center gap-3">
                                            <span className="text-3xl">🌳</span>
                                            <div className="text-left">
                                                <div className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider">Équivalent</div>
                                                <div className="font-black text-xl">{arbresEquivalents} arbres</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Section Finance */}
                            <div className="flex flex-wrap justify-center gap-3 z-10">
                                <div className="bg-white/10 px-4 py-3 rounded-2xl text-center shadow-inner border border-white/20 backdrop-blur-md min-w-[120px]">
                                    <div className="text-2xl mb-1 filter opacity-80">⛽</div>
                                    <div className="font-bold text-emerald-100 text-[10px] uppercase tracking-wider mb-1">Si Thermique</div>
                                    <div className="font-black text-lg text-red-200 line-through opacity-80 decoration-red-400 decoration-2">{coutTotalThermique} <span className="text-xs">MAD</span></div>
                                </div>
                                <div className="bg-white/10 px-4 py-3 rounded-2xl text-center shadow-inner border border-white/20 backdrop-blur-md min-w-[120px]">
                                    <div className="text-2xl mb-1 filter">⚡</div>
                                    <div className="font-bold text-emerald-100 text-[10px] uppercase tracking-wider mb-1">Coût Réel</div>
                                    <div className="font-black text-lg text-blue-200">{coutTotalElectrique} <span className="text-xs">MAD</span></div>
                                </div>
                                <div className="bg-white/20 px-5 py-3 rounded-2xl text-center shadow-inner border border-white/40 backdrop-blur-md transform hover:scale-105 transition-transform min-w-[130px]">
                                    <div className="text-2xl mb-1 filter drop-shadow-md">💰</div>
                                    <div className="font-bold text-white text-[10px] uppercase tracking-wider mb-1">Gains Totaux</div>
                                    <div className="font-black text-xl text-yellow-300 drop-shadow-sm">+{argentEconomiseTotal} <span className="text-sm">MAD</span></div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {trajets.map((trajet) => {
                                const coutTherm = (trajet.distanceKm * COUT_THERMIQUE_PAR_KM).toFixed(2);
                                const bornes = trajet.bornesSuggerees || [];

                                let coutElecNum = 0;
                                const energieMoyenne = (trajet.distanceKm * 0.18) / (bornes.length || 1);

                                if (bornes.length === 0) {
                                    coutElecNum = trajet.distanceKm * 0.18 * 1.5;
                                } else {
                                    coutElecNum = bornes.reduce((sum, borne) => sum + calculerCoutEtape(energieMoyenne, borne.puissanceKw), 0);
                                }

                                const argentSauve = (coutTherm - coutElecNum).toFixed(2);

                                return (
                                    <div key={trajet.id} className="bg-white/80 backdrop-blur-xl p-6 rounded-[1.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex flex-col justify-between group hover:-translate-y-1 transition-all hover:shadow-xl hover:shadow-emerald-500/10">
                                        <div>
                                            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
                                                <h2 className="text-xl font-extrabold text-slate-800">Trajet #{trajet.id}</h2>
                                                <span className="bg-emerald-50 text-emerald-600 text-xs font-black px-3 py-1.5 rounded-full shadow-sm border border-emerald-100">
                                                    - {(trajet.distanceKm * 0.12).toFixed(1)} kg CO₂
                                                </span>
                                            </div>

                                            {/* 📍 COORDONNÉES */}
                                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4 flex flex-col gap-2 text-xs text-slate-600">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-emerald-600 font-bold">🟢 Début :</span>
                                                    <span className="font-mono text-slate-700">{trajet.startLatitude.toFixed(3)}, {trajet.startLongitude.toFixed(3)}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-red-500 font-bold">🏁 Fin :</span>
                                                    <span className="font-mono text-slate-700">{trajet.endLatitude.toFixed(3)}, {trajet.endLongitude.toFixed(3)}</span>
                                                </div>
                                            </div>

                                            {/* 📏 DISTANCE, DURÉE ET VÉHICULE */}
                                            <div className="flex flex-col gap-3 text-slate-600 mb-6">
                                                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                    <span className="font-semibold text-slate-500 text-sm">📏 Distance</span>
                                                    <span className="font-black text-slate-800">{trajet.distanceKm} km</span>
                                                </div>
                                                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                    <span className="font-semibold text-slate-500 text-sm">⏱️ Durée</span>
                                                    <span className="font-black text-slate-800">{formatTime(trajet.dureeMinutes)}</span>
                                                </div>
                                                {trajet.vehicule && (
                                                    <div className="flex justify-between items-center bg-blue-50/50 p-3 rounded-xl border border-blue-100/50">
                                                        <span className="font-semibold text-blue-600 text-sm">🚗 Véhicule</span>
                                                        <span className="font-bold text-blue-900 text-right text-sm">
                                                            {trajet.vehicule.marque} {trajet.vehicule.modele}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* 💰 COMPARATIF GLOBAL DIRECT */}
                                            <div className="mb-6">
                                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">Comparatif Financier</p>
                                                <div className="grid grid-cols-3 gap-2">
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-center">
                                                        <span className="text-lg mb-1 filter grayscale opacity-60">⛽</span>
                                                        <span className="block text-[10px] font-bold text-slate-400 uppercase">Essence</span>
                                                        <span className="font-bold text-slate-400 line-through text-xs">{coutTherm}</span>
                                                    </div>
                                                    <div className="bg-blue-50/50 p-2 rounded-xl border border-blue-100 text-center">
                                                        <span className="text-lg mb-1">⚡</span>
                                                        <span className="block text-[10px] font-bold text-blue-500 uppercase">Total Élec</span>
                                                        <span className="font-black text-blue-700 text-xs">{coutElecNum.toFixed(2)}</span>
                                                    </div>
                                                    <div className="bg-yellow-50 p-2 rounded-xl border border-yellow-200 text-center shadow-sm">
                                                        <span className="text-lg mb-1 drop-shadow-sm">💰</span>
                                                        <span className="block text-[10px] font-bold text-yellow-600 uppercase">Gain</span>
                                                        <span className="font-black text-yellow-600 text-xs">+{argentSauve}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <button onClick={() => handleRechargerTrajet(trajet)} className="w-full bg-slate-800 text-white hover:bg-slate-900 font-bold py-3.5 px-4 rounded-xl transition-colors mt-auto">
                                            🗺️ Recharger sur la carte
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Historique;