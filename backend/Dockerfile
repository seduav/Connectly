# ==========================================
# Stage 1: Build Spring Boot application
# ==========================================

FROM eclipse-temurin:21-jdk AS builder

WORKDIR /app

# Copy Gradle project
COPY . .

# Make Gradle wrapper executable
RUN chmod +x gradlew

# Build executable Spring Boot JAR
RUN ./gradlew --no-daemon clean bootJar -x test

# Copy executable JAR
RUN set -eux; \
    JAR_FILE="$(find build/libs -maxdepth 1 -type f -name '*.jar' ! -name '*-plain.jar' | head -n 1)"; \
    test -n "$JAR_FILE"; \
    mkdir -p /output; \
    cp "$JAR_FILE" /output/app.jar


# ==========================================
# Stage 2: Run Spring Boot application
# ==========================================

FROM eclipse-temurin:21-jre

WORKDIR /app

# Install curl for health checks
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# Create non-root application user
RUN groupadd --system spring && \
    useradd --system --gid spring spring

# Copy executable JAR
COPY --from=builder --chown=spring:spring /output/app.jar app.jar

# Application port
EXPOSE 8080

# Spring Boot readiness health check
HEALTHCHECK --interval=30s \
    --timeout=10s \
    --start-period=60s \
    --retries=3 \
    CMD curl --fail --silent http://localhost:8080/actuator/health/readiness || exit 1

# Run application as non-root user
USER spring

# Start application
ENTRYPOINT ["java", "-jar", "app.jar"]
