package com.example.Routing_Ev.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ChatbotService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public ChatbotService() {
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    public String obtenirReponseIA(String messageUtilisateur) {
        // 1. L'URL exacte tirée de ton cURL (sans le ?key= à la fin)
        String apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

        String contexte = "Tu es l'assistant virtuel intelligent de 'FinYourWay', une application marocaine de planification de trajets pour véhicules électriques. " +
                "Ton rôle est d'aider les conducteurs sur l'autonomie, les bornes de recharge, et le fonctionnement des véhicules électriques. " +
                "Sois concis, professionnel, amical et réponds toujours en français. " +
                "Voici la question de l'utilisateur : ";

        String promptFinal = contexte + messageUtilisateur;

        try {
            // 2. Construction du Body
            Map<String, Object> part = new HashMap<>();
            part.put("text", promptFinal);

            Map<String, Object> content = new HashMap<>();
            content.put("parts", List.of(part));

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", List.of(content));

            // 3. Ajout des Headers (C'est ICI que l'on passe ta clé API comme dans le cURL)
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-goog-api-key", apiKey);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            // 4. Appel à l'API de l'IA
            String reponseJSON = restTemplate.postForObject(apiUrl, entity, String.class);

            // 5. Extraction du texte de la réponse
            JsonNode rootNode = objectMapper.readTree(reponseJSON);
            JsonNode textNode = rootNode.path("candidates").get(0)
                    .path("content").path("parts").get(0).path("text");

            return textNode.asText();

        } catch (Exception e) {
            System.err.println("❌ Erreur lors de l'appel au Chatbot : " + e.getMessage());
            return "Oups, je rencontre un problème de connexion avec mon serveur IA. Veuillez réessayer plus tard.";
        }
    }
}