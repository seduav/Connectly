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
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    stages {
        stage('Checkout') {
            steps {
                bat 'git config --global core.autocrlf false'
                bat 'git config --global core.eol lf'

                checkout scm

                bat 'git config core.autocrlf false'
                bat 'git config core.eol lf'

                echo 'Connectly source code checked out.'

                bat 'git ls-files --eol frontend/src/App.jsx frontend/.prettierrc.json'
            }
        }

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

        stage('Verify Environment') {
            steps {
                bat 'java -version'
                bat 'git --version'
                bat 'node --version'
                bat 'npm --version'
            }
        }

        stage('Backend Formatting - Spotless') {
            steps {
                dir('backend') {
                    bat 'gradlew.bat spotlessCheck'
                }
            }
        }

        stage('Backend Build and Test') {
            steps {
                withCredentials([
                    string(credentialsId: 'connectly-db-username', variable: 'DB_USERNAME'),
                    string(credentialsId: 'connectly-db-password', variable: 'DB_PASSWORD'),
                    string(credentialsId: 'connectly-jwt-secret', variable: 'JWT_SECRET')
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

        stage('SonarQube Analysis') {
            steps {
                withCredentials([
                    string(credentialsId: 'connectly-sonarqube-token', variable: 'SONAR_AUTH_TOKEN')
                ]) {
                    withSonarQubeEnv('ConnectlySonarQube') {
                        dir('backend') {
                            bat 'gradlew.bat sonar -Dsonar.token=%SONAR_AUTH_TOKEN%'
                        }
                    }
                }
            }
        }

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

        stage('Frontend Formatting - Prettier') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                    bat 'npm run format:check'
                }
            }
        }

        stage('Frontend ESLint') {
            steps {
                dir('frontend') {
                    bat 'npm run lint'
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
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
                    'Backend tests, Spotless, JaCoCo, SonarQube, Prettier, ESLint and frontend build passed.',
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