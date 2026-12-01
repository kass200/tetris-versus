package br.edu.tetrisversus;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;

@Component
public class TetrisWebSocketHandler extends TextWebSocketHandler {
    private final TetrisService service;

    public TetrisWebSocketHandler(TetrisService service) {
        this.service = service;
    }

    @Override
    public void handleTextMessage(WebSocketSession session, TextMessage message) {
        service.handleMessage(session, message.getPayload());
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        service.connectionClosed(session);
    }

    static void send(WebSocketSession session, String json) {
        if (session == null || !session.isOpen()) return;
        try {
            synchronized (session) {
                if (session.isOpen()) session.sendMessage(new TextMessage(json));
            }
        } catch (IOException ignored) {
            try {
                session.close(CloseStatus.SERVER_ERROR);
            } catch (IOException ignoredAgain) {
                // A conexão já foi encerrada.
            }
        }
    }
}
