package com.example.Routing_Ev.dto;

import com.example.Routing_Ev.entities.BorneRecharge;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ItinerairePlanifie {
    private Map<String, Object> geometrieTrajet;
    private double distanceTotaleKm;
    private long dureeTrajetMinutes;
    private long dureeRechargeMinutes;
    private long dureeTotaleAvecArrets;
    private List<EtapeRecharge> etapesRecharge;
    private boolean detourApplique;
    private List<BorneRecharge> bornesAProximite;
    private boolean trajetImpossible;
    private String messageAvertissement;

    // 🔔 NOUVEAU : Le Journal de bord de l'IA (Notifications explicatives)
    private List<String> notificationsXai;
}