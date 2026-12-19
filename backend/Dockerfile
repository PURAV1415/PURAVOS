# syntax=docker/dockerfile:1.7
# ---------------------------------------------------------------------------
# Stage 1 — build the Spring Boot executable jar
# ---------------------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /workspace

# Resolve dependencies first so they are cached independently of source changes.
COPY pom.xml ./
RUN mvn -B -ntp dependency:go-offline

COPY src ./src
RUN mvn -B -ntp -DskipTests package \
    && cp target/purav-os-backend-*.jar /workspace/app.jar

# ---------------------------------------------------------------------------
# Stage 2 — minimal JRE runtime running as a non-root user
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jre

RUN groupadd --system puravos \
    && useradd --system --gid puravos --home-dir /app --shell /usr/sbin/nologin puravos

WORKDIR /app
COPY --from=build --chown=puravos:puravos /workspace/app.jar /app/app.jar

USER puravos

ENV SERVER_PORT=8080 \
    JAVA_OPTS="-XX:MaxRAMPercentage=75"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
