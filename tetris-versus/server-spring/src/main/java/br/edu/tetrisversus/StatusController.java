package br.edu.tetrisversus;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@CrossOrigin(origins = "*")
public class StatusController {
    private final RankingService ranking;

    public StatusController(RankingService ranking) {
        this.ranking = ranking;
    }

    @GetMapping("/")
    public String health() {
        return "Tetris Versus - servidor ativo";
    }

    @GetMapping("/api/ranking")
    public ResponseEntity<?> ranking() {
        try {
            return ResponseEntity.ok(ranking.latestMatches());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("erro", "Ranking indisponível no momento."));
        }
    }
}
