package com.example.Routing_Ev.services;

import com.example.Routing_Ev.entities.Vehicule;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SmartRoutingServiceTest {

    private SmartRoutingService service;
    private Vehicule vehicule;

    @BeforeEach
    void setUp() {
        service = new SmartRoutingService();
        vehicule = new Vehicule();
        vehicule.setAutonomie(400.0);
    }

    // TEST 1 : Mode NORMAL
    @Test
    void testAutonomieModeNormal() {
        double resultat = service.calculerAutonomieReelle(
                vehicule, false, 0, "NORMAL");

        assertEquals(400.0, resultat, 0.01);
    }

    // TEST 2 : Mode ECO
    @Test
    void testAutonomieModeEco() {
        double resultat = service.calculerAutonomieReelle(
                vehicule, false, 0, "ECO");

        assertEquals(440.0, resultat, 0.01);
    }

    // TEST 3 : Mode SPORT
    @Test
    void testAutonomieModeSport() {
        double resultat = service.calculerAutonomieReelle(
                vehicule, false, 0, "SPORT");

        assertEquals(300.0, resultat, 0.01);
    }

    // TEST 4 : Climatisation
    @Test
    void testAutonomieAvecClimatisation() {
        double resultat = service.calculerAutonomieReelle(
                vehicule, true, 0, "NORMAL");

        assertEquals(340.0, resultat, 0.01);
    }

    // TEST 5 : Charge supplémentaire
    @Test
    void testAutonomieAvecCharge() {
        double resultat = service.calculerAutonomieReelle(
                vehicule, false, 100, "NORMAL");

        assertEquals(392.0, resultat, 0.01);
    }

    // TEST 6 : Distance Haversine
    @Test
    void testDistanceHaversine() {
        double distance = service.calculerDistanceHaversine(
                0, 0, 0, 1);

        assertEquals(111.19, distance, 0.01);
    }

    // TEST 7 : Point de recharge optimal
    @Test
    void testPointRechargeOptimal() {
        List<List<Double>> coordinates = List.of(
                List.of(0.0, 0.0),
                List.of(1.0, 0.0),
                List.of(2.0, 0.0)
        );

        double[] resultat =
                service.trouverPointRechargeOptimal(
                        coordinates, 150.0);

        assertArrayEquals(
                new double[]{1.0, 0.0},
                resultat,
                0.01
        );
    }

    // TEST 8 : Calcul de recharge exacte
    @Test
    void testRechargeExacte() {
        double[] resultat = service.calculerRechargeExacte(
                100.0,
                400.0,
                60.0,
                50.0,
                0.20,
                0.80
        );

        assertArrayEquals(
                new double[]{19.5, 32.0, 0.525},
                resultat,
                0.001
        );
    }
}
