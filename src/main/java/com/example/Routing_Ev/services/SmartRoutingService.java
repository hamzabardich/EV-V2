package com.example.Routing_Ev.services;

import com.example.Routing_Ev.entities.Vehicule;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SmartRoutingService {

    private static final double SEUIL_SECURITE_BATTERIE = 0.30;
    private static final double PENALITE_CLIMATISATION = 0.15;
    private static final double PENALITE_POIDS_POUR_100KG = 0.02;

    public double calculerAutonomieReelle(Vehicule vehicule, boolean isClimActive, double chargeUtileKg, String modeConduite) {
        if (vehicule == null) return 0.0;
        double autonomieDeBase = vehicule.getAutonomie();

        double multiplicateurMode = 1.0;
        if ("ECO".equalsIgnoreCase(modeConduite)) {
            multiplicateurMode = 1.10;
        } else if ("SPORT".equalsIgnoreCase(modeConduite)) {
            multiplicateurMode = 0.75;
        }

        double autonomieAjustee = autonomieDeBase * multiplicateurMode;

        double coefficientReduction = 0.0;
        if (isClimActive) coefficientReduction += PENALITE_CLIMATISATION;
        if (chargeUtileKg > 0) {
            double tranchesDe100Kg = chargeUtileKg / 100.0;
            coefficientReduction += (tranchesDe100Kg * PENALITE_POIDS_POUR_100KG);
        }
        if (coefficientReduction > 0.80) coefficientReduction = 0.80;

        double autonomieReelle = autonomieAjustee * (1.0 - coefficientReduction);
        return Math.round(autonomieReelle * 100.0) / 100.0;
    }

    public double calculerDistanceHaversine(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    public double[] trouverPointRechargeOptimal(List<List<Double>> coordinates, double distanceMaxKm) {
        double distanceParcourue = 0.0;
        for (int i = 0; i < coordinates.size() - 1; i++) {
            List<Double> p1 = coordinates.get(i);
            List<Double> p2 = coordinates.get(i + 1);
            double segmentDist = calculerDistanceHaversine(p1.get(1), p1.get(0), p2.get(1), p2.get(0));
            if (distanceParcourue + segmentDist >= distanceMaxKm) return new double[]{p1.get(0), p1.get(1)};
            distanceParcourue += segmentDist;
        }
        List<Double> dernierPoint = coordinates.get(coordinates.size() - 1);
        return new double[]{dernierPoint.get(0), dernierPoint.get(1)};
    }

    // 🧠 L'IA peut maintenant forcer la charge au-delà de 80% (jusqu'au plafond demandé)
    public double[] calculerRechargeExacte(double distanceCibleKm, double autonomieReelleKm, double capaciteBatteriekWh, double puissanceBornekW, double batterieActuellePourcentage, double plafondCharge) {
        if (puissanceBornekW <= 0) puissanceBornekW = 50.0;
        if (capaciteBatteriekWh <= 0) capaciteBatteriekWh = 60.0;

        double distanceRouteEstimee = distanceCibleKm * 1.3;
        double pourcentageNecessaire = distanceRouteEstimee / autonomieReelleKm;
        double pourcentageCibleSouhaite = pourcentageNecessaire + 0.20;

        // Le plafond dynamique (80% en normal, 95% en mode survie)
        double pourcentageCibleReel = Math.max(0.50, Math.min(pourcentageCibleSouhaite, plafondCharge));

        double pourcentageARecharger = pourcentageCibleReel - batterieActuellePourcentage;

        if (pourcentageARecharger <= 0) {
            return new double[]{0.0, 0.0, batterieActuellePourcentage};
        }

        double kwhAInjecter = pourcentageARecharger * capaciteBatteriekWh;
        kwhAInjecter = Math.round(kwhAInjecter * 100.0) / 100.0;

        double tempsTheoriqueHeures = kwhAInjecter / puissanceBornekW;
        double tempsMinutes = (tempsTheoriqueHeures * 60.0 * 1.15) + 5.0;

        return new double[]{kwhAInjecter, Math.round(tempsMinutes), pourcentageCibleReel};
    }
}