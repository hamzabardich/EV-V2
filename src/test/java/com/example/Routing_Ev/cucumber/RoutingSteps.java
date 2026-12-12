package com.example.Routing_Ev.cucumber;

import com.example.Routing_Ev.entities.Vehicule;
import com.example.Routing_Ev.services.SmartRoutingService;

import io.cucumber.java.en.Given;
import io.cucumber.java.en.When;
import io.cucumber.java.en.Then;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class RoutingSteps {

    private final SmartRoutingService service =
            new SmartRoutingService();

    private Vehicule vehicule;
    private double autonomie;
    private double batterie;
    private double[] pointRecharge;
    private double[] recharge;
    private List<List<Double>> coordinates;

    @Given("un véhicule avec une autonomie de {double} km")
    public void creerVehicule(double autonomieBase) {
        vehicule = new Vehicule();
        vehicule.setAutonomie(autonomieBase);
    }

    @When("le conducteur utilise le mode {string} sans climatisation")
    public void conduireSansClim(String mode) {
        autonomie = service.calculerAutonomieReelle(
                vehicule, false, 0, mode);
    }

    @When("le conducteur utilise le mode {string} avec climatisation")
    public void conduireAvecClim(String mode) {
        autonomie = service.calculerAutonomieReelle(
                vehicule, true, 0, mode);
    }

    @Then("l'autonomie réelle est de {double} km")
    public void verifierAutonomie(double attendu) {
        System.out.println("Autonomie calculée : " + autonomie + " km");
        assertEquals(attendu, autonomie, 0.01);
    }

    @Given("un itinéraire composé de trois points")
    public void creerItineraire() {
        coordinates = List.of(
                List.of(0.0, 0.0),
                List.of(1.0, 0.0),
                List.of(2.0, 0.0)
        );
    }

    @When("la distance maximale est de {double} km")
    public void calculerPointRecharge(double distance) {
        pointRecharge = service.trouverPointRechargeOptimal(
                coordinates, distance);
    }

    @Then("le point de recharge est situé à {double} et {double}")
    public void verifierPointRecharge(double longitude, double latitude) {
        System.out.println("Point de recharge : "
                + pointRecharge[0] + ", " + pointRecharge[1]);

        assertArrayEquals(
                new double[]{longitude, latitude},
                pointRecharge, 0.01);
    }

    @Given("une batterie chargée à {double} pour cent")
    public void definirBatterie(double pourcentage) {
        batterie = pourcentage / 100.0;
    }

    @When("le conducteur souhaite parcourir {double} km")
    public void calculerRecharge(double distance) {
        recharge = service.calculerRechargeExacte(
                distance, 400.0, 60.0, 50.0,
                batterie, 0.80);
    }

    @Then("aucune recharge supplémentaire est nécessaire")
    public void verifierRecharge() {
        System.out.println("Énergie nécessaire : "
                + recharge[0] + " kWh");

        assertEquals(0.0, recharge[0], 0.01);
        assertEquals(0.0, recharge[1], 0.01);
    }
}