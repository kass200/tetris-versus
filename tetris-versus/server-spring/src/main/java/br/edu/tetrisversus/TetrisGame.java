package br.edu.tetrisversus;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Consumer;

final class TetrisGame {
    private static final int WIDTH = 10;
    private static final int HEIGHT = 20;
    private static final int TICK_MS = 50;
    private static final int[] LINE_POINTS = {0, 100, 300, 500, 800};
    private static final int[] GARBAGE_ATTACK = {0, 0, 1, 2, 4};
    private static final List<String> TYPES = List.of("I", "O", "T", "S", "Z", "J", "L");
    private static final Map<String, int[][]> SHAPES = shapes();
    private static final Map<String, int[][]> PREVIEWS = previews();

    private final Runnable onChange;
    private final Consumer<MatchResult> onEnd;
    private final List<Player> players;
    private final List<Map<String, Object>> events = new ArrayList<>();
    private int eventId;
    private String winnerId;
    private String endReason;

    TetrisGame(List<TetrisRoom.Member> members, Runnable onChange, Consumer<MatchResult> onEnd) {
        this.onChange = onChange;
        this.onEnd = onEnd;
        SharedSequence sequence = new SharedSequence();
        this.players = members.stream().map(m -> new Player(m.id(), m.name(), sequence)).toList();
    }

    synchronized void start() {
        log("A partida começou!");
    }

    synchronized void stop() {
        winnerId = winnerId == null ? "" : winnerId;
    }

    synchronized void tick() {
        if (finished()) return;
        for (Player player : players) {
            if (!player.alive || finished()) continue;
            player.accumulator += TICK_MS;
            int interval = Math.max(100, 800 - (player.level - 1) * 70);
            if (player.accumulator >= interval) {
                player.accumulator = 0;
                if (!player.descend()) lock(player);
            }
        }
        onChange.run();
    }

    synchronized void action(String playerId, String action) {
        Player player = players.stream().filter(p -> p.id.equals(playerId)).findFirst().orElse(null);
        if (player == null || !player.alive || finished()) return;
        switch (action) {
            case "esquerda" -> player.move(-1);
            case "direita" -> player.move(1);
            case "girar" -> player.rotate();
            case "descer" -> {
                if (player.descend()) player.points++;
                else lock(player);
                player.accumulator = 0;
            }
            case "queda" -> {
                while (player.descend()) player.points += 2;
                lock(player);
            }
            default -> { return; }
        }
        onChange.run();
    }

    private void lock(Player player) {
        player.board.fix(player.current);
        List<Integer> cleared = player.board.clearLines();
        int count = cleared.size();
        if (count > 0) {
            player.points += LINE_POINTS[count] * player.level;
            player.lines += count;
            player.level = 1 + player.lines / 10;
            player.flash = cleared;
            player.flashUntil = System.currentTimeMillis() + 350;
            log(player.name + " limpou " + count + " linha" + (count > 1 ? "s" : ""));

            int outgoing = GARBAGE_ATTACK[count];
            int cancelled = Math.min(outgoing, player.pendingGarbage);
            player.pendingGarbage -= cancelled;
            outgoing -= cancelled;
            if (outgoing > 0) {
                Player opponent = opponent(player);
                opponent.pendingGarbage += outgoing;
                log(opponent.name + " vai receber " + outgoing + " linha" + (outgoing > 1 ? "s" : "") + " de lixo");
            }
        } else if (player.pendingGarbage > 0) {
            int amount = player.pendingGarbage;
            player.pendingGarbage = 0;
            boolean overflow = player.board.addGarbage(amount);
            log(player.name + " recebeu " + amount + " linha" + (amount > 1 ? "s" : "") + " de lixo");
            if (overflow) {
                lose(player);
                return;
            }
        }
        if (!player.newPiece()) lose(player);
    }

    private void lose(Player player) {
        player.alive = false;
        end(opponent(player).id, player.name + " estourou o tabuleiro");
    }

    synchronized void end(String winner, String reason) {
        if (finished()) return;
        winnerId = winner;
        endReason = reason;
        Player winnerPlayer = players.stream().filter(p -> p.id.equals(winner)).findFirst().orElse(null);
        if (winnerPlayer == null) return;
        log("Fim! " + winnerPlayer.name + " venceu");
        Player loserPlayer = opponent(winnerPlayer);
        onEnd.accept(new MatchResult(winnerPlayer.name, loserPlayer.name,
                winnerPlayer.points, loserPlayer.points));
        onChange.run();
    }

