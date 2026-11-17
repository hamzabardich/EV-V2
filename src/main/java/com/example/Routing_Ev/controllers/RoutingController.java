package com.example.Routing_Ev.controllers;

import com.example.Routing_Ev.dto.EtapeRecharge;
import com.example.Routing_Ev.dto.ItinerairePlanifie;
import com.example.Routing_Ev.entities.BorneRecharge;
import com.example.Routing_Ev.entities.Trajet;
import com.example.Routing_Ev.entities.Vehicule;
import com.example.Routing_Ev.repositories.BorneRechargeRepository;
import com.example.Routing_Ev.repositories.TrajetRepository;
import com.example.Routing_Ev.repositories.UtilisateurRepository;
import com.example.Routing_Ev.repositories.VehiculeRepository;
import com.example.Routing_Ev.services.OsrmService;
import com.example.Routing_Ev.services.SmartRoutingService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.*;

@RestController
@RequestMapping("/api/routing")
@CrossOrigin(origins = "*")
public class RoutingController {

    private final OsrmService osrmService;
    private final BorneRechargeRepository borneRepository;
    private final TrajetRepository trajetRepository;
    private final VehiculeRepository vehiculeRepository;
    private final SmartRoutingService smartRoutingService;
    private final UtilisateurRepository utilisateurRepository;
    private final ObjectMapper objectMapper;

    public RoutingController(
            OsrmService osrmService, BorneRechargeRepository borneRepository,
            TrajetRepository trajetRepository, VehiculeRepository vehiculeRepository,
            SmartRoutingService smartRoutingService, UtilisateurRepository utilisateurRepository) {
        this.osrmService = osrmService;
        this.borneRepository = borneRepository;
        this.trajetRepository = trajetRepository;
        this.vehiculeRepository = vehiculeRepository;
        this.smartRoutingService = smartRoutingService;
        this.utilisateurRepository = utilisateurRepository;
        this.objectMapper = new ObjectMapper();
    }

