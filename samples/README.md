# Samples

`terraform/multi-region` is the configuration behind the bundled plan `src/samples/multi-region.plan.json`
(2 regions, 3 AZs each, a reusable network module, `count`, `for_each`, shared security groups).
It uses mock credentials, so no AWS account is needed.

Regenerate the plan:

```sh
cd samples/terraform/multi-region
terraform init -backend=false
terraform plan -out=tfplan
terraform show -json tfplan | node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync(0))))" > ../../../src/samples/multi-region.plan.json
rm tfplan
```

`terraform/single-az` is the configuration behind `src/samples/single-az.plan.json`: one region and one
availability zone (us-east-1a), no modules, two EC2 instances behind a network load balancer, shared security
groups, S3, DynamoDB, SQS, Lambda, KMS, and a global IAM role. Mock credentials as well.
Reuse the provider that multi-region already downloaded, then regenerate:

```sh
cd samples/terraform/single-az
terraform init -backend=false -plugin-dir=../multi-region/.terraform/providers   # or plain `terraform init`
terraform plan -out=tfplan
terraform show -json tfplan | node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync(0))))" > ../../../src/samples/single-az.plan.json
rm tfplan
```

## Change samples

`src/samples/single-az-changes.plan.json` and `multi-region-changes.plan.json` drive the Changes view. They are the
two plans above, treated as already deployed (every resource becomes a no-op with plausible IDs and ARNs), with these
edits in Terraform's documented JSON plan format. No Terraform run is needed.

Single-AZ changes: +2 to add, ~5 to change, -1 to destroy, -/+1 to replace.

```
~   aws_instance.app[0], app[1]        instance_type t3.micro -> t3.small
~   aws_security_group.web             new port 80 ingress rule
~   aws_sqs_queue.orders               redrive_policy (known after apply)
~   aws_lambda_function.processor      API_KEY from a sensitive variable (a fake value)
-/+ aws_dynamodb_table.orders          name -> single-az-orders-v2 (forces replacement)
-   aws_s3_bucket.assets["reports"]    removed from for_each
+   aws_sns_topic.alerts, aws_sqs_queue.orders_dlq
```

Multi-region changes: +3 to add, ~5 to change, -2 to destroy, -/+1 to replace.

```
~   aws_instance.web_east[0]           instance_type t3.micro -> t3.large
~   aws_security_group.web_east        public SSH rule removed
~   aws_db_instance.east               allocated_storage 20 -> 50
~   module.network_east/west aws_vpc   new CostCenter tag
-/+ aws_instance.web_west[1]           new ami (forces replacement)
-   aws_s3_bucket.assets["logs"], aws_sqs_queue.jobs
+   aws_sns_topic.alerts, aws_cloudwatch_metric_alarm.db_cpu (us-east-1), aws_s3_bucket.assets_west (us-west-2)
```

Regenerate both after changing the originals or the edit lists in the script:

```sh
node scripts/make-change-samples.mjs
```
