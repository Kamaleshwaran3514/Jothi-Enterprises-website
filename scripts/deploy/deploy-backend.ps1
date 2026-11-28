# Deploys the Spring Boot container to Google Cloud Run. REQUIRES user approval before running.
# Prerequisites: Docker image built and pushed to Artifact Registry, gcloud authenticated,
# cloud-run-env.yaml created from cloud-run-env.example.yaml (never commit it).

$ErrorActionPreference = 'Stop'
$project = 'jothi-enterprises-7f60d'
$region = 'us-central1'
$service = 'jothi-api'
$image = "gcr.io/$project/jothi-api:latest"

gcloud run deploy $service --image $image --region $region --platform managed `
  --allow-unauthenticated --env-vars-file scripts\deploy\cloud-run-env.yaml
if ($LASTEXITCODE -ne 0) { throw 'Cloud Run deployment failed' }
gcloud run services describe $service --region $region --format 'value(status.url)'
