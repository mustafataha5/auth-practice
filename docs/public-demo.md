# Optional public IPv4 demo on Ubuntu

Use the reviewed main checkout containing run-aws.sh. This is a public test instance. Anyone can register and consume resources. Use synthetic accounts, monitor memory, disk, request volume and costs, and close public access when testing ends. No managed backup, email verification or abuse monitoring is provided.

## Security update

The AWS base images are pinned to v1.0.0 for bootstrap. Before opening port 443, apply [the v1.0.1 patch](security/v1.0.1.md) after initial startup. Existing installations should follow the patch procedure directly.

## Before running

- Check that the public IPv4 address is assigned to this instance and stays under your control. An auto-assigned address can change after stop/start. A stable address is preferable.
- Use an x86-64 Ubuntu host with Docker Compose 2.24.4 or later, Python 3, curl, OpenSSL and snapd. The pinned images are from v1.0.0. Ports 80 and 443 must be free.
- Keep SSH restricted to your own IP. Permit inbound TCP 80 from 0.0.0.0/0 for standalone ACME validation and renewal. Leave 443 closed until local checks pass. Do not open 8443, 8000, 5432 or 6379.
- Installing the Certbot snap grants it classic confinement. Review the certificate authority terms when prompted. Public certificate issuance records the IP in certificate transparency logs.

## Start

Replace PUBLIC_IPV4 below with the current EC2 public IPv4.

```bash
sudo snap install --classic certbot
sudo /snap/bin/certbot --version
sudo bash run-aws.sh PUBLIC_IPV4
sudo /snap/bin/certbot renew --cert-name auth-practice --dry-run
```

Use Certbot 5.4 or newer. Leave port 80 available to Certbot. It does not serve the application. The script requests a short-lived Let's Encrypt IP certificate, checks the snap timer and installs a deploy hook to update Nginx. Monitor renewal failures and certificate expiry. To check again use `sudo bash run-aws.sh PUBLIC_IPV4 --check`.

The script stops the local auth-demo project to release its subnet after obtaining the certificate and pulling images. It retains the old volume. The public auth-public project starts with a separate database. Back up its volume and /etc/auth-practice/stack.env securely. Never share these files, the TLS keys or rendered Compose configuration.

After successful validation allow TCP 443 from 0.0.0.0/0 and open https://PUBLIC_IPV4/login from another network. Confirm a trusted certificate, registration with disposable data, login, reload, admin denial and sign-out. The local checks verify trusted TLS, login page, unauthenticated rejection and origin handling. They cannot establish external reachability. Only the web container publishes a port.

## Stop and rollback

Remove the inbound 443 rule and run `sudo bash run-aws.sh stop`. Data is retained. Restart the private demo from its original directory using `sudo bash run-demo.sh`. If permanently retiring this address, retire its certificate and renewal configuration before releasing the IP. Remove the ACME port rule when no longer needed. Do not expose a new IP until certificate issuance and origin checks pass again.