    private boolean finished() {
        return winnerId != null;
    }

    private Player opponent(Player player) {
        return players.stream().filter(other -> !other.id.equals(player.id)).findFirst().orElseThrow();
    }

    private void log(String text) {
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("id", ++eventId);
        event.put("texto", text);
        events.add(event);
        if (events.size() > 8) events.removeFirst();
    }

    synchronized Map<String, Object> snapshot() {
        long now = System.currentTimeMillis();
        List<Map<String, Object>> playerSnapshots = players.stream().map(player -> {
            List<List<String>> grid = player.board.copyGrid();
            if (player.alive) {
                for (int[] cell : player.current.cells()) {
                    int x = cell[0], y = cell[1];
                    if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) grid.get(y).set(x, player.current.type);
                }
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", player.id);
            item.put("nome", player.name);
            item.put("pontos", player.points);
            item.put("linhas", player.lines);
            item.put("nivel", player.level);
            item.put("vivo", player.alive);
            item.put("lixoPendente", player.pendingGarbage);
            item.put("perigo", player.board.freeRows() <= 5);
            item.put("flash", now < player.flashUntil ? player.flash : List.of());
            String next = player.nextType();
            item.put("proxima", PREVIEWS.get(next));
            item.put("proximaTipo", next);
            item.put("grade", grid);
            return item;
        }).toList();

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("vencedorId", winnerId);
        snapshot.put("motivoFim", endReason);
        snapshot.put("eventos", events);
        snapshot.put("jogadores", playerSnapshots);
        return snapshot;
    }

    private static Map<String, int[][]> shapes() {
        Map<String, int[][]> shapes = new LinkedHashMap<>();
        shapes.put("I", new int[][]{{0,0,0,0},{1,1,1,1},{0,0,0,0},{0,0,0,0}});
        shapes.put("O", new int[][]{{1,1},{1,1}});
        shapes.put("T", new int[][]{{0,1,0},{1,1,1},{0,0,0}});
        shapes.put("S", new int[][]{{0,1,1},{1,1,0},{0,0,0}});
        shapes.put("Z", new int[][]{{1,1,0},{0,1,1},{0,0,0}});
        shapes.put("J", new int[][]{{1,0,0},{1,1,1},{0,0,0}});
        shapes.put("L", new int[][]{{0,0,1},{1,1,1},{0,0,0}});
        return Map.copyOf(shapes);
    }

    private static Map<String, int[][]> previews() {
        Map<String, int[][]> previews = new HashMap<>();
        previews.put("I", new int[][]{{0,0,0,0},{1,1,1,1}});
        previews.put("O", new int[][]{{1,1},{1,1}});
        previews.put("T", new int[][]{{0,1,0},{1,1,1}});
        previews.put("S", new int[][]{{0,1,1},{1,1,0}});
        previews.put("Z", new int[][]{{1,1,0},{0,1,1}});
        previews.put("J", new int[][]{{1,0,0},{1,1,1}});
        previews.put("L", new int[][]{{0,0,1},{1,1,1}});
        return Map.copyOf(previews);
    }

    record MatchResult(String winnerName, String loserName, int winnerPoints, int loserPoints) { }

    private static final class SharedSequence {
        private final List<String> pieces = new ArrayList<>();

        synchronized String get(int index) {
            while (pieces.size() <= index) {
                List<String> bag = new ArrayList<>(TYPES);
                for (int i = bag.size() - 1; i > 0; i--) {
                    int j = ThreadLocalRandom.current().nextInt(i + 1);
                    String current = bag.get(i);
                    bag.set(i, bag.get(j));
                    bag.set(j, current);
                }
                pieces.addAll(bag);
            }
            return pieces.get(index);
        }
    }

    private static final class Piece {
        private final String type;
        private int[][] matrix;
        private int x;
        private int y;

        Piece(String type) {
            this.type = type;
            this.matrix = copy(SHAPES.get(type));
            this.x = (WIDTH - matrix[0].length) / 2;
            this.y = 0;
        }

        int[][] rotated() {
            int size = matrix.length;
            int[][] rotated = new int[size][size];
            for (int r = 0; r < size; r++) {
                for (int c = 0; c < size; c++) rotated[r][c] = matrix[size - 1 - c][r];
            }
            return rotated;
        }

