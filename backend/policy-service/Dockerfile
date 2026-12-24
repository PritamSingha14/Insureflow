FROM eclipse-temurin:25-jre
WORKDIR /app
COPY target/policy-service-*.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]
