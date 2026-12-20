# PlanIT backend

The Java API was originally developed by João Gabriel Ribeiro as the SoldMec backend. It uses Java 21, Spring Boot 3.5.0, Spring Security/JWT, Spring Data JPA, Microsoft SQL Server and jSerialComm.

- [Project overview](../README.md)
- [Installation and environment variables](../docs/INSTALLATION.md)
- [Architecture](../docs/ARCHITECTURE.md)
- [REST API](../docs/API.md)
- [USB serial protocol](../docs/IOT.md)

From this directory, after configuring an isolated SQL Server database and JWT signing secret:

```bash
./mvnw spring-boot:run
./mvnw test
```

On Windows use `.\mvnw.cmd`. Database initialization scripts are not tracked and Flyway is disabled. Current Docker Compose targets PostgreSQL and is not a working SQL Server setup.

Once the server runs, Swagger UI is at <http://localhost:8080/api/v1/swagger-ui/index.html>.

The project license is defined in the [root LICENSE](../LICENSE).
