# Security Policy

## Supported Versions

Only the latest prototype on the `main` branch is supported for security fixes.
There is no separate release or version support schedule.

## Reporting a Vulnerability

Report suspected vulnerabilities privately through GitHub Security Advisories
for this repository using the **Report a vulnerability** option. Do not report
security issues in public GitHub issues, pull requests, or discussions.

Do not include patient data, other sensitive personal information, credentials,
API keys, access tokens, or other secrets in GitHub issues or public reports.
Share only the minimum technical details needed to describe the issue through
the private advisory.

## Rotating an Exposed Secret

If a credential or secret may have been exposed:

1. Revoke or disable it with the service that issued it immediately.
2. Generate a replacement credential with that service and update local
   environment files and deployment secret stores. Do not add the replacement
   to source control or include it in an issue, pull request, or report.
3. Redeploy or restart affected services, then verify the replacement works
   and the old credential no longer does.
4. Review relevant service and repository access logs for unexpected use.
5. Remove the exposed value from tracked files and history where possible;
   removal does not replace revocation and rotation.
