package com.example.Routing_Ev.dto;

import com.example.Routing_Ev.entities.BorneRecharge;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class EtapeRecharge {
    private BorneRecharge borne;
    private double tempsRechargeMinutes;
    private double distanceDepuisPrecedentKm;
    private double energieKwh;
    private double batterieAArrivee;
    private double plafondRecharge;
}