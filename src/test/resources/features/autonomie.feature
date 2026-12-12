Feature: Calcul de l'autonomie réelle

  Scenario: Conduite en mode ECO
    Given un véhicule avec une autonomie de 400 km
    When le conducteur utilise le mode "ECO" sans climatisation
    Then l'autonomie réelle est de 440 km

  Scenario: Conduite en mode SPORT avec climatisation
    Given un véhicule avec une autonomie de 400 km
    When le conducteur utilise le mode "SPORT" avec climatisation
    Then l'autonomie réelle est de 255 km