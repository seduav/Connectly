def setGitHubCommitStatus(String message, String state) {
    step([
        $class: 'GitHubCommitStatusSetter',

        reposSource: [
            $class: 'AnyDefinedRepositorySource'
        ],

        commitShaSource: [
            $class: 'BuildDataRevisionShaSource'
        ],

        contextSource: [
            $class: 'ManuallyEnteredCommitContextSource',
            context: 'Connectly CI Pipeline'
        ],

        errorHandlers: [
            [$class: 'ShallowAnyErrorHandler']
        ],

        statusResultSource: [
            $class: 'ConditionalStatusResultSource',
            results: [
                [
                    $class: 'AnyBuildResult',
                    message: message,
                    state: state
                ]
            ]
        ]
    ])
}

pipeline {
    agent any

    tools {
        jdk 'JDK21'
    }

    options {
        timestamps()
        disableConcurrentBuilds()

        buildDiscarder(
            logRotator(numToKeepStr: '10')
        )
    }

    stages {

        // Checkout
        stage('Checkout') {
            steps {
                checkout scm

                echo 'Connectly source code checked out.'
            }
        }

        // GitHub notification
        stage('Notify GitHub - Build Started') {
            steps {
                script {
                    setGitHubCommitStatus(
                        'Connectly CI pipeline is running.',
                        'PENDING'
                    )
                }
            }
        }

        // Environment verification
        stage('Verify Environment') {
            steps {
                bat 'java -version'
                bat 'git --version'
                bat 'node --version'
                bat 'npm --version'
            }
        }

        // Backend build and tests
        stage('Backend Build and Test') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'connectly-db-username',
                        variable: 'DB_USERNAME'
                    ),
                    string(
                        credentialsId: 'connectly-db-password',
                        variable: 'DB_PASSWORD'
                    ),
                    string(
                        credentialsId: 'connectly-jwt-secret',
                        variable: 'JWT_SECRET'
                    )
                ]) {
                    dir('backend') {
                        bat 'gradlew.bat clean test'
                    }
                }
            }

            post {
                always {
                    junit(
                        testResults: 'backend/build/test-results/test/*.xml',
                        allowEmptyResults: false
                    )
                }
            }
        }

        // JaCoCo coverage
        stage('JaCoCo Coverage Verification') {
            steps {
                dir('backend') {
                    bat 'gradlew.bat jacocoTestReport jacocoTestCoverageVerification'
                }
            }

            post {
                always {
                    archiveArtifacts(
                        artifacts: 'backend/build/reports/jacoco/test/**',
                        allowEmptyArchive: true
                    )
                }
            }
        }

        // SonarQube analysis
        stage('SonarQube Analysis') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'connectly-sonarqube-token',
                        variable: 'SONAR_AUTH_TOKEN'
                    )
                ]) {
                    withSonarQubeEnv('ConnectlySonarQube') {
                        dir('backend') {
                            bat 'gradlew.bat sonar -Dsonar.token=%SONAR_AUTH_TOKEN%'
                        }
                    }
                }
            }
        }

        // SonarQube Quality Gate
        stage('SonarQube Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    script {
                        def qualityGate = waitForQualityGate()

                        if (qualityGate.status != 'OK') {
                            error "SonarQube Quality Gate failed: ${qualityGate.status}"
                        }

                        echo 'SonarQube Quality Gate passed.'
                    }
                }
            }
        }

        // Frontend validation
        stage('Frontend Validation') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                    bat 'npm run lint'
                    bat 'npm run build'
                }
            }
        }
    }

    post {

        success {
            echo 'Connectly CI pipeline completed successfully.'

            script {
                setGitHubCommitStatus(
                    'Backend tests, JaCoCo, SonarQube and frontend validation passed.',
                    'SUCCESS'
                )
            }
        }

        failure {
            echo 'Connectly CI pipeline failed. Check Jenkins logs.'

            script {
                setGitHubCommitStatus(
                    'Connectly CI pipeline failed. Check Jenkins logs.',
                    'FAILURE'
                )
            }
        }

        aborted {
            echo 'Connectly CI pipeline was aborted.'

            script {
                setGitHubCommitStatus(
                    'Connectly CI pipeline was aborted.',
                    'ERROR'
                )
            }
        }

        always {
            echo 'Connectly pipeline execution finished.'
        }
    }
}
