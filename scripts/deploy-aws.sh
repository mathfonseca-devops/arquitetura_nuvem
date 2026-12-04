#!/bin/bash
# Executar em AWS CloudShell ou Linux com AWS CLI autenticada. Não contém credenciais.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${VPC_ID:?Informe a VPC existente autorizada}"
: "${SUBNET_ID:?Informe uma sub-rede pública dessa VPC}"
: "${SOURCE_REVISION:?Informe o hash completo do commit revisado}"
[[ "$SOURCE_REVISION" =~ ^[a-f0-9]{40}$ ]] || { echo 'SOURCE_REVISION invalido.' >&2; exit 1; }
REGION=${AWS_REGION:-us-east-1}
STACK=${STACK_NAME:-socrates-life-demo}
OBS_STACK=${OBSERVABILITY_STACK_NAME:-socrates-life-observability}
PROFILE_NAME=${EC2_PROFILE_NAME:-LabInstanceProfile}
ROLE_NAME=${LAMBDA_ROLE_NAME:-LabRole}
export AWS_PAGER=''
aws cloudformation validate-template --template-body file://infra/aws/demo-stack.json --region "$REGION" --query Description --output text
aws cloudformation validate-template --template-body file://infra/aws/observability-stack.json --region "$REGION" --query Description --output text
if [[ "${1:-}" != '--apply' ]]; then
    printf 'Validado. Para criar/atualizar as stacks autorizadas, executar: bash scripts/deploy-aws.sh --apply\n'
    printf 'EC2 t3.large, 30 GiB, HTTPS publico e Lambda sob demanda. Mudancas de SourceRevision podem reiniciar a EC2.\n'
    exit 0
fi
aws cloudformation deploy --stack-name "$STACK" --template-file infra/aws/demo-stack.json --region "$REGION" \
    --parameter-overrides VpcId="$VPC_ID" SubnetId="$SUBNET_ID" InstanceProfile="$PROFILE_NAME" SourceRevision="$SOURCE_REVISION" \
    --no-fail-on-empty-changeset
INSTANCE=$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query 'Stacks[0].Outputs[?OutputKey==`InstanceId`].OutputValue | [0]' --output text)
URL=$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query 'Stacks[0].Outputs[?OutputKey==`ApplicationURL`].OutputValue | [0]' --output text)
aws cloudformation deploy --stack-name "$OBS_STACK" --template-file infra/aws/observability-stack.json --region "$REGION" \
    --parameter-overrides TargetUrl="$URL" InstanceId="$INSTANCE" ExistingRoleName="$ROLE_NAME" \
    --no-fail-on-empty-changeset
printf 'Infraestrutura criada. Conferir bootstrap, certificado e testes antes da demonstracao.\nAplicacao: %s\nInstancia: %s\n' "$URL" "$INSTANCE"
