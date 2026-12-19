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
                    junit testResults: 'target/surefire-reports/TEST-*SmartRoutingServiceTest.xml',
                          allowEmptyResults: true
                }
            }
        }

        stage('Tests Cucumber') {
            steps {
                sh './mvnw -Dtest=RunCucumberTest test'
            }

            post {
                always {
                    archiveArtifacts artifacts: 'target/cucumber-report.*',
                                     allowEmptyArchive: true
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

<<<<<<< HEAD
        stage('Quality - SonarQube') {
            steps {
                withSonarQubeEnv('SonarQube') {
                    sh '''
                        ./mvnw org.sonarsource.scanner.maven:sonar-maven-plugin:sonar \
                            -Dsonar.projectKey=routing-eV \
                            -Dsonar.projectName=Routing-EV \
                            -Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml
                    '''
                }

                timeout(time: 10, unit: 'MINUTES') {
                    script {
                        def qualityGate = waitForQualityGate()

                        echo "SonarQube Quality Gate : ${qualityGate.status}"

                        if (qualityGate.status != 'OK') {
                            error("SonarQube Quality Gate failed : ${qualityGate.status}")
                        }
                    }
                }
            }
        }

        // Nouveau stage de sécurité SCA

=======
>>>>>>> 4b8b605 (fix: SonarQube quality gate polling and OWASP stage order)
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
