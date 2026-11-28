FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q clean package -DskipTests

FROM eclipse-temurin:21-jre-jammy
RUN groupadd -r jothi && useradd -r -g jothi -u 10001 jothi
WORKDIR /app
COPY --from=build /workspace/target/jothi-enterprises-backend-*.jar /app/app.jar
USER jothi
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
