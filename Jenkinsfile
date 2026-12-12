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
