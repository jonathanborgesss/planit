package com.joaoribeiro.soldmecapplication;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableFeignClients
@SpringBootApplication
public class SoldMecApplication {

	public static void main(String[] args) {
		SpringApplication.run(SoldMecApplication.class, args);
	}

}
