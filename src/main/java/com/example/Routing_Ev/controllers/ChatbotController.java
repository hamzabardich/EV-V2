package com.example.Routing_Ev.controllers;

import com.example.Routing_Ev.dto.ChatRequest;
import com.example.Routing_Ev.services.ChatbotService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "*")
public class ChatbotController {

    private final ChatbotService chatbotService;

    public ChatbotController(ChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @PostMapping("/message")
    public ResponseEntity<Map<String, String>> sendMessage(@RequestBody ChatRequest request) {
        // On récupère la réponse du service IA
        String reponseIA = chatbotService.obtenirReponseIA(request.getMessage());

        // On renvoie un JSON propre au frontend
        Map<String, String> response = new HashMap<>();
        response.put("reply", reponseIA);

        return ResponseEntity.ok(response);
    }
}