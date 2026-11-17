# 1. On utilise Java 25 (version correspondante à ta compilation)
FROM eclipse-temurin:25-jdk

# 2. On crée un dossier /app dans le conteneur
WORKDIR /app

# 3. On copie le fichier JAR généré par Maven vers le conteneur
COPY target/*.jar app.jar

# 4. On indique que l'application écoute sur le port 8080
EXPOSE 8080

# 5. La commande à exécuter quand le conteneur démarre
ENTRYPOINT ["java", "-jar", "app.jar"]