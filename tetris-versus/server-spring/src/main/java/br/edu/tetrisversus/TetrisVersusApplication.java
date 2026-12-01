package br.edu.tetrisversus;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TetrisVersusApplication {
    public static void main(String[] args) {
        SpringApplication.run(TetrisVersusApplication.class, args);
    }
}
