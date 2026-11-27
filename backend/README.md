# SoldMec Backend API

API Backend para a aplicação **SoldMec**, desenvolvida por **João Gabriel Ribeiro**, utilizando Java 21 com Spring Boot 3 e arquitetura modular MVC.

---

## 🚀 Tecnologias

- Java 21
- Spring Boot 3.5.0
- Spring Security + JWT
- Spring Data JPA
- Microsoft SQL Server
- Flyway
- MapStruct
- OpenFeign
- Swagger (springdoc-openapi)
- Docker + Docker Compose
- Arquitetura MVC

---

## 📁 Estrutura Base

```bash
src/
 └── main/
     ├── java/com/joaoribeiro/soldmecapplication/
     └── resources/
         ├── application.yml
         ├── db/migration/
         └── templates/
```

---

## ⚙️ Como Executar o Projeto

### Pré-requisitos
- JDK 21 instalado e configurado no `JAVA_HOME`
- Microsoft SQL Server em execução com o banco de dados `soldmec` criado

### Execução Local com Maven Wrapper
No terminal (PowerShell):

```powershell
$env:JAVA_HOME = "$env:USERPROFILE\.jdks\ms-21.0.7"
$env:DB_HOST = "localhost"
$env:DB_PORT = "1433"
$env:DB_NAME = "soldmec"
$env:DB_USER = "sa"
$env:DB_PASSWORD = "seuPasswordAqui"

.\mvnw.cmd spring-boot:run
```

---

## 📄 Documentação Swagger (OpenAPI)
Após subir a aplicação, acesse a documentação interativa em:

```
http://localhost:8080/api/v1/swagger-ui/index.html
```

---

## 🧪 Testes
Execute os testes automatizados com:

```powershell
.\mvnw.cmd test
```

---

## 📜 Licença
Este projeto está sob a licença MIT.
