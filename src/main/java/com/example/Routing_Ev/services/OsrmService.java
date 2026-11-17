package com.example.Routing_Ev.services;

import com.example.Routing_Ev.entities.BorneRecharge;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.List;

@Service
public class OsrmService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public OsrmService() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    public record OsrmResult(String geometry, double distanceMetres, double dureeSecondes) {}

    public OsrmResult getRoute(double startLon, double startLat, double endLon, double endLat) {
        String url = String.format(java.util.Locale.US,
                "http://router.project-osrm.org/route/v1/driving/%f,%f;%f,%f?overview=full&geometries=geojson&continue_straight=true",
                startLon, startLat, endLon, endLat
        );
        return executerRequeteOsrm(url);
    }

    public OsrmResult getRouteAvecEtape(double startLon, double startLat, double wpLon, double wpLat, double endLon, double endLat) {
        String url = String.format(java.util.Locale.US,
                "http://router.project-osrm.org/route/v1/driving/%f,%f;%f,%f;%f,%f?overview=full&geometries=geojson&continue_straight=true",
                startLon, startLat, wpLon, wpLat, endLon, endLat
        );
        return executerRequeteOsrm(url);
    }

    // NOUVELLE MÉTHODE V3 : Multi-étapes
    public OsrmResult getRouteMultiEtapes(double startLon, double startLat, List<BorneRecharge> etapes, double endLon, double endLat) {
        StringBuilder urlBuilder = new StringBuilder("http://router.project-osrm.org/route/v1/driving/");
        urlBuilder.append(String.format(java.util.Locale.US, "%f,%f;", startLon, startLat));

        for (BorneRecharge borne : etapes) {
            urlBuilder.append(String.format(java.util.Locale.US, "%f,%f;", borne.getLongitude(), borne.getLatitude()));
        }

        urlBuilder.append(String.format(java.util.Locale.US, "%f,%f", endLon, endLat));
        urlBuilder.append("?overview=full&geometries=geojson&continue_straight=true");

        return executerRequeteOsrm(urlBuilder.toString());
    }

    private OsrmResult executerRequeteOsrm(String url) {
        try {
            String response = restTemplate.getForObject(url, String.class);
            JsonNode rootNode = objectMapper.readTree(response);
            JsonNode routeNode = rootNode.path("routes").get(0);
            return new OsrmResult(
                    routeNode.path("geometry").toString(),
                    routeNode.path("distance").asDouble(),
                    routeNode.path("duration").asDouble()
            );
        } catch (Exception e) {
            System.err.println("❌ Erreur OSRM : " + e.getMessage());
            return null;
        }
    }
}