    @GetMapping("/trajet")
    public ResponseEntity<?> getTrajetMultiBornes(
            @RequestParam double startLon, @RequestParam double startLat,
            @RequestParam double endLon, @RequestParam double endLat,
            @RequestParam(defaultValue = "5000") double rayonMetres,
            @RequestParam(required = true) Long vehiculeId,
            @RequestParam(defaultValue = "false") boolean isClimActive,
            @RequestParam(defaultValue = "0") double chargeUtileKg,
            @RequestParam(defaultValue = "false") boolean avecBornes,
            @RequestParam(defaultValue = "100") double batterieDepart,
            @RequestParam(defaultValue = "NORMAL") String modeConduite,
            Principal principal
    ) throws JsonProcessingException {

        Vehicule vehicule = vehiculeRepository.findById(vehiculeId).orElseThrow();
        OsrmService.OsrmResult trajetDirect = osrmService.getRoute(startLon, startLat, endLon, endLat);
        if (trajetDirect == null) return ResponseEntity.badRequest().body("Erreur réseau OSRM");

        List<BorneRecharge> toutesBornesProches = borneRepository.findBornesAutourDuTrajet(trajetDirect.geometry(), rayonMetres);

        double autonomieMax = smartRoutingService.calculerAutonomieReelle(vehicule, isClimActive, chargeUtileKg, modeConduite);
        double capaciteBatterie = vehicule.getCapaciteBatterie() > 0 ? vehicule.getCapaciteBatterie() : 60.0;

        double batterieActuelle = batterieDepart / 100.0;
        double currentLon = startLon;
        double currentLat = startLat;

        List<EtapeRecharge> etapesRecharge = new ArrayList<>();
        List<BorneRecharge> bornesSuggerees = new ArrayList<>();
        Set<Long> bornesVisitees = new HashSet<>();

        List<String> notificationsXai = new ArrayList<>();

        if ("SPORT".equalsIgnoreCase(modeConduite)) {
            notificationsXai.add(String.format("🚀 Mode Sport : Rouler vite consomme plus. Votre autonomie baisse un peu (de %.0f km à %.0f km).", vehicule.getAutonomie(), autonomieMax));
        } else if ("ECO".equalsIgnoreCase(modeConduite)) {
            notificationsXai.add(String.format("🍃 Mode Éco : Excellente idée ! Vous gagnez de la batterie pour aller plus loin (de %.0f km à %.0f km).", vehicule.getAutonomie(), autonomieMax));
        }
        if (isClimActive) {
            notificationsXai.add("❄️ Climatisation : Allumer la clim va réduire votre batterie d'environ 15%.");
        }

        boolean trajetFini = false;
        int maxIterations = 12;
        int iterations = 0;
        boolean estImpossible = false;
        String messageErreur = null;

        while (!trajetFini && iterations < maxIterations) {
            iterations++;
            OsrmService.OsrmResult segmentResult = osrmService.getRoute(currentLon, currentLat, endLon, endLat);
            if (segmentResult == null) break;

            double distanceRestanteKm = segmentResult.distanceMetres() / 1000.0;
            double autonomieRestanteKm = autonomieMax * (batterieActuelle - 0.20);

            if (distanceRestanteKm <= autonomieRestanteKm) {
                trajetFini = true;
                break;
            }

            List<BorneRecharge> bornesAccessibles = borneRepository.findBornesAutourDuTrajet(segmentResult.geometry(), rayonMetres);
            bornesAccessibles.removeIf(b -> bornesVisitees.contains(b.getId()));

            List<BorneRecharge> atteignablesStandard = new ArrayList<>();
            for (BorneRecharge b : bornesAccessibles) {
                double dist = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, b.getLatitude(), b.getLongitude());
                if (dist <= autonomieRestanteKm && dist >= 5.0) atteignablesStandard.add(b);
            }

            BorneRecharge meilleureBorne = null;
            double plafondChargeCible = 0.80;

            if (!atteignablesStandard.isEmpty()) {
                // 📍 TRI STANDARD : Uniquement par distance (Finis les détours stupides !)
                atteignablesStandard.sort((b1, b2) -> Double.compare(
                        smartRoutingService.calculerDistanceHaversine(b1.getLatitude(), b1.getLongitude(), endLat, endLon),
                        smartRoutingService.calculerDistanceHaversine(b2.getLatitude(), b2.getLongitude(), endLat, endLon)
                ));
                meilleureBorne = atteignablesStandard.get(0);
            }
            else if (!etapesRecharge.isEmpty()) {
                double autonomieEtendue = autonomieMax * (0.95 - 0.20);
                List<BorneRecharge> atteignablesEtendues = new ArrayList<>();
                for (BorneRecharge b : bornesAccessibles) {
                    double dist = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, b.getLatitude(), b.getLongitude());
                    if (dist <= autonomieEtendue && dist >= 5.0) atteignablesEtendues.add(b);
                }

                if (!atteignablesEtendues.isEmpty()) {
                    atteignablesEtendues.sort((b1, b2) -> Double.compare(
                            smartRoutingService.calculerDistanceHaversine(b1.getLatitude(), b1.getLongitude(), endLat, endLon),
                            smartRoutingService.calculerDistanceHaversine(b2.getLatitude(), b2.getLongitude(), endLat, endLon)
                    ));
                    meilleureBorne = atteignablesEtendues.get(0);
                    plafondChargeCible = 0.80;

                    EtapeRecharge lastEtape = etapesRecharge.get(etapesRecharge.size() - 1);
                    notificationsXai.add(String.format("🔋 Charge maximale : La route à venir est très longue. J'ai prévu de vous recharger jusqu'à 95%% à la station '%s' pour que vous ne tombiez pas en panne.", lastEtape.getBorne().getNom()));

                    double distFinalePrev = smartRoutingService.calculerDistanceHaversine(lastEtape.getBorne().getLatitude(), lastEtape.getBorne().getLongitude(), endLat, endLon);
                    double puissancePrev = lastEtape.getBorne().getPuissanceKw() > 0 ? lastEtape.getBorne().getPuissanceKw() : 50.0;

                    double[] recalc = smartRoutingService.calculerRechargeExacte(distFinalePrev, autonomieMax, capaciteBatterie, puissancePrev, lastEtape.getBatterieAArrivee(), 0.95);
                    lastEtape.setEnergieKwh(recalc[0]);
                    lastEtape.setTempsRechargeMinutes(recalc[1]);
                    lastEtape.setPlafondRecharge(recalc[2]);

                    batterieActuelle = recalc[2];
                }
            }

            if (meilleureBorne == null) {
                List<BorneRecharge> atteignablesRepli = new ArrayList<>();
                double autonomieActuelleKms = autonomieMax * (batterieActuelle - 0.20);
                for (BorneRecharge b : bornesAccessibles) {
                    double dist = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, b.getLatitude(), b.getLongitude());
                    if (dist <= autonomieActuelleKms) atteignablesRepli.add(b);
                }

