# Operational Validation — Chat AI

The local test run exercised streaming, request bounds, interrupted replies, and recoverable
errors with a deterministic responder. Embedded Postgres tests ran the real migration and
verified account-scoped reads, denied direct table mutations, revision and attempt checks, and
batch import replay. Browser account tests use mocked Supabase-facing application responses.

| Check | Status |
| --- | --- |
| Live OpenAI stream | Pending. This workspace has no configured OpenAI project key or model. |
| Live Supabase auth, confirmation mail, history and account switching | Pending. No Supabase test project or local container runtime was configured. |
| Public guest exposure | Pending. No hosting ingress was configured or changed. Verify a shared ingress rate limit and provider usage controls before allowing public traffic. |

The application bounds prompt and context size, output size, request duration, and concurrent
live streams per server process. Deployment keys are read on the server, fixture replies are
restricted to development and test, and guest histories remain in document memory until
an authenticated import. The per-process concurrency cap supplements the host's shared limit.
