Feature: Gestion de la recharge

  Scenario: Trouver un point de recharge optimal
    Given un itinéraire composé de trois points
    When la distance maximale est de 150 km
    Then le point de recharge est situé à 1.0 et 0.0

  Scenario: Batterie suffisamment chargée
    Given une batterie chargée à 80 pour cent
    When le conducteur souhaite parcourir 100 km
    Then aucune recharge supplémentaire est nécessaire