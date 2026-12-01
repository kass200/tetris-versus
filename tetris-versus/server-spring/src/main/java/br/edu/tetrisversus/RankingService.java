package br.edu.tetrisversus;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class RankingService {
    private static final Logger log = LoggerFactory.getLogger(RankingService.class);
    private final String databaseUrl;

    public RankingService(@Value("${DATABASE_URL:}") String databaseUrl) {
        this.databaseUrl = databaseUrl == null ? "" : databaseUrl.trim();
    }

    @PostConstruct
    public void initialize() {
        if (databaseUrl.isBlank()) {
            log.info("DATABASE_URL não definida: ranking desativado.");
            return;
        }
        try (Connection connection = connect(); var statement = connection.createStatement()) {
            statement.executeUpdate("""
                    CREATE TABLE IF NOT EXISTS partidas (
                      id SERIAL PRIMARY KEY,
                      vencedor TEXT NOT NULL,
                      perdedor TEXT NOT NULL,
                      pontos_vencedor INT NOT NULL,
                      pontos_perdedor INT NOT NULL,
                      criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
                    )
                    """);
        } catch (SQLException e) {
            // Assim como no backend Node, indisponibilidade do banco não impede jogar.
            log.error("Banco indisponível: {}", e.getMessage());
        }
    }

    public void saveMatch(TetrisGame.MatchResult result) {
        if (databaseUrl.isBlank()) return;
        String sql = "INSERT INTO partidas (vencedor, perdedor, pontos_vencedor, pontos_perdedor) VALUES (?,?,?,?)";
        try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, result.winnerName());
            statement.setString(2, result.loserName());
            statement.setInt(3, result.winnerPoints());
            statement.setInt(4, result.loserPoints());
            statement.executeUpdate();
        } catch (SQLException e) {
            log.error("Erro ao salvar partida: {}", e.getMessage());
        }
    }

    public List<Map<String, Object>> latestMatches() throws SQLException {
        if (databaseUrl.isBlank()) return List.of();
        String sql = "SELECT id, vencedor, perdedor, pontos_vencedor, pontos_perdedor, criada_em " +
                "FROM partidas ORDER BY id DESC LIMIT 10";
        List<Map<String, Object>> rows = new ArrayList<>();
        try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet result = statement.executeQuery()) {
            while (result.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", result.getLong("id"));
                row.put("vencedor", result.getString("vencedor"));
                row.put("perdedor", result.getString("perdedor"));
                row.put("pontos_vencedor", result.getInt("pontos_vencedor"));
                row.put("pontos_perdedor", result.getInt("pontos_perdedor"));
                Timestamp createdAt = result.getTimestamp("criada_em");
                row.put("criada_em", createdAt == null ? null : createdAt.toInstant().toString());
                rows.add(row);
            }
        }
        return rows;
    }

    private Connection connect() throws SQLException {
        String jdbcUrl = databaseUrl.startsWith("jdbc:") ? databaseUrl
                : "jdbc:" + (databaseUrl.startsWith("postgres://")
                ? "postgresql://" + databaseUrl.substring("postgres://".length())
                : databaseUrl);
        return DriverManager.getConnection(jdbcUrl);
    }
}
