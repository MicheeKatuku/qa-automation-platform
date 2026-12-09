// Pipeline Jenkins déclaratif : même structure que .github/workflows/e2e.yml (voir docs/ci-cd.md).
// Plugins requis : Pipeline, Docker Pipeline, JUnit, HTML Publisher.
// Identifiants facultatifs (Credentials > Secret text) : « pqa-key », « pqa-student-password ».

def PLAYWRIGHT_IMAGE = 'mcr.microsoft.com/playwright:v1.65.2-noble' // DOIT suivre @playwright/test
// Les shards utilisent cette image + Microsoft Edge (ci/playwright-edge.Dockerfile, construite une fois puis en cache) :
// les conteneurs Jenkins tournent sans droits root et ne peuvent pas installer Edge à la volée.

pipeline {
  agent none

  options {
    timeout(time: 45, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '30'))
    disableConcurrentBuilds(abortPrevious: true)
    timestamps()
  }

  parameters {
    string(name: 'BROWSERS', defaultValue: 'edge', description: 'Navigateurs : edge, chromium, firefox, safari (séparés par des virgules ; Edge est prioritaire)')
    string(name: 'GREP', defaultValue: '', description: 'Filtre optionnel : @smoke, TC-LOGIN-003, SC-API-ORDERS…')
  }

  triggers {
    // Campagne nocturne des jours ouvrés (H = minute répartie par Jenkins).
    cron('H 2 * * 1-5')
  }

  environment {
    CI = 'true'
    BROWSERS = "${params.BROWSERS}"
    GREP = "${params.GREP}"
  }

  stages {
    stage('Qualité') {
      agent { docker { image PLAYWRIGHT_IMAGE; args '--ipc=host' } }
      environment {
        // L'utilisateur Jenkins du conteneur n'a pas de HOME inscriptible : cache npm dans l'espace de travail.
        HOME = "${env.WORKSPACE}"
        npm_config_cache = "${env.WORKSPACE}/.npm"
      }
      steps {
        sh 'npm ci --no-audit'
        sh 'npm run ci:verify'
        sh 'npm audit --audit-level=high'
        sh 'npm run test:sentinel'
      }
    }

    stage('Tests') {
      matrix {
        axes {
          axis {
            name 'SHARD'
            values '1', '2', '3', '4'
          }
        }
        agent { dockerfile { filename 'ci/playwright-edge.Dockerfile'; args '--ipc=host' } }
        environment {
          HOME = "${env.WORKSPACE}"
          npm_config_cache = "${env.WORKSPACE}/.npm"
        }
        stages {
          stage('Shard') {
            steps {
              sh 'npm ci --no-audit'
              sh 'npm run build'
              // Un test rouge rend le build « UNSTABLE » sans arrêter les autres shards ni le rapport.
              catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') {
                // Décommenter si les identifiants sont créés dans Jenkins :
                // withCredentials([string(credentialsId: 'pqa-key', variable: 'PQA_KEY')]) {
                dir('projects/practiceqa') {
                  sh 'npx playwright test --shard="${SHARD}/4" ${GREP:+--grep "$GREP"}'
                }
                // }
              }
            }
            post {
              always {
                junit allowEmptyResults: true, testResults: 'projects/practiceqa/reports/junit/*.xml'
                stash name: "allure-${SHARD}", includes: 'projects/practiceqa/allure-results/**', allowEmpty: true
              }
            }
          }
        }
      }
    }

    stage('Rapport Allure') {
      agent { docker { image PLAYWRIGHT_IMAGE } }
      environment {
        HOME = "${env.WORKSPACE}"
        npm_config_cache = "${env.WORKSPACE}/.npm"
      }
      steps {
        sh 'npm ci --no-audit'
        script {
          ['1', '2', '3', '4'].each { shard -> unstash "allure-${shard}" }
        }
        dir('projects/practiceqa') {
          sh 'npm run report'
          sh '''
            MIN_TESTS=63; [ -n "$GREP" ] && MIN_TESTS=1
            npx allure quality-gate ./allure-results --max-failures 0 --min-tests-count "$MIN_TESTS"
          '''
        }
      }
      post {
        always {
          publishHTML(target: [
            reportName: 'Rapport Allure',
            reportDir: 'projects/practiceqa/allure-report',
            reportFiles: 'index.html',
            keepAll: true,
            alwaysLinkToLastBuild: true,
            allowMissing: true,
          ])
        }
      }
    }
  }
}
