
pipeline {
    agent any

    tools {
        jdk 'JDK25'
    }

    parameters {
        string(
            name: 'COVERAGE_THRESHOLD',
            defaultValue: '0.80',
            description: 'Seuil minimal de couverture (0.80 = 80%)'
        )
    }

    options {
        skipDefaultCheckout()
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Environment Verification') {
            steps {
                sh 'java -version'
                sh 'git --version'
                sh 'chmod +x mvnw'
                sh './mvnw -version'
            }
        }

        stage('Build') {
            steps {
                sh './mvnw clean compile'
            }
        }

        stage('Tests JUnit') {
            steps {
                sh './mvnw -Dtest=SmartRoutingServiceTest test'
            }

            post {
                always {
                    junit(
                        testResults: 'target/surefire-reports/TEST-*SmartRoutingServiceTest.xml',
                        allowEmptyResults: true
                    )
                }
            }
        }

        stage('Tests Cucumber') {
            steps {
                sh './mvnw -Dtest=RunCucumberTest test'
            }

            post {
                always {
                    archiveArtifacts(
                        artifacts: 'target/cucumber-report.*',
                        allowEmptyArchive: true
                    )
                }
            }
        }

        stage('Quality - JaCoCo') {
            steps {
                sh './mvnw jacoco:report'

                sh 'test -s target/site/jacoco/jacoco.xml'

                archiveArtifacts artifacts: 'target/site/jacoco/**/*'

                script {
                    def threshold = params.COVERAGE_THRESHOLD ?: '0.80'

                    if (!(threshold ==~ /(?:0(?:\.\d+)?|1(?:\.0+)?)/)) {
                        error('Le seuil doit être compris entre 0 et 1')
                    }

                    echo "Seuil de couverture : ${threshold}"

                    sh "./mvnw jacoco:check -Djacoco.minimum.coverage=${threshold}"
                }
            }
        }

        stage('Build - Package JAR') {
            steps {
                sh './mvnw -DskipTests package'

                sh '''
                    test -f Dockerfile
                    set -- target/*.jar
                    test "$#" -eq 1
                    test -s "$1"
                '''

                stash(
                    name: 'backend-docker-context',
                    includes: 'Dockerfile,target/*.jar'
                )
            }
        }

        stage('Docker Build - Backend') {
            steps {
                script {
                    node('docker') {
                        dir('docker-backend-context') {

                            deleteDir()

                            unstash 'backend-docker-context'

                            bat 'docker version'

                            bat 'docker build -t routing-ev-backend:%BUILD_NUMBER% .'

                            bat 'docker image inspect routing-ev-backend:%BUILD_NUMBER%'
                        }
                    }
                }
            }
        }

        stage('Docker Build - Frontend') {
            steps {

                sh '''
                    test -f frontend/Dockerfile
                    test -f frontend/package.json
                    test -f frontend/package-lock.json
                    test -f frontend/nginx.conf

                    git archive --format=zip --output=frontend-context.zip HEAD frontend
                '''

                stash(
                    name: 'frontend-docker-context',
                    includes: 'frontend-context.zip'
                )

                script {
                    node('docker') {
                        dir('docker-frontend-context') {

                            deleteDir()

                            unstash 'frontend-docker-context'

                            powershell '''
                                Expand-Archive -LiteralPath 'frontend-context.zip' -DestinationPath '.' -Force
                            '''

                            bat 'docker build -t routing-ev-frontend:%BUILD_NUMBER% frontend'

                            bat 'docker image inspect routing-ev-frontend:%BUILD_NUMBER%'
                        }
                    }
                }
            }
        }

        stage('Security - OWASP Dependency Check') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'nvd-api-key',
                        variable: 'NVD_API_KEY'
                    )
                ]) {
                    sh './mvnw dependency-check:check'
                }
            }

            post {
                always {
                    archiveArtifacts(
                        artifacts: 'target/dependency-check-report.*',
                        allowEmptyArchive: true
                    )
                }
            }
        }

        stage('Quality - SonarQube') {
            steps {
                withSonarQubeEnv('SonarQube') {
                    sh '''
                        ./mvnw sonar:sonar \
                            -Dsonar.projectKey=routing-eV \
                            -Dsonar.projectName=Routing-EV \
                            -Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml \
                            -Dsonar.qualitygate.wait=true \
                            -Dsonar.qualitygate.timeout=300
                    '''
                }
            }
        }

        stage('Nexus - Publish Docker Images') {
            steps {
                script {
                    node('docker') {

                        withCredentials([
                            usernamePassword(
                                credentialsId: 'nexus-registry-ci',
                                usernameVariable: 'NEXUS_USERNAME',
                                passwordVariable: 'NEXUS_PASSWORD'
                            )
                        ]) {

                            powershell '''
                                $registry = "localhost:8083"
                                $tag = $env:BUILD_NUMBER

                                $configDir = Join-Path $env:TEMP (
                                    "nexus-ci-" + [guid]::NewGuid()
                                )

                                try {

                                    Write-Host "Preparation de la configuration Nexus"

                                    New-Item -ItemType Directory `
                                        -Path $configDir `
                                        -ErrorAction Stop | Out-Null

                                    # Construire les informations d'authentification

                                    $credentials = "$($env:NEXUS_USERNAME):$($env:NEXUS_PASSWORD)"

                                    $auth = [Convert]::ToBase64String(
                                        [System.Text.Encoding]::UTF8.GetBytes($credentials)
                                    )

                                    # Configuration Docker temporaire

                                    $config = @{
                                        auths = @{
                                            "localhost:8083" = @{
                                                auth = $auth
                                            }
                                        }
                                    } | ConvertTo-Json -Depth 5

                                    [System.IO.File]::WriteAllText(
                                        (Join-Path $configDir "config.json"),
                                        $config,
                                        [System.Text.UTF8Encoding]::new($false)
                                    )

                                    # Recuperer le moteur Docker Desktop

                                    $dockerHost = docker context inspect desktop-linux --format "{{.Endpoints.docker.Host}}"

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Docker context unavailable"
                                    }

                                    Remove-Item Env:DOCKER_CONTEXT -ErrorAction SilentlyContinue

                                    # Verifier la presence des deux images

                                    Write-Host "Verification des images Docker"

                                    docker --host $dockerHost image inspect "routing-ev-backend:$tag" | Out-Null

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Backend Docker image unavailable"
                                    }

                                    docker --host $dockerHost image inspect "routing-ev-frontend:$tag" | Out-Null

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Frontend Docker image unavailable"
                                    }

                                    # Publication du backend

                                    Write-Host "Publication du backend"

                                    $backendTarget = "${registry}/routing-ev-backend:${tag}"

                                    docker --host $dockerHost tag "routing-ev-backend:$tag" $backendTarget

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Backend Docker tag failed"
                                    }

                                    docker --config $configDir --host $dockerHost push $backendTarget

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Nexus backend push failed"
                                    }

                                    Write-Host "Backend image published successfully"

                                    # Publication du frontend

                                    Write-Host "Publication du frontend"

                                    $frontendTarget = "${registry}/routing-ev-frontend:${tag}"

                                    docker --host $dockerHost tag "routing-ev-frontend:$tag" $frontendTarget

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Frontend Docker tag failed"
                                    }

                                    docker --config $configDir --host $dockerHost push $frontendTarget

                                    if ($LASTEXITCODE -ne 0) {
                                        throw "Nexus frontend push failed"
                                    }

                                    Write-Host "Frontend image published successfully"

                                    Write-Host "Images publiees dans Nexus"

                                } finally {

                                    # Supprimer la configuration temporaire

                                    if (Test-Path -LiteralPath $configDir) {

                                        Remove-Item -LiteralPath $configDir -Recurse -Force

                                        Write-Host "Temporary Docker configuration removed"
                                    }
                                }
                            '''
                        }
                    }
                }
            }
        }
    }

    post {
        failure {
            withCredentials([
                string(
                    credentialsId: 'jenkins-webhook-secret',
                    variable: 'WEBHOOK_TOKEN'
                )
            ]) {
                sh '''
                    set +x

                    curl --silent --show-error --fail \
                        --max-time 15 \
                        -X POST \
                        http://host.docker.internal:8000/webhooks/jenkins \
                        -H "Content-Type: application/json" \
                        -H "X-Webhook-Token: $WEBHOOK_TOKEN" \
                        -d '{"build_number":'"$BUILD_NUMBER"',"status":"FAILURE"}' \
                        || echo "Webhook notification failed"
                '''
            }
        }
    }
}
