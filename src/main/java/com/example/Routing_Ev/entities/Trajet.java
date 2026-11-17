package com.example.Routing_Ev.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "trajets")
public class Trajet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private double startLatitude;
    private double startLongitude;
    private double endLatitude;
    private double endLongitude;

    private double distanceKm;
    private double dureeMinutes;

    @Column(name = "batterie_depart_pourcentage")
    private Double batterieDepart;

    @ManyToOne
    @JoinColumn(name = "vehicule_id")
    // On ignore tout ce qui pourrait relancer une boucle depuis le véhicule
    @JsonIgnoreProperties({"utilisateur", "user", "proprietaire", "trajets", "listeTrajets", "hibernateLazyInitializer", "handler"})
    private Vehicule vehicule;

    @ManyToOne
    @JoinColumn(name = "utilisateur_id")
    // 🛑 LE VRAI PARE-FEU : On coupe totalement la conversion de l'utilisateur en JSON
    @JsonIgnore
    private Utilisateur utilisateur;

    @ManyToMany
    @JoinTable(
            name = "trajet_bornes",
            joinColumns = @JoinColumn(name = "trajet_id"),
            inverseJoinColumns = @JoinColumn(name = "borne_id")
    )
    @JsonIgnoreProperties({"trajets", "hibernateLazyInitializer", "handler"})
    private List<BorneRecharge> bornesSuggerees;
}