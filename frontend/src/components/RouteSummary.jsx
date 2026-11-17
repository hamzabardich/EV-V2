const RouteSummary = ({ data, onApplyDetour }) => {
    if (!data) return null;

    const formatTime = (totalMinutes) => {
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        return h > 0 ? `${h}h ${m}min` : `${m} min`;
    };

    const etapes = data.etapesRecharge || [];
    const isDetourApplique = data.detourApplique;
    const notifications = data.notificationsXai || [];

    if (data.trajetImpossible) {
        return (
            <div className="bg-red-50 p-6 rounded-xl shadow-lg border border-red-300 mt-6 flex flex-col gap-4 animate-fade-in-up">
                <div className="flex items-center gap-3 border-b border-red-200 pb-3">
                    <span className="text-3xl filter drop-shadow-sm">🏜️</span>
                    <h3 className="font-black text-red-800 text-lg">Trajet Impossible</h3>
                </div>
                <p className="text-red-700 font-medium text-sm">{data.messageAvertissement}</p>
            </div>
        );
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200 mt-6 flex flex-col gap-4">

            {notifications.length > 0 && isDetourApplique && (
                <div className="bg-slate-800 p-4 rounded-xl shadow-md border border-slate-700 text-white mb-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 border-b border-slate-600 pb-2 mb-3">
                        🧠 Journal de l'IA
                    </h4>
                    <ul className="flex flex-col gap-3">
                        {notifications.map((notif, idx) => (
                            <li key={idx} className="text-sm font-medium flex items-start gap-2">
                                <span className="mt-0.5 opacity-80">{notif.charAt(0)}</span>
                                <span className="leading-snug">{notif.substring(1)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <h3 className="font-bold text-slate-800 border-b pb-2 text-lg">Résumé du trajet</h3>

            <div className="grid grid-cols-2 gap-3 mb-2">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col justify-center items-center">
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Distance</span>
                    <span className="font-black text-blue-600 text-lg">{data.distanceTotaleKm} km</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col justify-center items-center">
                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Temps Total</span>
                    <span className="font-black text-emerald-600 text-lg">{formatTime(data.dureeTotaleAvecArrets)}</span>
                </div>
            </div>

            {etapes.length > 0 && !isDetourApplique && (
                <div className="mt-2 border-2 border-amber-300 bg-amber-50 p-4 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2 text-amber-800 font-bold mb-2">
                        <span>⚠️ RECHARGE OBLIGATOIRE ({etapes.length} arrêts)</span>
                    </div>
                    <button onClick={onApplyDetour} className="w-full bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold py-2.5 rounded-lg shadow-md transition-transform hover:scale-[1.02]">
                        📍 Tracer le trajet sécurisé
                    </button>
                </div>
            )}

            <div className="mt-4 px-2">
                <h4 className="text-slate-800 font-bold mb-4">Itinéraire détaillé</h4>
                <div className="relative border-l-2 border-slate-200 ml-3 flex flex-col gap-6">
                    <div className="relative pl-6">
                        <div className="absolute w-4 h-4 bg-white border-4 border-slate-800 rounded-full -left-[9px] top-1 shadow-sm"></div>
                        <h5 className="font-bold text-slate-800 text-sm">Départ</h5>
                    </div>

                    {etapes.map((etape, index) => {
                        const isChargeEtendue = etape.plafondRecharge > 0.85;

                        return (
                            <div key={index} className="relative pl-6">
                                <div className={`absolute w-5 h-5 rounded-full flex items-center justify-center -left-[11px] top-1 shadow-sm border-2 ${isChargeEtendue ? 'bg-amber-100 border-amber-500' : 'bg-blue-100 border-blue-600'}`}>
                                    <span className="text-[10px]">⚡</span>
                                </div>
                                <div className={`border rounded-lg p-3 transition-colors ${isChargeEtendue ? 'bg-amber-50/50 border-amber-200 hover:bg-amber-50' : 'bg-blue-50/50 border-blue-100 hover:bg-blue-50'}`}>

                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`font-black text-sm ${isChargeEtendue ? 'text-amber-900' : 'text-blue-900'}`}>Arrêt #{index + 1}</span>
                                        <span className={`bg-white border text-xs font-bold px-2 py-1 rounded shadow-sm ${isChargeEtendue ? 'text-amber-700 border-amber-200' : 'text-blue-700 border-blue-200'}`}>
                                            {formatTime(etape.tempsRechargeMinutes)} de charge
                                        </span>
                                    </div>

                                    <p className="text-slate-800 font-bold text-sm mb-1">{etape.borne.nom}</p>

                                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-200/60">
                                        {etape.energieKwh > 0 && (
                                            <p className="text-emerald-600 font-black text-xs">🔋 {etape.energieKwh} kWh injectés</p>
                                        )}
                                        {isChargeEtendue && (
                                            <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-100 px-2 py-0.5 rounded shadow-sm border border-amber-200">Cible: 95%</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}

                    <div className="relative pl-6">
                        <div className="absolute w-5 h-5 bg-white border-2 border-slate-300 rounded-full flex items-center justify-center -left-[11px] top-1 shadow-sm">
                            <span className="text-[12px]">🏁</span>
                        </div>
                        <h5 className="font-bold text-slate-800 text-sm">Arrivée</h5>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RouteSummary;