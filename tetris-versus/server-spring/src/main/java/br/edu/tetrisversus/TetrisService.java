package br.edu.tetrisversus;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
public class TetrisService {
    private static final String LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ObjectMapper mapper;
    private final RankingService ranking;
    private final ConcurrentMap<String, TetrisRoom> rooms = new ConcurrentHashMap<>();
    private final ConcurrentMap<String, TetrisRoom> roomByConnection = new ConcurrentHashMap<>();

    public TetrisService(ObjectMapper mapper, RankingService ranking) {
        this.mapper = mapper;
        this.ranking = ranking;
    }

    public void handleMessage(WebSocketSession session, String payload) {
        JsonNode message;
        try {
            message = mapper.readTree(payload);
        } catch (IOException e) {
            return;
        }
        if (message == null || !message.hasNonNull("tipo")) return;

        String id = session.getId();
        String type = message.path("tipo").asText();
        switch (type) {
            case "criar" -> createRoom(session, id, message.path("nome").asText(""));
            case "entrar" -> joinRoom(session, id, message.path("nome").asText(""),
                    message.path("codigo").asText(""));
            case "iniciar" -> {
                TetrisRoom room = roomByConnection.get(id);
                if (room != null) room.start(id);
            }
            case "acao" -> {
                TetrisRoom room = roomByConnection.get(id);
                if (room != null) room.action(id, message.path("acao").asText(""));
            }
            case "revanche" -> {
                TetrisRoom room = roomByConnection.get(id);
                if (room != null) room.rematch();
            }
            default -> { }
        }
    }

    private void createRoom(WebSocketSession session, String id, String rawName) {
        if (roomByConnection.containsKey(id)) {
            sendError(session, "Você já está em uma sala.");
            return;
        }
        String name = validName(rawName);
        if (name.isEmpty()) {
            sendError(session, "Digite seu nome.");
            return;
        }
        for (int tries = 0; tries < 100; tries++) {
            String code = randomCode();
            TetrisRoom room = new TetrisRoom(code, mapper, ranking);
            if (rooms.putIfAbsent(code, room) == null) {
                roomByConnection.put(id, room);
                room.add(new TetrisRoom.Member(id, name, session));
                return;
            }
        }
        sendError(session, "Não foi possível criar uma sala agora. Tente novamente.");
    }

    private void joinRoom(WebSocketSession session, String id, String rawName, String rawCode) {
        if (roomByConnection.containsKey(id)) {
            sendError(session, "Você já está em uma sala.");
            return;
        }
        String name = validName(rawName);
        if (name.isEmpty()) {
            sendError(session, "Digite seu nome.");
            return;
        }
        String code = rawCode == null ? "" : rawCode.trim().toUpperCase();
        TetrisRoom room = rooms.get(code);
        if (room == null) {
            sendError(session, "Sala não encontrada. Confira o código.");
            return;
        }
        if (!room.add(new TetrisRoom.Member(id, name, session))) {
            sendError(session, "Essa sala já tem dois jogadores.");
            return;
        }
        roomByConnection.put(id, room);
    }

    public void connectionClosed(WebSocketSession session) {
        TetrisRoom room = roomByConnection.remove(session.getId());
        if (room == null) return;
        room.remove(session.getId());
        if (room.isEmpty()) rooms.remove(room.code(), room);
    }

    @Scheduled(fixedRate = 50)
    public void tickGames() {
        for (TetrisRoom room : rooms.values()) room.tick();
    }

    private void sendError(WebSocketSession session, String message) {
        try {
            TetrisWebSocketHandler.send(session, mapper.writeValueAsString(Map.of(
                    "tipo", "erro", "mensagem", message)));
        } catch (IOException ignored) {
            // A sessão pode ter sido encerrada durante a resposta.
        }
    }

    private static String validName(String value) {
        if (value == null) return "";
        return value.trim().substring(0, Math.min(value.trim().length(), 16));
    }

    private static String randomCode() {
        StringBuilder code = new StringBuilder(4);
        for (int i = 0; i < 4; i++) code.append(LETTERS.charAt(RANDOM.nextInt(LETTERS.length())));
        return code.toString();
    }
}