                if (!atteignablesRepli.isEmpty()) {
                    atteignablesRepli.sort((b1, b2) -> Double.compare(
                            smartRoutingService.calculerDistanceHaversine(b1.getLatitude(), b1.getLongitude(), endLat, endLon),
                            smartRoutingService.calculerDistanceHaversine(b2.getLatitude(), b2.getLongitude(), endLat, endLon)
                    ));
                    meilleureBorne = atteignablesRepli.get(0);
                    plafondChargeCible = 0.80;
                    double distRecul = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, meilleureBorne.getLatitude(), meilleureBorne.getLongitude());
                    notificationsXai.add(String.format("🔄 Petit détour : Il n'y a pas de bornes droit devant. On fait un petit crochet de %.1f km vers '%s' pour aller se brancher.", distRecul, meilleureBorne.getNom()));
                }
            }

            if (meilleureBorne == null) {
                estImpossible = true;
                messageErreur = "Désolé, il manque des bornes sur cette route pour votre voiture. Le trajet est impossible en toute sécurité.";
                break;
            }

            double distJusquaBorne = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, meilleureBorne.getLatitude(), meilleureBorne.getLongitude());
            double batterieAArrivee = Math.max(0.05, batterieActuelle - (distJusquaBorne / autonomieMax));
            double distanceRestanteFinale = smartRoutingService.calculerDistanceHaversine(meilleureBorne.getLatitude(), meilleureBorne.getLongitude(), endLat, endLon);
            double puissanceBorne = meilleureBorne.getPuissanceKw() > 0 ? meilleureBorne.getPuissanceKw() : 50.0;

            double[] resultatRecharge = smartRoutingService.calculerRechargeExacte(distanceRestanteFinale, autonomieMax, capaciteBatterie, puissanceBorne, batterieAArrivee, plafondChargeCible);

            // ⚠️ On remet bien 6 paramètres ici
            etapesRecharge.add(new EtapeRecharge(meilleureBorne, resultatRecharge[1], distJusquaBorne, resultatRecharge[0], batterieAArrivee, resultatRecharge[2]));
            bornesSuggerees.add(meilleureBorne);
            bornesVisitees.add(meilleureBorne.getId());

            currentLon = meilleureBorne.getLongitude();
            currentLat = meilleureBorne.getLatitude();
            batterieActuelle = resultatRecharge[2];
        }

        if (!estImpossible && !etapesRecharge.isEmpty()) {
            double distRestanteVersFin = smartRoutingService.calculerDistanceHaversine(currentLat, currentLon, endLat, endLon);
            double batArriveePourcentage = Math.max(0, batterieActuelle - (distRestanteVersFin / autonomieMax)) * 100;
            notificationsXai.add(String.format("🏁 Arrivée garantie : La dernière ligne droite fait %.1f km. Vous arriverez à destination avec environ %.0f%% de batterie. Zéro stress !", distRestanteVersFin, batArriveePourcentage));
        }

        OsrmService.OsrmResult trajetFinal;
        if (estImpossible || !avecBornes || bornesSuggerees.isEmpty()) {
            trajetFinal = trajetDirect;
        } else {
            trajetFinal = osrmService.getRouteMultiEtapes(startLon, startLat, bornesSuggerees, endLon, endLat);
        }

        double distanceTotaleKm = Math.round((trajetFinal.distanceMetres() / 1000) * 100.0) / 100.0;
        long dureeTrajetMinutes = Math.round(trajetFinal.dureeSecondes() / 60.0);

        long dureeRechargeTotale = (long) etapesRecharge.stream().mapToDouble(EtapeRecharge::getTempsRechargeMinutes).sum();

        if (!estImpossible && (avecBornes || bornesSuggerees.isEmpty())) {
            Trajet trajet = new Trajet();
            trajet.setStartLatitude(startLat);
            trajet.setStartLongitude(startLon);
            trajet.setEndLatitude(endLat);
            trajet.setEndLongitude(endLon);
            trajet.setDistanceKm(distanceTotaleKm);
            trajet.setDureeMinutes(dureeTrajetMinutes + dureeRechargeTotale);
            trajet.setBornesSuggerees(new ArrayList<>(bornesSuggerees));
            trajet.setVehicule(vehicule);
            trajet.setBatterieDepart(batterieDepart);
            if (principal != null) utilisateurRepository.findByEmail(principal.getName()).ifPresent(trajet::setUtilisateur);
            trajetRepository.save(trajet);
        }

        ItinerairePlanifie plan = new ItinerairePlanifie(
                objectMapper.readValue(trajetFinal.geometry(), Map.class),
                distanceTotaleKm, dureeTrajetMinutes, dureeRechargeTotale,
                dureeTrajetMinutes + dureeRechargeTotale,
                etapesRecharge, avecBornes, toutesBornesProches, estImpossible, messageErreur, notificationsXai
        );

        return ResponseEntity.ok(plan);
    }
}