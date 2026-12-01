package br.edu.tetrisversus;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class TetrisRoom {
    private final String code;
    private final ObjectMapper mapper;
    private final RankingService ranking;
    private final List<Member> members = new ArrayList<>();
    private String status = "espera";
    private TetrisGame game;

    TetrisRoom(String code, ObjectMapper mapper, RankingService ranking) {
        this.code = code;
        this.mapper = mapper;
        this.ranking = ranking;
    }

    synchronized boolean add(Member member) {
        if (members.size() >= 2) return false;
        members.add(member);
        broadcast();
        return true;
    }

    synchronized void start(String id) {
        if ("jogando".equals(status) || members.size() != 2 || !members.getFirst().id.equals(id)) return;
        status = "jogando";
        game = new TetrisGame(List.copyOf(members), this::broadcast, result -> {
            status = "fim";
            ranking.saveMatch(result);
        });
        game.start();
        broadcast();
    }

    synchronized void action(String id, String action) {
        if (game != null && "jogando".equals(status)) game.action(id, action);
    }

    synchronized void rematch() {
        if (!"fim".equals(status)) return;
        status = "espera";
        game = null;
        broadcast();
    }

    synchronized void tick() {
        if (game != null && "jogando".equals(status)) game.tick();
    }

    synchronized void remove(String id) {
        Member departed = members.stream().filter(m -> m.id.equals(id)).findFirst().orElse(null);
        members.removeIf(m -> m.id.equals(id));
        if (game != null && "jogando".equals(status)) {
            if (!members.isEmpty()) game.end(members.getFirst().id,
                    (departed == null ? "O adversário" : departed.name) + " desconectou");
            else game.stop();
        }
        if ("fim".equals(status)) status = "espera";
        if ("espera".equals(status)) game = null;
        broadcast();
    }

    synchronized boolean isEmpty() {
        return members.isEmpty();
    }

    String code() {
        return code;
    }

    private synchronized void broadcast() {
        List<Map<String, Object>> publicMembers = members.stream().map(member -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", member.id);
            item.put("nome", member.name);
            return item;
        }).toList();

        for (Member member : members) {
            Map<String, Object> state = new LinkedHashMap<>();
            state.put("tipo", "estado");
            state.put("codigo", code);
            state.put("status", status);
            state.put("membros", publicMembers);
            state.put("partida", game == null ? null : game.snapshot());
            state.put("meuId", member.id);
            try {
                TetrisWebSocketHandler.send(member.session, mapper.writeValueAsString(state));
            } catch (IOException ignored) {
                // Uma falha nesta conexão não interrompe as atualizações do adversário.
            }
        }
    }

    record Member(String id, String name, WebSocketSession session) { }
}
