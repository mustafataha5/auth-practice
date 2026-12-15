# Auth Practice v1.0.1

This release adds account-scoped login throttling, an enforced Content Security Policy, operator role grants and password resets with session revocation, and EC2 update and rollback tooling. PostgreSQL schema and existing account data are unchanged.

**Client compatibility:** Valid registration now returns HTTP 202 with a generic message for new and existing accounts. Clients expecting a 201 user object or duplicate 409 must change. The Angular client is updated.

Use `bash run-demo.sh` for the loopback demo. Existing Ubuntu public deployments can apply the attached images.txt digest manifest with `sudo bash deploy/update-aws.sh PUBLIC_HOST v1.0.1` from the release checkout. Allow a short interruption. Automatic patch installation is optional and disabled by default.

See [operator guide](https://github.com/mustafataha5/auth-practice/blob/v1.0.1/docs/security/v1.0.1.md) for rollout, backup limitations, manual JWT key rotation and recovery. Email verification, self-service password recovery and an independent audit remain out of scope. The generic registration response reduces direct disclosure but does not eliminate all account discovery signals.
