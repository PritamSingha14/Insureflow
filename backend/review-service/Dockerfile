FROM eclipse-temurin:25-jre
WORKDIR /app
COPY target/review-service-*.jar app.jar
EXPOSE 8086
ENTRYPOINT ["java", "-jar", "app.jar"]
