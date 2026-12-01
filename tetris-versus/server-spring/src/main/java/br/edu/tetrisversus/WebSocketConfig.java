package br.edu.tetrisversus;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {
    private final TetrisWebSocketHandler handler;

    public WebSocketConfig(TetrisWebSocketHandler handler) {
        this.handler = handler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // O cliente Node usa a URL base sem caminho adicional.
        registry.addHandler(handler, "/").setAllowedOriginPatterns("*");
    }
}