        List<int[]> cells() {
            List<int[]> cells = new ArrayList<>();
            for (int r = 0; r < matrix.length; r++) {
                for (int c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] != 0) cells.add(new int[]{x + c, y + r});
                }
            }
            return cells;
        }
    }

    private static final class Board {
        private List<List<String>> grid = emptyGrid();

        boolean collides(int[][] matrix, int x, int y) {
            for (int r = 0; r < matrix.length; r++) {
                for (int c = 0; c < matrix[r].length; c++) {
                    if (matrix[r][c] == 0) continue;
                    int gx = x + c, gy = y + r;
                    if (gx < 0 || gx >= WIDTH || gy >= HEIGHT) return true;
                    if (gy >= 0 && grid.get(gy).get(gx) != null) return true;
                }
            }
            return false;
        }

        void fix(Piece piece) {
            for (int[] cell : piece.cells()) {
                int x = cell[0], y = cell[1];
                if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH) grid.get(y).set(x, piece.type);
            }
        }

        List<Integer> clearLines() {
            List<Integer> cleared = new ArrayList<>();
            for (int i = 0; i < grid.size(); i++) {
                if (grid.get(i).stream().allMatch(cell -> cell != null && !cell.isEmpty())) cleared.add(i);
            }
            if (!cleared.isEmpty()) {
                Set<Integer> indexes = new HashSet<>(cleared);
                List<List<String>> remaining = new ArrayList<>();
                for (int i = 0; i < grid.size(); i++) if (!indexes.contains(i)) remaining.add(grid.get(i));
                while (remaining.size() < HEIGHT) remaining.addFirst(emptyRow());
                grid = remaining;
            }
            return cleared;
        }

        boolean addGarbage(int count) {
            boolean overflow = false;
            for (int i = 0; i < count; i++) {
                List<String> removed = grid.removeFirst();
                if (removed.stream().anyMatch(cell -> cell != null)) overflow = true;
                int hole = ThreadLocalRandom.current().nextInt(WIDTH);
                List<String> row = new ArrayList<>(WIDTH);
                for (int col = 0; col < WIDTH; col++) row.add(col == hole ? null : "X");
                grid.add(row);
            }
            return overflow;
        }

        int freeRows() {
            for (int row = 0; row < HEIGHT; row++) {
                if (grid.get(row).stream().anyMatch(cell -> cell != null)) return row;
            }
            return HEIGHT;
        }

        List<List<String>> copyGrid() {
            List<List<String>> copy = new ArrayList<>(HEIGHT);
            for (List<String> row : grid) copy.add(new ArrayList<>(row));
            return copy;
        }

        private static List<List<String>> emptyGrid() {
            List<List<String>> grid = new ArrayList<>(HEIGHT);
            for (int i = 0; i < HEIGHT; i++) grid.add(emptyRow());
            return grid;
        }

        private static List<String> emptyRow() {
            List<String> row = new ArrayList<>(WIDTH);
            for (int i = 0; i < WIDTH; i++) row.add(null);
            return row;
        }
    }

    private static final class Player {
        private final String id;
        private final String name;
        private final SharedSequence sequence;
        private final Board board = new Board();
        private int index;
        private int points;
        private int lines;
        private int level = 1;
        private int accumulator;
        private int pendingGarbage;
        private boolean alive = true;
        private List<Integer> flash = List.of();
        private long flashUntil;
        private Piece current;

        Player(String id, String name, SharedSequence sequence) {
            this.id = id;
            this.name = name;
            this.sequence = sequence;
            newPiece();
        }

        boolean newPiece() {
            current = new Piece(sequence.get(index++));
            return !board.collides(current.matrix, current.x, current.y);
        }

        String nextType() {
            return sequence.get(index);
        }

        boolean move(int dx) {
            if (!board.collides(current.matrix, current.x + dx, current.y)) {
                current.x += dx;
                return true;
            }
            return false;
        }

        boolean rotate() {
            int[][] rotated = current.rotated();
            for (int dx : new int[]{0, -1, 1, -2, 2}) {
                if (!board.collides(rotated, current.x + dx, current.y)) {
                    current.matrix = rotated;
                    current.x += dx;
                    return true;
                }
            }
            return false;
        }

        boolean descend() {
            if (!board.collides(current.matrix, current.x, current.y + 1)) {
                current.y++;
                return true;
            }
            return false;
        }
    }

    private static int[][] copy(int[][] source) {
        return Arrays.stream(source).map(int[]::clone).toArray(int[][]::new);
    }
}
