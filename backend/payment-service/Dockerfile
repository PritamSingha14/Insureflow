FROM eclipse-temurin:25-jre
WORKDIR /app
COPY target/payment-service-*.jar app.jar
EXPOSE 8087
ENTRYPOINT ["java", "-jar", "app.jar"]
