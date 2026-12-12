pipeline {
    agent any

    tools {
        jdk 'JDK25'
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
                        -d "{\\"build_number\\": $BUILD_NUMBER, \\"status\\": \\"FAILURE\\"}" \
                        || echo "Webhook notification failed"
                '''
            }
        }
    }
}
