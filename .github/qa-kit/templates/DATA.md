# Data lifecycle

| Resource | Real or simulated | Scope and lease | Synthetic factory, baseline and ownership proof | Setup and readiness | Teardown on failure | Cancellation recovery and owner | Unproven behaviour |
|---|---|---|---|---|---|---|---|
| Example draft | real isolated | per case | unique run and test namespace | read initial v7 | remove only owned ID | lease expiry and janitor | actual user sign-in |

Record handling of overlapping runs, worker restart, denied cleanup, external sinks and maximum retained lifetime. Never put real data or credentials here.
