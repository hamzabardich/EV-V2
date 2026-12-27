
pipeline {
    agent any

    tools {
        jdk 'JDK25'
    }

    parameters {
        string(
    name: 'COVERAGE_THRESHOLD',
    defaultValue: '0.05',
    description: 'Seuil minimal de couverture (0.05 = 5%)'
)

        booleanParam(
            name: 'DEMO_MODE',
            defaultValue: false,
            description: 'Mode demonstration : ignorer OWASP et SonarQube'
        )
    }

    options {
        skipDefaultCheckout()
    }

    triggers {
        pollSCM('H/2 * * * *')
    }

    stages {

        stage('Checkout') {
            steps {
                script {
                    if (params.DEMO_MODE) {
                        currentBuild.description = 'DEMO : OWASP et SonarQube non executes'
                        echo 'MODE DEMONSTRATION - Images non validees'
                    }
                }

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

            when {
                expression {
                    return !params.DEMO_MODE
                }
            }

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

            when {
                expression {
                    return !params.DEMO_MODE
                }
            }

            steps {
                withSonarQubeEnv('SonarQube') {
                    sh '''
                        ./mvnw org.sonarsource.scanner.maven:sonar-maven-plugin:5.9.0.7382:sonar \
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

                        withEnv([
                            "NEXUS_DEMO_MODE=${params.DEMO_MODE ? 'true' : 'false'}"
                        ]) {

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

                                    $isDemo = $env:NEXUS_DEMO_MODE -eq 'true'

                                    $configDir = Join-Path $env:TEMP (
                                        "nexus-ci-" + [guid]::NewGuid()
                                    )

                                    try {

                                        Write-Host "Preparation Nexus"

                                        New-Item -ItemType Directory `
                                            -Path $configDir `
                                            -ErrorAction Stop | Out-Null

                                        $credentials = "$($env:NEXUS_USERNAME):$($env:NEXUS_PASSWORD)"

                                        $auth = [Convert]::ToBase64String(
                                            [System.Text.Encoding]::UTF8.GetBytes($credentials)
                                        )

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

                                        $dockerHost = docker context inspect desktop-linux --format "{{.Endpoints.docker.Host}}"

                                        if ($LASTEXITCODE -ne 0) {
                                            throw "Docker context unavailable"
                                        }

                                        Remove-Item Env:DOCKER_CONTEXT -ErrorAction SilentlyContinue

                                        $images = @(
                                            "routing-ev-backend",
                                            "routing-ev-frontend"
                                        )

                                        foreach ($image in $images) {

                                            $source = "${image}:${tag}"

                                            docker --host $dockerHost image inspect $source | Out-Null

                                            if ($LASTEXITCODE -ne 0) {
                                                throw "Docker image unavailable: $source"
                                            }
                                        }

                                        foreach ($image in $images) {

                                            $source = "${image}:${tag}"

                                            if ($isDemo) {
                                                $target = "${registry}/demo-${image}:demo-${tag}"

                                                Write-Host "DEMO - Image non validee"
                                            }
                                            else {
                                                $target = "${registry}/${image}:${tag}"
                                            }

                                            Write-Host "Publication de $target"

                                            docker --host $dockerHost tag $source $target

                                            if ($LASTEXITCODE -ne 0) {
                                                throw "Docker tag failed: $source"
                                            }

                                            docker --config $configDir --host $dockerHost push $target

                                            if ($LASTEXITCODE -ne 0) {
                                                throw "Nexus push failed: $target"
                                            }

                                            Write-Host "Image published: $target"
                                        }

                                        Write-Host "Nexus publication successful"

                                    }
                                    finally {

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
    }

    post {
        always {
            script {

                def status = currentBuild.currentResult

                if (params.DEMO_MODE) {

                    echo "Build de demonstration : pas de webhook vers les statistiques normales"

                }
                else if (status in ['SUCCESS', 'FAILURE']) {

                    withEnv([
                        "PIPELINE_RESULT=${status}"
                    ]) {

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
                                    -d '{"build_number":'"$BUILD_NUMBER"',"status":"'"$PIPELINE_RESULT"'"}' \
                                    || echo "Webhook notification failed"
                            '''
                        }
                    }
                }
                else {

                    echo "Statut ${status} non pris en charge par le webhook"
                }
            }
        }
    }
}
